import json, tempfile, unittest, threading, urllib.request, urllib.error
from pathlib import Path
from unittest.mock import patch
import cognitive as c
import command_center as cc
import research_engine as re
import workflow_agents as w

class CognitiveTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name)
        self.m=c.action(self.root,{'action':'memory-save','title':'Dataset evaluation','project':'DNA','tags':'leakage, validation','body':'Use gene-disjoint splitting to prevent leakage across training and test sets.'})['memory'][0]
        self.key='memory:'+self.m['id'];self.goal='Plan the next evaluation';self.requests=[]
    def preview(self):return c.preview(self.root,{'goal':self.goal,'keys':[self.key]})
    def fake(self,url,payload=None,timeout=0):
        self.requests.append((url,payload))
        if url.endswith('/tags'):return {'models':[{'name':c.MODEL,'digest':'test'}]}
        return {'message':{'content':json.dumps({'observations':[{'source':'S1','quote':'Use gene-disjoint splitting','interpretation':'A proposed split is recorded.'},{'source':'S9','quote':'Invented source evidence','interpretation':'fake'},{'source':'S1','quote':'Not found anywhere in the excerpt','interpretation':'fake'}],'steps':['Check group overlap','Record evaluation protocol'],'unknowns':['Actual dataset results not supplied']})}}
    def draft(self):return c.reason(self.root,{'goal':self.goal,'keys':[self.key],'digest':self.preview()['digest'],'consent':True},self.fake)
    def test_memory_crud(self):
        c.action(self.root,{'action':'memory-save','id':self.m['id'],'title':'Updated','body':'Updated body','project':'DNA','tags':'test'});self.assertEqual(c.state(self.root)['memory'][0]['title'],'Updated')
        with self.assertRaises(ValueError):c.action(self.root,{'action':'memory-delete','id':self.m['id']})
        self.assertEqual(c.action(self.root,{'action':'memory-delete','id':self.m['id'],'confirm':True})['memory'],[])
    def test_connected_search(self):
        cc.action(self.root,{'action':'note-save','title':'Leakage note','body':'Prevent leakage by grouping genes.'})
        cc.action(self.root,{'action':'task-add','title':'Leakage audit','project':'DNA'})
        p=re.action(self.root,{'action':'project-save','title':'DNA','objective':'Leakage prevention'})['selected']
        re.action(self.root,{'action':'record-save','project':p,'kind':'gap','status':'proposed','data':{'title':'Leakage gap','evidence':'Inspect groups'}})
        r=c.search(self.root,{'query':'leakage','kinds':['memory','note','mission','research']})['results'];self.assertEqual({x['kind'] for x in r},{'memory','note','mission','research'})
        self.assertEqual({x['kind'] for x in c.search(self.root,{'query':'leakage','kinds':['note']})['results']},{'note'})
    def test_document_hybrid(self):
        from semantic import db,pack
        with db(self.root) as conn,conn:
            conn.execute("INSERT INTO docs VALUES ('doc','Paper','PDF',1)");conn.execute("INSERT INTO chunks(doc,page,part,text,vector) VALUES ('doc',1,1,'An unrelated passage about evaluation.',?)",(pack([1.,0.]),))
        with self.assertRaises(ValueError):c.search(self.root,{'query':'meaning','mode':'hybrid','kinds':['document']})
        r=c.search(self.root,{'query':'meaning','mode':'hybrid','kinds':['document'],'consent':True},lambda *a:[{'id':1}]);self.assertEqual(r['results'][0]['key'],'document:1');self.assertIn('page or record 1',r['results'][0]['origin'])
    def test_preview_validation(self):
        for keys in ([],[self.key,self.key],['memory:missing'],['../../etc/passwd']):
            with self.subTest(keys=keys),self.assertRaises(ValueError):c.preview(self.root,{'goal':self.goal,'keys':keys})
    def test_stale_or_missing_consent(self):
        d=self.preview();p={'goal':self.goal,'keys':[self.key],'digest':d['digest']}
        with self.assertRaises(ValueError):c.reason(self.root,p,self.fake)
        c.action(self.root,{'action':'memory-save','id':self.m['id'],'title':'New','body':'New source'})
        with self.assertRaisesRegex(ValueError,'changed'):c.reason(self.root,{**p,'consent':True},self.fake)
        self.assertEqual(self.requests,[])
    def test_reason_grounding(self):
        r=self.draft();self.assertEqual(len(r['observations']),1);self.assertEqual(r['rejected'],2);self.assertEqual(len(r['steps']),2);self.assertEqual(c.get_plan(self.root,r['id'])['sources'],r['sources']);self.assertTrue(all(url.startswith('http://127.0.0.1:11434/') for url,_ in self.requests))
        self.assertEqual(w.action(self.root,{'action':'state'})['runs'],[])
    def test_cloud_model_rejected(self):
        with self.assertRaisesRegex(ValueError,'unavailable'):c.reason(self.root,{'goal':self.goal,'keys':[self.key],'digest':self.preview()['digest'],'consent':True},lambda *a,**kw:{'models':[{'name':c.MODEL,'digest':'test','remote_host':'example.com'}]})
    def test_queue_approval(self):
        r=self.draft();p={'id':r['id'],'steps':['graph','validate']}
        with self.assertRaises(ValueError):c.queue(self.root,p)
        with self.assertRaises(ValueError):c.queue(self.root,{**p,'steps':['shell'],'confirm':True})
        result=c.queue(self.root,{**p,'confirm':True});self.assertEqual(result['status'],'awaiting');self.assertIsNone(w.execute_next(self.root,runner=lambda *a:self.fail('Unapproved execution')))
        with self.assertRaises(ValueError):c.queue(self.root,{**p,'confirm':True})
        w.action(self.root,{'action':'approve','id':result['run']});seen=[];w.execute_next(self.root,runner=lambda root,key:(seen.append(key) or {'status':'passed','detail':'test'}));self.assertEqual(seen,['graph','validate'])
    def test_delete_draft(self):
        r=self.draft();c.action(self.root,{'action':'memory-delete','id':self.m['id'],'confirm':True});self.assertEqual(c.get_plan(self.root,r['id'])['sources'],r['sources']);c.action(self.root,{'action':'plan-delete','id':r['id'],'confirm':True});self.assertEqual(c.state(self.root)['plans'],[])
    def test_http_access(self):
        from serve_admin import make_server
        s=make_server(0,self.root);th=threading.Thread(target=s.serve_forever,daemon=True);th.start();self.addCleanup(s.server_close);self.addCleanup(s.shutdown);base=f'http://127.0.0.1:{s.server_port}'
        with urllib.request.urlopen(base+'/cognitive') as r:self.assertIn(b'Cognitive Architecture',r.read())
        req=urllib.request.Request(base+'/api/cognitive',data=b'{"action":"state"}',headers={'Content-Type':'application/json','Origin':base})
        with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(req)
        self.assertEqual(e.exception.code,403);req.add_header('X-Admin-Token',s.token)
        with urllib.request.urlopen(req) as r:self.assertEqual(len(json.load(r)['memory']),1)
if __name__=='__main__':unittest.main()
