import tempfile,unittest,threading,json,http.client
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from unittest.mock import patch
import vr_devices as d,vr_security as v,vr_sync as sync,vr_workloads as w

class Workloads(unittest.TestCase):
    def setUp(self):
        self.t=tempfile.TemporaryDirectory();self.root=Path(self.t.name).resolve();self.a=self.root/'mac';self.b=self.root/'dell';self.box=self.root/'mail';self.box.mkdir(mode=0o700)
        for p in (self.a,self.b):p.mkdir();v.unlock(p,'test-only-workload-password',create=True)
        self.aid=self.act(self.a,'snapshot')['device'];self.bid=self.act(self.b,'snapshot')['device'];k=self.act(self.a,'create_key')['pairing_key'];self.act(self.b,'join_key',key=k);self.act(self.a,'peer',peer=self.bid);self.act(self.b,'peer',peer=self.aid)
    def tearDown(self):
        for p in (self.a,self.b):v.KEYS.pop(p,None)
        self.t.cleanup()
    def act(self,p,op,**kw):return d.action(p,{'action':op,**kw})
    def create(self,**kw):
        x={'confirm':True,'target':self.bid,'kind':'text_stats','title':'Demo','input':'one two three','model':''};x.update(kw);s=self.act(self.a,'work_create',**x);rec,heads=next(iter(s['records'].items()));return rec,heads[0]['revision']
    def exchange(self):
        self.act(self.b,'import',bundle=self.act(self.a,'export')['bundle'])
    def run_task(self,p,rec,rev,confirm=True):return self.act(p,'work_run',record=rec,revision=rev,confirm=confirm)
    def test_exchange_no_execution(self):
        rec,rev=self.create()
        with patch.object(w,'execute') as ex:
            self.exchange();ex.assert_not_called()
        self.assertEqual(self.act(self.b,'snapshot')['records'][rec][0]['status'],'planned')
    def test_assigned_and_consent(self):
        rec,rev=self.create();self.exchange()
        with patch.object(w,'execute') as ex:
            with self.assertRaises(ValueError):self.run_task(self.a,rec,rev)
            with self.assertRaises(ValueError):self.run_task(self.b,rec,rev,False)
            ex.assert_not_called()
    def test_run_and_return(self):
        rec,rev=self.create();self.exchange();s=self.run_task(self.b,rec,rev);r=s['records'][rec][0];self.assertEqual(r['status'],'done');self.assertIn('Words: 3',w.task(r['note'])['result']);s=self.act(self.a,'import',bundle=self.act(self.b,'export')['bundle']);self.assertEqual(s['records'][rec][0],r)
        with self.assertRaises(ValueError):self.run_task(self.b,rec,r['revision'])
    def test_sync_no_execution(self):
        rec,rev=self.create()
        for p in (self.a,self.b):self.act(p,'auto_enable',folder=str(self.box),confirm=True)
        with patch.object(w,'execute') as ex:sync.tick(self.a);sync.tick(self.b);ex.assert_not_called()
        self.assertEqual(self.act(self.b,'snapshot')['records'][rec][0]['status'],'planned')
    def test_invalid_create(self):
        for kw in ({'target':d.uid()},{'kind':'shell'},{'confirm':False},{'input':'x'*901},{'kind':'summary','model':'http://example.com'},{'kind':'summary','model':'qwen:cloud'}):
            with self.assertRaises(ValueError):self.create(**kw)
        self.assertEqual(self.act(self.a,'snapshot')['revision_count'],0)
    def test_conflict_during_run(self):
        rec,rev=self.create();self.exchange()
        def changed(x):
            self.act(self.b,'edit',record=rec,parents=[rev],kind='workflow',title='Changed',note='manual change',status='archived');return 'old result'
        with patch.object(w,'execute',side_effect=changed):
            with self.assertRaises(ValueError):self.run_task(self.b,rec,rev)
        self.assertEqual(self.act(self.b,'snapshot')['records'][rec][0]['note'],'manual change')
    def test_busy(self):
        rec,rev=self.create();self.exchange();w.RUN.acquire()
        try:
            with self.assertRaises(ValueError):self.run_task(self.b,rec,rev)
        finally:w.RUN.release()
    def test_ollama_fixed_endpoint_and_bounds(self):
        rec,rev=self.create(kind='summary',model='qwen2.5:3b');self.exchange()
        with patch.object(w,'api',side_effect=[{'models':[{'name':'qwen2.5:3b','size':100}]},{'done':True,'response':'summary'*100}]) as api:
            s=self.run_task(self.b,rec,rev)
        r=s['records'][rec][0];self.assertEqual(r['status'],'done');self.assertEqual(len(w.task(r['note'])['result']),450);self.assertEqual(api.call_args_list[0].args,('GET','/api/tags'));body=api.call_args_list[1].args[2];self.assertFalse(body['stream']);self.assertEqual(body['options']['num_predict'],96)
    def test_missing_or_remote_model_blocked(self):
        rec,rev=self.create(kind='summary',model='qwen2.5:3b');self.exchange()
        with patch.object(w,'api',return_value={'models':[{'name':'qwen2.5:3b','size':100,'remote_host':'example'}]}) as api:s=self.run_task(self.b,rec,rev)
        self.assertEqual(api.call_count,1);r=s['records'][rec][0];self.assertEqual(r['status'],'blocked');self.assertFalse(w.task(r['note'])['result'])
    def test_no_plaintext(self):
        rec,rev=self.create(input='PRIVATE TEXT unique 123');self.assertNotIn(b'PRIVATE TEXT',d.path(self.a).read_bytes());self.assertNotIn('PRIVATE TEXT',self.act(self.a,'export')['bundle'])
    def test_http_approval(self):
        class Dummy(BaseHTTPRequestHandler):
            def allowed(self):return self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}'
        s=ThreadingHTTPServer(('127.0.0.1',0),Dummy);s.root=self.b;s.token='csrf';s.research_lock=threading.Lock();v.configure(s,Dummy,v.Owner('test'));d.configure(s);thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start()
        def req(path,data,headers):
            c=http.client.HTTPConnection('127.0.0.1',s.server_port,timeout=4);c.request('POST',path,json.dumps(data),headers);r=c.getresponse();out=r.status,dict(r.getheaders()),r.read();c.close();return out
        try:
            rec,rev=self.create();self.exchange();payload={'action':'work_run','record':rec,'revision':rev,'confirm':True};h={'Origin':f'http://127.0.0.1:{s.server_port}','Content-Type':'application/json'}
            self.assertEqual(req('/api/devices',payload,h)[0],401);code,headers,_=req('/api/security/login',{'password':'test'},h);self.assertEqual(code,200);h['Cookie']=headers['Set-Cookie'].split(';')[0];self.assertEqual(req('/api/devices',payload,h)[0],403);h['X-Admin-Token']='csrf';self.assertEqual(req('/api/devices',payload,{**h,'Origin':'https://example.com'})[0],403);self.assertEqual(req('/api/devices',payload,h)[0],200)
        finally:s.shutdown();s.server_close();thread.join()
if __name__=='__main__':unittest.main()
