(() => {
'use strict';
const $=s=>document.querySelector(s);
const toggle=document.createElement('button');
toggle.type='button';
toggle.className='vr-fx';
toggle.setAttribute('aria-label','Click sounds');
toggle.innerHTML='<span class="fx-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="fx-label"></span>';
const slot=$('#fxSlot');
if(slot)slot.append(toggle);
else{toggle.classList.add('fx-secondary');document.body.append(toggle)}
let enabled=true,ctx,output,previous=0;
try{enabled=localStorage.getItem('vr.sound')!=='off'}catch{}
try{previous=Number(sessionStorage.getItem('vr.lastPitch'))||0}catch{}
const sync=()=>{
 toggle.setAttribute('aria-pressed',String(enabled));
 toggle.title=enabled?'Mute click sounds':'Enable click sounds';
 toggle.lastElementChild.textContent=enabled?'Sound on':'Sound off';
};
sync();
// Each control has a motif, each physical click gets a new first note.
const motifs={
 nav:[440,659],play:[392,587,784],work:[523,659,784],out:[659,988],
 next:[523,784,1046],prev:[784,523,392],open:[330,494,659],close:[494,330],
 contact:[494,740,988],tap:[360],toggle:[523,659,784],form:[466,699],
 filter:[554,740],chat:[392,523,880],settings:[330,440],pause:[587,392],
 send:[440,880,1108],copy:[784,1175],star:[587,880,1174]
};
function sound(cue,key=0){
 if(!enabled)return;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   output=ctx.createGain();output.gain.value=.78;output.connect(ctx.destination);
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  const notes=motifs[cue],pitchSteps=[-5,-3,0,2,4,7];
  const options=pitchSteps.map(v=>Math.round(notes[0]*Math.pow(2,(v+key%3)/12))).filter(f=>Math.abs(f-previous)>18);
  previous=options[Math.floor(Math.random()*options.length)];
  try{sessionStorage.setItem('vr.lastPitch',String(previous))}catch{}
  const time=ctx.currentTime+.005;
  notes.forEach((note,i)=>{
   const osc=ctx.createOscillator(),amp=ctx.createGain(),at=time+.038*i,hz=note/notes[0]*previous;
   const end=at+(cue==='tap'?.082:.159);
   osc.type=['nav','tap','filter'].includes(cue)?'triangle':'sine';
   osc.frequency.setValueAtTime(hz*1.07,at);osc.frequency.exponentialRampToValueAtTime(hz,at+.026);
   amp.gain.setValueAtTime(.0001,at);
   amp.gain.exponentialRampToValueAtTime(cue==='tap'?.042:.077/(1+i*.3),at+.004);
   amp.gain.exponentialRampToValueAtTime(.0001,end);
   osc.connect(amp).connect(output);osc.start(at);osc.stop(end+.012);
  });
 }catch{}
}
function motif(el){
 if(!el)return 'tap';
 const match=rule=>el.matches(rule);
 if(match('#previousShape,#storyPrev'))return 'prev';
 if(match('#nextShape,#storyNext'))return 'next';
 if(match('.shape-button,#systemVariant,#reconstruct,#mind canvas,.universe-related button'))return 'star';
 if(match('#startStory,#launchFilm,#storyReplay'))return 'play';
 if(match('#storyPlay,#motionToggle'))return 'pause';
 if(match('.close,[data-close],#skipStory,.vr-opening-skip,[aria-label^="Close"]'))return 'close';
 if(match('#askTop,#askMobile,#askBottom,#launchChat,#suggestions button'))return 'chat';
 if(match('#aiSend,#vrSend,[type=submit]'))return 'send';
 if(match('#settingsOpen,#menuToggle'))return 'settings';
 if(match('[aria-pressed],input[type=checkbox]'))return match('#filters button')?'filter':'toggle';
 if(match('.project,.directory-card,summary'))return 'open';
 if(match('a[href="#work"],.all-cases'))return 'work';
 if(match('a[href*="contact.html"],a[href^="mailto:"]'))return 'contact';
 if(match('a[href^=http]'))return 'out';
 if(match('input,select,textarea'))return 'form';
 if(match('[id*="copy" i]'))return 'copy';
 return 'nav';
}
const control='button,a,summary,input,textarea,select,[role=button],#mind canvas';
document.addEventListener('click',e=>{
 // Ignore script-forwarded actions and the extra activation produced by labels.
 if(!e.isTrusted||e.target.closest('label')&&!e.target.closest(control))return;
 const el=e.target.closest(control);
 if(el===toggle){
  enabled=!enabled;sync();
  try{localStorage.setItem('vr.sound',enabled?'on':'off')}catch{}
  if(enabled)sound('toggle');else if(ctx)ctx.suspend().catch(()=>{});
  return;
 }
 const key=el?(el.id||el.textContent||'').trim().length:0;
 sound(motif(el),key);
},true);
window.addEventListener('storage',e=>{if(e.key==='vr.sound'){enabled=e.newValue!=='off';sync()}});
document.addEventListener('cancel',()=>sound('close'),true);
const fine=matchMedia('(pointer:fine) and (hover:hover)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const motion=()=>!reduce.matches&&!document.documentElement.classList.contains('reduce-motion');
const cursor=document.createElement('div');
cursor.id='vr-reticle';cursor.setAttribute('aria-hidden','true');cursor.innerHTML='<i></i><b></b>';document.body.append(cursor);
let active=false,frame=0,x,y;
function leave(){active=false;document.body.classList.remove('vr-pointer')}
function position(){frame=0;cursor.style.transform='translate3d('+x+'px,'+y+'px,0)'}
document.addEventListener('pointermove',e=>{
 if(!fine.matches||e.pointerType!=='mouse'||e.target.closest('input,textarea,select,[contenteditable=true]')){if(active)leave();return}
 if(!active){active=true;document.body.classList.add('vr-pointer')}
 x=e.clientX;y=e.clientY;
 cursor.classList.toggle('hot',!!e.target.closest(control));
 if(!frame)frame=requestAnimationFrame(position);
},{passive:true});
window.addEventListener('blur',leave);document.documentElement.addEventListener('pointerleave',leave);
document.addEventListener('pointerdown',()=>{if(active&&motion())cursor.animate([{scale:'1'},{scale:'.55',offset:.35},{scale:'1'}],{duration:250})});
if(slot){
 const hero=$('#home'),top=$('body > header'),intro=$('#vrOpening');
 const reveal=()=>hero.classList.add('arrived');
 if(intro?.open)intro.addEventListener('close',reveal,{once:true});else reveal();
 let compact=false;
 const scroll=()=>{const next=scrollY>35;if(next!==compact){compact=next;top.classList.toggle('compact',next)}};
 scroll();window.addEventListener('scroll',scroll,{passive:true});
 let touch;
 $('.hero-art').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 $('.hero-art').addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*2){sound(dx<0?'next':'prev');$(dx<0?'#nextShape':'#previousShape').click()}
  touch=null;
 },{passive:true});
 const dialog=$('#detailDialog');
 const originalClose=dialog.close.bind(dialog);
 let closing=false;
 dialog.close=()=>{
  if(!motion())return originalClose();
  if(closing)return;closing=true;
  dialog.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(12px)'}],{duration:160,easing:'ease-in'}).finished.then(()=>{closing=false;originalClose()});
 };
 dialog.addEventListener('cancel',e=>{e.preventDefault();dialog.close()});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
}
})();

// V7.2.0 FLUX — progressive motion, independent of input, sound and graphics.
(() => {
'use strict';
const root=document.documentElement,body=document.body;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const wide=matchMedia('(min-width: 901px)');
const contrast=matchMedia('(prefers-contrast: more)');
const transparency=matchMedia('(prefers-reduced-transparency: reduce)');
let prefs={};
try{prefs=JSON.parse(localStorage.getItem('vd-experience-v3')||'{}')||{}}catch{}
const pause=document.getElementById('motionToggle');
const disabled=()=>reduced.matches||prefs.reduced===true||root.classList.contains('reduce-motion')||pause?.getAttribute('aria-pressed')==='true';
const economical=()=>prefs.quality==='eco'||!wide.matches||(navigator.hardwareConcurrency||8)<=4||navigator.connection?.saveData===true;
const allowed=()=>!disabled()&&!document.hidden&&!document.querySelector('dialog[open]');
const active=new Map(),seen=new WeakSet(),visiblePhotos=new Set();
const nav=body.classList.contains('cosmic')?document.querySelector('body > header nav'):null;
const projects=document.getElementById('projects');
const revealSelector='.cosmic main .section h2,.cosmic .launch-card,.cosmic .vr-discover-grid > a,.cosmic #projects .project,.cosmic #research .paper,.cosmic #skillsGrid > .skill,.case-page .case-section h2,.case-page .directory-card';
let frame=0,hovered=null,pointer=null;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function play(el,frames,options){
 if(!allowed()||typeof el.animate!=='function')return;
 active.get(el)?.cancel();
 const a=el.animate(frames,options);active.set(el,a);
 const clear=()=>{if(active.get(el)===a)active.delete(el)};
 a.finished.then(clear,clear);
}
function reveal(el,delay=0){
 if(el.closest('dialog')||el.matches(':focus-within')||!allowed())return;
 // Start partly visible; never leave content hidden while waiting for JS.
 play(el,[{opacity:.48,translate:'0 18px'},{opacity:1,translate:'0 0'}],
 {duration:economical()?360:620,delay:economical()?0:delay,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
}
const revealObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{
 let index=0;
 for(const e of entries){
  if(!e.isIntersecting)continue;
  revealObserver.unobserve(e.target);reveal(e.target,Math.min(index++*45,135));
 }
},{threshold:.12}):null;
const photoObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{
 for(const e of entries){if(e.isIntersecting)visiblePhotos.add(e.target);else{visiblePhotos.delete(e.target);e.target.style.removeProperty('--flux-depth')}}
 schedule();
},{rootMargin:'80px 0px'}):null;
function register(){
 for(const el of document.querySelectorAll(revealSelector)){
  if(seen.has(el))continue;seen.add(el);
  // Do not replay the opening viewport or flashed content on back navigation.
  const r=el.getBoundingClientRect();
  if(r.top>=innerHeight-30)revealObserver?.observe(el);
 }
 if(projects){
  for(const el of visiblePhotos)if(!el.isConnected){photoObserver?.unobserve(el);visiblePhotos.delete(el)}
  for(const el of projects.querySelectorAll('.project-photo')){
   if(seen.has(el))continue;seen.add(el);photoObserver?.observe(el);
  }
 }
 schedule();
}
function clearPointer(){
 if(hovered){hovered.style.removeProperty('--flux-mx');hovered.style.removeProperty('--flux-my');hovered=null}
 pointer=null;
}
function sync(){
 const enabled=!disabled();
 root.dataset.fluxMotion=enabled?'on':'off';
 root.dataset.fluxDepth=enabled&&!economical()?'on':'off';
 root.dataset.fluxGlass=enabled&&!contrast.matches&&!transparency.matches?'on':'off';
 if(!enabled||document.hidden||document.querySelector('dialog[open]')){
  for(const a of active.values())a.cancel();
  active.clear();clearPointer();
 }
 if(root.dataset.fluxDepth!=='on'||!allowed())for(const el of visiblePhotos)el.style.removeProperty('--flux-depth');
 schedule();
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update)}
function update(){
 frame=0;
 if(nav){
  const link=nav.querySelector('[aria-current="location"]');
  const nr=nav.getBoundingClientRect(),lr=link?.getBoundingClientRect();
  nav.classList.toggle('flux-nav-active',!!(lr&&nr.width&&lr.width));
  if(lr&&nr.width&&lr.width){
   nav.style.setProperty('--flux-nav-x',Math.round(lr.left-nr.left+lr.width*.16)+'px');
   nav.style.setProperty('--flux-nav-w',Math.round(lr.width*.68)+'px');
  }
 }
 if(!allowed()||root.dataset.fluxDepth!=='on')return;
 // Measure all visible cards before writing transforms. No perpetual RAF.
 const updates=[];
 for(const img of visiblePhotos){
  if(!img.isConnected)continue;
  const r=img.parentElement.getBoundingClientRect();
  if(r.height>0){const limit=Math.min(12,r.height*.035);updates.push([img,clamp((innerHeight/2-r.top-r.height/2)/innerHeight*24,-limit,limit)])}
 }
 let magnetic=null;
 if(fine.matches&&hovered?.isConnected&&pointer){
  const r=hovered.getBoundingClientRect();
  if(r.width&&r.height)magnetic=[clamp((pointer.x-r.left-r.width/2)/r.width*12,-6,6),clamp((pointer.y-r.top-r.height/2)/r.height*12,-6,6)];
 }
 for(const [img,y] of updates)img.style.setProperty('--flux-depth',y.toFixed(2)+'px');
 if(magnetic){hovered.style.setProperty('--flux-mx',magnetic[0]+'px');hovered.style.setProperty('--flux-my',magnetic[1]+'px')}
}
document.addEventListener('pointermove',e=>{
 if(!fine.matches||e.pointerType!=='mouse'||!allowed()||root.dataset.fluxDepth!=='on'){clearPointer();return}
 const card=e.target instanceof Element?e.target.closest('#projects .project'):null;
 if(card!==hovered){clearPointer();hovered=card}
 if(card){pointer={x:e.clientX,y:e.clientY};schedule()}
},{passive:true});
document.addEventListener('pointerout',e=>{
 if(hovered&&(!(e.relatedTarget instanceof Node)||!hovered.contains(e.relatedTarget)))clearPointer();
},{passive:true});
window.addEventListener('blur',clearPointer);
document.addEventListener('focusin',e=>{
 // Keyboard navigation should always land on still, readable content.
 for(const [el,a] of active)if(el.contains(e.target))a.cancel();
});
document.addEventListener('click',e=>{
 if(!e.isTrusted||!allowed()||!(e.target instanceof Element))return;
 const el=e.target.closest('.pill,.orb-btn,.vr-fx,#settingsOpen,.all-cases');
 if(!el||el.matches(':disabled,[aria-disabled=true]')||el.closest('dialog')||el.closest('a[href]:not([href^="#"])'))return;
 // Brief spring response; original trusted click continues to the sound engine.
 play(el,[{scale:'1'},{scale:'.96',offset:.28},{scale:'1.025',offset:.68},{scale:'1'}],
 {duration:240,easing:'ease-out'});
},{capture:true,passive:true});
for(const mq of [reduced,fine,wide,contrast,transparency])mq.addEventListener?.('change',sync);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
window.addEventListener('pagehide',()=>{if(frame)cancelAnimationFrame(frame);frame=0;clearPointer()});
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',sync,{passive:true});
window.addEventListener('storage',e=>{
 if(e.key==='vd-experience-v3'){try{prefs=JSON.parse(e.newValue||'{}')||{}}catch{prefs={}}sync()}
});
if('MutationObserver'in window){
 const states=new MutationObserver(sync);
 states.observe(root,{attributes:true,attributeFilter:['class']});
 if(pause)states.observe(pause,{attributes:true,attributeFilter:['aria-pressed']});
 document.querySelectorAll('dialog').forEach(d=>states.observe(d,{attributes:true,attributeFilter:['open']}));
 if(nav)new MutationObserver(schedule).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
 for(const grid of [projects,document.getElementById('skillsGrid'),document.querySelector('.directory-grid')]){
  if(grid)new MutationObserver(register).observe(grid,{childList:true});
 }
}
sync();register();
if(document.readyState!=='complete')window.addEventListener('load',register,{once:true});
})();
