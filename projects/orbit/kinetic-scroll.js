// CORTEX: scroll-position choreography; no scroll hijacking or perpetual loop.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
export function scrollState(top,height,viewport,stagger=0){
 const vh=Math.max(1,viewport),span=Math.min(Math.max(height,.22*vh),.63*vh);
 const p=ease((vh-top-stagger*vh)/span);
 return {progress:p,shift:(1-p)*Math.min(34,vh*.04),cut:(1-p)*36};
}
export function departure(top,height,viewport){
 return ease(-top/Math.max(1,Math.min(height,viewport)*.75));
}
export function startKineticScroll(){
 const root=document.documentElement,main=document.querySelector('main'),home=document.querySelector('#home');
 if(!main||!home||!('IntersectionObserver'in window))return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(prefers-contrast: more)');
 const active=new Set(),known=new Set(),offsets=new WeakMap(),last=new WeakMap();let frame=0;
 const allowed=()=>!reduce.matches&&!contrast.matches&&!root.classList.contains('reduce-motion')&&root.dataset.fluxMotion!=='off'&&!document.hidden&&!document.querySelector('dialog[open]');
 const clear=el=>{for(const prop of ['--cortex-shift','--cortex-cut','--cortex-light'])el.style.removeProperty(prop);offsets.delete(el);last.delete(el)};
 const schedule=()=>{if(!frame&&!document.hidden)frame=requestAnimationFrame(update)};
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){if(isIntersecting)active.add(target);else{active.delete(target);clear(target)}}
  schedule();
 },{rootMargin:'80px 0px'});
 function register(){
  for(const el of known)if(!el.isConnected){observer.unobserve(el);known.delete(el);active.delete(el)}
  for(const el of main.querySelectorAll('.section h2,#projects .project,.research .paper,.mind-stage,.aurora-next')){
   if(known.has(el))continue;known.add(el);el.dataset.cortexMotion=el.matches('.aurora-next')?'bridge':el.matches('h2')?'title':el.matches('.project')?'photo':el.matches('.paper')?'paper':'universe';observer.observe(el);
  }
  schedule();
 }
 function update(){
  frame=0;const enabled=allowed();if(root.classList.contains('cortex-motion')!==enabled)root.classList.toggle('cortex-motion',enabled);
  if(!enabled){for(const el of active)clear(el);home.style.removeProperty('--cortex-drift');return}
  const vh=innerHeight,hero=home.getBoundingClientRect(),writes=[];
  for(const el of active){
   const r=el.getBoundingClientRect(),kind=el.dataset.cortexMotion;
   // Stagger each second project column; don't delay single-column mobile.
   const stagger=kind==='photo'&&innerWidth>650&&el.previousElementSibling&&[...el.parentElement.children].indexOf(el)%2?.07:0;
   const state=scrollState(r.top-(offsets.get(el)||0),kind==='bridge'?vh*.35:r.height,vh,stagger);
   const focus=el.matches(':focus-within');
   writes.push([el,state,focus,kind]);
  }
  // Read all layout first, then write only active elements.
  home.style.setProperty('--cortex-drift',(departure(hero.top,hero.height,vh)*38).toFixed(2)+'px');
  for(const [el,state,focus,kind] of writes){
   const shift=focus?0:state.shift,cut=focus?0:state.cut;
   const y=kind==='title'?shift:0;
   const value=focus?1:state.progress;
   if(last.get(el)===value)continue;
   last.set(el,value);offsets.set(el,y);
   el.style.setProperty('--cortex-shift',y.toFixed(2)+'px');
   el.style.setProperty('--cortex-cut',cut.toFixed(2)+'%');
   el.style.setProperty('--cortex-light',(focus?1:state.progress).toFixed(3));
  }
 }
 register();
 const projects=document.querySelector('#projects');
 if(projects)new MutationObserver(register).observe(projects,{childList:true});
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-flux-motion','class']});
 // Opening dialogs disables choreography; closing restores the current position.
 for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open']});
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',schedule);document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);
 reduce.addEventListener?.('change',schedule);contrast.addEventListener?.('change',schedule);
}
if(typeof document!=='undefined')startKineticScroll();
