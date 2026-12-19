const OWNER='VIKNESHRAJD', API='https://api.github.com';
const $=id=>document.getElementById(id);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e}
function safeLink(url){try{const u=new URL(url);if(u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.toLowerCase().startsWith('/'+OWNER.toLowerCase()+'/'))return u.href}catch{}return null}
function link(url,title){const href=safeLink(url),a=el(href?'a':'span','',title);if(href){a.href=href;a.target='_blank';a.rel='noopener noreferrer'}return a}
const date=v=>{const d=new Date(v);return v&&!isNaN(+d)?d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Unknown'};
export function filterRepos(repos,{query='',language='',sort='recent',forks=true}={}){const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);return repos.filter(r=>(forks||!r.fork)&&(!language||(r.language||'Other')===language)&&terms.every(t=>[r.name,r.description,r.language,...(r.topics||[])].join(' ').toLowerCase().includes(t))).sort((a,b)=>sort==='stars'?(b.stargazers_count||0)-(a.stargazers_count||0):sort==='name'?a.name.localeCompare(b.name):String(b.pushed_at||'').localeCompare(String(a.pushed_at||'')))}
export function languageCounts(repos){const m=new Map();for(const r of repos){const k=r.language||'Other';m.set(k,(m.get(k)||0)+1)}return [...m.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
async function get(url,signal){const r=await fetch(url,{signal,cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function live(signal){const profile=await get(`${API}/users/${OWNER}`,signal);const repos=[];let complete=false;for(let page=1;page<=20;page++){const batch=await get(`${API}/users/${OWNER}/repos?type=owner&sort=pushed&direction=desc&per_page=100&page=${page}`,signal);if(!Array.isArray(batch))throw Error('Invalid repository list');repos.push(...batch.filter(r=>r.private===false&&r.owner?.login?.toLowerCase()===OWNER.toLowerCase()));if(batch.length<100){complete=true;break}}return {profile,repos:[...new Map(repos.map(r=>[r.id,r])).values()],generated_at:new Date().toISOString(),complete}}
export function initGitHub(){let data=null,snapshot=null,busy=false,limit=9;const search=$('gitSearch'),lang=$('gitLanguage'),sort=$('gitSort'),forks=$('gitForks');
const colors=new Map(Object.entries({Python:'#75baff',JavaScript:'#f4dc79','Jupyter Notebook':'#ffab74',HTML:'#ff8c85',CSS:'#c4a2ff',TypeScript:'#78aaff',Dart:'#6cdbef',Java:'#f8bd87',Shell:'#9cecaa',R:'#a3b8ff'}));
const paths={
 stack:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 book:'M5 3h14v14H7a2 2 0 0 0 0 4h12v-4M5 3v16M9 7h6M9 11h4',
 star:'M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.5l-5.7 3.1 1.1-6.4-4.6-4.5 6.4-.9Z',
 fork:'M6 8v2q0 2 3 2h6q3 0 3-2V8M12 12v5M6 3a2.5 2.5 0 1 0 .01 0M18 3a2.5 2.5 0 1 0 .01 0M12 17a2.5 2.5 0 1 0 .01 0',
 arrow:'M5 19 19 5M6 5h13v13',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 grid:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'
};
function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v);
 p.setAttribute('d',paths[name]);svg.append(p);return svg;
}
const results=$('gitRepos'),reset=$('gitReset'),more=$('gitMore');
$('gitQuery').prepend(icon('search'));
function setView(view){
 results.dataset.layout=view;
 for(const name of ['stack','list','grid'])$('git-'+name).setAttribute('aria-pressed',String(name===view));
}
for(const name of ['stack','list','grid']){
 const button=$('git-'+name);button.append(icon(name));
 button.onclick=()=>{setView(name);render();try{localStorage.setItem('vr.deckLayout',name)}catch{}};
}
let layout='stack';
try{const saved=localStorage.getItem('vr.deckLayout');if(['list','grid'].includes(saved))layout=saved}catch{}
setView(layout);
function repository(r){
 const card=el('article','repo sync-repo'),language=r.language||'Other';
 card.style.setProperty('--language',colors.get(language)||'#bcc6da');
 const mark=el('span','repo-mark');mark.append(icon('book'));
 const body=el('div','repo-info'),title=el('h4'),a=link(r.html_url,r.name);
 title.append(a);
 for(const state of [r.fork?'Fork':'',r.archived?'Archived':''])if(state)title.append(el('span','repo-state',state));
 body.append(title);
 if(r.description)body.append(el('p','repo-desc',r.description));
 if(r.topics?.length){
  const topics=el('div','repo-topics');
  for(const name of r.topics.slice(0,3)){
   const tag=el('button','',name);tag.type='button';tag.setAttribute('aria-label','Search for '+name);
   tag.onclick=()=>{search.value=name;limit=9;render();search.focus()};topics.append(tag);
  }
  body.append(topics);
 }
 const langLabel=el('span','repo-lang',language);
 const meta=el('div','repo-meta');
 for(const [kind,value] of [['star',r.stargazers_count||0],['fork',r.forks_count||0]]){
  const stat=el('span','repo-stat',value);stat.prepend(icon(kind));stat.title=value+' '+kind+(value===1?'':'s');
  stat.append(el('span','cosmic-sr',' '+kind+(value===1?'':'s')));meta.append(stat);
 }
 const stamp=el('span','repo-date',date(r.pushed_at));stamp.prepend(el('span','cosmic-sr','Last push '));stamp.title='Last push';
 const arrow=link(r.html_url,'');arrow.className='repo-arrow';if(a.href){arrow.append(icon('arrow'));arrow.setAttribute('aria-label','Open '+r.name+' on GitHub');arrow.tabIndex=-1}
 card.append(mark,body,langLabel,meta,stamp,arrow);return card;
}
let position=0,collection=[],touchStart=null;
const prev=$('deckPrev'),next=$('deckNext'),deckNav=$('deckNav');
function advance(delta,focus=false){
 if(results.dataset.layout!=='stack'||collection.length<2)return;
 position=(position+delta+collection.length)%collection.length;
 drawDeck();
 if(focus)results.querySelector('a')?.focus({preventScroll:true});
}
prev.onclick=()=>advance(-1);next.onclick=()=>advance(1);
for(const region of [results,deckNav])region.addEventListener('keydown',event=>{
 if(results.dataset.layout!=='stack'||event.altKey||event.ctrlKey||event.metaKey)return;
 if(['ArrowLeft','ArrowRight'].includes(event.key)){
  event.preventDefault();advance(event.key==='ArrowLeft'?-1:1,region===results);
 }
});
results.addEventListener('touchstart',e=>{touchStart=e.touches.length===1?e.touches[0]:null},{passive:true});
results.addEventListener('touchcancel',()=>{touchStart=null},{passive:true});
results.addEventListener('touchend',e=>{
 if(!touchStart)return;
 const dx=e.changedTouches[0].clientX-touchStart.clientX,dy=e.changedTouches[0].clientY-touchStart.clientY;
 touchStart=null;
 if(Math.abs(dx)>54&&Math.abs(dx)>2*Math.abs(dy))advance(dx<0?1:-1);
},{passive:true});
function drawDeck(){
 const total=collection.length,r=collection[position];
 const shell=el('div','deck-shell'),front=repository(r);
 const action=front.querySelector('.repo-arrow');
 if(action?.href){action.prepend(el('span','','View on GitHub'));action.tabIndex=0}
 shell.append(front);
 for(let i=1;i<=Math.min(3,total-1);i++){
  const item=collection[(position+i)%total],tab=el('button','deck-tab');
  tab.type='button';tab.style.setProperty('--step',i);
  tab.style.setProperty('--language',colors.get(item.language)||'#bfcbdf');
  tab.append(el('span','deck-name',item.name),el('span','deck-code',item.language||'Other'),icon('arrow'));
  tab.setAttribute('aria-label','Show '+item.name);tab.onclick=()=>advance(i,true);shell.append(tab);
 }
 results.replaceChildren(shell);
 $('gitCount').textContent=(position+1)+' of '+total+' · '+r.name+(data.complete===false?' · partial results':'');
 deckNav.hidden=total<2;more.hidden=true;
}
function render(append=false){
 reset.hidden=!(search.value||lang.value||sort.value!=='recent'||!forks.checked);
 if(!data)return;
 const matches=filterRepos(data.repos,{query:search.value,language:lang.value,sort:sort.value,forks:forks.checked});
 collection=matches;position=0;deckNav.hidden=true;
 if(results.dataset.layout==='stack'&&matches.length){drawDeck();return}
 const total=matches.length,n=Math.min(limit,total);
 $('gitCount').textContent=String(n)+' of '+total+' '+(total===1?'repository':'repositories')+(data.complete===false?' · partial results':'');
 if(!append)results.replaceChildren();
 const start=results.children.length;
 for(const r of matches.slice(start,n))results.append(repository(r));
 if(!total)results.append(el('p','repo-empty','No matching repositories. Try a shorter search or reset the filters.'));
 more.hidden=n>=total;more.textContent='Show '+Math.min(9,total-n)+' more ↓';
 if(append)results.children[start]?.querySelector('a')?.focus();
}
reset.onclick=()=>{search.value='';lang.value='';sort.value='recent';forks.checked=true;limit=9;render();search.focus()};
function show(d,source){data=d;const all=d.repos;const current=lang.value;lang.replaceChildren(new Option('All languages',''));for(const [name] of languageCounts(all).sort((a,b)=>a[0].localeCompare(b[0])))lang.add(new Option(name,name));if([...lang.options].some(o=>o.value===current))lang.value=current;$('gitStats').replaceChildren();for(const [name,value] of [['Public repositories',d.profile.public_repos],['Followers',d.profile.followers],['Stars in listed repos',all.reduce((s,r)=>s+(r.stargazers_count||0),0)]]){const item=el('div');item.append(el('b','',value??'—'),el('span','',name));$('gitStats').append(item)}$('gitLanguages').replaceChildren();const counts=languageCounts(all);for(const [name,count] of counts.slice(0,8)){const row=el('div','language-row');const label=el('div','language-label');label.append(el('span','',name),el('span','fine',`${count} repo${count===1?'':'s'}`));const bar=el('progress');bar.max=Math.max(1,all.length);bar.value=count;bar.setAttribute('aria-label',name+' repository count');row.append(label,bar);$('gitLanguages').append(row)}if(!counts.length)$('gitLanguages').append(el('p','fine','No language data available.'));$('syncStatus').textContent=`${source} · ${new Date(d.generated_at).toLocaleString()}${d.complete===false?' · partial repository list':''}`;render()}
function showReleases(){const panel=$('gitReleases');panel.replaceChildren();if(!snapshot){$('releaseStatus').textContent='Release data will appear after the first scheduled sync.';return}const scope=snapshot.release_scope||{};$('releaseStatus').textContent=`Snapshot ${date(snapshot.generated_at)} · ${scope.checked??0}/${scope.eligible??0} recent original repositories checked (up to 5 releases each).`;for(const r of (snapshot.releases||[]).slice(0,5)){const item=el('div','sync-release');item.append(link(r.url,r.name||r.tag),el('div','fine',`${r.repo} · ${r.tag} · ${date(r.published_at)}${r.prerelease?' · Pre-release':''}`));panel.append(item)}if(!panel.children.length)panel.append(el('p','fine','No published releases returned within this scan.'))}
async function load(force=false){if(busy)return;busy=true;$('refreshGit').disabled=true;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),18000);try{if(!force){try{const s=await get('./github-data.json',ctrl.signal);if(s.schema!==1||s.owner!==OWNER||!Array.isArray(s.repos)||!s.profile||!s.generated_at)throw Error('Invalid snapshot');snapshot=s;showReleases();show(s,'Scheduled snapshot');return}catch{showReleases()}}const d=await live(ctrl.signal);show(d,'Live GitHub API');showReleases()}catch{if(data)$('syncStatus').textContent='Live refresh unavailable; showing previous data · '+new Date(data.generated_at).toLocaleString();else{$('syncStatus').textContent='GitHub data unavailable. Try again or visit the GitHub profile.';$('gitStats').textContent='No GitHub data loaded.'}}finally{clearTimeout(timer);busy=false;$('refreshGit').disabled=false}}
for(const input of [search,lang,sort,forks])input.addEventListener(input===search?'input':'change',()=>{limit=9;render()});$('gitMore').onclick=()=>{limit+=9;render(true)};$('refreshGit').onclick=()=>load(true);if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}},{rootMargin:'200px'});observer.observe($('github'))}else load();}
