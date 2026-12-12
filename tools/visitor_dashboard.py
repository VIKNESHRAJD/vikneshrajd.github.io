"""Local owner dashboard. No public inbox endpoint or browser credentials."""
import json, os, re, sqlite3, subprocess, threading
from pathlib import Path
from contextlib import contextmanager, closing
from datetime import datetime, timezone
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
SNAPSHOT=' UNION ALL '.join("SELECT '%s' AS kind, COALESCE(json_group_array(json_object(%s)), '[]') AS payload FROM (%s)"%(name,','.join("'%s',%s"%(k,k) for k in keys),q) for (name,keys),q in zip(FIELDS,QUERIES))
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
        return [row for r in d for row in r.get('results',[])]
    except (ValueError,AssertionError,TypeError,AttributeError):raise ValueError('Unexpected Wrangler response. Check the installed CLI version.') from None

@contextmanager
def db(root):
    folder=root/'.intelligence-private';folder.mkdir(exist_ok=True,mode=0o700)
    path=folder/'visitor-dashboard.sqlite3'; con=sqlite3.connect(path);path.chmod(0o600)
    with closing(con), con:
        con.execute('CREATE TABLE IF NOT EXISTS seen(id TEXT PRIMARY KEY, seen_at TEXT NOT NULL)');yield con

def snapshot(root):
    data={r['kind']:json.loads(r['payload']) for r in query(root,SNAPSHOT)}
    if set(data)!=set(x[0] for x in FIELDS):raise ValueError('Incomplete D1 result')
    with db(root) as c:
        c.execute("DELETE FROM seen WHERE seen_at < datetime('now','-180 days')")
        seen={r[0] for r in c.execute('SELECT id FROM seen')}
    for m in data['inbox']:m['read']=m['id'] in seen
    data['summary']=data['summary'][0];data['updated']=datetime.now(timezone.utc).isoformat();return data

def action(root,data):
    if not isinstance(data,dict):raise ValueError('Invalid action')
    op=data.get('action')
    if op not in ('snapshot','read','delete'):raise ValueError('Unknown visitor action')
    if not LOCK.acquire(blocking=False):raise ValueError('Another visitor request is running. Try again shortly.')
    try:
        if op=='snapshot':return snapshot(root)
        ident=data.get('id','')
        if not isinstance(ident,str) or not UUID.fullmatch(ident):raise ValueError('Invalid message ID')
        if op=='delete':
            if data.get('confirm') is not True:raise ValueError('Deletion requires confirmation')
            query(root,"DELETE FROM contacts WHERE id='"+ident+"'")
            with db(root) as c:c.execute('DELETE FROM seen WHERE id=?',(ident,))
        else:
            with db(root) as c:c.execute("INSERT OR REPLACE INTO seen VALUES(?,datetime('now'))",(ident,))
        return {'ok':True}
    finally:LOCK.release()
