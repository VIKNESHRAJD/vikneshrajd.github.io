import unittest,json,tempfile,threading,urllib.request,urllib.error
from pathlib import Path
from unittest.mock import patch
from research_agent import discover,analyze,run_action
EX='We used a CNN to extract spatial features from images. The evaluation did not include external datasets.'
SOURCE={'title':'Test study','excerpt':EX,'kind':'Fixture'}
class Tests(unittest.TestCase):
    def test_discover(self):
        def fixture(url):
            self.assertIn('api.crossref.org/works?',url)
            return {'message':{'items':[{'DOI':'10.1234/test','title':['CNN image model'],'published':{'date-parts':[[2025,3,1]]},'abstract':'<jats:p>CNN image features</jats:p>'},{'DOI':'10.1234/test','title':['duplicate'],'published':{'date-parts':[[2025]]}},{'DOI':'10.1234/old','title':['old'],'published':{'date-parts':[[2020]]}}]}}
        r=discover('CNN image','2025-01-01',fixture);self.assertEqual(len(r),1);self.assertEqual(r[0]['abstract'],'CNN image features');self.assertGreater(r[0]['score'],0)
    def test_quote_validation(self):
        def infer(url,payload,timeout):
            self.assertEqual(url,'http://127.0.0.1:11434/api/chat');self.assertFalse(payload['stream']);return {'message':{'content':json.dumps({'findings':[{'source':'S1','quote':'We used a CNN to extract spatial features from images.','interpretation':'A CNN extracts features.'},{'source':'S1','quote':'Reported 99 percent accuracy','interpretation':'Invented.'},{'source':'S9','quote':EX,'interpretation':'Unknown source'}],'recommendations':['Try external validation.'],'unknowns':['Accuracy']})}}
        r=analyze('Explain method',[SOURCE],infer=infer);self.assertEqual(len(r['findings']),1);self.assertEqual(r['rejected_findings'],2);self.assertEqual(r['unknowns'],['Accuracy'])
    def test_invalid_sources(self):
        for sources in ([],[SOURCE]*5,[{'title':'x','excerpt':'too short'}]):
            with self.assertRaises(ValueError):analyze('Explain method',sources)
    def test_cloud_rejected(self):
        with self.assertRaises(ValueError):analyze('Explain method',[SOURCE],model='qwen:cloud')
    def test_empty_findings(self):
        r=analyze('Explain method',[SOURCE],infer=lambda *a,**k:{'message':{'content':'{"findings": [], "unknowns": ["Unknown"]}'}});self.assertEqual(r['findings'],[])
    def test_private_storage(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)
            with patch('research_agent.discover',return_value=[]):run_action(root,{'action':'discover','query':'CNN','since':'2025-01-01'})
            self.assertTrue((root/'.intelligence-private/agent-reading-list.json').is_file());self.assertFalse((root/'agent-reading-list.json').exists())
    def test_studio_route(self):
        import serve_admin
        with tempfile.TemporaryDirectory() as t:
            server=serve_admin.make_server(0,Path(t));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
            def post(token,origin):return urllib.request.urlopen(urllib.request.Request(base+'/api/research-agent',data=b'{"action":"discover"}',headers={'Content-Type':'application/json','X-Admin-Token':token,'Origin':origin}),timeout=4)
            try:
                self.assertIn(b'Research intelligence',urllib.request.urlopen(base+'/research-agent').read())
                with self.assertRaises(urllib.error.HTTPError) as e:post('bad',base)
                self.assertEqual(e.exception.code,403)
                with self.assertRaises(urllib.error.HTTPError) as e:post(server.token,'https://foreign.invalid')
                self.assertEqual(e.exception.code,403)
                with patch('serve_admin.run_action',return_value={'items':[]}):self.assertEqual(json.load(post(server.token,base)),{'items':[]})
            finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':unittest.main()
