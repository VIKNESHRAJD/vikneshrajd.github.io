"""Opt-in encrypted mailbox synchronization; no listening sockets or remote execution."""
import hashlib, json, os, stat, tempfile, threading, time
from pathlib import Path
from datetime import datetime, timezone
from cryptography.fernet import Fernet, InvalidToken
import vr_devices as d

INTERVAL=15
HEARTBEAT=120

def fresh():
    return {'enabled':False,'folder':'','sent_hash':'','sent_at':0,'received_at':None,'received_seq':0,'events':[],'error':''}

def config(s):return s.setdefault('auto',fresh())
def event(a,label):
    a['events']=(a['events']+[{'time':d.now(),'event':label}])[-40:]

def folder(root,value):
    d.require(isinstance(value,str) and 0<len(value)<=1024,'Choose a dedicated absolute sync folder')
    raw=Path(value).expanduser();d.require(raw.is_absolute() and raw.is_dir() and not raw.is_symlink(),'Create the sync folder first')
    p=raw.resolve();r=Path(root).resolve();h=Path.home().resolve()
    d.require(p!=h and p not in h.parents and p!=r and p not in r.parents and r not in p.parents and not {'.intelligence-private','.git','.vr-backups'}.intersection(p.parts),'Use a dedicated folder outside the repository, not your home directory')
    info=p.stat();d.require(info.st_uid==os.getuid() and info.st_mode&0o077==0,'Sync folder must be owner-only (chmod 700)')
    return p

def summary(s):
    a=config(s)
    return {k:a[k] for k in ('enabled','folder','received_at','events','error')} | {'revoked':bool(s.get('revoked')),'last_publish':datetime.fromtimestamp(a['sent_at'],timezone.utc).isoformat() if a['sent_at'] else None}

def mailbox(s,who):return 'vr621-'+d.fingerprint(s['key'])+'-'+who+'.vrbundle'

def read_file(p):
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    with os.fdopen(fd,'rb') as f:
        st=os.fstat(f.fileno());d.require(stat.S_ISREG(st.st_mode) and st.st_size<=d.MAX+6,'Invalid mailbox file')
        b=f.read(d.MAX+7);d.require(len(b)<=d.MAX+6,'Mailbox too large');return b.decode('ascii')

def atomic(p,text):
    fd,tmp=tempfile.mkstemp(prefix='.vr621-',suffix='.tmp',dir=p.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(text.encode('ascii'));f.flush();os.fsync(f.fileno())
        os.replace(tmp,p)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def control(root,s,op,x):
    a=config(s)
    if op=='auto_enable':
        d.require(s['key'] and s['peer'] and not s.get('revoked'),'Pair both devices first')
        d.require(x.get('confirm') is True,'Explicit consent required')
        p=str(folder(root,x.get('folder')));a.update(enabled=True,folder=p,sent_hash='',sent_at=0,error='');event(a,'Automatic exchange enabled')
    elif op=='auto_pause':a['enabled']=False;event(a,'Automatic exchange paused')
    elif op in ('rotate_key','accept_rotation','revoke_peer'):
        d.require(s['peer'] and x.get('confirm') is True,'Confirm this change for the registered peer')
        if op=='accept_rotation':
            k=x.get('key');d.pair_key(k);d.require(k!=s['key'],'Use a new key')
        else:k=Fernet.generate_key().decode() if op=='rotate_key' else ''
        s['key']=k;s['revoked']=not bool(k);s['remote']=None;s['last_sync']=None
        a.update(enabled=False,sent_hash='',sent_at=0,received_at=None,received_seq=0,error='')
        event(a,'Peer locally revoked' if not k else 'Pairing key changed; exchange paused')
        d.save(root,s)
        return {**d.view(s),**({'pairing_key':k} if op=='rotate_key' else {})}
    else:raise ValueError('Unknown sync action')
    d.save(root,s);return d.view(s)

def tick(root,force=False,clock=time.time):
    with d.LOCK:
        s=d.load(root);a=config(s)
        if not a['enabled'] or not s['key'] or not s['peer'] or s.get('revoked'):return d.view(s)
        try:
            p=folder(root,a['folder']);incoming=p/mailbox(s,s['peer'])
            if incoming.exists() or incoming.is_symlink():
                b=read_file(incoming);d.require(b.startswith('VR620:'),'Invalid mailbox packet')
                packet=json.loads(d.pair_key(s['key']).decrypt(b[6:].encode()))
                d.require(isinstance(packet,dict) and packet.get('sender')==s['peer'] and packet.get('recipient')==s['device'] and type(packet.get('seq')) is int,'Invalid peer packet')
                # Sequence monotonicity for the auto channel, including prior manual imports.
                if packet['seq']>max(a['received_seq'], (s['remote'] or {}).get('seq',0)):
                    d.action(root,{'action':'import','bundle':b});s=d.load(root);a=config(s)
                    a['received_seq']=packet['seq'];a['received_at']=d.now();event(a,'Authenticated peer bundle merged');d.save(root,s)
            signature=hashlib.sha256(d.raw([s['label'],s['inventory'],s['revisions']])).hexdigest()
            outgoing=p/mailbox(s,s['device']);t=clock()
            if force or signature!=a['sent_hash'] or not outgoing.is_file() or t-a['sent_at']>=HEARTBEAT:
                b=d.action(root,{'action':'export'})['bundle'];atomic(outgoing,b);s=d.load(root);a=config(s)
                a.update(sent_hash=signature,sent_at=t);event(a,'Encrypted snapshot published');d.save(root,s)
            if a['error']:a['error']='';d.save(root,s)
        except (OSError,ValueError,TypeError,KeyError,AttributeError,InvalidToken,UnicodeError):
            # Don't log paths, ciphertext, tokens or project data.
            s=d.load(root);a=config(s);msg='Exchange could not complete. Check shared folder, peer key, file integrity and workspace limits.'
            if a['error']!=msg:a['error']=msg;event(a,'Exchange blocked');d.save(root,s)
        return d.view(s)

def start(server):
    stop=threading.Event();original=server.server_close
    def loop():
        while not stop.wait(INTERVAL):
            try:
                with d.LOCK:
                    if d.path(server.root).exists():tick(server.root)
            except (OSError,ValueError,TypeError,KeyError,InvalidToken):pass
    thread=threading.Thread(target=loop,name='vr-encrypted-sync',daemon=True);thread.start()
    def close():
        stop.set();thread.join();original()
    server.server_close=close
