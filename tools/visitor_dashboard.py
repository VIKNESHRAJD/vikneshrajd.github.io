"""Local owner dashboard. No public inbox endpoint or browser credentials."""
import json, os, re, sqlite3, subprocess, threading
from pathlib import Path
from contextlib import contextmanager, closing
from datetime import datetime, timezone
from vr_security import encrypt_note, decrypt_note
LOCK=threading.Lock()
UUID=re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',re.I)
QUERIES=[
"SELECT COALESCE(SUM(views),0) AS views, COALESCE(SUM(sessions),0) AS sessions, COALESCE(SUM(CASE WHEN day=date('now') THEN views ELSE 0 END),0) AS today, (SELECT COUNT(*) FROM contacts) AS contacts FROM page_stats",
"SELECT day,SUM(views) AS views,SUM(sessions) AS sessions FROM page_stats WHERE day>=date('now','-29 days') GROUP BY day ORDER BY day",
"SELECT device,SUM(views) AS views FROM page_stats GROUP BY device ORDER BY views DESC",
"SELECT page,SUM(views) AS views FROM page_stats GROUP BY page ORDER BY views DESC LIMIT 20",
"SELECT id,created_at,name,email,phone,topic,message,other_purpose,rating,feedback FROM contacts ORDER BY created_at DESC,id DESC LIMIT 100"]
# Return one row per group with a JSON array, avoiding repeated CLI startup.
FIELDS=[('summary',['views','sessions','today','contacts']),('daily',['day','views','sessions']),('devices',['device','views']),('pages',['page','views']),('inbox',['id','created_at','name','email','phone','topic','message','other_purpose','rating','feedback'])]
QUERIES += ["SELECT COUNT(rating) rated, AVG(rating) average, SUM(CASE WHEN length(trim(feedback))>0 THEN 1 ELSE 0 END) feedback_count, SUM(CASE WHEN rating=1 THEN 1 ELSE 0 END) r1, SUM(CASE WHEN rating=2 THEN 1 ELSE 0 END) r2, SUM(CASE WHEN rating=3 THEN 1 ELSE 0 END) r3, SUM(CASE WHEN rating=4 THEN 1 ELSE 0 END) r4, SUM(CASE WHEN rating=5 THEN 1 ELSE 0 END) r5 FROM contacts","SELECT state,COUNT(*) AS total FROM notification_jobs GROUP BY state","SELECT contact_id,kind,state FROM notification_jobs WHERE contact_id IN (SELECT id FROM contacts ORDER BY created_at DESC,id DESC LIMIT 100)"]
FIELDS += [('feedback',['rated','average','feedback_count','r1','r2','r3','r4','r5']),('notifications',['state','total']),('delivery',['contact_id','kind','state'])]
SNAPSHOT=' UNION ALL '.join("SELECT '%s' AS kind, COALESCE(json_group_array(json_object(%s)), '[]') AS payload FROM (%s)"%(name,','.join("'%s',%s"%(k,k) for k in keys),q) for (name,keys),q in zip(FIELDS,QUERIES))
SNAPSHOT_BATCH=';\n'.join("SELECT '%s' AS _vr_group, q.* FROM (%s) AS q"%(name,q) for (name,keys),q in zip(FIELDS,QUERIES))+';'

def load_snapshot_batch(root):
    data={name:[] for name,keys in FIELDS}
    keys_by_group=dict(FIELDS)
    for row in query(root,SNAPSHOT_BATCH):
        group=row.get('_vr_group')
        if group not in data or not set(keys_by_group[group]).issubset(row):
            raise ValueError('Unexpected D1 snapshot result')
        data[group].append({key:row[key] for key in keys_by_group[group]})
    if len(data['summary'])!=1 or len(data['feedback'])!=1:
        raise ValueError('Incomplete D1 snapshot aggregates')
    return data

def query(root,sql):
    base=root/'visitor-backend'; cli=base/'node_modules/.bin/wrangler'
    if not cli.is_file():raise ValueError('Install Wrangler in visitor-backend with npm install, then authenticate with npx wrangler login.')
    if not (base/'wrangler.jsonc').is_file():raise ValueError('Visitor backend configuration is missing.')
    try:
        proc=subprocess.run([str(cli),'d1','execute','vr-visitor-inbox','--remote','--command',sql,'--json'],cwd=base,stdin=subprocess.DEVNULL,capture_output=True,text=True,timeout=35,env={**os.environ,'CI':'true','WRANGLER_SEND_METRICS':'false'})
    except (OSError,subprocess.TimeoutExpired):raise ValueError('Could not reach Wrangler. Check Node, network and authentication.') from None
    if proc.returncode:raise ValueError('D1 request failed. Verify Wrangler login and the deployed vr-visitor-inbox database.')
    try:
        d=json.loads(proc.stdout); assert isinstance(d,list) and d and all(r.get('success') is True for r in d)
        if sql==SNAPSHOT_BATCH and len(d)!=len(FIELDS):raise ValueError('Incomplete D1 batch response')
        return [row for r in d for row in r.get('results',[])]
    except (ValueError,AssertionError,TypeError,AttributeError):raise ValueError('Unexpected Wrangler response. Check the installed CLI version.') from None

@contextmanager
def db(root):
    folder=root/'.intelligence-private';folder.mkdir(exist_ok=True,mode=0o700)
    path=folder/'visitor-dashboard.sqlite3'
    if folder.is_symlink() or path.is_symlink():raise ValueError('Private storage cannot be a symlink')
    con=sqlite3.connect(path);path.chmod(0o600)
    con.execute('PRAGMA secure_delete=ON')
    with closing(con), con:
        con.execute('CREATE TABLE IF NOT EXISTS seen(id TEXT PRIMARY KEY, seen_at TEXT NOT NULL)')
        con.execute("CREATE TABLE IF NOT EXISTS conversation(id TEXT PRIMARY KEY, state TEXT NOT NULL, note TEXT NOT NULL, updated TEXT NOT NULL)");yield con

def snapshot(root):
    data=load_snapshot_batch(root)
    if set(data)!=set(x[0] for x in FIELDS):raise ValueError('Incomplete D1 result')
    with db(root) as c:
        c.execute("DELETE FROM seen WHERE seen_at < datetime('now','-180 days')")
        seen={r[0] for r in c.execute('SELECT id FROM seen')}
        c.execute("DELETE FROM conversation WHERE updated < datetime('now','-180 days')")
        conversations={r[0]:(r[1],decrypt_note(root,r[0],r[2])) for r in c.execute('SELECT id,state,note FROM conversation')}
    deliveries={}
    for job in data.pop('delivery'):deliveries.setdefault(job['contact_id'],{})[job['kind']]=job['state']
    for m in data['inbox']:
        m['read']=m['id'] in seen;m['state'],m['note']=conversations.get(m['id'],('new',''));m['delivery']=deliveries.get(m['id'],{})
    data['feedback']=data['feedback'][0]
    data['summary']=data['summary'][0];data['updated']=datetime.now(timezone.utc).isoformat();return data

def action(root,data):
    if not isinstance(data,dict):raise ValueError('Invalid action')
    op=data.get('action')
    if op not in ('snapshot','read','delete','conversation'):raise ValueError('Unknown visitor action')
    if not LOCK.acquire(blocking=False):raise ValueError('Another visitor request is running. Try again shortly.')
    try:
        if op=='snapshot':return snapshot(root)
        ident=data.get('id','')
        if not isinstance(ident,str) or not UUID.fullmatch(ident):raise ValueError('Invalid message ID')
        if op=='delete':
            if data.get('confirm') is not True:raise ValueError('Deletion requires confirmation')
            query(root,"DELETE FROM contacts WHERE id='"+ident+"'")
            with db(root) as c:
                c.execute('DELETE FROM seen WHERE id=?',(ident,));c.execute('DELETE FROM conversation WHERE id=?',(ident,))
        elif op=='conversation':
            state,note=data.get('state'),data.get('note')
            if state not in ('new','in_progress','replied','closed') or not isinstance(note,str) or len(note)>1000:raise ValueError('Invalid conversation status or note')
            with db(root) as c:c.execute("INSERT OR REPLACE INTO conversation VALUES(?,?,?,datetime('now'))",(ident,state,encrypt_note(root,ident,note.strip())))
        else:
            with db(root) as c:c.execute("INSERT OR REPLACE INTO seen VALUES(?,datetime('now'))",(ident,))
        return {'ok':True}
    finally:LOCK.release()
