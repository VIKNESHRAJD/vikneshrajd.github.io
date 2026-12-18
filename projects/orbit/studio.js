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
