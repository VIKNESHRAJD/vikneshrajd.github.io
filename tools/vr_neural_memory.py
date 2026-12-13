"""Opt-in local embeddings and hybrid retrieval for the encrypted Twin store."""
import base64, hashlib, hmac, json, math, secrets, struct, time, re
import vr_workloads as w

OPS={'neural_status','neural_index','neural_clear','neural_search','neural_ask'}
NETWORK={'neural_index','neural_search','neural_ask'}
BATCH=3
MAX_DIM=2048
SIGN=secrets.token_bytes(32)

def require(ok,msg):
    if not ok:raise ValueError(msg)

def model_identity(name):
    require(w.model_name(name),'Choose an installed local embedding model')
    models=w.api('GET','/api/tags').get('models',[])
    for m in models:
        if isinstance(m,dict) and m.get('name')==name and type(m.get('size')) is int and m['size']>0 and not m.get('remote_model') and not m.get('remote_host'):
            digest=m.get('digest','');require(isinstance(digest,str) and re.fullmatch(r'(?:sha256:)?[0-9a-f]{64}',digest),'Model digest unavailable')
            return digest
    raise ValueError('Embedding model not installed locally')

def vector(x):
    require(isinstance(x,list) and 1<=len(x)<=MAX_DIM and all(type(v) in (int,float) and math.isfinite(v) for v in x),'Invalid embedding vector')
    n=math.hypot(*x);require(math.isfinite(n) and n>0,'Zero or invalid embedding')
    return [v/n for v in x]

def pack(v):return base64.b64encode(struct.pack('<%df'%len(v),*v)).decode('ascii')
def unpack(v):
    require(isinstance(v,str) and len(v)<=11000,'Invalid cached vector')
    raw=base64.b64decode(v,validate=True);require(0<len(raw)<=MAX_DIM*4 and len(raw)%4==0,'Invalid cached vector')
    return vector(list(struct.unpack('<%df'%(len(raw)//4),raw)))

def embed(name,inputs):
    result=w.api('POST','/api/embed',{'model':name,'input':inputs,'truncate':False,'keep_alive':0},timeout=75)
    vs=result.get('embeddings');require(isinstance(vs,list) and len(vs)==len(inputs),'Incomplete embedding response')
    vs=[vector(v) for v in vs];require(len({len(v) for v in vs})==1,'Embedding dimensions differ');return vs

def eligible(s):return {i:r for i,r in s['records'].items() if r['status']!='archived'}
def prune(s):
    c=s.get('neural');
    if not c:return
    rows=eligible(s);c['vectors']={i:v for i,v in c['vectors'].items() if i in rows and v['revision']==rows[i]['revision']}

def status(s):
    prune(s);c=s.get('neural',{});return {'model':c.get('model',''),'indexed':len(c.get('vectors',{})),'eligible':len(eligible(s)),'dimensions':c.get('dimensions',0),'batch':BATCH}

def document(r):return json.dumps({k:r[k] for k in ('title','note','next','tags','kind','status')},ensure_ascii=False)

def index(s,name):
    prune(s);digest=model_identity(name);c=s.get('neural')
    if c:require(c['model']==name and c['digest']==digest,'Embedding model changed. Clear index before rebuilding.')
    else:c={'model':name,'digest':digest,'dimensions':0,'vectors':{}}
    rows=eligible(s);pending=[r for i,r in rows.items() if i not in c['vectors']][:BATCH]
    if pending:
        vs=embed(name,[document(r) for r in pending]);require(model_identity(name)==digest,'Embedding model changed during indexing')
        require(c['dimensions'] in (0,len(vs[0])),'Embedding dimensions changed. Clear index first.')
        c['dimensions']=len(vs[0]);c['vectors'].update({r['id']:{'revision':r['revision'],'vector':pack(v)} for r,v in zip(pending,vs)})
    s['neural']=c;return status(s)

def rank(s,q,mode):
    import vr_twin as t
    prune(s);c=s.get('neural');require(c and c['vectors'],'Build the semantic index first')
    name=c['model'];require(model_identity(name)==c['digest'],'Embedding model changed. Clear index before rebuilding.')
    query=embed(name,[q])[0];require(model_identity(name)==c['digest'],'Embedding model changed during search');require(len(query)==c['dimensions'],'Embedding dimensions changed')
    rows=eligible(s);sem=[];lex=[];tokens=t.words(q)
    for i,r in rows.items():
        v=c['vectors'].get(i)
        if v:
            vec=unpack(v['vector']);require(len(vec)==len(query),'Invalid cached dimensions')
            score=sum(a*b for a,b in zip(query,vec));sem.append((score,i))
        score=3*len(tokens&t.words(r['title']))+2*len(tokens&t.words(' '.join(r['tags'])))+len(tokens&t.words(r['note']+' '+r['next']))
        if score:lex.append((score,i))
    sem.sort(key=lambda p:(-p[0],p[1]));lex.sort(key=lambda p:(-p[0],p[1]));scores={}
    # Reciprocal rank fusion: rank values, not incomparable raw scores.
    for ordering in ([sem,lex] if mode=='hybrid' else [sem]):
        for n,(_,i) in enumerate(ordering,1):scores[i]=scores.get(i,0)+1/(60+n)
    selected=sorted(scores,key=lambda i:(-scores[i],i))[:5]
    return [rows[i] for i in selected],{i:round(v,4) for v,i in sem if i in selected}

def receipt(root,q,rows,expires):
    payload=json.dumps([str(root.resolve()),q,[[r['id'],r['revision']] for r in rows],expires],ensure_ascii=False,separators=(',',':')).encode()
    return hmac.new(SIGN,payload,hashlib.sha256).hexdigest()

def action(root,d):
    import vr_twin as t
    op=d['action']
    with t.LOCK:
        s=t.load(root)
        if op=='neural_status':return status(s)
        require(d.get('confirm') is True,'Explicit approval required')
        if op=='neural_clear':s.pop('neural',None);t.save(root,s);return status(s)
        if op=='neural_index':out=index(s,d.get('model'));t.save(root,s);return out
        q=t.text(d.get('query'),500,1)
        if op=='neural_search':
            mode=d.get('mode');require(mode in ('semantic','hybrid'),'Invalid search mode')
            rows,similarity=rank(s,q,mode);exp=int(time.time())+600
            return {'sources':rows,'similarity':similarity,'receipt':receipt(root,q,rows,exp),'expires':exp,'coverage':status(s)}
        require(op=='neural_ask','Invalid neural operation')
        reviewed=d.get('reviewed');exp=d.get('expires');sig=d.get('receipt');require(isinstance(reviewed,list) and 1<=len(reviewed)<=5 and type(exp) is int and time.time()<=exp<=time.time()+600 and isinstance(sig,str) and len(sig)==64,'Search again and review evidence')
        rows=[];active=eligible(s)
        for pair in reviewed:
            require(isinstance(pair,list) and len(pair)==2 and isinstance(pair[0],str),'Invalid reviewed evidence')
            r=active.get(pair[0]);require(r and r['revision']==pair[1],'Evidence changed; search again and review');rows.append(r)
        require(hmac.compare_digest(sig,receipt(root,q,rows,exp)),'Evidence approval invalid; search again')
    return {'answer':t.answer_local(q,rows,d.get('model')),'sources':rows}
