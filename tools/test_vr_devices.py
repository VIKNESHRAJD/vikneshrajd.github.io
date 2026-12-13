import json, tempfile, threading, unittest, http.client
from pathlib import Path
from unittest.mock import patch
import vr_devices as d
import vr_security as v

class Devices(unittest.TestCase):
    def setUp(self):
        self.t=tempfile.TemporaryDirectory();self.a=Path(self.t.name).resolve()/'a';self.b=Path(self.t.name).resolve()/'b'
        for p in (self.a,self.b):p.mkdir();v.unlock(p,'test-only-password-620',create=True)
        self.aid=self.act(self.a,'snapshot')['device'];self.bid=self.act(self.b,'snapshot')['device']
    def tearDown(self):
        for p in (self.a,self.b):v.KEYS.pop(p,None)
        self.t.cleanup()
    def act(self,p,op,**kw):return d.action(p,{'action':op,**kw})
    def pair(self):
        k=self.act(self.a,'create_key')['pairing_key'];self.act(self.b,'join_key',key=k);self.act(self.a,'peer',peer=self.bid);self.act(self.b,'peer',peer=self.aid);return k
    def edit(self,p,record='',parents=None,note='Private research progress',resolve=False):return self.act(p,'edit',record=record,parents=parents or [],kind='research',title='SSL-Mamba-LNN',status='active',note=note,resolve=resolve)
    def send(self,p,q):b=self.act(p,'export')['bundle'];return self.act(q,'import',bundle=b)
    def test_identity_and_encryption(self):
        self.assertEqual(self.aid,self.act(self.a,'snapshot')['device']);self.edit(self.a);self.assertNotIn(b'Private research progress',d.path(self.a).read_bytes());self.assertEqual(d.path(self.a).stat().st_mode&0o777,0o600)
    def test_pair_and_exchange(self):
        k=self.pair();self.assertEqual(d.fingerprint(k),self.act(self.b,'snapshot')['fingerprint']);self.edit(self.a);s=self.send(self.a,self.b);self.assertEqual(len(s['records']),1);self.assertNotIn('key',s)
    def test_conflict_and_resolution(self):
        self.pair();s=self.edit(self.a);rec,versions=next(iter(s['records'].items()));parent=versions[0]['revision'];self.send(self.a,self.b)
        self.edit(self.a,rec,[parent],'Mac version');self.edit(self.b,rec,[parent],'Ubuntu version');s=self.send(self.b,self.a);heads=s['records'][rec];self.assertEqual(len(heads),2)
        with self.assertRaises(ValueError):self.edit(self.a,rec,[x['revision'] for x in heads],'merged')
        self.edit(self.a,rec,[x['revision'] for x in heads],'merged',True);s=self.send(self.a,self.b);self.assertEqual([x['note'] for x in s['records'][rec]],['merged']);self.assertEqual(self.send(self.b,self.a)['records'],s['records'])
    def test_replay_no_duplicate_or_metadata_rollback(self):
        self.pair();self.edit(self.a);old=self.act(self.a,'export')['bundle'];self.act(self.a,'label',label='New label');self.send(self.a,self.b);s=self.act(self.b,'import',bundle=old);self.assertEqual(s['revision_count'],1);self.assertEqual(s['remote']['label'],'New label')
    def test_tamper_wrong_recipient(self):
        self.pair();b=self.act(self.a,'export')['bundle'];before=d.path(self.b).read_bytes();i=30;bad=b[:i]+('A' if b[i]!='A' else 'B')+b[i+1:]
        with self.assertRaises(ValueError):self.act(self.b,'import',bundle=bad)
        with self.assertRaises(ValueError):self.act(self.a,'import',bundle=b)
        self.assertEqual(before,d.path(self.b).read_bytes())
    def test_peer_fixed_and_no_unpaired_export(self):
        with self.assertRaises(ValueError):self.act(self.a,'export')
        self.pair()
        with self.assertRaises(ValueError):self.act(self.a,'peer',peer=d.uid())
    def test_stale_edit(self):
        s=self.edit(self.a);rec=next(iter(s['records']))
        with self.assertRaises(ValueError):self.edit(self.a,rec,[])
    def test_locked(self):
        v.KEYS.pop(self.a)
        with self.assertRaises(ValueError):self.act(self.a,'snapshot')
    def test_cycle_rejected(self):
        r=d.uid();rev=d.uid();entry={'record':r,'author':self.aid,'parents':[rev],'kind':'research','title':'x','status':'active','note':'','time':'now'}
        with self.assertRaises(ValueError):d.validate_revisions({rev:entry},{self.aid,self.bid})
    def test_inventory_exchange(self):
        self.pair()
        with patch.object(d,'inventory',return_value={'sampled':'now','models':[{'name':'test','bytes':1}]}):self.act(self.a,'inventory')
        self.assertEqual(self.send(self.a,self.b)['remote']['inventory']['models'][0]['name'],'test')
    def test_http_auth_origin_token_and_csp(self):
        import serve_admin
        server=serve_admin.make_server(0,self.a);owner=v.Owner('test-only-password-620');v.configure(server,serve_admin.Handler,owner);d.configure(server);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();port=server.server_port
        def req(method,url,body=None,headers=None):
            c=http.client.HTTPConnection('127.0.0.1',port,timeout=3);c.request(method,url,body,headers or {});r=c.getresponse();out=(r.status,dict(r.getheaders()),r.read());c.close();return out
        try:
            self.assertEqual(req('GET','/devices')[0],303);origin=f'http://127.0.0.1:{port}';base={'Origin':origin,'Content-Type':'application/json'};self.assertEqual(req('POST','/api/devices','{}',base)[0],401)
            status,h,_=req('POST','/api/security/login',json.dumps({'password':'test-only-password-620'}),base);self.assertEqual(status,200);base['Cookie']=h['Set-Cookie'].split(';')[0];status,h,_=req('GET','/devices',headers={'Cookie':base['Cookie']});self.assertEqual(status,200);self.assertIn("connect-src 'self'",h['Content-Security-Policy']);self.assertEqual(req('POST','/api/devices','{}',base)[0],403);base['X-Admin-Token']=server.token
            self.assertEqual(req('POST','/api/devices','{"action":"snapshot"}',{**base,'Origin':'https://example.com'})[0],403);self.assertEqual(req('POST','/api/devices','{"action":"snapshot"}',base)[0],200)
        finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':unittest.main()
