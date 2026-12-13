import tempfile, unittest, time
from pathlib import Path
from unittest.mock import patch
import vr_security as sec,vr_twin as t,vr_neural_memory as n

class NeuralTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name).resolve();sec.unlock(self.root,'test-only-neural-password',create=True)
        self.add('Genomic variant','DNA mutations and pathogenicity');self.add('Weather forecast','Rain and cloud cover')
    def tearDown(self):sec.KEYS.pop(self.root,None);self.tmp.cleanup()
    def add(self,title,note,**kw):
        d=dict(action='save',kind='research',title=title,note=note,status='active',tags=[],next='');d.update(kw);return t.action(self.root,d)
    def call(self,op,**kw):return t.action(self.root,dict(action=op,**kw))
    def fake_api(self,method,path,body=None,timeout=5):
        if path=='/api/tags':return {'models':[{'name':'embed:latest','size':123,'digest':'a'*64}]}
        self.assertEqual(path,'/api/embed');self.assertFalse(body['truncate']);self.assertEqual(body['keep_alive'],0)
        return {'embeddings':[[0.,1.] if 'Weather' in x else [1.,0.] for x in body['input']]}
    def build(self):
        with patch.object(n.w,'api',side_effect=self.fake_api):return self.call('neural_index',model='embed:latest',confirm=True)
    def search(self,query='hereditary disease',mode='hybrid'):
        with patch.object(n.w,'api',side_effect=self.fake_api):return self.call('neural_search',query=query,mode=mode,confirm=True)
    def ask_args(self,r):return dict(query='hereditary disease',reviewed=[[x['id'],x['revision']] for x in r['sources']],receipt=r['receipt'],expires=r['expires'],model='local:test',confirm=True)
    def test_consent(self):
        with patch.object(n.w,'api') as a:
            for op in ('neural_index','neural_search','neural_clear','neural_ask'):
                with self.assertRaises(ValueError):self.call(op)
            a.assert_not_called()
    def test_keyword_unchanged(self):self.assertEqual(self.call('search',query='DNA')['sources'][0]['title'],'Genomic variant')
    def test_encrypt(self):
        self.assertEqual(self.build()['indexed'],2);raw=t.path(self.root).read_bytes();self.assertNotIn(b'embed:latest',raw);self.assertNotIn(b'DNA mutations',raw);self.assertEqual(t.path(self.root).stat().st_mode&0o777,0o600)
    def test_semantic(self):
        self.build();self.assertEqual(self.search(mode='semantic')['sources'][0]['title'],'Genomic variant');self.assertEqual(self.search()['sources'][0]['title'],'Genomic variant')
    def test_hybrid_partial(self):
        self.build();self.add('Unique project','unindexed keyword');self.assertIn('Unique project',[r['title'] for r in self.search('unindexed keyword')['sources']])
    def test_batch_archive(self):
        self.add('Third','new');self.add('Fourth','new');self.add('Archive','secret',status='archived');self.assertEqual(self.build()['indexed'],3);self.assertEqual(self.build()['indexed'],4);self.assertEqual(self.call('neural_status')['eligible'],4)
    def test_invalidation(self):
        self.build();r=next(iter(t.load(self.root)['records'].values()));self.add(r['title'],'changed',id=r['id'],revision=r['revision']);self.assertEqual(self.call('neural_status')['indexed'],1);self.assertNotIn(r['id'],t.load(self.root)['neural']['vectors'])
        r=next(x for x in t.load(self.root)['records'].values() if x['title']=='Weather forecast');self.call('delete',id=r['id'],revision=r['revision'],confirm=True);self.assertEqual(self.call('neural_status')['indexed'],0)
    def test_clear(self):
        self.build();self.call('neural_clear',confirm=True);self.assertEqual(len(t.load(self.root)['records']),2);self.assertNotIn('neural',t.load(self.root))
    def test_model_change(self):
        self.build()
        with patch.object(n,'model_identity',return_value='b'*64),patch.object(n,'embed') as e:
            with self.assertRaises(ValueError):self.call('neural_index',model='embed:latest',confirm=True)
            e.assert_not_called()
    def test_remote_model(self):
        with patch.object(n.w,'api',return_value={'models':[{'name':'embed:latest','size':123,'digest':'a'*64,'remote_host':'remote'}]}):
            with self.assertRaises(ValueError):self.call('neural_index',model='embed:latest',confirm=True)
    def test_bad_vectors(self):
        for v in ([0,0],[float('nan')],[float('inf')],[],[True],[1]*2049):
            with self.assertRaises(ValueError):n.vector(v)
    def test_approved_answer(self):
        self.build();r=self.search()
        with patch.object(t,'answer_local',return_value='answer') as a:
            self.assertEqual(self.call('neural_ask',**self.ask_args(r))['answer'],'answer');self.assertEqual(a.call_count,1)
            for changes in ({'query':'changed'},{'receipt':'a'*64},{'expires':int(time.time())-1},{'reviewed':list(reversed(self.ask_args(r)['reviewed']))}):
                with self.assertRaises(ValueError):self.call('neural_ask',**{**self.ask_args(r),**changes})
            self.assertEqual(a.call_count,1)
    def test_stale_approval(self):
        self.build();r=self.search();x=r['sources'][0];self.add(x['title'],'updated',id=x['id'],revision=x['revision']);
        with patch.object(t,'answer_local') as a:
            with self.assertRaises(ValueError):self.call('neural_ask',**self.ask_args(r))
            a.assert_not_called()
    def test_locked(self):
        self.build();sec.KEYS.pop(self.root)
        with self.assertRaises(ValueError):self.call('neural_status')
    def test_http_permissions(self):
        import http.client,json,threading
        from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
        class Base(BaseHTTPRequestHandler):
            def allowed(self):return self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}'
        server=ThreadingHTTPServer(('127.0.0.1',0),Base);server.root=self.root;server.token='test-token';server.research_lock=threading.Lock()
        sec.configure(server,Base,sec.Owner('test-only-neural-password'));t.configure(server)
        th=threading.Thread(target=server.serve_forever,daemon=True);th.start();c=http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=5);origin=f'http://127.0.0.1:{server.server_port}'
        def req(path,d,headers={}):
            c.request('POST',path,body=json.dumps(d),headers={'Origin':origin,'Content-Type':'application/json',**headers});r=c.getresponse();b=r.read();return r,b
        try:
            d={'action':'neural_status'};r,_=req('/api/twin',d);self.assertEqual(r.status,401)
            r,_=req('/api/security/login',{'password':'test-only-neural-password'});self.assertEqual(r.status,200);cookie=r.getheader('Set-Cookie').split(';')[0]
            r,_=req('/api/twin',d,{'Cookie':cookie});self.assertEqual(r.status,403)
            h={'Cookie':cookie,'X-Admin-Token':'test-token'};r,b=req('/api/twin',d,h);self.assertEqual(r.status,200);self.assertEqual(json.loads(b)['eligible'],2)
            r,_=req('/api/twin',d,{**h,'Origin':'https://example.com'});self.assertEqual(r.status,403)
            with patch.object(n.w,'api',side_effect=self.fake_api):
                r,b=req('/api/twin',{'action':'neural_index','model':'embed:latest','confirm':True},h);self.assertEqual(r.status,200);self.assertEqual(json.loads(b)['indexed'],2)
                r,b=req('/api/twin',{'action':'neural_search','query':'hereditary disease','mode':'hybrid','confirm':True},h);self.assertEqual(r.status,200);self.assertEqual(json.loads(b)['sources'][0]['title'],'Genomic variant')
        finally:c.close();server.shutdown();server.server_close();th.join()
if __name__=='__main__':unittest.main()
