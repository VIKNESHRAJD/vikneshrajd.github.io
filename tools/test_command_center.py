import json,tempfile,threading,unittest,subprocess
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from command_center import action,state,models,draft_plan,run_workflow,MODEL
from serve_admin import make_server
class Command(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
    def tearDown(self):self.tmp.cleanup()
    def do(self,op,**kw):return action(self.root,{'action':op,**kw})
    def test_task_lifecycle(self):
        d=self.do('task-add',title='Train CNN',project='DNA',priority='high');t=d['tasks'][0];self.assertEqual(t['status'],'planned');self.assertEqual(self.do('task-status',id=t['id'],status='done')['tasks'][0]['status'],'done');self.assertEqual(state(self.root)['tasks'][0]['project'],'DNA');self.assertFalse(self.do('task-delete',id=t['id'])['tasks'])
    def test_note_lifecycle(self):
        n=self.do('note-save',title='Private',body='<script>secret</script>')['notes'][0];self.assertEqual(state(self.root)['notes'][0]['body'],'<script>secret</script>');self.assertEqual(self.do('note-save',id=n['id'],title='New',body='Updated')['notes'][0]['body'],'Updated');self.assertFalse(self.do('note-delete',id=n['id'])['notes'])
        self.assertEqual((self.root/'.intelligence-private/command-center.sqlite3').stat().st_mode&0o777,0o600)
    def test_bad_inputs(self):
        for p in [{'action':'shell','command':'ls'},{'action':'task-add','title':'','priority':'high'},{'action':'task-add','title':'ok','priority':'bad'},{'action':'workflow','workflow':'git push'},{'action':'task-status','id':'fake','status':'done'}]:
            with self.assertRaises(ValueError):action(self.root,p)
    def test_models(self):
        def req(*a,**k):return {'models':[{'name':MODEL,'digest':'a'},{'name':'foo:cloud','digest':'b'},{'name':'x','digest':'c','remote_host':'bad'}]}
        self.assertEqual(models(req)['local_models'],[MODEL]);self.assertTrue(models(req)['planner_ready'])
        def fail(*a,**k):raise OSError()
        self.assertFalse(models(fail)['online'])
    def test_plan_no_execution(self):
        calls=[]
        def req(url,payload=None,**kw):
            calls.append((url,payload));return {'models':[{'name':MODEL,'digest':'a'}]} if payload is None else {'message':{'content':'{"steps":["Define metric","Compare baseline"]}'}}
        d=draft_plan('Evaluate model',req);self.assertEqual(len(d['steps']),2);self.assertFalse(state(self.root)['tasks']);self.assertTrue(all(url.startswith('http://127.0.0.1:11434/') for url,_ in calls))
    def test_invalid_plan(self):
        def req(url,payload=None,**kw):return {'models':[{'name':MODEL,'digest':'a'}]} if payload is None else {'message':{'content':'{"steps":[{"command":"oops"}]}'}}
        with self.assertRaises(ValueError):draft_plan('x',req)
    def test_workflow_allowlist(self):
        def runner(args,**kw):self.assertEqual(Path(args[1]).name,'check_release.py');self.assertEqual(kw['cwd'],self.root);return subprocess.CompletedProcess(args,0)
        self.assertEqual(run_workflow(self.root,'validate',runner)['status'],'passed');self.assertEqual(len(state(self.root)['runs']),1)
        def fail(args,**kw):raise subprocess.TimeoutExpired(args,1)
        self.assertEqual(run_workflow(self.root,'build',fail)['status'],'failed');self.assertEqual(len(state(self.root)['runs']),2)
    def test_private_route(self):
        s=make_server(0,self.root);t=threading.Thread(target=s.serve_forever,daemon=True);t.start();base=f'http://127.0.0.1:{s.server_port}'
        try:
            with urlopen(base+'/command') as r:self.assertIn(b'Mission board',r.read());self.assertIn('frame-ancestors',r.headers['Content-Security-Policy'])
            def send(headers,payload={'action':'state'}):return urlopen(Request(base+'/api/command',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json',**headers}))
            for h in ({'Origin':base},{'Origin':'https://evil.invalid','X-Admin-Token':s.token}):
                with self.assertRaises(HTTPError) as e:send(h)
                self.assertEqual(e.exception.code,403)
            with send({'Origin':base,'X-Admin-Token':s.token},{'action':'task-add','title':'A'}) as r:self.assertEqual(json.load(r)['tasks'][0]['title'],'A')
            with self.assertRaises(HTTPError) as e:urlopen(base+'/.intelligence-private/command-center.sqlite3')
            self.assertEqual(e.exception.code,404)
        finally:s.shutdown();s.server_close();t.join()
if __name__=='__main__':unittest.main()
