import json, tempfile, unittest
from pathlib import Path
from intelligence import collect,discover,atomic,ROOT
class IntelligenceTest(unittest.TestCase):
 def setUp(self):
    self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);(self.root/'research').mkdir();(self.root/'knowledge.js').write_text('export const KNOWLEDGE = '+json.dumps([{'id':'P1','title':'Project one','text':'Not finished. Technologies: CNN, Python.','url':'https://github.com/VIKNESHRAJD/one'},{'id':'P2','title':'Project two','text':'Technologies: CNN, HMM.','url':'#work'},{'id':'L1','title':'Contact','text':'email secret marker','url':'#contact'}])+';');(self.root/'research/reproducible-agent-workflows.html').write_text('<h1>Agent workflows</h1>')
 def tearDown(self):self.tmp.cleanup()
 def test_graph(self):
    d=collect(self.root);self.assertEqual(len(d['briefs']),2);self.assertEqual(len([n for n in d['nodes'] if n['label']=='CNN']),1);self.assertEqual(len(d['edges']),5);self.assertNotIn('secret marker',json.dumps(d));self.assertEqual(d['github']['status'],'not available');self.assertIn('Not finished',d['briefs'][0]['text'])
 def test_github_scope(self):
    atomic(self.root/'github-data.json',{'schema':1,'owner':'VIKNESHRAJD','complete':False,'repos':[{'name':'one','html_url':'https://github.com/VIKNESHRAJD/one'},{'name':'private','private':True,'html_url':'https://github.com/VIKNESHRAJD/private'},{'name':'foreign','html_url':'https://github.com/else/foreign'}],'releases':[{'repo':'one','tag':'v1','published_at':'2026-01-01'},{'repo':'one','tag':'draft','draft':True,'published_at':'2026-02-01'},{'repo':'private','tag':'secret','published_at':'2026-01-01'}]});d=collect(self.root);self.assertEqual(d['github']['repositories_in_snapshot'],1);self.assertEqual(d['briefs'][0]['release']['tag'],'v1');self.assertNotIn('secret',json.dumps(d));self.assertEqual(d['github']['status'],'partial snapshot')
 def test_bad_snapshot(self):
    (self.root/'github-data.json').write_text('bad');self.assertEqual(collect(self.root)['github']['status'],'invalid snapshot; ignored')
 def test_discovery(self):
    def get(url):
        self.assertTrue(url.startswith('https://api.crossref.org/works?'));self.assertIn('from-pub-date',url);return {'message':{'items':[{'DOI':'10.1234/test','title':['Paper']},{'DOI':'10.1234/TEST','title':['duplicate']},{'DOI':'javascript:evil','title':['Invalid']}]}}
    d=discover('CNN HMM',get=get);self.assertEqual(len(d['items']),1);self.assertEqual(d['items'][0]['url'],'https://doi.org/10.1234/test')
 def test_actual_sources(self):
    d=collect(ROOT);ids={n['id'] for n in d['nodes']};self.assertEqual(len(ids),len(d['nodes']));self.assertTrue(all(e['source'] in ids and e['target'] in ids for e in d['edges']));self.assertTrue(all((ROOT/b['url']).is_file() for b in d['briefs']))
if __name__=='__main__':unittest.main()
