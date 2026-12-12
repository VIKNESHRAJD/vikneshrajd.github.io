import json,tempfile,threading,time,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from workflow_agents import action,schedule_due,execute_next,recover,db,Scheduler,studio_lock
from serve_admin import make_server
class Agents(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.t=100000
    def tearDown(self):self.tmp.cleanup()
    def clock(self):return self.t
    def do(self,op,**kw):return action(self.root,{'action':op,**kw},self.clock)
    def create(self,steps=('graph','validate','build')):return self.do('create',name='Daily maintenance',steps=list(steps))['templates'][0]['id']
    def request(self,id):return self.do('request',id=id)['runs'][0]['id']
    def run_one(self,runner):return execute_next(self.root,runner,self.clock)
    def test_approval_and_order(self):
        ident=self.create();rid=self.request(ident);calls=[]
        def runner(root,key):calls.append(key);return {'status':'passed','detail':'OK'}
        self.assertIsNone(self.run_one(runner));self.assertEqual(calls,[])
        self.do('approve',id=rid);self.assertEqual(self.run_one(runner),rid);self.assertEqual(calls,['graph','validate','build'])
        r=self.do('state')['runs'][0];self.assertEqual(r['status'],'passed');self.assertEqual(len(r['results']),3);self.assertIsNone(self.run_one(runner))
        self.assertEqual((self.root/'.intelligence-private/workflow-agents.sqlite3').stat().st_mode&0o777,0o600)
    def test_fail_fast(self):
        rid=self.request(self.create());self.do('approve',id=rid);calls=[]
        def runner(root,key):calls.append(key);return {'status':'failed' if key=='validate' else 'passed','detail':'test'}
        self.run_one(runner);self.assertEqual(calls,['graph','validate']);self.assertEqual(self.do('state')['runs'][0]['status'],'failed')
    def test_reject_invalid(self):
        for bad in ([],['shell'],['validate','validate'],['git push'],[{'action':'build'}]):
            with self.assertRaises(ValueError):self.do('create',name='Bad',steps=bad)
        ident=self.create()
        for p in ({'hours':True},{'hours':2},{'hours':1,'policy':'auto'},{'hours':1,'policy':'other'}):
            with self.assertRaises(ValueError):self.do('schedule',id=ident,**p)
        with self.assertRaises(ValueError):self.do('shell',command='ls')
    def test_recurring_review_and_coalescing(self):
        ident=self.create();self.do('schedule',id=ident,hours=1,policy='review');self.t+=3600*10
        self.assertEqual(schedule_due(self.root,self.clock),1);self.assertEqual(schedule_due(self.root,self.clock),0)
        r=self.do('state')['runs'][0];self.assertEqual(r['status'],'awaiting');self.assertIsNone(r['approved']);self.assertIsNone(self.run_one(lambda *_:self.fail('Must approve')))
        self.t+=3600;self.assertEqual(schedule_due(self.root,self.clock),0);self.assertEqual(len(self.do('state')['runs']),1)
    def test_auto_schedule_and_revocation(self):
        ident=self.create();self.do('schedule',id=ident,hours=6,policy='auto',confirm_auto=True);self.t+=6*3600;schedule_due(self.root,self.clock)
        self.assertEqual(self.do('state')['runs'][0]['status'],'queued');self.assertIsNotNone(self.do('state')['runs'][0]['approved'])
        self.do('schedule',id=ident,hours=0);self.assertEqual(self.do('state')['runs'][0]['status'],'cancelled');self.assertIsNone(self.run_one(lambda *_:self.fail('Cancelled')))
    def test_cancel_and_delete(self):
        ident=self.create();rid=self.request(ident)
        with self.assertRaises(ValueError):self.request(ident)
        with self.assertRaises(ValueError):self.do('delete',id=ident)
        self.do('cancel',id=rid)
        with self.assertRaises(ValueError):self.do('approve',id=rid)
        self.assertFalse(self.do('delete',id=ident)['templates']);self.assertEqual(self.do('state')['runs'][0]['status'],'cancelled')
    def test_interrupted_no_restart(self):
        rid=self.request(self.create());self.do('approve',id=rid)
        with db(self.root) as c:c.execute("UPDATE executions SET status='running' WHERE id=?",(rid,))
        self.assertEqual(recover(self.root,self.clock),1);self.assertEqual(self.do('state')['runs'][0]['status'],'interrupted');self.assertIsNone(self.run_one(lambda *_:self.fail('No retry')))
    def test_graceful_stop(self):
        rid=self.request(self.create());self.do('approve',id=rid);calls=[]
        def runner(root,key):calls.append(key);return {'status':'passed','detail':'OK'}
        execute_next(self.root,runner,self.clock,lambda:bool(calls));self.assertEqual(calls,['graph']);self.assertEqual(self.do('state')['runs'][0]['status'],'interrupted')
    def test_exclusive_studio_lock(self):
        with studio_lock(self.root):
            with self.assertRaises(SystemExit):
                with studio_lock(self.root):pass
        with studio_lock(self.root):pass
    def test_scheduler_thread(self):
        from unittest.mock import patch
        rid=self.request(self.create(('validate',)));self.do('approve',id=rid)
        s=make_server(0,self.root);scheduler=Scheduler(s,.02)
        try:
            from functools import partial
            real=execute_next
            with patch('workflow_agents.execute_next',side_effect=lambda root,**kw:real(root,lambda *a:{'status':'passed','detail':'OK'},**kw)):
                scheduler.start();deadline=time.monotonic()+3
                while self.do('state')['runs'][0]['status']!='passed' and time.monotonic()<deadline:time.sleep(.02)
                scheduler.close();self.assertEqual(self.do('state')['runs'][0]['status'],'passed')
        finally:scheduler.close();s.server_close()
    def test_api_security(self):
        s=make_server(0,self.root);t=threading.Thread(target=s.serve_forever,daemon=True);t.start();base=f'http://127.0.0.1:{s.server_port}'
        try:
            with urlopen(base+'/workflow-agents') as r:self.assertIn(b'Workflow builder',r.read());self.assertIn('frame-ancestors',r.headers['Content-Security-Policy'])
            def send(headers,payload={'action':'state'}):return urlopen(Request(base+'/api/workflows',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json',**headers}))
            for h in ({'Origin':base},{'Origin':'https://evil.invalid','X-Admin-Token':s.token}):
                with self.assertRaises(HTTPError) as e:send(h)
                self.assertEqual(e.exception.code,403)
            with send({'Origin':base,'X-Admin-Token':s.token},{'action':'create','name':'Test','steps':['build']}) as r:
                d=json.load(r);self.assertEqual(len(d['templates']),1);self.assertFalse(d['scheduler']['enabled'])
            with self.assertRaises(HTTPError) as e:urlopen(base+'/.intelligence-private/workflow-agents.sqlite3')
            self.assertEqual(e.exception.code,404)
        finally:s.shutdown();s.server_close();t.join()
if __name__=='__main__':unittest.main()
