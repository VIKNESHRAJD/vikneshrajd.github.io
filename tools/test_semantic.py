import json,tempfile,threading,unittest,urllib.request,urllib.error
from pathlib import Path
from unittest.mock import patch
from semantic import *
class Fake:
    def digest(self,model):return 'fixture-digest'
    def embed(self,texts):
        return [normalize([1,0,0] if any(w in t.lower() for w in ('cnn','image','vision','spatial')) else [0,1,0]) for t in texts]
A='The CNN extracts spatial features from images. The evaluation includes an independent test set.'
B='The recurrent model estimates temporal behavior across sequential observations and events.'
class Tests(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.m=Fake()
    def tearDown(self):self.tmp.cleanup()
    def seed(self):
        index_document(self.root,'a','Vision study','PDF',2,[(2,1,A)],self.m)
        index_document(self.root,'b','Temporal study','PDF',1,[(1,1,B)],self.m)
    def test_chunking(self):
        result=list(chunks(' '.join('sentence%d'%i for i in range(500))));self.assertGreater(len(result),2);self.assertTrue(all(40<=len(x)<=900 for x in result));self.assertTrue(set(result[0].split())&set(result[1].split()))
    def test_hybrid(self):
        self.seed();r=search(self.root,'CNN spatial image','hybrid',self.m);self.assertEqual(r[0]['excerpt'],A);self.assertEqual(r[0]['page'],2);self.assertIsNotNone(r[0]['bm25']);self.assertIsNotNone(r[0]['cosine'])
    def test_semantic_paraphrase(self):
        self.seed();r=search(self.root,'vision','semantic',self.m);self.assertEqual(r[0]['title'],'Vision study');self.assertIsNone(r[0]['bm25'])
    def test_keyword_no_model(self):
        self.seed();r=search(self.root,'recurrent temporal','keyword',object());self.assertEqual(r[0]['excerpt'],B);self.assertEqual(search(self.root,'unmatchedword','keyword',object()),[])
    def test_duplicate_and_delete(self):
        self.seed();self.assertEqual(index_document(self.root,'a','Vision study','PDF',2,[(2,1,A)],self.m)['status'],'already indexed');self.assertEqual(library(self.root)['chunks'],2);old=search(self.root,'CNN','keyword')[0]['id'];remove(self.root,'a');self.assertEqual(library(self.root)['chunks'],1);index_document(self.root,'c','New vision','PDF',1,[(1,1,A)],self.m);self.assertNotEqual(old,search(self.root,'CNN','keyword')[0]['id'])
    def test_model_version(self):
        self.seed();m=Fake();m.digest=lambda _: 'different';
        with self.assertRaisesRegex(ValueError,'changed'):search(self.root,'CNN','hybrid',m)
        self.assertEqual(library(self.root)['chunks'],2)
    def test_failed_embedding_atomic(self):
        m=Fake();m.embed=lambda t:[]
        with self.assertRaises(ValueError):index_document(self.root,'a','Vision','PDF',1,[(1,1,A)],m)
        self.assertEqual(library(self.root)['chunks'],0)
    def test_pdf_page_and_duplicate(self):
        from pypdf import PdfWriter
        from pypdf.generic import DictionaryObject,NameObject,DecodedStreamObject
        w=PdfWriter();w.add_blank_page(width=600,height=800);page=w.add_blank_page(width=600,height=800)
        font=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')});page[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):font})});s=DecodedStreamObject();s.set_data(('BT /F1 12 Tf 30 700 Td ('+A+') Tj ET').encode());page[NameObject('/Contents')]=w._add_object(s)
        path=self.root/'fixture.pdf';w.write(path);r=import_pdf(self.root,path,self.m);self.assertEqual(r['pages_without_indexable_text'],[1]);self.assertEqual(search(self.root,'CNN','keyword')[0]['page'],2);self.assertEqual(import_pdf(self.root,path,self.m)['status'],'already indexed')
    def test_analysis_uses_database_only(self):
        self.seed();i=search(self.root,'CNN','keyword')[0]['id']
        with patch('semantic.LocalModels',return_value=self.m),patch('semantic.analyze',return_value={'findings':[]}) as fn:
            action(self.root,{'action':'analyze','ids':[i],'query':'Explain CNN','excerpt':'forged'});self.assertEqual(fn.call_args.args[1][0]['excerpt'],A)
        remove(self.root,'a');
        with self.assertRaisesRegex(ValueError,'no longer exists'):action(self.root,{'action':'analyze','ids':[i],'query':'Explain CNN'})
    def test_route(self):
        import serve_admin
        server=serve_admin.make_server(0,self.root);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
        def post(token,origin):return urllib.request.urlopen(urllib.request.Request(base+'/api/semantic',data=b'{"action":"library"}',headers={'Content-Type':'application/json','X-Admin-Token':token,'Origin':origin}),timeout=4)
        try:
            self.assertIn(b'Semantic intelligence',urllib.request.urlopen(base+'/semantic').read());
            for token,origin in [('bad',base),(server.token,'https://foreign.invalid')]:
                with self.assertRaises(urllib.error.HTTPError) as e:post(token,origin)
                self.assertEqual(e.exception.code,403)
            self.assertEqual(json.load(post(server.token,base))['chunks'],0)
            with self.assertRaises(urllib.error.HTTPError):urllib.request.urlopen(base+'/.intelligence-private/semantic.sqlite3')
        finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':unittest.main()
