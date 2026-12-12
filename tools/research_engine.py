"""Private research registry: structured user-entered evidence, not scientific verification."""
import json, math, re, sqlite3, uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

SCHEMA = {
    'paper': {'title':450,'doi':250,'venue':200,'year':10,'method':1800,'dataset':500,'findings':2200,'limitations':2200,'evidence':2200},
    'gap': {'title':200,'evidence':2200,'proposal':2200,'validation':1200},
    'dataset': {'title':200,'version':150,'source':500,'size':150,'license':200,'split':1000,'notes':1800},
    'model': {'title':200,'architecture':1800,'baseline':200,'rationale':1800,'constraints':1000},
    'hypothesis': {'title':200,'prediction':1800,'protocol':1800,'criterion':1000,'evidence':1800},
    'experiment': {'title':200,'model':200,'dataset':350,'protocol':500,'metric':100,'unit':40,'direction':10,'value':50,'evidence':1800,'notes':1200},
}
STATUS={'paper':('candidate','reviewing','reviewed'),'gap':('proposed','investigating','supported','rejected'),'dataset':('planned','available','validated'),'model':('proposed','baseline','implemented'),'hypothesis':('proposed','testing','supported','rejected'),'experiment':('planned','running','completed','failed')}
DOI=re.compile(r'10\.\d{4,9}/[^\s<>]+',re.I)

def now(): return datetime.now(timezone.utc).isoformat(timespec='seconds')
def string(value,limit,required=False):
    if not isinstance(value,str) or len(value)>limit or (required and not value.strip()) or '\x00' in value:raise ValueError(f'Invalid text (maximum {limit} characters)')
    return value.strip()
def uid():return uuid.uuid4().hex

@contextmanager
def store(root):
    folder=Path(root)/'.intelligence-private';folder.mkdir(mode=0o700,exist_ok=True)
    if folder.is_symlink():raise ValueError('Private directory cannot be a symlink')
    path=folder/'research-engine.sqlite3'
    if path.is_symlink():raise ValueError('Private database cannot be a symlink')
    c=sqlite3.connect(path,timeout=5);path.chmod(0o600);c.row_factory=sqlite3.Row
    try:
        c.execute('PRAGMA foreign_keys=ON');c.execute('PRAGMA secure_delete=ON')
        c.executescript('''CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,title TEXT NOT NULL,objective TEXT NOT NULL,updated TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,project TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,kind TEXT NOT NULL,status TEXT NOT NULL,data TEXT NOT NULL,updated TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_project ON records(project,kind);''')
        with c:
            c.execute('BEGIN IMMEDIATE');yield c
    finally:c.close()

def project(c,pid):
    r=c.execute('SELECT * FROM projects WHERE id=?',(pid,)).fetchone()
    if not r:raise ValueError('Unknown project')
    return dict(r)
def rows(c,pid):
    return [{**dict(r),'data':json.loads(r['data'])} for r in c.execute('SELECT * FROM records WHERE project=? ORDER BY updated DESC,id',(pid,))]

def validate_record(kind,status,data):
    if kind not in SCHEMA or status not in STATUS[kind] or not isinstance(data,dict) or set(data)-set(SCHEMA[kind]):raise ValueError('Invalid record type, status or fields')
    d={k:string(data.get(k,''),n,k=='title') for k,n in SCHEMA[kind].items()}
    if kind=='paper':
        if d['doi'] and not DOI.fullmatch(d['doi']):raise ValueError('Enter a bare DOI, e.g. 10.1234/example')
        if d['year'] and not re.fullmatch(r'\d{4}',d['year']):raise ValueError('Year must contain four digits')
    if kind=='experiment':
        if d['direction'] not in ('','higher','lower'):raise ValueError('Invalid metric direction')
        if d['value']:
            try:v=float(d['value'])
            except ValueError:raise ValueError('Metric value must be a finite number') from None
            if not math.isfinite(v):raise ValueError('Metric value must be finite')
        if status=='completed' and not all(d[k] for k in ('model','dataset','protocol','metric','unit','direction','value','evidence')):raise ValueError('Completed experiments require model, dataset/version, evaluation protocol, metric, unit, direction, value and evidence reference')
    return d

def candidates(root):
    p=Path(root)/'.intelligence-private'/'agent-reading-list.json'
    if not p.exists():return []
    if p.is_symlink() or p.stat().st_size>2_000_000:raise ValueError('Invalid reading-list file')
    obj=json.loads(p.read_text(encoding='utf-8'));out=[];seen=set()
    if not isinstance(obj,dict) or not isinstance(obj.get('items'),list):raise ValueError('Invalid reading-list format')
    for r in obj['items'][:10]:
        if not isinstance(r,dict):continue
        doi=r.get('doi','');title=r.get('title','');date=r.get('date',[])
        if not isinstance(doi,str) or len(doi)>250 or not DOI.fullmatch(doi) or doi.casefold() in seen or not isinstance(title,str) or not title.strip():continue
        seen.add(doi.casefold());out.append({'title':title[:450],'doi':doi,'venue':str(r.get('venue',''))[:200],'year':str(date[0]) if isinstance(date,list) and date and re.fullmatch(r'\d{4}',str(date[0])) else ''})
    return out

def comparisons(records):
    # Exact protocol keys; no conversion or ranking across incomparable experiments.
    groups={}
    for r in records:
        if r['kind']!='experiment' or r['status']!='completed':continue
        d=r['data'];key=tuple(d[k] for k in ('dataset','protocol','metric','unit','direction'))
        groups.setdefault(key,[]).append({'title':d['title'],'model':d['model'],'value':float(d['value']),'evidence':d['evidence']})
    return [{'dataset':k[0],'protocol':k[1],'metric':k[2],'unit':k[3],'direction':k[4],'runs':sorted(v,key=lambda x:x['value'],reverse=k[4]=='higher')} for k,v in groups.items()]

def report(p,records):
    lines=['VR RESEARCH INTELLIGENCE / PRIVATE REPORT',f'Generated (UTC): {now()}',f'Project: {p["title"]}',f'Objective: {p["objective"] or "Not recorded"}', 'All records are user-entered or imported metadata. Scientific claims, novelty, and evaluation equivalence require human verification.','']
    for kind in SCHEMA:
        lines.extend([kind.upper()+' RECORDS','-'*30])
        subset=[r for r in records if r['kind']==kind]
        if not subset:lines.append('No records.')
        for r in subset:
            lines.append(f'{r["data"]["title"]} [{r["status"]}]')
            for k,v in r['data'].items():
                if k!='title' and v:lines.append(f'  {k}: {v}')
            lines.append('')
    lines.append('METRIC GROUPS (exact recorded dataset, protocol, metric, unit, direction)')
    for g in comparisons(records):
        lines.append(f'{g["dataset"]} | {g["protocol"]} | {g["metric"]} ({g["unit"]}, {g["direction"]} better)')
        for r in g['runs']:lines.append(f'  {r["model"]} / {r["title"]}: {r["value"]:.10g} — {r["evidence"]}')
    return '\n'.join(lines)+'\n'

def action(root,payload):
    if not isinstance(payload,dict):raise ValueError('JSON object required')
    op=payload.get('action');pid=string(payload.get('project',''),40)
    with store(root) as c:
        if op=='project-save':
            title=string(payload.get('title',''),200,True);objective=string(payload.get('objective',''),3000)
            if pid:project(c,pid);c.execute('UPDATE projects SET title=?,objective=?,updated=? WHERE id=?',(title,objective,now(),pid))
            else:
                if c.execute('SELECT count(*) FROM projects').fetchone()[0]>=30:raise ValueError('Project limit reached (30)')
                pid=uid();c.execute('INSERT INTO projects VALUES(?,?,?,?)',(pid,title,objective,now()))
        elif op=='project-delete':
            project(c,pid)
            if payload.get('confirm') is not True:raise ValueError('Confirm permanent project and record deletion')
            c.execute('DELETE FROM projects WHERE id=?',(pid,));pid=''
        elif op in ('record-save','record-delete','import-candidates','report'):
            p=project(c,pid)
            if op=='report':return {'report':report(p,rows(c,pid))}
            if op=='import-candidates':
                selected=payload.get('dois');available={r['doi'].casefold():r for r in candidates(root)}
                if not isinstance(selected,list) or not 1<=len(selected)<=10 or any(not isinstance(v,str) or v.casefold() not in available for v in selected):raise ValueError('Select available reading-list DOIs')
                existing={r['data']['doi'].casefold() for r in rows(c,pid) if r['kind']=='paper' and r['data']['doi']}
                for doi in dict.fromkeys(v.casefold() for v in selected):
                    if doi in existing:continue
                    if c.execute('SELECT count(*) FROM records WHERE project=?',(pid,)).fetchone()[0]>=300:raise ValueError('Project record limit reached (300)')
                    d=validate_record('paper','candidate',available[doi]);c.execute('INSERT INTO records VALUES(?,?,?,?,?,?)',(uid(),pid,'paper','candidate',json.dumps(d,ensure_ascii=False),now()))
            else:
                rid=string(payload.get('id',''),40)
                old=c.execute('SELECT * FROM records WHERE id=? AND project=?',(rid,pid)).fetchone() if rid else None
                if rid and not old:raise ValueError('Unknown record in this project')
                if op=='record-delete':
                    if not old:raise ValueError('Record required')
                    c.execute('DELETE FROM records WHERE id=?',(rid,))
                else:
                    kind=payload.get('kind');status=payload.get('status')
                    if not isinstance(kind,str) or not isinstance(status,str):raise ValueError('Invalid type/status')
                    d=validate_record(kind,status,payload.get('data'))
                    if old and old['kind']!=kind:raise ValueError('Cannot change record type')
                    if kind=='paper' and d['doi'] and any(r['kind']=='paper' and r['id']!=rid and r['data']['doi'].casefold()==d['doi'].casefold() for r in rows(c,pid)):raise ValueError('DOI already exists in this project')
                    if old:c.execute('UPDATE records SET status=?,data=?,updated=? WHERE id=?',(status,json.dumps(d,ensure_ascii=False),now(),rid))
                    else:
                        if c.execute('SELECT count(*) FROM records WHERE project=?',(pid,)).fetchone()[0]>=300:raise ValueError('Project record limit reached (300)')
                        c.execute('INSERT INTO records VALUES(?,?,?,?,?,?)',(uid(),pid,kind,status,json.dumps(d,ensure_ascii=False),now()))
        elif op=='candidates':return {'items':candidates(root)}
        elif op!='state':raise ValueError('Unknown research engine action')
        projects=[dict(r) for r in c.execute('SELECT * FROM projects ORDER BY updated DESC,id')]
        if not pid and projects:pid=projects[0]['id']
        if pid:project(c,pid)
        records=rows(c,pid) if pid else []
        return {'projects':projects,'selected':pid,'records':records,'comparisons':comparisons(records),'schema':SCHEMA,'statuses':STATUS}
