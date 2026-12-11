#!/usr/bin/env python3
"""Private semantic library. Index explicitly selected PDFs; no public export."""
import argparse, hashlib, json, math, re, sqlite3, struct, sys
from collections import Counter
from contextlib import contextmanager
from pathlib import Path
from research_agent import request_json, analyze

ROOT=Path(__file__).resolve().parents[1]
MODEL='embeddinggemma:latest'
CHAT='qwen2.5:3b'
URL='http://127.0.0.1:11434'
MAX_CHUNKS=6000

class LocalModels:
    def __init__(self, request=request_json): self.request=request
    def digest(self, model):
        result=self.request(URL+'/api/tags')
        for m in result['models']:
            if m.get('name')==model and m.get('digest') and not m.get('remote_model') and not m.get('remote_host'):
                return m['digest']
        raise ValueError(f'Local model unavailable: {model}. Pull it in Ollama first; disable cloud features.')
    def embed(self, texts):
        result=self.request(URL+'/api/embed',{'model':MODEL,'input':texts,'truncate':False},timeout=120)
        vectors=result['embeddings']
        if len(vectors)!=len(texts):raise ValueError('Embedding count mismatch')
        return [normalize(v) for v in vectors]

def normalize(v):
    if not isinstance(v,list) or not 1<=len(v)<=4096 or any(not isinstance(x,(int,float)) or not math.isfinite(x) for x in v):raise ValueError('Invalid embedding')
    norm=math.sqrt(sum(x*x for x in v))
    if not norm or not math.isfinite(norm):raise ValueError('Invalid embedding norm')
    return [x/norm for x in v]

def pack(v):return struct.pack('<'+'f'*len(v),*v)
def unpack(v):return struct.unpack('<'+'f'*(len(v)//4),v)
def words(s):return re.findall(r'[^\W_]+',s.casefold(),re.UNICODE)
def chunks(text):
    # Whitespace normalized, page boundaries retained, bounded character overlap.
    text=' '.join(text.split());start=0
    while start<len(text):
        end=min(start+900,len(text))
        if end<len(text):
            split=text.rfind(' ',start+600,end)
            if split>start:end=split
        part=text[start:end].strip()
        if len(part)>=40:yield part
        if end==len(text):break
        start=max(start+1,end-130)
        next_space=text.find(' ',start,end)
        if next_space>=0:start=next_space+1

@contextmanager
def db(root):
    folder=Path(root)/'.intelligence-private';folder.mkdir(mode=0o700,exist_ok=True)
    if folder.is_symlink():raise ValueError('Private directory must not be a symlink')
    path=folder/'semantic.sqlite3'
    if path.is_symlink():raise ValueError('Index must not be a symlink')
    conn=sqlite3.connect(path,timeout=10);path.chmod(0o600);conn.row_factory=sqlite3.Row
    try:
        conn.execute('PRAGMA foreign_keys=ON');conn.execute('PRAGMA secure_delete=ON')
        conn.executescript('''CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY,title TEXT NOT NULL,kind TEXT NOT NULL,pages INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS chunks (id INTEGER PRIMARY KEY AUTOINCREMENT,doc TEXT NOT NULL REFERENCES docs(id) ON DELETE CASCADE,page INTEGER NOT NULL,part INTEGER NOT NULL,text TEXT NOT NULL,vector BLOB NOT NULL);''')
        yield conn
    finally:conn.close()

def metadata(c):return dict(c.execute('SELECT key,value FROM meta').fetchall())
def ensure_model(c,digest):
    m=metadata(c)
    if m and (m.get('model')!=MODEL or m.get('digest')!=digest):raise ValueError('Embedding model changed. Clear the index explicitly, then reimport sources.')
    return m

def index_document(root,doc_id,title,kind,pages,entries,models=None):
    models=models or LocalModels();entries=list(entries)
    if not entries:raise ValueError('No extractable text of sufficient length. Scanned PDFs need separate OCR.')
    if len(entries)>MAX_CHUNKS:raise ValueError('Document exceeds chunk limit')
    with db(root) as c:
        if c.execute('SELECT 1 FROM docs WHERE id=?',(doc_id,)).fetchone():return {'id':doc_id,'status':'already indexed','chunks':0}
        digest=models.digest(MODEL);m=ensure_model(c,digest)
        if c.execute('SELECT count(*) FROM chunks').fetchone()[0]+len(entries)>MAX_CHUNKS:raise ValueError('Library limit reached (6000 chunks)')
        vectors=[]
        for i in range(0,len(entries),16):vectors.extend(models.embed([title[:180]+'\n'+e[2] for e in entries[i:i+16]]))
        if len(vectors)!=len(entries) or len({len(v) for v in vectors})!=1:raise ValueError('Embedding dimensions inconsistent')
        dim=len(vectors[0]);
        if m and int(m['dimension'])!=dim:raise ValueError('Embedding dimension changed; rebuild index')
        if models.digest(MODEL)!=digest:raise ValueError('Embedding model changed during indexing; retry')
        with c:
            c.execute('BEGIN IMMEDIATE');ensure_model(c,digest)
            if c.execute('SELECT count(*) FROM chunks').fetchone()[0]+len(entries)>MAX_CHUNKS:raise ValueError('Library limit reached')
            c.executemany('INSERT OR IGNORE INTO meta VALUES (?,?)',[('model',MODEL),('digest',digest),('dimension',str(dim))])
            c.execute('INSERT INTO docs VALUES (?,?,?,?)',(doc_id,title,kind,pages))
            c.executemany('INSERT INTO chunks(doc,page,part,text,vector) VALUES (?,?,?,?,?)',[(doc_id,p,i,s,pack(v)) for (p,i,s),v in zip(entries,vectors)])
        return {'id':doc_id,'status':'indexed','chunks':len(entries)}

def import_pdf(root,path,models=None):
    from pypdf import PdfReader
    path=Path(path).expanduser()
    if not path.is_file() or path.suffix.lower()!='.pdf' or path.stat().st_size>25*1024**2:raise ValueError('Choose a PDF file up to 25 MiB')
    raw=path.read_bytes();ident=hashlib.sha256(raw).hexdigest()
    import io
    reader=PdfReader(io.BytesIO(raw))
    if reader.is_encrypted:raise ValueError('Encrypted PDF not supported')
    if len(reader.pages)>150:raise ValueError('PDF limit: 150 pages')
    entries=[];empty=[]
    for page_no,page in enumerate(reader.pages,1):
        text=page.extract_text() or ''
        if len(text)>150000:raise ValueError('Extracted page too large')
        parts=list(chunks(text))
        if not parts:empty.append(page_no)
        entries.extend((page_no,i,s) for i,s in enumerate(parts,1))
        if len(entries)>MAX_CHUNKS:raise ValueError('Document exceeds chunk limit')
    result=index_document(root,ident,path.name,'PDF',len(reader.pages),entries,models)
    result['pages_without_indexable_text']=empty;return result

def import_portfolio(root,models=None):
    text=(Path(root)/'knowledge.js').read_text(encoding='utf-8');items=json.loads(text.split('=',1)[1].strip().removesuffix(';'))
    # Versioned snapshot; remove old snapshots via CLI if content changed.
    entries=[]
    for i,item in enumerate(items,1):
        entries.extend((i,j,s) for j,s in enumerate(chunks(item['title']+'\n'+item['text']),1))
    return index_document(root,hashlib.sha256(text.encode()).hexdigest(),'Portfolio knowledge snapshot','Portfolio record',len(items),entries,models)

def library(root):
    with db(root) as c:
        docs=[dict(r) for r in c.execute('SELECT d.*,count(c.id) AS chunks FROM docs d JOIN chunks c ON d.id=c.doc GROUP BY d.id ORDER BY d.title')]
        return {'documents':docs,'chunks':sum(d['chunks'] for d in docs),'model':metadata(c).get('model',MODEL)}

def remove(root,ident):
    with db(root) as c,c:
        if c.execute('DELETE FROM docs WHERE id=?',(ident,)).rowcount!=1:raise ValueError('Unknown document ID')
        if not c.execute('SELECT 1 FROM docs LIMIT 1').fetchone():c.execute('DELETE FROM meta')

def search(root,query,mode='hybrid',models=None):
    query=query.strip()
    if not 3<=len(query)<=500:raise ValueError('Enter a question of 3–500 characters')
    if mode not in ('hybrid','keyword','semantic'):raise ValueError('Unknown search mode')
    models=models or LocalModels()
    with db(root) as c:
        rows=c.execute('SELECT c.*,d.title,d.kind FROM chunks c JOIN docs d ON d.id=c.doc ORDER BY c.id').fetchall()
        if not rows:return []
        semantic=[];lexical=[]
        if mode!='keyword':
            digest=models.digest(MODEL);m=ensure_model(c,digest);v=models.embed([query])[0]
            if models.digest(MODEL)!=digest or len(v)!=int(m['dimension']):raise ValueError('Embedding model/dimension changed')
            semantic=sorted(((sum(x*y for x,y in zip(v,unpack(r['vector']))),i) for i,r in enumerate(rows)),key=lambda x:(-x[0],x[1]))
            semantic=[(s,i) for s,i in semantic if s>0][:30]
        if mode!='semantic':
            q=set(words(query));counts=[Counter(words(r['title']+' '+r['text'])) for r in rows];lengths=[sum(a.values()) for a in counts];avg=sum(lengths)/len(rows) or 1
            df={w:sum(w in a for a in counts) for w in q}
            for i,a in enumerate(counts):
                score=sum(math.log(1+(len(rows)-df[w]+.5)/(df[w]+.5))*a[w]*2.2/(a[w]+1.2*(.25+.75*lengths[i]/avg)) for w in q if a[w])
                if score>0:lexical.append((score,i))
            lexical.sort(key=lambda x:(-x[0],x[1]));lexical=lexical[:30]
        fused=Counter();cos={i:s for s,i in semantic};bm={i:s for s,i in lexical}
        for ranking in (semantic,lexical):
            for rank,(_,i) in enumerate(ranking,1):fused[i]+=1/(60+rank)
        out=[]
        for i,score in sorted(fused.items(),key=lambda x:(-x[1],x[0]))[:8]:
            r=rows[i];out.append({'id':r['id'],'document':r['doc'],'title':r['title'],'kind':r['kind'],'page':r['page'],'part':r['part'],'excerpt':r['text'],'cosine':round(cos[i],4) if i in cos else None,'bm25':round(bm[i],4) if i in bm else None,'rank_score':round(score,6)})
        return out

def action(root,payload):
    name=payload.get('action')
    if name=='library':return library(root)
    if name=='search':return {'results':search(root,payload['query'],payload.get('mode','hybrid'))}
    if name=='analyze':
        ids=payload['ids']
        if not isinstance(ids,list) or not 1<=len(ids)<=4 or any(type(i)!=int for i in ids) or len(set(ids))!=len(ids):raise ValueError('Choose one to four distinct search results')
        with db(root) as c:
            sources=[]
            for i in ids:
                r=c.execute('SELECT c.*,d.title,d.kind FROM chunks c JOIN docs d ON d.id=c.doc WHERE c.id=?',(i,)).fetchone()
                if r is None:raise ValueError('Selected source no longer exists; search again')
                sources.append({'title':r['title'],'kind':f"{r['kind']} {r['page']} · chunk {r['part']}",'excerpt':r['text']})
        LocalModels().digest(CHAT)
        return analyze(payload['query'],sources,CHAT)
    raise ValueError('Unknown semantic action')

def main():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    a=sub.add_parser('import-pdf');a.add_argument('pdf',nargs='+');sub.add_parser('import-portfolio');sub.add_parser('list');a=sub.add_parser('remove');a.add_argument('id');a=sub.add_parser('clear');a.add_argument('--yes',action='store_true');a=sub.add_parser('search');a.add_argument('query');a.add_argument('--mode',choices=['hybrid','keyword','semantic'],default='hybrid');args=p.parse_args()
    try:
        if args.command=='import-pdf':
            for path in args.pdf:print(json.dumps(import_pdf(ROOT,path),ensure_ascii=False,indent=2))
            return
        if args.command=='import-portfolio':result=import_portfolio(ROOT)
        elif args.command=='list':result=library(ROOT)
        elif args.command=='remove':remove(ROOT,args.id);result={'removed':args.id}
        elif args.command=='clear':
            if not args.yes:raise ValueError('Use clear --yes to delete the entire local semantic index')
            with db(ROOT) as c,c:c.execute('DELETE FROM docs');c.execute('DELETE FROM meta')
            result={'cleared':True}
        else:result=search(ROOT,args.query,args.mode)
        print(json.dumps(result,ensure_ascii=False,indent=2))
    except Exception as e:sys.exit(f'Semantic library: {e}')
if __name__=='__main__':main()
