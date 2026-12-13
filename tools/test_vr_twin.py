import http.client,json,tempfile,threading,unittest
from pathlib import Path
from unittest.mock import patch
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import vr_security as sec,vr_twin as t,vr_devices as dev
from cryptography.fernet import Fernet
class TwinTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name).resolve();sec.unlock(self.root,'test-only-twin-password',create=True)
    def tearDown(self):sec.KEYS.pop(self.root,None);self.tmp.cleanup()
    def add(self,**kw):return t.action(self.root,{'action':'save','kind':'research','title':'Genome prediction','status':'active','note':'Private DNA evidence','next':'Train baseline','tags':['DNA','research'],**kw})['records'][0]
    def test_empty(self):self.assertEqual(t.action(self.root,{'action':'snapshot'})['records'],[])
    def test_encrypted_roundtrip(self):
        r=self.add();p=t.path(self.root);self.assertNotIn(b'Private DNA evidence',p.read_bytes());self.assertEqual(p.stat().st_mode&0o777,0o600);self.assertEqual(t.load(self.root)['records'][r['id']],r)
    def test_revision(self):
        r=self.add();self.add(id=r['id'],revision=r['revision'],note='updated');
        with self.assertRaises(ValueError):self.add(id=r['id'],revision=r['revision'])
    def test_delete_confirmation(self):
        r=self.add();d={'action':'delete','id':r['id'],'revision':r['revision']}
        with self.assertRaises(ValueError):t.action(self.root,d)
        self.assertEqual(t.action(self.root,{**d,'confirm':True})['records'],[])
    def test_graph(self):
        self.add();self.add(title='DNA model',tags=['dna','DNA']);g=t.snapshot(t.load(self.root))['graph'];self.assertEqual(len([n for n in g['nodes'] if n['id']=='tag:dna']),1);self.assertEqual(len(g['edges']),3)
    def test_recommendations(self):
        self.add(status='blocked');self.add(status='done');self.assertEqual(len(t.snapshot(t.load(self.root))['recommendations']),1)
    def test_retrieval(self):
        self.add();self.add(title='Hidden',status='archived');self.assertEqual(len(t.retrieve(t.load(self.root),'DNA')),1);self.assertEqual(t.retrieve(t.load(self.root),'unmatched'),[])
    def test_tamper(self):
        self.add();p=t.path(self.root);p.write_bytes(b'not valid')
        with self.assertRaises(ValueError):t.load(self.root)
    def test_locked(self):
        self.add();sec.KEYS.pop(self.root)
        with self.assertRaises(ValueError):t.load(self.root)
    def test_validation(self):
        with self.assertRaises(ValueError):self.add(note='x'*1501)
        with self.assertRaises(ValueError):self.add(kind='execute')
    def test_ask_approval_and_revision(self):
        r=self.add();q={'action':'ask','query':'DNA','model':'model:test','reviewed':[[r['id'],r['revision']]]}
        with patch.object(t,'answer_local',return_value='Answer') as a:
            with self.assertRaises(ValueError):t.action(self.root,q)
            a.assert_not_called();self.assertEqual(t.action(self.root,{**q,'confirm':True})['answer'],'Answer');self.add(id=r['id'],revision=r['revision'],note='DNA changed')
            with self.assertRaises(ValueError):t.action(self.root,{**q,'confirm':True})
            self.assertEqual(a.call_count,1)
    def test_model_local(self):
        r=self.add();import vr_workloads as w
        with patch.object(w,'api',side_effect=[{'models':[{'name':'model:test','size':100}]},{'done':True,'response':'Grounded answer'}]) as a:
            self.assertEqual(t.answer_local('DNA',[r],'model:test'),'Grounded answer');self.assertEqual(a.call_args_list[1].args[1],'/api/generate')
        with patch.object(w,'api',return_value={'models':[{'name':'model:test','size':100,'remote_host':'example'}]}):
            with self.assertRaises(ValueError):t.answer_local('DNA',[r],'model:test')
    def test_share(self):
        r=self.add();q={'action':'share','id':r['id'],'revision':r['revision'],'confirm':True}
        with self.assertRaises(ValueError):t.action(self.root,q)
        s=dev.load(self.root);s['key']=Fernet.generate_key().decode();s['peer']=dev.uid();dev.save(self.root,s);self.assertTrue(t.action(self.root,q)['ok']);h=dev.heads(dev.load(self.root)['revisions']);self.assertEqual(len(h),1);self.assertEqual(next(iter(h.values()))[0]['note'],'Private DNA evidence\nNext: Train baseline')
        self.add(kind='identity');r=next(r for r in t.load(self.root)['records'].values() if r['kind']=='identity');
        with self.assertRaises(ValueError):t.action(self.root,{**q,'id':r['id'],'revision':r['revision']})
    def test_http(self):
        class Base(BaseHTTPRequestHandler):
            def allowed(self):return self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}'
        server=ThreadingHTTPServer(('127.0.0.1',0),Base);server.root=self.root;server.token='test-token';server.research_lock=threading.Lock();sec.configure(server,Base,sec.Owner('test-only-twin-password'));dev.configure(server);t.configure(server);th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
        c=http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=4);origin=f'http://127.0.0.1:{server.server_port}'
        def req(method,path,body=None,headers={}):
            c.request(method,path,body=None if body is None else json.dumps(body),headers={'Origin':origin,'Content-Type':'application/json',**headers});r=c.getresponse();b=r.read();return r,b
        try:
            r,_=req('GET','/twin');self.assertEqual(r.status,303)
            r,_=req('GET','/devices');self.assertEqual(r.status,303)
            r,_=req('POST','/api/twin',{'action':'snapshot'});self.assertEqual(r.status,401)
            r,_=req('POST','/api/security/login',{'password':'test-only-twin-password'});self.assertEqual(r.status,200);cookie=r.getheader('Set-Cookie').split(';')[0]
            r,_=req('GET','/devices',headers={'Cookie':cookie});self.assertEqual(r.status,200)
            r,_=req('GET','/twin',headers={'Cookie':cookie});self.assertEqual(r.status,200);self.assertIn("connect-src 'self'",r.getheader('Content-Security-Policy'))
            r,_=req('POST','/api/twin',{'action':'snapshot'},{'Cookie':cookie});self.assertEqual(r.status,403)
            r,b=req('POST','/api/twin',{'action':'snapshot'},{'Cookie':cookie,'X-Admin-Token':'test-token'});self.assertEqual(r.status,200);self.assertEqual(json.loads(b)['records'],[])
        finally:c.close();server.shutdown();server.server_close();th.join()
if __name__=='__main__':unittest.main()
