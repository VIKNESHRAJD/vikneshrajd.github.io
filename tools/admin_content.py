"""Local-only structured content editor. Public HTML and JS remain static."""
import copy, hashlib, json, os, re, tempfile, shutil
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlsplit
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
SLUGS=['datapilot-ai','dna-variant-hmm','aquatic-ai','deepfake-detection','neuromath','web-applications','iot-wearable-safety']
RESEARCH=['aquatic-bioacoustics','wearable-fire-safety','gene-disjoint-evaluation','audio-recording-splits','reproducible-agent-workflows']
CATEGORIES=['AI Engineering','Research','Deep Learning','Engineering']
def js_read(s,name):
    return json.loads(re.search(r'^const '+name+r'=(.*?);\n',s,re.M|re.S).group(1))
def js_write(s,name,value):
    return re.sub(r'^const '+name+r'=.*?;\n',lambda _:f'const {name}='+json.dumps(value,ensure_ascii=False,indent=2).replace('</','<\\/')+';\n',s,count=1,flags=re.M|re.S)
def page(root,f):return BeautifulSoup((root/f).read_text(encoding='utf-8'),'html.parser')
def get(s,q):return s.select_one(q).get_text().strip()
def put(s,q,value):s.select_one(q).string=value
def text(node,value):node.string=value
def load(root=ROOT):
    s=(root/'app.js').read_text();home=page(root,'index.html');p=js_read(s,'projects');skills=js_read(s,'skills');
    profile={'tagline':get(home,'.hero-copy .lead'),'bio':get(home,'.story-copy > p:first-child'),'education':get(home,'.story-copy > p.muted'),'contact_intro':get(home,'#contact .lead')}
    for i,r in enumerate(p):
        c=page(root,'projects/'+SLUGS[i]+'.html');r.setdefault('url','');r['case']={k:get(c,q) for k,q in [('headline','.case-intro h1'),('overview','#overview .case-large'),('architecture','#architecture .case-large'),('evaluation','#evaluation .case-large'),('limitations','.case-note p')]};r['case']['stages']=[{'name':b.select('span')[1].get_text(),'description':d.get_text().strip()} for b,d in zip(c.select('.stage-button'),c.select('.stage-detail p'))]
    records=[]
    archive=page(root,'research/index.html');cards={x.a['href']:x for x in archive.select('.research-card')}
    for slug in RESEARCH:
        c=page(root,'research/'+slug+'.html');card=cards[slug+'.html'];records.append({'title':get(card,'h2'),'summary':get(c,'.article-hero .case-description'),'topics':get(c,'.article-hero .status-line'),'reference':get(c,'#referenceText'),'sections':[{'heading':get(x,'h2'),'body':get(x,'p:not(.eyebrow)')} for x in c.select('.article-body .article-section') if x.get('id')!='reference']})
    return {'profile':profile,'projects':p,'skills':skills,'research':records}
def tracked():return ['app.js','knowledge.js','index.html','projects/index.html','research/index.html']+[f'projects/{s}.html' for s in SLUGS]+[f'research/{s}.{ext}' for s in RESEARCH for ext in ('html','txt')]
def revision(root=ROOT):
    h=hashlib.sha256()
    for f in tracked():h.update(f.encode());h.update((root/f).read_bytes())
    return h.hexdigest()
def validate(new,old):
    def same(n,o,path='content'):
        if type(n)!=type(o):raise ValueError(f'{path}: invalid type')
        if isinstance(o,dict):
            if n.keys()!=o.keys():raise ValueError(f'{path}: invalid fields')
            for k in o:same(n[k],o[k],path+'.'+k)
        elif isinstance(o,list):
            if path.endswith('.tags') or re.fullmatch(r'content.skills.\d+.1',path):
                if not 1<=len(n)<=40 or not all(isinstance(x,str) and 0<len(x.strip())<=100 for x in n):raise ValueError(f'{path}: enter 1–40 short items')
            else:
                if len(n)!=len(o):raise ValueError(f'{path}: record counts are fixed in this version')
                for i,(a,b) in enumerate(zip(n,o)):same(a,b,f'{path}.{i}')
        elif isinstance(o,str):
            if len(n)>12000 or '\x00' in n or (not n.strip() and not path.endswith('.url')):raise ValueError(f'{path}: invalid text')
    same(new,old)
    titles=[p['title'].strip().casefold() for p in new['projects']]
    if len(set(titles))!=len(titles):raise ValueError('Project titles must be unique')
    for p,o in zip(new['projects'],old['projects']):
        if p['category'] not in CATEGORIES or p['shape']!=o['shape']:raise ValueError('Invalid project category or shape')
        if p['url']:
            u=urlsplit(p['url']);
            if u.scheme!='https' or u.netloc.lower()!='github.com' or not re.fullmatch(r'/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/?',u.path) or u.query or u.fragment:raise ValueError('Repository URL must be https://github.com/owner/repository')
    if len(json.dumps(new))>500000:raise ValueError('Content is too large')
def set_meta(s,title,desc):
    s.title.string=title
    for a in s.select('meta[name="description"],meta[property="og:description"]'):a['content']=desc
    for a in s.select('meta[property="og:title"]'):a['content']=title

def render(new,root=ROOT):
    old=load(root);validate(new,old);out={};home=page(root,'index.html');archive=page(root,'projects/index.html');library=page(root,'research/index.html');profile=new['profile'];
    for q,k in [('.hero-copy .lead','tagline'),('.story-copy > p:first-child','bio'),('.story-copy > p.muted','education'),('#contact .lead','contact_intro')]:
        if profile[k]!=old['profile'][k]:put(home,q,profile[k])
    knowledge=json.loads((root/'knowledge.js').read_text().split('=',1)[1].strip().removesuffix(';'));by_id={x['id']:x for x in knowledge};
    pjs=[];links={};titles={};
    for i,(p,slug) in enumerate(zip(new['projects'],SLUGS)):
        pjs.append({k:v for k,v in p.items() if k!='case' and (k!='url' or v)});links[p['title']]='projects/'+slug+'.html';titles[slug+'.html']=p['title'];c=page(root,'projects/'+slug+'.html');case=p['case'];summary=f"{p['desc']} {p['focus']} Status: {p['status']}. Technologies: {', '.join(p['tags'])}."
        put(c,'.case-intro h2',p['title']);
        if case['headline']!=old['projects'][i]['case']['headline']:put(c,'.case-intro h1',case['headline'])
        put(c,'.case-intro .case-description',p['desc']);put(c,'.case-intro .eyebrow',f'SELECTED WORK / {i+1:02d} / {p["category"]}')
        stat=c.select_one('.case-intro .status-line');stat.clear();dot=c.new_tag('span',attrs={'class':'dot'});stat.append(dot);stat.append(p['status']);tags=c.select_one('.case-intro .tags');tags.clear()
        for item in p['tags']:
            tag=c.new_tag('span',attrs={'class':'tag'});tag.string=item;tags.append(tag)
        for q,k in [('#overview .case-large','overview'),('#architecture .case-large','architecture'),('#evaluation .case-large','evaluation'),('.case-note p','limitations')]:put(c,q,case[k])
        for b,d,stage in zip(c.select('.stage-button'),c.select('.stage-detail p'),case['stages']):b.select('span')[1].string=stage['name'];d.string=stage['description']
        for group in c.select('.case-intro .actions,#status .actions'):
            for a in group.select('a[href^="https://github.com/"]'):a.decompose()
            if p['url']:
                a=c.new_tag('a',href=p['url'],attrs={'class':'pill primary','target':'_blank','rel':'noopener noreferrer'});a.string='View repository ↗';group.append(a)
        set_meta(c,p['title']+' | Vikneshraj D',p['desc']);out['projects/'+slug+'.html']=c
        card=archive.select_one(f'.directory-card a[href="{slug}.html"]').parent;card['data-category']=p['category'];card['data-search']=' '.join([p['title'],p['category'],p['desc'],p['status'],*p['tags']]);put(card,'.directory-copy h2',p['title']);put(card,'.directory-copy .eyebrow',f'{i+1:02d} / {p["category"]}');put(card,'.directory-copy p:not(.eyebrow):not(.directory-status)',p['desc']);put(card,'.directory-status',p['status'])
        fallback=home.select_one(f'.static-project a[href="projects/{slug}.html"]').parent;put(fallback,'h3',p['title']);put(fallback,'p',summary)
        for a in fallback.select('a[href^="https://github.com/"]'):a.decompose()
        if p['url']:
            a=home.new_tag('a',href=p['url']);a.string='Repository ↗';fallback.append(a)
        d=by_id[f'P{i+1}']
        if any(p[k]!=old['projects'][i][k] for k in ('title','desc','focus','status','tags','url')):
            d.update(title=p['title'],text=summary,url=p['url'] or links[p['title']]);d['keywords']=list(dict.fromkeys(d['keywords']+p['tags']+p['title'].split()))
    for c in out.values():
        for a in c.select('.case-pagination a'):a.strong.string=titles[a['href']]
    for i,(r,slug) in enumerate(zip(new['research'],RESEARCH)):
        c=page(root,'research/'+slug+'.html');card=library.select_one(f'.research-card a[href="{slug}.html"]').parent
        if r['title']!=old['research'][i]['title']:put(c,'.article-hero h1',r['title'] if r['title'].endswith('.') else r['title']+'.')
        put(c,'.article-hero .case-description',r['summary']);put(c,'.article-hero .status-line',r['topics']);put(c,'#referenceText',r['reference']);
        for j,(section,record) in enumerate(zip([x for x in c.select('.article-body .article-section') if x.get('id')!='reference'],r['sections'])):
            put(section,'h2',record['heading']);put(section,'p:not(.eyebrow)',record['body']);nav=c.select_one(f'.article-aside a[href="#section-{j+1}"]');nav.string=record['heading']
        set_meta(c,r['title']+' | Vikneshraj D',r['summary']);out['research/'+slug+'.html']=c;out['research/'+slug+'.txt']=r['reference']+'\n'
        put(card,'h2',r['title']);put(card,'a > p',r['summary']);put(card,'.research-card-bottom span:first-child',r['topics']);card['data-search']=' '.join([r['title'],r['summary'],r['topics'],get(card,'.research-card-top .eyebrow')]);
        if i<2:home.select('#research .paper h3')[i].string=r['title']
    if any(profile[k]!=old['profile'][k] for k in ('education','bio')):by_id['E1']['text']='Vikneshraj D. '+profile['education']+' '+profile['bio']
    if new['research'][:2]!=old['research'][:2]:by_id['C1']['text']='\n\n'.join(r['reference'] for r in new['research'][:2])
    if new['skills']!=old['skills']:by_id['S1']['text']='; '.join(name+': '+', '.join(items) for name,items in new['skills'])+'. These include ongoing learning areas, not a claim of expert proficiency.'
    app=(root/'app.js').read_text();app=js_write(app,'projects',pjs);app=js_write(app,'showcaseLinks',links);app=js_write(app,'skills',new['skills']);
    topics="const topics=[{title:'About me',text:"+json.dumps(by_id['E1']['text'],ensure_ascii=False)+",tags:['Education','Research','Engineering']},...projects,"+','.join(json.dumps(x,ensure_ascii=False) for x in [{'title':'Conferences','text':by_id['C1']['text'],'tags':['2025','2024'],'anchor':'#research'},{'title':'Technical skills','text':by_id['S1']['text'],'tags':['AI','Data Science','Engineering'],'anchor':'#skills'},{'title':'Collaborate','text':by_id['L1']['text'],'tags':['Contact'],'anchor':'#contact'}])+'];\n';app=re.sub(r'^const topics=.*?;\n',lambda _:topics,app,count=1,flags=re.M|re.S)
    out.update({'index.html':home,'projects/index.html':archive,'research/index.html':library,'app.js':app,'knowledge.js':'export const KNOWLEDGE = '+json.dumps(knowledge,ensure_ascii=False,indent=2)+';\n'})
    # Avoid rewriting unrelated pages, and keep existing visual markup where not edited.
    wanted=set();changed_projects=[i for i,(a,b) in enumerate(zip(new['projects'],old['projects'])) if a!=b];changed_research=[i for i,(a,b) in enumerate(zip(new['research'],old['research'])) if a!=b]
    if changed_projects:
        wanted.update(('index.html','projects/index.html','app.js','knowledge.js'))
        wanted.update(f'projects/{SLUGS[i]}.html' for i in changed_projects)
        if any(new['projects'][i]['title']!=old['projects'][i]['title'] for i in changed_projects):wanted.update(f'projects/{s}.html' for s in SLUGS)
    if changed_research:
        wanted.add('research/index.html');wanted.update(f'research/{RESEARCH[i]}.{ext}' for i in changed_research for ext in ('html','txt'))
        if any(i<2 for i in changed_research):wanted.update(('index.html','app.js','knowledge.js'))
    if profile!=old['profile']:wanted.update(('index.html','app.js','knowledge.js'))
    if new['skills']!=old['skills']:wanted.update(('app.js','knowledge.js'))
    return {f:str(v).encode('utf-8') for f,v in out.items() if f in wanted}
def write_atomic(path,data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:f.write(data);temp=Path(f.name)
    try:os.replace(temp,path)
    finally:temp.unlink(missing_ok=True)
def save(new,expected,root=ROOT):
    if expected!=revision(root):raise ValueError('Files changed since loading. Reload before saving.')
    if new==load(root):return {'changed':0,'revision':expected,'backup':None}
    rendered=render(new,root);changes={f:b for f,b in rendered.items() if b!=(root/f).read_bytes()};
    backup=root/'.admin-backups'/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ');backup.mkdir(parents=True)
    for f in changes:
        target=backup/f;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/f,target)
    written=[]
    try:
        for f,b in changes.items():write_atomic(root/f,b);written.append(f)
    except Exception:
        for f in written:write_atomic(root/f,(backup/f).read_bytes())
        raise
    return {'changed':len(changes),'revision':revision(root),'backup':backup.name}
