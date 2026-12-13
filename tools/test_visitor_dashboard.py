import unittest,tempfile,sqlite3,json,sys
from pathlib import Path
from unittest.mock import patch
import visitor_dashboard as v
import vr_security
class TestDashboard(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.cloud=sqlite3.connect(':memory:');self.cloud.row_factory=sqlite3.Row
  self.cloud.executescript("CREATE TABLE page_stats(day TEXT,page TEXT,device TEXT,views INT,sessions INT);CREATE TABLE contacts(id TEXT,created_at TEXT,name TEXT,email TEXT,phone TEXT,topic TEXT,message TEXT,other_purpose TEXT DEFAULT '',rating INTEGER,feedback TEXT DEFAULT '');CREATE TABLE notification_jobs(contact_id TEXT,kind TEXT,state TEXT);")
  vr_security.unlock(self.root,'test-only-password-617',create=True)
  self.ident='12345678-1234-4abc-8abc-123456789abc'
  self.cloud.execute("INSERT INTO page_stats VALUES(date('now'),'/index.html','Desktop',5,3)")
  self.cloud.execute("INSERT INTO contacts(id,created_at,name,email,phone,topic,message) VALUES(?,datetime('now'),'Example','example@example.com','','Other','Hello')",(self.ident,))
  self.mock=patch.object(v,'query',side_effect=lambda root,sql:[dict(r) for statement in sql.split(';') if statement.strip() for r in self.cloud.execute(statement)]);self.mock.start()
 def tearDown(self):self.mock.stop();self.cloud.close();self.tmp.cleanup()
 def test_summary(self):
  d=v.action(self.root,{'action':'snapshot'});self.assertEqual(d['summary'],{'views':5,'sessions':3,'today':5,'contacts':1});self.assertEqual(d['daily'][0]['views'],5);self.assertEqual(d['devices'][0]['device'],'Desktop');self.assertEqual(d['pages'][0]['page'],'/index.html');self.assertFalse(d['inbox'][0]['read'])
 def test_feedback_fields(self):
  self.cloud.execute("UPDATE contacts SET other_purpose='Event',rating=4,feedback='Useful'")
  m=v.snapshot(self.root)['inbox'][0];self.assertEqual((m['other_purpose'],m['rating'],m['feedback']),('Event',4,'Useful'))
 def test_notification_analytics(self):
  self.cloud.execute("UPDATE contacts SET rating=5,feedback='Useful'")
  self.cloud.execute("INSERT INTO notification_jobs VALUES(?, 'owner', 'accepted')",(self.ident,))
  d=v.snapshot(self.root);self.assertEqual(d['feedback']['average'],5);self.assertEqual(d['feedback']['feedback_count'],1);self.assertEqual(d['notifications'][0]['total'],1);self.assertEqual(d['inbox'][0]['delivery']['owner'],'accepted')
 def test_conversation(self):
  v.action(self.root,{'action':'conversation','id':self.ident,'state':'replied','note':'Sent a reply'})
  m=v.snapshot(self.root)['inbox'][0];self.assertEqual((m['state'],m['note']),('replied','Sent a reply'))
  with self.assertRaises(ValueError):v.action(self.root,{'action':'conversation','id':self.ident,'state':'bad','note':''})
  with self.assertRaises(ValueError):v.action(self.root,{'action':'conversation','id':self.ident,'state':'new','note':'x'*1001})
 def test_mark_read(self):
  v.action(self.root,{'action':'read','id':self.ident});self.assertTrue(v.snapshot(self.root)['inbox'][0]['read'])
 def test_delete_confirmation(self):
  with self.assertRaises(ValueError):v.action(self.root,{'action':'delete','id':self.ident})
  self.assertEqual(v.snapshot(self.root)['summary']['contacts'],1)
  v.action(self.root,{'action':'delete','id':self.ident,'confirm':True});self.assertEqual(v.snapshot(self.root)['inbox'],[])
 def test_injection(self):
  with self.assertRaises(ValueError):v.action(self.root,{'action':'delete','id':"' OR 1=1",'confirm':True})
  with self.assertRaises(ValueError):v.action(self.root,{'action':'sql','query':'SELECT * FROM contacts'})
 def test_empty(self):
  self.cloud.execute('DELETE FROM page_stats');self.cloud.execute('DELETE FROM contacts');d=v.snapshot(self.root);self.assertEqual(d['summary']['views'],0);self.assertEqual(d['inbox'],[])
 def test_limit(self):
  self.cloud.executemany("INSERT INTO contacts(id,created_at,name,email,phone,topic,message) VALUES(?,datetime('now'),'Test','a@b.co','','Other','Hi')",[(str(i),) for i in range(120)]);d=v.snapshot(self.root);self.assertEqual(len(d['inbox']),100);self.assertEqual(d['summary']['contacts'],121)
 def test_cli_missing(self):
  self.mock.stop()
  with self.assertRaisesRegex(ValueError,'Install Wrangler'):v.query(self.root,v.SNAPSHOT)
 def test_cli_response(self):
  self.mock.stop();p=self.root/'visitor-backend/node_modules/.bin';p.mkdir(parents=True);(p/'wrangler').touch();(p.parent.parent/'wrangler.jsonc').touch()
  with patch.object(v.subprocess,'run',return_value=type('P',(),{'returncode':0,'stdout':'[{"success":true,"results":[{"x":1}]}]'})()) as m:
   self.assertEqual(v.query(self.root,v.SNAPSHOT),[{'x':1}]);args=m.call_args.args[0];self.assertIn('--remote',args);self.assertIn('--json',args)
if __name__=='__main__':unittest.main()
