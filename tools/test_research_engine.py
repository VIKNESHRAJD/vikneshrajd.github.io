import json,tempfile,threading,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from research_engine import action,SCHEMA,STATUS
from serve_admin import make_server
class ResearchEngine(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.pid=self.do('project-save',title='DNA')['selected']
    def tearDown(self):self.tmp.cleanup()
    def do(self,op,**kw):return action(self.root,{'action':op,**kw})
    def add(self,kind,status=None,**data):return self.do('record-save',project=self.pid,kind=kind,status=status or STATUS[kind][0],data=data)
    def experiment(self,title='Trial',**kw):
        return self.add('experiment','completed',**({'title':title,'model':'CNN','dataset':'Dataset v1','protocol':'split A seed 7','metric':'F1','unit':'proportion','direction':'higher','value':'0.8','evidence':'run log A'}|kw))
    def test_project_isolation(self):
        self.add('paper',title='Paper A');p2=self.do('project-save',title='Audio')['selected'];self.assertFalse(self.do('state',project=p2)['records']);self.assertEqual(len(self.do('state',project=self.pid)['records']),1)
    def test_all_record_types(self):
        for k in SCHEMA:self.add(k,title=k)
        self.assertEqual(len(self.do('state',project=self.pid)['records']),6)
    def test_edit_delete(self):
        r=self.add('gap',title='Gap A')['records'][0];d=self.do('record-save',project=self.pid,id=r['id'],kind='gap',status='investigating',data={'title':'Updated','evidence':'Paper p. 4'});self.assertEqual(d['records'][0]['data']['title'],'Updated');self.assertFalse(self.do('record-delete',project=self.pid,id=r['id'])['records'])
    def test_project_delete_requires_confirmation(self):
        self.add('paper',title='A');self.assertRaises(ValueError,self.do,'project-delete',project=self.pid);self.assertFalse(self.do('project-delete',project=self.pid,confirm=True)['projects'])
    def test_doi_deduplication(self):
        self.add('paper',title='A',doi='10.1234/Abc');self.assertRaises(ValueError,self.add,'paper',title='B',doi='10.1234/abc')
    def test_import_selection(self):
        p=self.root/'.intelligence-private'/'agent-reading-list.json';p.write_text(json.dumps({'items':[{'title':'Candidate','doi':'10.1234/a','date':[2025],'venue':'Journal','abstract':'unverified abstract'},{'title':'Other','doi':'10.1234/b'}]}));self.assertEqual(len(self.do('candidates')['items']),2);d=self.do('import-candidates',project=self.pid,dois=['10.1234/a']);self.assertEqual(d['records'][0]['status'],'candidate');self.assertEqual(d['records'][0]['data']['findings'],'');self.assertEqual(len(self.do('import-candidates',project=self.pid,dois=['10.1234/A'])['records']),1);self.assertRaises(ValueError,self.do,'import-candidates',project=self.pid,dois=['10.1234/z'])
    def test_metric_groups_and_sort(self):
        self.experiment('A',value='0.7');self.experiment('B',value='0.9');self.experiment('C',protocol='split B');self.experiment('D',unit='%');self.experiment('E',direction='lower');g=self.do('state',project=self.pid)['comparisons'];self.assertEqual(len(g),4);both=next(x for x in g if len(x['runs'])==2);self.assertEqual([r['value'] for r in both['runs']],[.9,.7])
    def test_lower_and_negative_metrics(self):
        self.experiment('A',direction='lower',value='-2');self.experiment('B',direction='lower',value='0');self.assertEqual([r['value'] for r in self.do('state',project=self.pid)['comparisons'][0]['runs']],[-2,0])
    def test_invalid_completed_and_values(self):
        self.assertRaises(ValueError,self.add,'experiment','completed',title='No evidence');self.assertRaises(ValueError,self.experiment,value='NaN');self.assertRaises(ValueError,self.experiment,value='Infinity');self.assertRaises(ValueError,self.add,'model',title='A',arbitrary='x')
    def test_report_and_permissions(self):
        self.add('hypothesis',title='Hypothesis 1',prediction='A testable statement');r=self.do('report',project=self.pid)['report'];self.assertIn('Hypothesis 1',r);self.assertIn('human verification',r);self.assertEqual((self.root/'.intelligence-private/research-engine.sqlite3').stat().st_mode&0o777,0o600)
    def test_private_http(self):
        s=make_server(0,self.root);t=threading.Thread(target=s.serve_forever,daemon=True);t.start();base=f'http://127.0.0.1:{s.server_port}'
        try:
            with urlopen(base+'/research-engine') as r:self.assertIn(b'Project registry',r.read())
            def req(h):return urlopen(Request(base+'/api/research-engine',data=b'{"action":"state"}',headers={'Content-Type':'application/json',**h}))
            for h in ({'Origin':base},{'Origin':'https://evil.invalid','X-Admin-Token':s.token}):
                with self.assertRaises(HTTPError) as e:req(h)
                self.assertEqual(e.exception.code,403)
            with req({'Origin':base,'X-Admin-Token':s.token}) as r:self.assertEqual(json.load(r)['projects'][0]['title'],'DNA')
            with self.assertRaises(HTTPError) as e:urlopen(base+'/.intelligence-private/research-engine.sqlite3')
            self.assertEqual(e.exception.code,404)
        finally:s.shutdown();s.server_close();t.join()
if __name__=='__main__':unittest.main()
