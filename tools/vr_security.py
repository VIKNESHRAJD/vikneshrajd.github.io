"""Local VR owner password, encrypted visitor notes and offline recovery.
No cloud credentials or visitor data are logged by this module.
"""
import argparse, base64, getpass, hashlib, hmac, json, os, secrets, sqlite3, subprocess, threading, time
from collections import deque
from datetime import datetime, timezone
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit
from cryptography.fernet import Fernet, InvalidToken

KEYS={}
PREFIX='vrenc1:'
COOKIE='vr_owner_617'

def private(root):
    p=Path(root).resolve()/'.intelligence-private'
    if p.is_symlink(): raise ValueError('Private folder must not be a symlink')
    p.mkdir(mode=0o700,exist_ok=True); p.chmod(0o700); return p

def safe_path(p):
    if p.is_symlink(): raise ValueError('Private file must not be a symlink')
    return p

def new_file(p,data):
    with os.fdopen(os.open(p,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'wb') as f:
        f.write(data); f.flush(); os.fsync(f.fileno())

def derive(password,salt):
    return Fernet(base64.urlsafe_b64encode(hashlib.scrypt(password.encode(),salt=salt,n=2**15,r=8,p=1,maxmem=96*1024*1024,dklen=32)))

def unlock(root,password,create=False):
    root=Path(root).resolve(); p=safe_path(private(root)/'owner-vault.json')
    if not p.exists():
        if not create: raise ValueError('Vault not initialized')
        if len(password)<14: raise ValueError('Use at least 14 characters')
        salt=secrets.token_bytes(16); f=derive(password,salt)
        new_file(p,json.dumps({'version':1,'salt':salt.hex(),'check':f.encrypt(b'VR owner vault 617').decode()}).encode())
    else:
        d=json.loads(p.read_text()); f=derive(password,bytes.fromhex(d['salt']))
        try:
            if d['version']!=1 or f.decrypt(d['check'].encode())!=b'VR owner vault 617': raise ValueError('Wrong vault password')
        except InvalidToken: raise ValueError('Wrong vault password or damaged vault') from None
    KEYS[root]=f; return f

def key(root):
    try:return KEYS[Path(root).resolve()]
    except KeyError:raise ValueError('Owner vault is locked. Start the secure Studio.') from None

def encrypt_note(root,ident,note):
    return PREFIX+key(root).encrypt(json.dumps([ident,note],ensure_ascii=False).encode()).decode()

def decrypt_note(root,ident,note):
    if not isinstance(note,str) or not note.startswith(PREFIX):raise ValueError('Unencrypted note detected; restart Studio for migration')
    try:
        stored,value=json.loads(key(root).decrypt(note[len(PREFIX):].encode()))
        if stored!=ident or not isinstance(value,str):raise ValueError('Note identity mismatch')
        return value
    except (InvalidToken,ValueError,TypeError):raise ValueError('Encrypted note cannot be verified') from None

def migrate_notes(root):
    p=safe_path(private(root)/'visitor-dashboard.sqlite3')
    if not p.exists():return 0
    n=0
    with sqlite3.connect(p) as c:
        c.execute('PRAGMA secure_delete=ON')
        if c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='conversation'").fetchone():
            c.execute('BEGIN IMMEDIATE')
            for ident,note in c.execute('SELECT id,note FROM conversation').fetchall():
                if note.startswith(PREFIX):decrypt_note(root,ident,note)
                else:c.execute('UPDATE conversation SET note=? WHERE id=?',(encrypt_note(root,ident,note),ident));n+=1
            c.commit()
        if n:c.execute('VACUUM')
        c.execute('PRAGMA wal_checkpoint(TRUNCATE)')
    p.chmod(0o600); return n

def backup(root):
    folder=private(root); p=safe_path(folder/'visitor-dashboard.sqlite3')
    if not p.exists():return None
    # SQLite consistent snapshot, no unencrypted temporary backup file.
    with sqlite3.connect(p) as src, sqlite3.connect(':memory:') as dst:
        src.backup(dst); raw=dst.serialize()
    b=safe_path(folder/'security-backups');b.mkdir(mode=0o700,exist_ok=True);b.chmod(0o700)
    dest=b/(datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'.vrbackup')
    new_file(dest,key(root).encrypt(raw))
    # Keep the most recent seven startup/manual backups, only our own files.
    for old in sorted(b.glob('*.vrbackup'))[:-7]:
        if old.is_file() and not old.is_symlink():old.unlink()
    return dest

def recover(root,source,dest):
    raw=key(root).decrypt(Path(source).read_bytes())
    with sqlite3.connect(':memory:') as c:
        c.deserialize(raw)
        if c.execute('PRAGMA integrity_check').fetchone()!=('ok',):raise ValueError('Backup integrity failed')
        for ident,note in c.execute('SELECT id,note FROM conversation'):decrypt_note(root,ident,note)
    new_file(Path(dest),raw) # exclusive creation; never overwrite live DB

class Owner:
    def __init__(self,password,clock=time.monotonic):
        self.salt=secrets.token_bytes(32); self.verifier=hmac.digest(self.salt,password.encode(),'sha256');self.clock=clock
        self.lock=threading.Lock();self.sessions={};self.failures=deque();self.events=deque(maxlen=60)
    def event(self,name):self.events.append({'time':datetime.now(timezone.utc).isoformat(timespec='seconds'),'event':name})
    def login(self,password):
        with self.lock:
            now=self.clock()
            while self.failures and now-self.failures[0]>=60:self.failures.popleft()
            if len(self.failures)>=5:return 429,None
            if not isinstance(password,str) or len(password)>1024 or not hmac.compare_digest(self.verifier,hmac.digest(self.salt,password.encode(),'sha256')):
                self.failures.append(now);self.event('Login rejected');return 401,None
            self.failures.clear();self.sessions.clear();token=secrets.token_urlsafe(32);self.sessions[token]=(now,now);self.event('Owner signed in');return 200,token
    def valid(self,token):
        with self.lock:
            now=self.clock();v=self.sessions.get(token)
            if not v:return False
            if now-v[0]>=28800 or now-v[1]>=1800:self.sessions.pop(token,None);return False
            self.sessions[token]=(v[0],now);return True
    def logout(self,token):
        with self.lock:self.sessions.pop(token,None);self.event('Owner signed out')

def startup(root):
    if not os.isatty(0):raise SystemExit('Start the secure Studio from an interactive Terminal.')
    exists=(private(root)/'owner-vault.json').exists()
    password=getpass.getpass('VR owner password: ' if exists else 'Create VR owner password (14+ characters): ')
    if not exists and password!=getpass.getpass('Confirm password: '):raise SystemExit('Passwords differ; no vault created.')
    unlock(root,password,create=True); count=migrate_notes(root); dest=backup(root)
    owner=Owner(password);owner.event('Vault unlocked; note migration complete');print(f'Encrypted existing notes: {count}. Startup backup: {"created" if dest else "no visitor database yet"}.',flush=True)
    return owner

def health(root):
    folder=private(root); p=folder/'visitor-dashboard.sqlite3'; rows=[]
    def add(name,status,detail):rows.append({'name':name,'status':status,'detail':detail})
    add('Private directory','pass' if folder.stat().st_mode&0o077==0 else 'warning','Owner-only filesystem permissions')
    add('Owner vault','pass' if Path(root).resolve() in KEYS else 'warning','Password-derived encryption key held in memory')
    try:
        r=subprocess.run(['git','check-ignore','-q','.intelligence-private/owner-vault.json'],cwd=root,timeout=5,capture_output=True)
        t=subprocess.run(['git','ls-files','--','.intelligence-private/'],cwd=root,timeout=5,capture_output=True)
        add('Git isolation','pass' if r.returncode==0 and t.returncode==0 and not t.stdout else 'warning','Private directory ignored and no tracked entries')
    except (OSError,subprocess.TimeoutExpired):add('Git isolation','unknown','Could not check Git')
    add('Local visitor storage','pass' if p.is_file() else 'unknown','Local SQLite metadata; remote contacts are separate')
    add('Encrypted backups','pass' if list((folder/'security-backups').glob('*.vrbackup')) else 'unknown','Up to seven startup/manual snapshots; no D1 records')
    add('Cloudflare configuration','unknown','Use connection check to test D1 and required secret names')
    return rows

def cloud_health(root):
    base=Path(root)/'visitor-backend';cli=base/'node_modules/.bin/wrangler'; out=[]
    def check(args):return subprocess.run([str(cli),*args],cwd=base,capture_output=True,text=True,timeout=35,stdin=subprocess.DEVNULL,env={**os.environ,'CI':'true','WRANGLER_SEND_METRICS':'false'})
    try:
        p=check(['d1','execute','vr-visitor-inbox','--remote','--command','SELECT 1 AS ok','--json']);d=json.loads(p.stdout);ok=p.returncode==0 and isinstance(d,list) and d and d[0].get('success') is True and d[0].get('results')==[{'ok':1}]
        out.append({'name':'D1 connection','status':'pass' if ok else 'warning','detail':'Read-only SELECT 1; does not check full snapshot'})
    except (OSError,ValueError,TypeError,AttributeError,subprocess.TimeoutExpired):out.append({'name':'D1 connection','status':'unknown','detail':'Unable to verify Wrangler response'})
    try:
        p=check(['secret','list']);d=json.loads(p.stdout);assert p.returncode==0 and isinstance(d,list);names={x['name'] for x in d};missing={'TURNSTILE_SECRET','NOTIFY_OWNER','NOTIFY_FROM','RESEND_API_KEY'}-names
        out.append({'name':'Worker secret names','status':'warning' if missing else 'pass','detail':'Missing: '+', '.join(sorted(missing)) if missing else 'All four names present; values and delivery not verified'})
    except (OSError,ValueError,TypeError,KeyError,AssertionError,subprocess.TimeoutExpired):out.append({'name':'Worker secret names','status':'unknown','detail':'Unable to verify secret list; no values shown'})
    return out

def configure(server,handler,owner):
    assets=Path(__file__).parent/'admin';server.owner=owner;server.security_check_lock=threading.Lock()
    class SecureHandler(handler):
        def log_message(self,fmt,*args):pass # do not log request targets or headers
        def token(self):
            try:c=SimpleCookie(self.headers.get('Cookie',''));return c[COOKIE].value if COOKIE in c else ''
            except Exception:return ''
        def response(self,status,data,mime='application/json; charset=utf-8',cookie=None,location=None):
            if isinstance(data,dict):data=json.dumps(data).encode()
            self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('X-Frame-Options','DENY');self.send_header('Referrer-Policy','no-referrer');self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            if cookie is not None:self.send_header('Set-Cookie',cookie)
            if location:self.send_header('Location',location)
            self.end_headers();self.wfile.write(data)
        def file(self,name,mime):return self.response(200,(assets/name).read_bytes(),mime)
        def do_GET(self):
            if not self.allowed():return self.response(403,{'error':'Invalid host'})
            route=urlsplit(self.path).path
            if route=='/login':return self.file('security-login.html','text/html; charset=utf-8')
            if route in ('/security-login.js','/security.css'):return self.file(route[1:],'text/javascript; charset=utf-8' if route.endswith('.js') else 'text/css; charset=utf-8')
            if not owner.valid(self.token()):
                if route.startswith('/api/'):return self.response(401,{'error':'Owner session expired; reload to sign in'})
                return self.response(303,b'',location='/login')
            if route=='/security':return self.file('security.html','text/html; charset=utf-8')
            if route=='/security.js':return self.file('security.js','text/javascript; charset=utf-8')
            if route=='/api/security':
                with owner.lock:events=list(owner.events)
                return self.response(200,{'checks':health(self.server.root),'events':events,'token':self.server.token})
            return super().do_GET()
        def do_POST(self):
            if not self.allowed() or self.headers.get('Origin')!=f'http://{self.headers.get("Host")}':return self.response(403,{'error':'Same-origin request required'})
            if self.path=='/api/security/login':
                try:
                    size=int(self.headers.get('Content-Length','0'))
                    if not 0<size<=4096 or self.headers.get_content_type()!='application/json':raise ValueError()
                    data=json.loads(self.rfile.read(size));status,token=owner.login(data.get('password'))
                except (ValueError,TypeError,AttributeError):return self.response(400,{'error':'Invalid login request'})
                if not token:return self.response(status,{'error':'Too many attempts; retry in a minute' if status==429 else 'Incorrect password'})
                return self.response(200,{'ok':True},cookie=f'{COOKIE}={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800')
            if not owner.valid(self.token()):return self.response(401,{'error':'Owner session expired; reload to sign in'})
            if self.path in ('/api/security/logout','/api/security/check'):
                if not secrets.compare_digest(self.headers.get('X-Admin-Token',''),self.server.token):return self.response(403,{'error':'Local token required'})
                if self.path.endswith('/logout'):
                    owner.logout(self.token());return self.response(200,{'ok':True},cookie=f'{COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
                if not server.security_check_lock.acquire(blocking=False):return self.response(429,{'error':'Check already running'})
                try:return self.response(200,{'checks':cloud_health(self.server.root)})
                finally:server.security_check_lock.release()
            return super().do_POST()
    server.RequestHandlerClass=SecureHandler

def main():
    from workflow_agents import studio_lock
    p=argparse.ArgumentParser();p.add_argument('command',choices=['backup','recover']);p.add_argument('--source');p.add_argument('--output');a=p.parse_args();root=Path(__file__).resolve().parents[1]
    with studio_lock(root):
        unlock(root,getpass.getpass('VR owner password: '))
        if a.command=='backup':print(backup(root) or 'No local visitor database')
        else:
            if not a.source or not a.output:p.error('Specify --source and --output (new file)')
            recover(root,a.source,a.output);print('Recovered to new file; live database unchanged.')
if __name__=='__main__':main()
