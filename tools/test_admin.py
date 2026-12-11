"""Offline integration tests; operates on a temporary copy, never live portfolio files."""
import copy,json,shutil,tempfile,threading,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from admin_content import ROOT,load,save,revision,page,tracked
from serve_admin import make_server
class Admin(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        for f in tracked():
            target=self.root/f;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/f,target)
    def tearDown(self):self.tmp.cleanup()
    def test_edit_and_backup(self):
        data=load(self.root);old=revision(self.root);data['projects'][0]['status']='Updated for testing';data['projects'][0]['title']='DataPilot <Test>';data['projects'][0]['case']['overview']='A safe <script> string';data['skills'][0][1].append('Rust');data['research'][2]['summary']='Test research summary';data['profile']['tagline']='New test tagline'
        r=save(data,old,self.root);self.assertGreater(r['changed'],0);self.assertNotEqual(r['revision'],old);self.assertTrue((self.root/'.admin-backups'/r['backup']/'app.js').is_file())
        current=load(self.root);self.assertEqual(current['projects'][0]['title'],'DataPilot <Test>');self.assertEqual(current['skills'][0][1][-1],'Rust');self.assertEqual(current['research'][2]['summary'],'Test research summary');self.assertEqual(current['profile']['tagline'],'New test tagline')
        self.assertIn('&lt;script&gt;', (self.root/'projects/datapilot-ai.html').read_text());self.assertIn('Updated for testing',(self.root/'knowledge.js').read_text());self.assertIn('DataPilot &lt;Test&gt;',(self.root/'projects/index.html').read_text())
        with self.assertRaisesRegex(ValueError,'Files changed'):save(data,old,self.root)
    def test_invalid_url_and_noop(self):
        data=load(self.root);old=revision(self.root);self.assertEqual(save(data,old,self.root)['changed'],0);data['projects'][0]['url']='javascript:alert(1)'
        with self.assertRaises(ValueError):save(data,old,self.root)
        self.assertEqual(revision(self.root),old)
    def test_http_protection(self):
        s=make_server(0,self.root);t=threading.Thread(target=s.serve_forever,daemon=True);t.start();base=f'http://127.0.0.1:{s.server_port}'
        try:
            with urlopen(base+'/api/content') as response:d=json.load(response)
            body=json.dumps({'content':d['content'],'revision':d['revision']}).encode()
            for headers in ({'Origin':'https://example.org','X-Admin-Token':d['token']},{'Origin':base}):
                with self.assertRaises(HTTPError) as e:urlopen(Request(base+'/api/save',data=body,headers={'Content-Type':'application/json',**headers}))
                self.assertEqual(e.exception.code,403)
            with urlopen(Request(base+'/api/save',data=body,headers={'Content-Type':'application/json','Origin':base,'X-Admin-Token':d['token']})) as response:self.assertEqual(json.load(response)['changed'],0)
            with self.assertRaises(HTTPError) as e:urlopen(base+'/../app.js')
            self.assertEqual(e.exception.code,404)
        finally:s.shutdown();s.server_close();t.join()
if __name__=='__main__':unittest.main()
