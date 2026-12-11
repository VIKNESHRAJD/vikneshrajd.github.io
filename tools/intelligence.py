#!/usr/bin/env python3
"""Read-only portfolio agents. No LLM, no shell execution, no private repositories."""
import argparse, hashlib, json, re, os, tempfile
from pathlib import Path
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlsplit, urlencode, quote
from urllib.request import urlopen, Request
ROOT=Path(__file__).resolve().parents[1]
OWNER='vikneshrajd'
PROJECTS=['datapilot-ai','dna-variant-hmm','aquatic-ai','deepfake-detection','neuromath','web-applications','iot-wearable-safety']
RESEARCH={'aquatic-bioacoustics':'P3','wearable-fire-safety':'P7','gene-disjoint-evaluation':'P2','audio-recording-splits':'P3','reproducible-agent-workflows':'P1'}
def utc():return datetime.now(timezone.utc).isoformat()
def atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',dir=path.parent,delete=False) as f:
        name=f.name;json.dump(data,f,ensure_ascii=False,indent=2);f.write('\n')
    try:os.replace(name,path)
    finally:
        if os.path.exists(name):os.unlink(name)
def read_json(path):return json.loads(path.read_text(encoding='utf-8'))
def clean(s,n=2000):return ' '.join(str(s or '').split())[:n]
def github_name(url):
    u=urlsplit(url);parts=u.path.strip('/').split('/')
    return parts[1].lower() if u.scheme=='https' and u.netloc.lower()=='github.com' and len(parts)==2 and parts[0].lower()==OWNER and re.fullmatch(r'[A-Za-z0-9_.-]+',parts[1]) else None
class Heading(HTMLParser):
    def __init__(self):super().__init__();self.active=False;self.done=False;self.parts=[]
    def handle_starttag(self,tag,attrs):
        if tag=='h1' and not self.done:self.active=True
    def handle_endtag(self,tag):
        if tag=='h1' and self.active:self.active=False;self.done=True
    def handle_data(self,data):
        if self.active:self.parts.append(data)
def collect(root):
    raw=(root/'knowledge.js').read_text(encoding='utf-8');docs=json.loads(raw.split('=',1)[1].strip().removesuffix(';'))
    if not isinstance(docs,list) or len(docs)>50 or len({d['id'] for d in docs})!=len(docs):raise ValueError('Invalid knowledge records')
    data=None;state='not available';p=root/'github-data.json'
    if p.exists():
        try:
            candidate=read_json(p)
            if candidate['schema']!=1 or candidate['owner'].lower()!=OWNER or not isinstance(candidate['repos'],list) or not isinstance(candidate['releases'],list):raise ValueError('Invalid snapshot')
            data=candidate;state='snapshot available' if data.get('complete') else 'partial snapshot'
        except (ValueError,KeyError,TypeError,AttributeError):state='invalid snapshot; ignored'
    repos={}
    for r in (data or {}).get('repos',[]):
        if r.get('private') is True:continue
        key=github_name(str(r.get('html_url') or ''))
        if key and key==str(r.get('name','')).lower():repos[key]=r
    release_map={}
    for r in (data or {}).get('releases',[]):
        key=str(r.get('repo','')).lower();repo=repos.get(key)
        if not repo or r.get('draft') or not r.get('published_at'):continue
        tag=clean(r.get('tag'),100);date=clean(r.get('published_at'),40)
        if tag and (key not in release_map or date>release_map[key]['published_at']):release_map[key]={'tag':tag,'published_at':date,'prerelease':bool(r.get('prerelease')),'url':repo['html_url']+'/releases/tag/'+quote(tag,safe='')}
    nodes=[];edges=[];briefs=[];topics={};ids=set()
    def node(id,kind,label,**extra):
        if id not in ids:ids.add(id);nodes.append(dict(id=id,kind=kind,label=label,**extra))
    def edge(a,b,relation):
        if a in ids and b in ids:edges.append(dict(source=a,target=b,relation=relation))
    for d in docs:
        id=d['id']
        if not re.fullmatch(r'P[1-7]',id):continue
        slug=PROJECTS[int(id[1:])-1];url=f'projects/{slug}.html';key=github_name(d['url']);repo=repos.get(key)
        text=clean(d['text'],3500);title=clean(d['title'],200)
        technologies=re.search(r'Technologies:\s*(.*?)(?:\.\s*$|$)',text)
        terms=[clean(t,70) for t in technologies.group(1).split(',')][:12] if technologies else []
        node(id,'project',title,detail=text,url=url)
        for term in terms:
            if not term:continue
            normalized=term.casefold();tid='T'+hashlib.sha256(normalized.encode()).hexdigest()[:14];topics[tid]=term
            node(tid,'topic',term,detail='Technology explicitly listed in the curated project record.');edge(id,tid,'lists technology')
        brief={'id':id,'title':title,'text':text,'url':url,'technologies':terms,'repository':None,'release':None}
        if repo:
            brief['repository']={'name':repo['name'],'url':repo['html_url'],'pushed_at':clean(repo.get('pushed_at'),40),'language':clean(repo.get('language'),80),'archived':bool(repo.get('archived'))};brief['release']=release_map.get(key)
        briefs.append(brief)
    for slug,pid in RESEARCH.items():
        f=root/'research'/f'{slug}.html'
        if not f.exists():continue
        h=Heading();h.feed(f.read_text(encoding='utf-8'));title=clean(' '.join(h.parts),250)
        if title:
            rid='R-'+slug;node(rid,'research',title,detail='Portfolio library record; see original for its status and scope.',url=f'research/{slug}.html');edge(pid,rid,'related library record')
    return {'schema':1,'generated_at':utc(),'knowledge_sha256':hashlib.sha256(raw.encode()).hexdigest(),'github':{'status':state,'snapshot_at':(data or {}).get('generated_at'),'repositories_in_snapshot':len(repos),'release_scope':(data or {}).get('release_scope')},'agents':[{'name':'Knowledge curator','status':'complete','detail':f'{len(briefs)} curated projects'},{'name':'Repository observer','status':state,'detail':f'{len(repos)} public repository records'},{'name':'Research mapper','status':'complete','detail':f'{len(topics)} explicitly listed technologies'},{'name':'Documentation builder','status':'complete','detail':f'{len(briefs)} source-linked briefs'}],'nodes':nodes,'edges':edges,'briefs':briefs}
def discover(query,since='2025-01-01',get=None):
    if not 1<=len(query)<=200:raise ValueError('Query must be 1–200 characters')
    datetime.strptime(since,'%Y-%m-%d');params={'query.bibliographic':query,'filter':'from-pub-date:'+since,'rows':10,'select':'DOI,title,container-title,published,type'}
    url='https://api.crossref.org/works?'+urlencode(params)
    if get is None:
        def get(u):
            with urlopen(Request(u,headers={'User-Agent':'VR-Portfolio-Research/4.0 (manual metadata lookup)'}),timeout=20) as response:return json.load(response)
    items=get(url)['message']['items'];out=[];seen=set()
    for x in items:
        doi=x.get('DOI','');title=clean((x.get('title') or [''])[0],500)
        if not isinstance(doi,str) or not re.fullmatch(r'10\.\d{4,9}/[^\s]+',doi) or not title or doi.lower() in seen:continue
        seen.add(doi.lower());out.append({'title':title,'doi':doi,'url':'https://doi.org/'+quote(doi,safe='/'),'venue':clean((x.get('container-title') or [''])[0],200),'date':x.get('published',{}).get('date-parts',[[]])[0],'type':clean(x.get('type'),80)})
    return {'source':'Crossref metadata (candidate reading list, not verified relevance or full text)','query':query,'generated_at':utc(),'items':out}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=ROOT);p.add_argument('--discover');p.add_argument('--since',default='2025-01-01');a=p.parse_args();root=a.root.resolve()
    if a.discover:
        result=discover(a.discover,a.since);dest=root/'.intelligence-private'/'reading-list.json';atomic(dest,result);print(f'{len(result["items"])} candidate records saved privately to {dest}');return
    report=collect(root);atomic(root/'intelligence-data.json',report);print(f'Intelligence: {len(report["nodes"])} nodes, {len(report["edges"])} edges, {len(report["briefs"])} briefs; GitHub {report["github"]["status"]}.')
if __name__=='__main__':main()
