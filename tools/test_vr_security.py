import json, sqlite3, tempfile, threading, unittest, sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from http.client import HTTPConnection
from unittest.mock import patch
import vr_security as v

class VaultTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name).resolve();v.unlock(self.root,'test-owner-password-617',create=True)
    def tearDown(self):v.KEYS.pop(self.root,None);self.tmp.cleanup()
    def test_notes(self):
        note=v.encrypt_note(self.root,'id','private note');self.assertNotIn('private note',note);self.assertEqual(v.decrypt_note(self.root,'id',note),'private note')
        with self.assertRaises(ValueError):v.decrypt_note(self.root,'wrong-id',note)
        with self.assertRaises(ValueError):v.decrypt_note(self.root,'id',note[:-8]+'tampered')
    def test_password(self):
        with self.assertRaises(ValueError):v.unlock(self.root,'wrong password')
        v.unlock(self.root,'test-owner-password-617')
    def test_locked(self):
        v.KEYS.pop(self.root,None)
        with self.assertRaises(ValueError):v.encrypt_note(self.root,'id','private')
    def test_migrate_backup_restore(self):
        p=v.private(self.root)/'visitor-dashboard.sqlite3'
        with sqlite3.connect(p) as c:
            c.execute('CREATE TABLE conversation(id TEXT PRIMARY KEY,state TEXT,note TEXT,updated TEXT)');c.execute("INSERT INTO conversation VALUES('id','new','legacy secret','today')")
        self.assertEqual(v.migrate_notes(self.root),1);self.assertEqual(v.migrate_notes(self.root),0)
        with sqlite3.connect(p) as c:
            note=c.execute('SELECT note FROM conversation').fetchone()[0];self.assertEqual(v.decrypt_note(self.root,'id',note),'legacy secret')
        self.assertNotIn(b'legacy secret',p.read_bytes()); b=v.backup(self.root);self.assertNotIn(b'SQLite format',b.read_bytes());dest=self.root/'restore.sqlite3';v.recover(self.root,b,dest)
        with sqlite3.connect(dest) as c:self.assertEqual(v.decrypt_note(self.root,'id',c.execute('SELECT note FROM conversation').fetchone()[0]),'legacy secret')
        with self.assertRaises(FileExistsError):v.recover(self.root,b,dest)
    def test_permissions(self):self.assertEqual((v.private(self.root)/'owner-vault.json').stat().st_mode&0o777,0o600)

class SessionTests(unittest.TestCase):
    def test_login_expiration(self):
        clock=[0];o=v.Owner('test',lambda:clock[0]);status,t=o.login('test');self.assertEqual(status,200);self.assertTrue(o.valid(t));clock[0]=1800;self.assertFalse(o.valid(t))
    def test_rate_limit(self):
        clock=[0];o=v.Owner('test',lambda:clock[0]);self.assertEqual([o.login('bad')[0] for _ in range(5)],[401]*5);self.assertEqual(o.login('test')[0],429);clock[0]=61;self.assertEqual(o.login('test')[0],200)
    def test_logout_and_rotation(self):
        o=v.Owner('test');_,a=o.login('test');_,b=o.login('test');self.assertFalse(o.valid(a));self.assertTrue(o.valid(b));o.logout(b);self.assertFalse(o.valid(b))

class Dummy(BaseHTTPRequestHandler):
    def allowed(self):return self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}'
    def do_GET(self):self.send_response(200);self.end_headers();self.wfile.write(b'private')
    def do_POST(self):self.do_GET()

class GateTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.s=ThreadingHTTPServer(('127.0.0.1',0),Dummy);self.s.root=Path(self.tmp.name);self.s.token='csrf';self.owner=v.Owner('test');v.configure(self.s,Dummy,self.owner);self.t=threading.Thread(target=self.s.serve_forever,daemon=True);self.t.start();self.origin=f'http://127.0.0.1:{self.s.server_port}'
    def tearDown(self):self.s.shutdown();self.s.server_close();self.t.join();self.tmp.cleanup()
    def req(self,method,path,cookie='',origin=None,body=None,extra=None):
        h={'Cookie':cookie};h.update(extra or {})
        if origin is not None:h['Origin']=origin
        if body is not None:h['Content-Type']='application/json'
        c=HTTPConnection('127.0.0.1',self.s.server_port,timeout=3);c.request(method,path,body=body,headers=h);r=c.getresponse();out=(r.status,dict(r.getheaders()),r.read());c.close();return out
    def login(self):
        status,h,_=self.req('POST','/api/security/login',origin=self.origin,body='{"password":"test"}');self.assertEqual(status,200);self.assertIn('HttpOnly',h['Set-Cookie']);self.assertIn('SameSite=Strict',h['Set-Cookie']);return h['Set-Cookie'].split(';')[0]
    def test_gate(self):
        self.assertEqual(self.req('GET','/api/content')[0],401);self.assertEqual(self.req('GET','/command')[0],303);self.assertEqual(self.req('POST','/api/visitors',origin=self.origin,body='{}')[0],401);cookie=self.login();self.assertEqual(self.req('GET','/command',cookie)[0],200)
    def test_csrf(self):
        cookie=self.login();self.assertEqual(self.req('POST','/api/security/logout',cookie,origin='https://example.com',body='{}')[0],403);self.assertEqual(self.req('POST','/api/security/logout',cookie,origin=self.origin,body='{}')[0],403);self.assertEqual(self.req('POST','/api/security/logout',cookie,origin=self.origin,body='{}',extra={'X-Admin-Token':'csrf'})[0],200);self.assertEqual(self.req('GET','/api/content',cookie)[0],401)
    def test_host_and_csp(self):
        self.assertEqual(self.req('GET','/login',extra={'Host':'evil.example'})[0],403);status,h,_=self.req('GET','/login');self.assertEqual(status,200);self.assertIn("frame-ancestors 'none'",h['Content-Security-Policy']);self.assertEqual(h['Cache-Control'],'no-store')
if __name__=='__main__':unittest.main()
