import tempfile, unittest, shutil, json, os, threading, time
from pathlib import Path
from unittest.mock import patch
import vr_sync as sync, vr_devices as d, vr_security as v

class SyncTests(unittest.TestCase):
    def setUp(self):
        self.t=tempfile.TemporaryDirectory();self.root=Path(self.t.name).resolve();self.a=self.root/'mac';self.b=self.root/'dell';self.box=self.root/'mailbox';self.box.mkdir(mode=0o700)
        for p in (self.a,self.b):p.mkdir();v.unlock(p,'test-only-owner-passphrase',create=True)
        self.aid=self.act(self.a,'snapshot')['device'];self.bid=self.act(self.b,'snapshot')['device']
        self.key=self.act(self.a,'create_key')['pairing_key'];self.act(self.b,'join_key',key=self.key);self.act(self.a,'peer',peer=self.bid);self.act(self.b,'peer',peer=self.aid)
    def tearDown(self):
        for p in (self.a,self.b):v.KEYS.pop(p,None)
        self.t.cleanup()
    def act(self,p,op,**kw):return d.action(p,{'action':op,**kw})
    def enable(self,p):return self.act(p,'auto_enable',folder=str(self.box),confirm=True)
    def edit(self,p,record='',parents=None,note='private experiment',resolve=False):return self.act(p,'edit',record=record,parents=parents or [],kind='research',title='experiment',note=note,status='active',resolve=resolve)
    def file(self,p):s=d.load(p);return self.box/sync.mailbox(s,s['device'])
    def cycle(self):sync.tick(self.a);sync.tick(self.b);sync.tick(self.a)
    def test_default_off_and_consent(self):
        self.assertFalse(self.act(self.a,'snapshot')['auto']['enabled']);sync.tick(self.a);self.assertFalse(list(self.box.iterdir()))
        with self.assertRaises(ValueError):self.act(self.a,'auto_enable',folder=str(self.box))
    def test_exchange_and_no_plaintext(self):
        self.enable(self.a);self.enable(self.b);x=self.edit(self.a);self.cycle();self.assertEqual(self.act(self.b,'snapshot')['records'],x['records']);self.assertNotIn(b'private experiment',self.file(self.a).read_bytes());self.assertNotIn(self.key.encode(),self.file(self.a).read_bytes())
    def test_no_churn_and_heartbeat(self):
        self.enable(self.a);sync.tick(self.a,clock=lambda:1000);b=self.file(self.a).read_bytes();sync.tick(self.a,clock=lambda:1015);self.assertEqual(b,self.file(self.a).read_bytes());sync.tick(self.a,clock=lambda:1120);self.assertNotEqual(b,self.file(self.a).read_bytes())
    def test_concurrent_edits(self):
        self.enable(self.a);self.enable(self.b);s=self.edit(self.a);self.cycle();rec,heads=next(iter(s['records'].items()));p=heads[0]['revision'];self.edit(self.a,rec,[p],'mac');self.edit(self.b,rec,[p],'dell');self.cycle();s=self.act(self.a,'snapshot');heads=s['records'][rec];self.assertEqual(len(heads),2);self.edit(self.a,rec,[r['revision'] for r in heads],'merged',True);self.cycle();self.assertEqual(self.act(self.b,'snapshot')['records'][rec][0]['note'],'merged')
    def test_pause(self):
        self.enable(self.a);self.act(self.a,'auto_pause');sync.tick(self.a);self.assertFalse(list(self.box.iterdir()))
    def test_revoke_and_rotate(self):
        self.enable(self.a);self.enable(self.b);self.edit(self.a);self.cycle();old=self.file(self.a).read_text();self.act(self.b,'revoke_peer',confirm=True);self.assertFalse(self.act(self.b,'snapshot')['paired']);self.assertFalse(self.act(self.b,'snapshot')['auto']['enabled']);self.assertEqual(self.act(self.b,'snapshot')['revision_count'],1)
        with self.assertRaises(ValueError):self.act(self.b,'import',bundle=old)
        k=self.act(self.a,'rotate_key',confirm=True)['pairing_key'];self.act(self.b,'accept_rotation',key=k,confirm=True)
        with self.assertRaises(ValueError):self.act(self.b,'import',bundle=old)
        self.enable(self.a);self.enable(self.b);self.edit(self.a,note='after rotation');self.cycle();self.assertEqual(self.act(self.b,'snapshot')['revision_count'],2)
    def test_replay(self):
        self.enable(self.a);self.enable(self.b);self.edit(self.a);sync.tick(self.a);old=self.file(self.a).read_bytes();sync.tick(self.b);self.edit(self.a);sync.tick(self.a);sync.tick(self.b);before=d.load(self.b)['auto']['received_seq'];self.file(self.a).write_bytes(old);sync.tick(self.b);self.assertEqual(d.load(self.b)['auto']['received_seq'],before);self.assertEqual(self.act(self.b,'snapshot')['revision_count'],2)
    def test_tampered_packet(self):
        self.enable(self.a);self.enable(self.b);self.edit(self.a);sync.tick(self.a);p=self.file(self.a);b=p.read_bytes();p.write_bytes(b[:30]+(b'A' if b[30]!=65 else b'B')+b[31:]);s=sync.tick(self.b);self.assertTrue(s['auto']['error']);self.assertEqual(s['revision_count'],0)
    def test_path_guards(self):
        for p in (self.a,self.a/'.intelligence-private',self.root):
            with self.assertRaises(ValueError):self.act(self.a,'auto_enable',folder=str(p),confirm=True)
        self.box.chmod(0o755)
        with self.assertRaises(ValueError):self.enable(self.a)
    def test_legacy_migration(self):
        p=d.path(self.a);old=self.a/p.name;data=p.read_bytes();p.rename(old);self.assertEqual(self.act(self.a,'snapshot')['device'],self.aid);self.assertFalse(old.exists());self.assertEqual(p.read_bytes(),data);self.assertEqual(p.stat().st_mode&0o777,0o600)
    def test_two_files_no_overwrite(self):
        p=d.path(self.a);old=self.a/p.name;shutil.copy2(p,old)
        with self.assertRaises(ValueError):d.path(self.a)
        self.assertTrue(old.exists());self.assertTrue(p.exists())
    def test_bad_legacy_no_move(self):
        p=d.path(self.a);old=self.a/p.name;p.rename(old);old.write_bytes(b'invalid')
        with self.assertRaises(ValueError):d.path(self.a)
        self.assertTrue(old.exists());self.assertFalse(p.exists())
    def test_symlink_mailbox_rejected(self):
        self.enable(self.a);self.enable(self.b);self.edit(self.a);sync.tick(self.a);p=self.file(self.a);target=self.root/'outside';p.rename(target);p.symlink_to(target);self.assertTrue(sync.tick(self.b)['auto']['error']);self.assertEqual(self.act(self.b,'snapshot')['revision_count'],0)
    def test_separate_folders_and_offline_transfer(self):
        other=self.root/'other-mailbox';other.mkdir(mode=0o700)
        self.enable(self.a);self.act(self.b,'auto_enable',folder=str(other),confirm=True)
        x=self.edit(self.a);sync.tick(self.a);self.assertEqual(self.act(self.b,'snapshot')['revision_count'],0)
        shutil.copy2(self.file(self.a),other/self.file(self.a).name);sync.tick(self.b)
        rec,heads=next(iter(x['records'].items()));self.edit(self.b,rec,[heads[0]['revision']],'offline update');sync.tick(self.b)
        st=d.load(self.b);out=other/sync.mailbox(st,st['device']);shutil.copy2(out,self.box/out.name);sync.tick(self.a)
        self.assertEqual(self.act(self.a,'snapshot')['records'][rec][0]['note'],'offline update')
    def test_background_loop(self):
        self.enable(self.a);self.edit(self.a)
        class Server:
            root=self.a
            def server_close(self):pass
        s=Server()
        with patch.object(sync,'INTERVAL',0.02):
            sync.start(s)
            try:
                end=time.monotonic()+2
                while not self.file(self.a).exists() and time.monotonic()<end:time.sleep(0.02)
                self.assertTrue(self.file(self.a).exists())
            finally:s.server_close()
if __name__=='__main__':unittest.main()
