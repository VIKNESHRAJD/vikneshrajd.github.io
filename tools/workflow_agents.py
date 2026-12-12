"""Private, durable, allowlisted workflow orchestration. No model executes commands."""
import json, sqlite3, time, uuid, threading, fcntl
from contextlib import contextmanager
from pathlib import Path
from command_center import WORKFLOWS, run_workflow, field

INTERVALS=(1,6,24,168)
ACTIVE=('awaiting','queued','running')
TERMINAL=('passed','failed','cancelled','interrupted')
MAX_TEMPLATES=30
MAX_HISTORY=100

def uid():return uuid.uuid4().hex

def steps(value):
    if not isinstance(value,list) or not 1<=len(value)<=3 or any(not isinstance(x,str) or x not in WORKFLOWS for x in value) or len(set(value))!=len(value):
        raise ValueError('Select one to three distinct approved actions.')
    return value

@contextmanager
def db(root):
    folder=Path(root)/'.intelligence-private'
    folder.mkdir(mode=0o700,exist_ok=True)
    if folder.is_symlink():raise ValueError('Private directory cannot be a symlink')
    path=folder/'workflow-agents.sqlite3'
    if path.is_symlink():raise ValueError('Private database cannot be a symlink')
    c=sqlite3.connect(path,timeout=5);path.chmod(0o600);c.row_factory=sqlite3.Row
    try:
        c.execute('PRAGMA secure_delete=ON')
        c.executescript('''CREATE TABLE IF NOT EXISTS templates(id TEXT PRIMARY KEY,name TEXT NOT NULL,steps TEXT NOT NULL,hours INTEGER NOT NULL DEFAULT 0,policy TEXT NOT NULL DEFAULT 'review',next_due INTEGER);
        CREATE TABLE IF NOT EXISTS executions(id TEXT PRIMARY KEY,template_id TEXT NOT NULL,name TEXT NOT NULL,steps TEXT NOT NULL,trigger TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,approved INTEGER,results TEXT NOT NULL);''')
        c.execute('BEGIN IMMEDIATE')
        with c:yield c
    finally:c.close()

def prune(c):
    c.execute("DELETE FROM executions WHERE status IN ('passed','failed','cancelled','interrupted') AND id NOT IN (SELECT id FROM executions WHERE status IN ('passed','failed','cancelled','interrupted') ORDER BY updated DESC,id DESC LIMIT ?)",(MAX_HISTORY,))

def snapshot(c):
    def decode(row,keys):
        d=dict(row)
        for k in keys:d[k]=json.loads(d[k])
        return d
    return {'templates':[decode(r,['steps']) for r in c.execute('SELECT * FROM templates ORDER BY name,id')],
        'runs':[decode(r,['steps','results']) for r in c.execute('SELECT * FROM executions ORDER BY created DESC,id DESC')],
        'actions':{k:v[0] for k,v in WORKFLOWS.items()}}

def template(c,ident):
    t=c.execute('SELECT * FROM templates WHERE id=?',(ident,)).fetchone()
    if not t:raise ValueError('Workflow template not found')
    return t

def enqueue(c,t,trigger,ts,auto=False):
    if c.execute("SELECT 1 FROM executions WHERE template_id=? AND status IN ('awaiting','queued','running')",(t['id'],)).fetchone():return None
    ident=uid();c.execute('INSERT INTO executions VALUES(?,?,?,?,?,?,?,?,?,?)',(ident,t['id'],t['name'],t['steps'],trigger,'queued' if auto else 'awaiting',ts,ts,ts if auto else None,'[]'))
    return ident

def action(root,p,clock=time.time):
    if not isinstance(p,dict):raise ValueError('JSON object required')
    op=p.get('action');ts=int(clock())
    with db(root) as c:
        if op=='state':return snapshot(c)
        if op=='create':
            name=field(p,'name',100);ordered=steps(p.get('steps'))
            if c.execute('SELECT count(*) FROM templates').fetchone()[0]>=MAX_TEMPLATES:raise ValueError('Template limit reached')
            c.execute('INSERT INTO templates(id,name,steps) VALUES(?,?,?)',(uid(),name,json.dumps(ordered)))
        elif op in ('request','schedule','delete'):
            t=template(c,field(p,'id',32))
            if op=='request':
                if not enqueue(c,t,'manual',ts):raise ValueError('An unfinished run already exists for this template')
            elif op=='schedule':
                hours=p.get('hours');policy=p.get('policy','review')
                if type(hours) is not int or hours not in (0,*INTERVALS) or policy not in ('review','auto'):raise ValueError('Invalid schedule')
                if hours and policy=='auto' and p.get('confirm_auto') is not True:raise ValueError('Explicit recurring execution approval required')
                # Changing or disabling schedule revokes old, unstarted scheduled runs.
                c.execute("UPDATE executions SET status='cancelled',updated=? WHERE template_id=? AND trigger='scheduled' AND status IN ('awaiting','queued')",(ts,t['id']))
                c.execute('UPDATE templates SET hours=?,policy=?,next_due=? WHERE id=?',(hours,policy if hours else 'review',ts+hours*3600 if hours else None,t['id']))
            else:
                if c.execute("SELECT 1 FROM executions WHERE template_id=? AND status IN ('awaiting','queued','running')",(t['id'],)).fetchone():raise ValueError('Cancel unfinished runs before deleting the template')
                c.execute('DELETE FROM templates WHERE id=?',(t['id'],))
        elif op in ('approve','cancel'):
            ident=field(p,'id',32)
            if op=='approve':
                if not c.execute("UPDATE executions SET status='queued',approved=?,updated=? WHERE id=? AND status='awaiting'",(ts,ts,ident)).rowcount:raise ValueError('Run is not awaiting approval')
            elif not c.execute("UPDATE executions SET status='cancelled',updated=? WHERE id=? AND status IN ('awaiting','queued')",(ts,ident)).rowcount:raise ValueError('Only unstarted runs can be cancelled')
        else:raise ValueError('Unknown workflow action')
        prune(c);return snapshot(c)

def schedule_due(root,clock=time.time):
    ts=int(clock());count=0
    with db(root) as c:
        for t in c.execute('SELECT * FROM templates WHERE hours>0 AND next_due<=?',(ts,)).fetchall():
            # Coalesce missed intervals, and never accumulate overlapping runs.
            if enqueue(c,t,'scheduled',ts,t['policy']=='auto'):count+=1
            c.execute('UPDATE templates SET next_due=? WHERE id=?',(ts+t['hours']*3600,t['id']))
        prune(c)
    return count

def recover(root,clock=time.time):
    with db(root) as c:
        n=c.execute("UPDATE executions SET status='interrupted',updated=? WHERE status='running'",(int(clock()),)).rowcount;prune(c);return n

def execute_next(root,runner=run_workflow,clock=time.time,stopping=lambda:False):
    with db(root) as c:
        row=c.execute("SELECT * FROM executions WHERE status='queued' AND approved IS NOT NULL ORDER BY created,id LIMIT 1").fetchone()
        if not row:return None
        if stopping():return None
        c.execute("UPDATE executions SET status='running',updated=? WHERE id=?",(int(clock()),row['id']))
    results=[];status='passed'
    try:
        for key in steps(json.loads(row['steps'])):
            if stopping():status='interrupted';break
            start=int(clock())
            try:
                r=runner(root,key);ok=r.get('status')=='passed';detail=str(r.get('detail',''))[:500]
            except Exception:
                ok=False;detail='Local action failed. Check source files and run the fixed tool in Terminal.'
            results.append({'action':key,'status':'passed' if ok else 'failed','detail':detail,'started':start,'ended':int(clock())})
            with db(root) as c:c.execute('UPDATE executions SET results=?,updated=? WHERE id=?',(json.dumps(results),int(clock()),row['id']))
            if not ok:status='failed';break
    except Exception:status='failed'
    with db(root) as c:
        c.execute('UPDATE executions SET status=?,updated=? WHERE id=?',(status,int(clock()),row['id']));prune(c)
    return row['id']

@contextmanager
def studio_lock(root):
    folder=Path(root)/'.intelligence-private';folder.mkdir(mode=0o700,exist_ok=True)
    if folder.is_symlink():raise ValueError('Private directory cannot be a symlink')
    path=folder/'studio.lock'
    if path.is_symlink():raise ValueError('Private lock cannot be a symlink')
    with path.open('a') as f:
        path.chmod(0o600)
        try:fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise SystemExit('Another VR Studio process is active. Stop it before starting this one.')
        yield

class Scheduler:
    def __init__(self,server,interval=3):
        self.server=server;self.interval=interval;self.stop=threading.Event();self.thread=None;self.error=''
    def start(self):
        recover(self.server.root)
        self.thread=threading.Thread(target=self.loop,name='vr-workflows',daemon=False);self.thread.start()
    def loop(self):
        while not self.stop.is_set():
            try:
                schedule_due(self.server.root)
                if self.server.research_lock.acquire(blocking=False):
                    try:
                        with self.server.lock:execute_next(self.server.root,stopping=self.stop.is_set)
                    finally:self.server.research_lock.release()
                self.error=''
            except Exception:self.error='Scheduler error. Check local private database and restart Studio.'
            self.stop.wait(self.interval)
    def close(self):
        self.stop.set()
        if self.thread:self.thread.join()
