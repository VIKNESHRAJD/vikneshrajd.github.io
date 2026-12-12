"""Private VR command centre. Fixed workflows, no arbitrary commands or publication."""
import json, sqlite3, subprocess, sys, uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from intelligence import collect, atomic
from research_agent import request_json

MODEL='qwen2.5:3b'
URL='http://127.0.0.1:11434'
WORKFLOWS={'validate':('Validate website','check_release.py'),'build':('Build public preview','build_pages.py'),'graph':('Rebuild intelligence graph',None)}
STATUS=('planned','active','done')
PRIORITY=('low','normal','high')
def now():return datetime.now(timezone.utc).isoformat(timespec='seconds')
def field(p,key,limit,required=True):
    v=p.get(key,'')
    if not isinstance(v,str) or len(v)>limit or (required and not v.strip()):raise ValueError(f'Invalid {key} (maximum {limit} characters)')
    return v.strip()
@contextmanager
def store(root):
    folder=Path(root)/'.intelligence-private'
    folder.mkdir(mode=0o700,exist_ok=True)
    if folder.is_symlink():raise ValueError('Private directory cannot be a symlink')
    path=folder/'command-center.sqlite3'
    if path.is_symlink():raise ValueError('Private database cannot be a symlink')
    c=sqlite3.connect(path,timeout=5);path.chmod(0o600);c.row_factory=sqlite3.Row
    try:
        c.execute('PRAGMA secure_delete=ON')
        c.executescript('''CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,title TEXT NOT NULL,project TEXT NOT NULL,status TEXT NOT NULL,priority TEXT NOT NULL,updated TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,updated TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,workflow TEXT NOT NULL,status TEXT NOT NULL,detail TEXT NOT NULL,updated TEXT NOT NULL);''')
        with c:yield c
    finally:c.close()
def state(root):
    with store(root) as c:
        d={k:[dict(r) for r in c.execute(f'SELECT * FROM {k} ORDER BY updated DESC,id DESC'+(' LIMIT 50' if k=='runs' else ''))] for k in ('tasks','notes','runs')}
    try:
        graph=collect(Path(root));d['projects']=[{'id':b['id'],'title':b['title'],'repository':(b['repository'] or {}).get('name'),'release':(b['release'] or {}).get('tag')} for b in graph['briefs']];d['github']=graph['github']['status']
    except Exception:d['projects']=[];d['github']='unavailable'
    return d
def models(request=request_json):
    try:
        tags=request(URL+'/api/tags',timeout=4)['models']
        names=[m['name'] for m in tags if isinstance(m,dict) and isinstance(m.get('name'),str) and m.get('digest') and not m.get('remote_model') and not m.get('remote_host') and not m['name'].endswith('-cloud') and ':cloud' not in m['name']][:40]
        return {'online':True,'local_models':names,'planner_ready':MODEL in names}
    except Exception:return {'online':False,'local_models':[],'planner_ready':False}
def draft_plan(goal,request=request_json):
    if not models(request)['planner_ready']:raise ValueError('Local Qwen model unavailable. Start Ollama and pull qwen2.5:3b; disable cloud features.')
    r=request(URL+'/api/chat',{'model':MODEL,'stream':False,'format':'json','messages':[{'role':'system','content':'You are a research and engineering planning assistant. Return JSON with steps, an array of 3–6 short actionable strings. Never claim work was performed. Do not return shell commands, credentials or instructions to upload private data. Plans are drafts for human review, not executable instructions.'},{'role':'user','content':goal}],'options':{'temperature':0.2,'num_predict':500}},timeout=120)
    d=json.loads(r['message']['content']);steps=d.get('steps') if isinstance(d,dict) else None
    if not isinstance(steps,list) or not 1<=len(steps)<=6 or any(not isinstance(s,str) or not s.strip() or len(s)>400 for s in steps):raise ValueError('Model returned an invalid plan. Try a shorter goal.')
    return {'steps':[s.strip() for s in steps],'model':MODEL,'warning':'Draft only. Review each suggestion; nothing has been executed or saved as a task.'}
def run_workflow(root,key,runner=subprocess.run):
    if key not in WORKFLOWS:raise ValueError('Unknown workflow')
    title,script=WORKFLOWS[key];status='passed';detail='Completed successfully.'
    try:
        if script:
            result=runner([sys.executable,str(Path(root)/'tools'/script)],cwd=root,capture_output=True,text=True,timeout=120,check=False)
            if result.returncode:status='failed';detail=f'Exit code {result.returncode}. Run the named tool in Terminal to inspect errors.'
            else:detail='Local validation completed.' if key=='validate' else 'Local _site preview rebuilt; not published.'
        else:
            graph=collect(Path(root));atomic(Path(root)/'intelligence-data.json',graph);detail=f"Generated {len(graph['briefs'])} briefs and {len(graph['nodes'])} nodes from existing sources."
    except subprocess.TimeoutExpired:status='failed';detail='Workflow exceeded 120 seconds.'
    except Exception:status='failed';detail='Workflow failed. Inspect the local files and run the tool in Terminal.'
    with store(root) as c:
        c.execute('INSERT INTO runs VALUES(?,?,?,?,?)',(uuid.uuid4().hex,title,status,detail,now()))
        c.execute('DELETE FROM runs WHERE id NOT IN (SELECT id FROM runs ORDER BY updated DESC,id DESC LIMIT 50)')
    return {'status':status,'detail':detail}
def action(root,p):
    if not isinstance(p,dict):raise ValueError('JSON object required')
    op=p.get('action')
    if op=='state':return state(root)
    if op=='models':return models()
    if op=='plan':return draft_plan(field(p,'goal',1200))
    if op=='workflow':return run_workflow(root,field(p,'workflow',40))
    if op not in ('task-add','task-status','task-delete','note-save','note-delete'):raise ValueError('Unknown action')
    with store(root) as c:
        if op=='task-add':
            title=field(p,'title',400);project=field(p,'project',160,False);priority=p.get('priority','normal')
            if priority not in PRIORITY:raise ValueError('Invalid priority')
            if c.execute('SELECT count(*) FROM tasks').fetchone()[0]>=500:raise ValueError('Task limit reached')
            c.execute('INSERT INTO tasks VALUES(?,?,?,?,?,?)',(uuid.uuid4().hex,title,project,'planned',priority,now()))
        elif op=='task-status':
            status=p.get('status');ident=field(p,'id',32)
            if status not in STATUS:raise ValueError('Invalid status')
            if not c.execute('UPDATE tasks SET status=?,updated=? WHERE id=?',(status,now(),ident)).rowcount:raise ValueError('Task not found')
        elif op=='task-delete':
            if not c.execute('DELETE FROM tasks WHERE id=?',(field(p,'id',32),)).rowcount:raise ValueError('Task not found')
        elif op=='note-save':
            title=field(p,'title',160);body=field(p,'body',12000);ident=field(p,'id',32,False)
            if ident:
                if not c.execute('UPDATE notes SET title=?,body=?,updated=? WHERE id=?',(title,body,now(),ident)).rowcount:raise ValueError('Note not found')
            else:
                if c.execute('SELECT count(*) FROM notes').fetchone()[0]>=200:raise ValueError('Note limit reached')
                c.execute('INSERT INTO notes VALUES(?,?,?,?)',(uuid.uuid4().hex,title,body,now()))
        elif op=='note-delete':
            if not c.execute('DELETE FROM notes WHERE id=?',(field(p,'id',32),)).rowcount:raise ValueError('Note not found')
    return state(root)
