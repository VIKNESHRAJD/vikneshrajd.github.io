import json, os, subprocess, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import engineering as e

class EngineeringTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name)/'studio';self.root.mkdir();self.repo=Path(self.tmp.name)/'repo';self.repo.mkdir()
        def git(*a):subprocess.run(['git','-C',str(self.repo),*a],check=True,capture_output=True)
        git('init');git('config','user.name','Test');git('config','user.email','test@example.invalid')
        for name,body in {'calc.py':'def add(a,b): return a+b\n','test_calc.py':'import unittest\nfrom calc import add\nclass T(unittest.TestCase):\n def test_add(self): self.assertEqual(add(1,2),3)\n','.env':'TOKEN=private','credentials.json':'{}','README.md':'# Example'}.items():(self.repo/name).write_text(body)
        (self.repo/'link.py').symlink_to(self.repo/'.env');git('add','.');git('commit','-m','fixture');git('tag','v1.0.0');self.id=e.register(self.root,self.repo)
    def act(self,op,**kw):return e.action(self.root,{'action':op,'repo':self.id,**kw})
    def remove_link(self):
        subprocess.run(['git','-C',str(self.repo),'rm','link.py'],check=True,capture_output=True)
    def test_registry_and_git(self):
        self.assertEqual(e.register(self.root,self.repo),self.id);self.assertEqual(len(self.act('state')['repos']),1)
        d=self.act('inspect');self.assertIn('v1.0.0',d['tags']);self.assertIn('calc.py',d['files']);self.assertNotIn('.env',d['files']);self.assertNotIn('credentials.json',d['files'])
        (self.repo/'calc.py').write_text('changed');self.assertIn('calc.py',self.act('inspect')['status'])
    def test_source_security(self):
        self.assertIn('def add',self.act('read',file='calc.py')['source'])
        for name in ('../studio/a.py','.env','credentials.json','link.py','/etc/passwd','new.py'):
            with self.subTest(name=name),self.assertRaises(ValueError):self.act('read',file=name)
    def test_symlinked_parent(self):
        folder=self.repo/'pkg';folder.mkdir();(folder/'a.py').write_text('original');subprocess.run(['git','-C',str(self.repo),'add','pkg/a.py'],check=True);(folder/'a.py').unlink();folder.rmdir();folder.symlink_to(self.repo)
        with self.assertRaises(ValueError):self.act('read',file='pkg/a.py')
    def test_review_consent_and_local_model(self):
        with self.assertRaises(ValueError):self.act('review',file='calc.py',question='Review',consent=False)
        def req(url,payload=None,timeout=0):
            if url.endswith('/tags'):return {'models':[{'name':e.MODEL,'digest':'abc'}]}
            self.assertTrue(url.startswith('http://127.0.0.1:11434/'));self.assertIn('def add',payload['messages'][1]['content']);return {'message':{'content':'Add edge-case tests.'}}
        self.assertIn('edge-case',e.review(self.repo,'calc.py','Review',True,req)['review'])
    def test_snapshot_and_stale_approval(self):
        self.remove_link();p=self.act('preview');self.assertEqual(set(p['files']),{'calc.py','test_calc.py'});self.assertEqual(len(p['digest']),64)
        with self.assertRaises(ValueError):self.act('test',digest=p['digest'],approved=False)
        (self.repo/'calc.py').write_text('changed')
        with self.assertRaisesRegex(ValueError,'Source changed'):self.act('test',digest=p['digest'],approved=True)
    def test_docker_flags_and_execution(self):
        self.remove_link();p=self.act('preview');commands=[]
        def runner(args,**kw):
            commands.append(args);s='';code=0
            if args[1:3]==['context','show']:s='desktop-linux'
            elif args[1:3]==['context','inspect']:s='unix:///var/run/docker.sock'
            elif 'image' in args:s='sha256:'+'a'*64
            elif 'run' in args:
                for flag in ('--network=none','--read-only','--pull=never','--cap-drop=ALL','--pids-limit=64','--memory=512m','--cpus=1','--user=65534:65534','--security-opt=no-new-privileges'):self.assertIn(flag,args)
                self.assertEqual(kw['timeout'],60);mount=args[args.index('--mount')+1];directory=Path(mount.split('source=')[1].split(',target=')[0]);self.assertEqual(set(x.name for x in directory.iterdir()),{'calc.py','test_calc.py'});s='Discovered 1 tests\nOK'
            return {'text':s,'code':code,'timed_out':False,'truncated':False}
        r=e.test_run(self.root,self.id,p['digest'],True,runner);self.assertEqual(r['status'],'passed');self.assertIn('rm',commands[-1]);self.assertEqual(len(self.act('state')['tests']),1)
    def test_remote_docker_rejected(self):
        def runner(args,**kw):return {'code':0,'timed_out':False,'text':'remote' if args[2]=='show' else 'ssh://server'}
        with self.assertRaisesRegex(ValueError,'local Unix'):e.docker_context(runner)
    def test_release_draft(self):
        self.act('release',version='v1.1.0',notes='First draft');self.act('release',version='v1.1.0',notes='Updated');r=self.act('state')['releases'];self.assertEqual(len(r),1);self.assertEqual(r[0]['notes'],'Updated');self.assertNotIn('v1.1.0',self.act('inspect')['tags'])
        with self.assertRaises(ValueError):self.act('release',version='bad',notes='draft')
    def test_invalid_repo_and_action(self):
        with self.assertRaises(ValueError):e.action(self.root,{'action':'read','repo':'bogus','file':'calc.py'})
        with self.assertRaises(ValueError):self.act('shell')
        with self.assertRaises(ValueError):e.register(self.root,self.root)
    def test_output_bounds(self):
        import sys
        r=e.run([sys.executable,'-c','print("a"*10000)'],limit=100);self.assertTrue(r['truncated']);self.assertEqual(len(r['raw']),100)
        r=e.run([sys.executable,'-c','import time;time.sleep(2)'],timeout=.05);self.assertTrue(r['timed_out'])
    def test_http_token(self):
        from serve_admin import make_server
        import threading, urllib.request, urllib.error
        s=make_server(0,self.root);th=threading.Thread(target=s.serve_forever,daemon=True);th.start();self.addCleanup(s.server_close);self.addCleanup(s.shutdown);base=f'http://127.0.0.1:{s.server_port}'
        with urllib.request.urlopen(base+'/engineering') as r:self.assertIn(b'Engineering',r.read())
        payload=json.dumps({'action':'state','repo':self.id}).encode();req=urllib.request.Request(base+'/api/engineering',data=payload,headers={'Content-Type':'application/json','Origin':base})
        with self.assertRaises(urllib.error.HTTPError) as ctx:urllib.request.urlopen(req)
        self.assertEqual(ctx.exception.code,403);req.add_header('X-Admin-Token',s.token)
        with urllib.request.urlopen(req) as r:self.assertEqual(len(json.load(r)['repos']),1)
if __name__=='__main__':unittest.main()
