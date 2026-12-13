"""VR cross-device workspace. Owner-gated, encrypted manual exchange, no remote execution."""
import base64, hashlib, hmac, http.client, json, os, platform, re, secrets, subprocess, tempfile, threading, uuid
from datetime import datetime, timezone
from pathlib import Path
from cryptography.fernet import Fernet, InvalidToken
import vr_security
import stat

LOCK=threading.RLock()
MAX=2_000_000
MAX_REVS=300
KINDS={'research','project','workflow'}
STATES={'planned','active','blocked','done','archived'}

def now():return datetime.now(timezone.utc).isoformat(timespec='seconds')
def uid():return str(uuid.uuid4())
def valid_id(x):
    return isinstance(x,str) and bool(re.fullmatch(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',x))
def require(ok,msg):
    if not ok:raise ValueError(msg)
def raw(obj):return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def txt(x,n,minimum=0):return isinstance(x,str) and minimum<=len(x)<=n
def path(root):
    root=Path(root).resolve();p=vr_security.safe_path(vr_security.private(root)/'device-workspace.vrenc');old=vr_security.safe_path(root/'device-workspace.vrenc')
    with LOCK:
        if old.exists():
            require(not p.exists(),'Two workspace files found; stop Studio and preserve both for recovery')
            require(stat.S_ISREG(old.stat().st_mode) and old.stat().st_size<=MAX*2,'Invalid legacy workspace')
            try:
                value=json.loads(vr_security.key(root).decrypt(old.read_bytes()))
                require(isinstance(value,dict) and value.get('version')==1 and valid_id(value.get('device')),'Invalid legacy workspace')
            except (InvalidToken,ValueError,TypeError):raise ValueError('Legacy workspace could not be verified; no files moved') from None
            old.chmod(0o600);os.replace(old,p)
            print('Verified legacy device workspace moved into private storage.',flush=True)
    return p
def load(root):
    p=path(root);f=vr_security.key(root)
    if not p.exists():return {'version':1,'device':uid(),'label':platform.system(),'key':'','peer':'','revisions':{},'seq':0,'inventory':{},'remote':None,'last_sync':None}
    try:return json.loads(f.decrypt(p.read_bytes()))
    except (InvalidToken,ValueError):raise ValueError('Device workspace cannot be decrypted; restore a protected backup.') from None

def save(root,s):
    p=path(root);b=raw(s);require(len(b)<=MAX,'Workspace limit reached; retain existing data and plan a larger store.')
    data=vr_security.key(root).encrypt(b)
    fd,tmp=tempfile.mkstemp(prefix='.device-',dir=p.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
        os.replace(tmp,p)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def fingerprint(k):return hashlib.sha256(k.encode()).hexdigest()[:16] if k else ''
def pair_key(k):
    require(isinstance(k,str) and re.fullmatch(r'[A-Za-z0-9_-]{43}=',k),'Invalid pairing key')
    try:return Fernet(k.encode())
    except (ValueError,TypeError):raise ValueError('Invalid pairing key') from None

def inventory():
    info={'os':platform.system(),'arch':platform.machine(),'cpu_threads':os.cpu_count(),'ram_bytes':None,'available_bytes':None,'load':None,'models':[],'model_status':'unavailable','sampled':now()}
    try:info['load']=[round(x,2) for x in os.getloadavg()]
    except (OSError,AttributeError):pass
    try:
        if platform.system()=='Linux':
            mem={a:int(b.split()[0])*1024 for a,b in (line.split(':',1) for line in Path('/proc/meminfo').read_text().splitlines())};info['ram_bytes']=mem.get('MemTotal');info['available_bytes']=mem.get('MemAvailable')
        elif platform.system()=='Darwin':info['ram_bytes']=int(subprocess.check_output(['/usr/sbin/sysctl','-n','hw.memsize'],timeout=2,text=True))
    except (OSError,ValueError,subprocess.SubprocessError):pass
    conn=http.client.HTTPConnection('127.0.0.1',11434,timeout=2)
    try:
        conn.request('GET','/api/tags');r=conn.getresponse();b=r.read(500_001)
        require(r.status==200 and len(b)<=500_000,'Model inventory unavailable')
        models=json.loads(b)['models'];info['models']=[{'name':m['name'][:200],'bytes':m.get('size',0)} for m in models[:100] if isinstance(m.get('name'),str) and type(m.get('size',0)) is int and m.get('size',0)>=0];info['model_status']='available'
    except (OSError,ValueError,KeyError,TypeError,AttributeError,http.client.HTTPException):pass
    finally:conn.close()
    return info

def validate_revisions(revs,allowed):
    require(isinstance(revs,dict) and len(revs)<=MAX_REVS,'Invalid or oversized revision history')
    for rid,r in revs.items():
        require(valid_id(rid) and isinstance(r,dict) and set(r)=={'record','author','parents','kind','title','status','note','time'},'Invalid revision')
        require(valid_id(r['record']) and r['author'] in allowed and isinstance(r['parents'],list) and len(r['parents'])<=MAX_REVS and all(valid_id(p) for p in r['parents']) and len(set(r['parents']))==len(r['parents']),'Invalid revision ancestry')
        require(r['kind'] in KINDS and r['status'] in STATES and txt(r['title'],120,1) and txt(r['note'],3000) and txt(r['time'],40,1),'Invalid project fields')
        for p in r['parents']:require(p in revs and revs[p].get('record')==r['record'],'Missing or cross-record parent')
    # Every revision must descend from an acyclic history. No timestamps used to overwrite.
    pending=set(revs);done=set()
    while pending:
        ready={x for x in pending if set(revs[x]['parents'])<=done};require(bool(ready),'Cyclic revision history');done|=ready;pending-=ready

def heads(revs):
    consumed={p for r in revs.values() for p in r['parents']}; result={}
    for rid,r in sorted(revs.items()):
        if rid not in consumed:result.setdefault(r['record'],[]).append({'revision':rid,**r})
    return result

def view(s):
    import vr_sync
    return {'auto':vr_sync.summary(s),'device':s['device'],'label':s['label'],'paired':bool(s['key'] and s['peer']),'has_key':bool(s['key']),'fingerprint':fingerprint(s['key']),'peer':s['peer'],'records':heads(s['revisions']),'revision_count':len(s['revisions']),'limit':MAX_REVS,'inventory':s['inventory'],'remote':s['remote'],'last_sync':s['last_sync']}

def action(root,d):
    require(isinstance(d,dict),'Invalid request');op=d.get('action')
    if op=='work_run':
        import vr_workloads
        return vr_workloads.run(root,d)
    with LOCK:
        s=load(root)
        # First read persists stable local identity; no external request.
        if not path(root).exists():save(root,s)
        if op=='snapshot':return view(s)
        if op=='work_create':
            import vr_workloads
            return vr_workloads.create(root,s,d)
        if op in ('auto_enable','auto_pause','rotate_key','accept_rotation','revoke_peer'):
            import vr_sync
            return vr_sync.control(root,s,op,d)
        if op=='auto_now':
            import vr_sync
            return vr_sync.tick(root,force=True)
        if op=='label':
            require(txt(d.get('label'),60,1),'Device label must be 1–60 characters');s['label']=d['label'].strip();require(bool(s['label']),'Empty label')
        elif op=='create_key':
            require(not s['key'] and not s['peer'],'Pairing already initialized');s['key']=Fernet.generate_key().decode();save(root,s);return {**view(s),'pairing_key':s['key']}
        elif op=='join_key':
            require(not s['key'] and not s['peer'] and not s['revisions'],'Join before creating workspace records');pair_key(d.get('key'));s['key']=d['key']
        elif op=='show_key':
            require(s['key'] and d.get('confirm') is True,'Explicit confirmation required');return {**view(s),'pairing_key':s['key']}
        elif op=='peer':
            require(s['key'] and valid_id(d.get('peer')) and d['peer']!=s['device'],'Enter the other device ID');require(not s['peer'] or s['peer']==d['peer'],'Peer cannot be replaced in this version');s['peer']=d['peer']
        elif op=='inventory':s['inventory']=inventory()
        elif op=='edit':
            rec=d.get('record') or uid();require(valid_id(rec),'Invalid record ID');parents=d.get('parents',[]);current=heads(s['revisions']).get(rec,[])
            require(isinstance(parents,list) and all(valid_id(x) for x in parents) and sorted(parents)==sorted(x['revision'] for x in current),'Record changed; reload and review current versions')
            require(len(current)<=1 or d.get('resolve') is True,'Review all conflicting versions before resolving')
            require(len(s['revisions'])<MAX_REVS,'Revision limit reached')
            r={'record':rec,'author':s['device'],'parents':parents,'kind':d.get('kind'),'title':d.get('title'),'status':d.get('status'),'note':d.get('note'),'time':now()};s['revisions'][uid()]=r;validate_revisions(s['revisions'],{s['device'],s['peer']})
        elif op=='export':
            require(s['key'] and s['peer'],'Pair both devices first');s['seq']+=1
            packet={'version':1,'sender':s['device'],'recipient':s['peer'],'seq':s['seq'],'label':s['label'],'inventory':s['inventory'],'revisions':s['revisions'],'sent':now()}
            enc=pair_key(s['key']).encrypt(raw(packet)).decode();require(len(enc)<=MAX,'Bundle too large');save(root,s);return {**view(s),'bundle':'VR620:'+enc}
        elif op=='import':
            require(s['key'] and s['peer'],'Pair both devices first');b=d.get('bundle');require(txt(b,MAX+6,7) and b.startswith('VR620:'),'Invalid encrypted bundle')
            try:p=json.loads(pair_key(s['key']).decrypt(b[6:].encode()))
            except (InvalidToken,ValueError,UnicodeError):raise ValueError('Bundle authentication failed; check pairing key and copy integrity') from None
            require(isinstance(p,dict) and p.get('version')==1 and p.get('sender')==s['peer'] and p.get('recipient')==s['device'],'Bundle not addressed to this paired device')
            require(type(p.get('seq')) is int and 0<p['seq']<2**53 and txt(p.get('label'),60,1) and txt(p.get('sent'),40,1) and isinstance(p.get('inventory'),dict) and len(raw(p['inventory']))<=60000,'Invalid device metadata')
            incoming=p.get('revisions');validate_revisions(incoming,{s['device'],s['peer']});merged=dict(s['revisions'])
            for rid,r in incoming.items():
                require(rid not in merged or merged[rid]==r,'Revision identity collision; import refused');require(rid in merged or r['author']==s['peer'],'Unknown revision claiming local authorship');merged[rid]=r
            validate_revisions(merged,{s['device'],s['peer']});s['revisions']=merged
            if not s['remote'] or p['seq']>s['remote']['seq']:s['remote']={k:p[k] for k in ('seq','label','inventory','sent')}
            s['last_sync']=now()
        else:raise ValueError('Unknown device action')
        save(root,s);return view(s)

# Wrap the already-secured handler; never replace the underlying owner checks or CSP.
def configure(server):
    parent=server.RequestHandlerClass;assets=Path(__file__).parent/'admin'
    class DeviceHandler(parent):
        def do_GET(self):
            if self.path not in ('/devices','/devices.js','/devices.css'):return super().do_GET()
            if not self.allowed():return self.response(403,{'error':'Invalid host'})
            if not self.server.owner.valid(self.token()):return self.response(303,b'',location='/login')
            f={'/devices':('devices.html','text/html'),'/devices.js':('devices.js','text/javascript'),'/devices.css':('devices.css','text/css')}[self.path]
            return self.response(200,(assets/f[0]).read_bytes(),f[1]+'; charset=utf-8')
        def do_POST(self):
            if self.path!='/api/devices':return super().do_POST()
            if not self.allowed() or self.headers.get('Origin')!=f'http://{self.headers.get("Host")}':return self.response(403,{'error':'Same-origin request required'})
            if not self.server.owner.valid(self.token()):return self.response(401,{'error':'Owner session expired'})
            if not hmac.compare_digest(self.headers.get('X-Admin-Token',''),self.server.token):return self.response(403,{'error':'Local token required'})
            try:
                n=int(self.headers.get('Content-Length','0'));require(0<n<=MAX+4096 and self.headers.get_content_type()=='application/json','Invalid request size or type');d=json.loads(self.rfile.read(n))
                if isinstance(d,dict) and d.get('action')=='work_run':
                    if not self.server.research_lock.acquire(blocking=False):return self.response(429,{'error':'Another local AI or workflow operation is running'})
                    try:return self.response(200,action(self.server.root,d))
                    finally:self.server.research_lock.release()
                return self.response(200,action(self.server.root,d))
            except (ValueError,TypeError,KeyError,AttributeError):return self.response(400,{'error':'Device request rejected. Check pairing, revision history, fields or workspace limits.'})
            except (OSError,InvalidToken):return self.response(503,{'error':'Private device storage unavailable'})
    server.RequestHandlerClass=DeviceHandler
    import vr_sync
    path(server.root) # Verify/migrate legacy file before serving requests.
    vr_sync.start(server)
