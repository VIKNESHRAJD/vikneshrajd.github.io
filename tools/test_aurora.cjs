const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),src=fs.readFileSync('experience.js','utf8');
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const targets=['home','story','mind','work','research','skills','github','contact'];
test('all main destinations accessible from Explore and six consecutive next links',()=>{
 const menu=html.split('<nav id="mobileNav"')[1].split('</nav>')[0];
 assert.equal(new Set(ids).size,ids.length);
 for(const id of targets){assert(ids.includes(id));assert(menu.includes('href="#'+id+'"'))}
 for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(id));
 assert.deepEqual([...html.matchAll(/class="aurora-next" href="#([^"]+)"/g)].map(x=>x[1]),targets.slice(2));
 assert(!html.includes('src="scroll-story.js'));assert(html.includes('aurora.css?v=7.6.6'));
});
function setup(){
 let focused;const events={},raf=[],node=id=>({id,attr:{},hidden:true,style:{},classList:{toggle(){}},contains(other){return this===other},
  addEventListener(t,fn){events[id+t]=fn},setAttribute(k,v){this.attr[k]=v},removeAttribute(k){delete this.attr[k]},focus(){focused=id}});
 const els=Object.fromEntries(ids.map(id=>[id,node(id)])),links=targets.map(id=>({...node('link-'+id),hash:'#'+id}));
 const sections=targets.map((id,i)=>({...els[id],getBoundingClientRect:()=>({height:800,top:i*800-context.scrollY})}));
 els.menuToggle.querySelector=()=>({});els.mobileNav.querySelector=()=>links[0];els.auroraRail.querySelector=()=>null;
 const context={window:node('win'),document:{...node('doc'),getElementById:id=>els[id],documentElement:{scrollHeight:6400},querySelectorAll:q=>q.startsWith('main')?sections:links},innerHeight:800,scrollY:0,requestAnimationFrame:fn=>raf.push(fn)};
 vm.runInNewContext(src,context);
 return {els,events,links,context,focus:()=>focused,flush:()=>{while(raf.length)raf.shift()()}};
}
test('keyboard, Escape, outside click, focus and section selection',()=>{
 const {els,events,focus}=setup(),toggle=els.menuToggle,menu=els.mobileNav;
 toggle.onclick({detail:0});assert.equal(focus(),'link-home');assert.equal(toggle.attr['aria-expanded'],'true');
 events.dockeydown({key:'Escape'});assert(menu.hidden);assert.equal(focus(),'menuToggle');
 toggle.onclick({detail:1});events.docpointerdown({target:toggle});assert(!menu.hidden);
 events.docpointerdown({target:els.home});assert(menu.hidden);
 toggle.onclick({detail:1});events.docfocusin({target:els.settingsOpen});assert(menu.hidden);
 events.menuTogglekeydown({key:'ArrowDown',preventDefault(){}});assert(!menu.hidden);
 events.mobileNavclick({target:{closest:()=>({hash:'#github'})}});assert(menu.hidden);assert.equal(focus(),'github');
});
test('scroll location follows jumps, upward scrolling and last section',()=>{
 const {events,links,context,flush,els}=setup();
 for(const [y,id] of [[0,'home'],[2450,'work'],[1620,'mind'],[5600,'contact'],[3500,'research']]){
  context.scrollY=y;events.winscroll();flush();
  assert.deepEqual(links.filter(a=>a.attr['aria-current']).map(a=>a.hash),['#'+id]);
  assert.equal(els.readingProgress.style.transform,'scaleX('+y/5600+')');
 }
});
