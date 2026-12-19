(() => {
'use strict';
const $=s=>document.querySelector(s);
const summary=$('#giftMessage')||$('.case-description');
if(summary && document.currentScript){
 const moduleURL=new URL('bella.js?v=7.5.1',document.currentScript.src);
 import(moduleURL.href).then(({addReader})=>addReader(summary)).catch(()=>{});
}
const toggle=document.createElement('button');
toggle.type='button';
toggle.className='vr-fx';
toggle.setAttribute('aria-label','Click sounds');
toggle.innerHTML='<span class="fx-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="fx-label"></span>';
const slot=$('#fxSlot');
if(slot)slot.append(toggle);
else{toggle.classList.add('fx-secondary');document.body.append(toggle)}
// V7.3.0 RESONANCE — original procedural signals, no audio downloads.
const read=(store,name,fallback)=>{try{return store().getItem(name)??fallback}catch{return fallback}};
const local=()=>localStorage,session=()=>sessionStorage;
const write=(store,name,value)=>{try{store().setItem(name,String(value))}catch{}};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const level=value=>value!==''&&value!=null&&Number.isFinite(Number(value))?clamp(Number(value),0,1):.72;
let enabled=read(local,'vr.sound','on')!=='off',volume=level(read(local,'vr.soundVolume','.72'));
let spatial=read(local,'vr.soundSpatial','on')!=='off',ctx,output;
let previous=Number(read(session,'vr.lastPitch','0'))||0;
const voices=new Set();
const options=document.createElement('button');
options.type='button';options.className='res-options'+(slot?'':' res-options-secondary');
options.setAttribute('aria-label','Sound settings');options.setAttribute('aria-haspopup','dialog');
options.title='Sound settings';
options.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#151a2b"/><circle cx="15" cy="12" r="2" fill="#151a2b"/><circle cx="10" cy="18" r="2" fill="#151a2b"/></svg>';
(slot||document.body).append(options);
const mixer=document.createElement('dialog');
mixer.id='resMixer';mixer.setAttribute('aria-labelledby','resMixerTitle');
mixer.innerHTML='<div class="res-mixer-head"><h2 id="resMixerTitle">Sound settings</h2><button type="button" class="res-done" aria-label="Close sound settings">×</button></div><p>Interaction sounds only. Narration and voice settings stay separate.</p><label class="res-row"><span>Click sounds</span><input id="resEnabled" type="checkbox"></label><label class="res-volume" for="resVolume"><span>Volume <output id="resLevel"></output></span><input type="range" id="resVolume" min="0" max="100" step="1"></label><label class="res-row"><span>Stereo positioning</span><input id="resSpatial" type="checkbox"></label><div class="res-mixer-foot"><button type="button" id="resPreview">Play test sound</button></div>';
document.body.append(mixer);
const volumeInput=$('#resVolume'),enabledInput=$('#resEnabled'),spatialInput=$('#resSpatial'),preview=$('#resPreview');
const sync=()=>{
 toggle.setAttribute('aria-pressed',String(enabled));
 toggle.title=enabled?'Mute click sounds':'Enable click sounds';
 toggle.lastElementChild.textContent=enabled?'Sound on':'Sound off';
 enabledInput.checked=enabled;spatialInput.checked=spatial;
 volumeInput.value=String(Math.round(volume*100));$('#resLevel').textContent=volumeInput.value+'%';
 preview.disabled=!enabled||volume===0;
 if(output&&ctx){output.gain.cancelScheduledValues(ctx.currentTime);output.gain.setValueAtTime(enabled?volume:0,ctx.currentTime)}
};
function silence(){for(const voice of [...voices])voice.stop()}
function setEnabled(value){enabled=value;write(local,'vr.sound',enabled?'on':'off');if(!enabled)silence();sync()}
sync();
options.addEventListener('click',()=>{if(!mixer.open)mixer.showModal()});
mixer.querySelector('.res-done').addEventListener('click',()=>mixer.close());
mixer.addEventListener('close',()=>options.focus({preventScroll:true}));
enabledInput.addEventListener('change',()=>{setEnabled(enabledInput.checked);if(enabled)sound('toggle')});
volumeInput.addEventListener('input',()=>{volume=level(Number(volumeInput.value)/100);write(local,'vr.soundVolume',volume);if(volume===0)silence();sync()});
spatialInput.addEventListener('change',()=>{spatial=spatialInput.checked;write(local,'vr.soundSpatial',spatial?'on':'off');sync()});
// Notes, waveform, envelope length, note spacing, level: 26 recognisable families.
const motifs={
 research:[[784,1175,1568],'sine',.164,.04,.05],
 success:[[523,659,784,1046],'sine',.108,.054,.062],
 nav:[[880,1320],'sine',.108,.025,.05],play:[[392,587,784],'sine',.155,.045,.070],
 work:[[523,659,784],'triangle',.135,.042,.065],out:[[659,988],'sine',.125,.058,.063],
 next:[[523,784,1046],'sine',.12,.035,.065],prev:[[784,523,392],'sine',.12,.039,.065],
 open:[[165,330,165],'sine',.167,.038,.092],close:[[659,494,330],'sine',.115,.05,.052],
 contact:[[294,370,440],'triangle',.17,.025,.048],tap:[[360],'triangle',.072,.032,.040],
 toggle:[[523,659,880],'sine',.105,.030,.065],form:[[466,699],'triangle',.082,.033,.044],
 filter:[[554,740],'triangle',.102,.045,.055],chat:[[277,554,831],'sine',.164,.023,.066],
 settings:[[330,440],'triangle',.11,.05,.06],pause:[[587,392],'sine',.105,.05,.065],
 send:[[440,880,1108],'sine',.145,.044,.070],copy:[[784,1175],'triangle',.092,.033,.052],
 star:[[587,880,1174],'sine',.145,.040,.065],gift:[[196,294,392,494,784],'sine',.17,.025,.082],
 rating:[[698,880,1046],'sine',.10,.03,.058],search:[[420,560],'triangle',.095,.035,.050],
 zoom:[[294,587],'triangle',.10,.035,.052],language:[[349,523,698],'sine',.11,.04,.055],
 download:[[659,494,330],'sine',.12,.043,.062],preview:[[440,660,880],'sine',.145,.052,.065]
};
function pitch(base,key=0,prior=0,random=Math.random){
 const steps=[-6,-4,-2,0,2,4,6,8];
 const choices=steps.map(v=>Math.round(base*2**((v+Math.abs(key)%3)/12))).filter(f=>Math.abs(f-prior)>18);
 return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
}
function panAt(x,width){return Number.isFinite(x)&&width>0?clamp((x/width*2-1)*.72,-.72,.72):0}
function sound(cue,key=0,pan=0){
 if(!enabled||volume===0||document.hidden)return;
 try{
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ctx=new Audio();output=ctx.createGain();output.gain.value=volume;
   if(typeof ctx.createDynamicsCompressor==='function'){
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=12;limiter.ratio.value=8;
    output.connect(limiter);limiter.connect(ctx.destination);
   }else output.connect(ctx.destination);
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  const [notes,wave,length,gap,gain]=motifs[cue]||motifs.tap;
  previous=pitch(notes[0],key,previous);
  write(session,'vr.lastPitch',previous);
  const time=ctx.currentTime+.006,bus=ctx.createGain();
  const panner=spatial&&typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;
  if(panner){panner.pan.value=clamp(pan,-.72,.72);bus.connect(panner);panner.connect(output)}else bus.connect(output);
  // Bound rapid-fire clicks and disconnect all completed audio nodes.
  while(voices.size>=8)voices.values().next().value.stop();
  const nodes=[];let remaining=notes.length;
  const cleanup=()=>{if(!voices.delete(voice))return;for(const [osc,amp] of nodes){try{osc.disconnect();amp.disconnect()}catch{}}try{bus.disconnect();panner?.disconnect()}catch{}};
  const voice={stop(){for(const [osc] of nodes){try{osc.stop()}catch{}}cleanup()}};
  voices.add(voice);
  try{
   notes.forEach((note,i)=>{
    const osc=ctx.createOscillator(),amp=ctx.createGain(),at=time+gap*i,hz=note/notes[0]*previous,end=at+length;
    nodes.push([osc,amp]);osc.type=wave;
    osc.frequency.setValueAtTime(hz*(wave==='triangle'?1.09:1.035),at);osc.frequency.exponentialRampToValueAtTime(hz,at+.024);
    amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(gain/(1+i*.36),at+.005);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(amp);amp.connect(bus);osc.onended=()=>{if(--remaining===0)cleanup()};
    osc.start(at);osc.stop(end+.009);
   });
  }catch{voice.stop()}
 }catch{}
}
function motif(el){
 if(!el)return 'tap';
 const match=rule=>el.matches(rule);
 if(match('#vrOpenGift'))return 'gift';
 if(match('[id^="rating"],#clearRating'))return 'rating';
 if(match('[type=search],#gitSearch,#universeSearch,#countrySearch'))return 'search';
 if(match('#universeZoomIn,#universeZoomOut,#im-left,#im-right,#im-reset'))return 'zoom';
 if(match('#aiLanguage,[lang]'))return 'language';
 if(match('a[download]'))return 'download';
 if(match('.res-done'))return 'close';
 if(match('#previousShape,#storyPrev'))return 'prev';
 if(match('#nextShape,#storyNext'))return 'next';
 if(match('.shape-button,#systemVariant,#reconstruct,#mind canvas,.universe-related button'))return 'star';
 if(match('#startStory,#launchFilm,#storyReplay'))return 'play';
 if(match('#storyPlay,#motionToggle'))return 'pause';
 if(match('.close,[data-close],#skipStory,.vr-opening-skip,[aria-label^="Close"]'))return 'close';
 if(match('#askTop,#askMobile,#askBottom,#launchChat,#suggestions button'))return 'chat';
 if(match('.back-link,[aria-label^="Back"]'))return 'close';
 if(match('#aiSend,#chatDialog .voice-read,#voiceMic,#voiceToggle,.bella-listen'))return 'chat';
 if(match('#voiceStop'))return 'close';
 if(match('#vrSend,a[href="#contact"]'))return 'contact';
 if(match('.research-card,a[href*="research/"],a[href="#research"]')||el.closest('.research-card'))return 'research';
 if(match('a[href*="projects/"],.static-project a'))return 'open';
 if(match('[type=submit]'))return 'send';
 if(match('#settingsOpen,#menuToggle'))return 'settings';
 if(match('#filters button,.filters button'))return 'filter';
 if(match('[aria-pressed],input[type=checkbox]'))return 'toggle';
 if(match('.project,.directory-card,summary'))return 'open';
 if(match('a[href="#work"],.all-cases'))return 'work';
 if(match('a[href*="contact.html"],a[href^="mailto:"]'))return 'contact';
 if(match('a[href^=http]'))return 'out';
 if(match('input,select,textarea'))return 'form';
 if(match('[id*="copy" i]'))return 'copy';
 return 'nav';
}
const control='button,a,summary,input,textarea,select,[role=button],#mind canvas';
const pulseColors={research:'#97eeff',chat:'#caacff',nav:'#d8f2ff',tap:'#8bbdff',open:'#bda6ff',contact:'#a6e5fa',send:'#99e9cc',close:'#c4c8df',star:'#c4abff',rating:'#ffe2a1',gift:'#dfbcff',filter:'#8ad7ff'};
const pulses=new Set();
function motion(){
 const root=document.documentElement;
 return !reduce.matches&&!root.classList.contains('reduce-motion')&&root.dataset.fluxMotion!=='off';
}
function clearPulses(){for(const el of pulses)el.remove();pulses.clear()}
function pulse(e,cue){
 if(!motion()||document.hidden||e.detail===0||document.querySelector('dialog[open]')||!Number.isFinite(e.clientX))return;
 if(e.target.closest('input,textarea,select,[contenteditable]'))return;
 while(pulses.size>=5){const oldest=pulses.values().next().value;oldest.remove();pulses.delete(oldest)}
 const el=document.createElement('span');el.className='res-pulse';el.setAttribute('aria-hidden','true');el.style.left=e.clientX+'px';el.style.top=e.clientY+'px';
 el.style.setProperty('--res-tone',pulseColors[cue]||'#9cc4ff');document.body.append(el);pulses.add(el);
 const finish=()=>{el.remove();pulses.delete(el)};el.addEventListener('animationend',finish,{once:true});setTimeout(finish,550);
}
document.addEventListener('click',e=>{
 if(!e.isTrusted||!(e.target instanceof Element)||e.target.closest('label')&&!e.target.closest(control))return;
 const el=e.target.closest(control);
 const pan=e.detail===0?0:panAt(e.clientX,innerWidth);
 if(el===toggle){setEnabled(!enabled);if(enabled)sound('toggle',0,pan);pulse(e,'toggle');return}
 if(el===enabledInput||el===volumeInput)return;
 const cue=el===preview?'preview':el===options?'settings':motif(el);
 const key=el?(el.id||el.textContent||'').trim().length:0;
 sound(cue,key,pan);pulse(e,cue);
},true);
window.addEventListener('storage',e=>{
 if(e.key==='vr.sound')enabled=e.newValue!=='off';
 else if(e.key==='vr.soundVolume')volume=level(e.newValue??'.72');
 else if(e.key==='vr.soundSpatial')spatial=e.newValue!=='off';
 else return;
 if(!enabled||volume===0)silence();sync();
});
document.addEventListener('vr:success',()=>{
 sound('success');
 const status=$('#vrSend');
 if(status&&motion())status.animate?.([{boxShadow:'0 0 24px #77f5ce88'},{boxShadow:'0 0 0 transparent'}],{duration:420,easing:'ease-out'});
});
document.addEventListener('cancel',()=>sound('close',0,0),true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();clearPulses()}});
window.addEventListener('pagehide',()=>{silence();clearPulses()});
const fine=matchMedia('(pointer:fine) and (hover:hover)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const contrast=matchMedia('(prefers-contrast:more)'),transparency=matchMedia('(prefers-reduced-transparency:reduce)');
const cursor=document.createElement('div');
cursor.id='vr-reticle';cursor.setAttribute('aria-hidden','true');cursor.innerHTML='<i></i><b></b><em></em>';document.body.append(cursor);
let active=false,frame=0,x=0,y=0,glass=null;
function clearGlass(){if(glass){glass.classList.remove('res-illuminated');glass.style.removeProperty('--res-x');glass.style.removeProperty('--res-y');glass=null}}
function leave(){active=false;document.body.classList.remove('vr-pointer');clearGlass();if(frame)cancelAnimationFrame(frame);frame=0}
function position(){
 frame=0;if(!active)return;
 cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';
 if(glass&&motion()&&!contrast.matches&&!transparency.matches){
  const r=glass.getBoundingClientRect();
  glass.style.setProperty('--res-x',clamp(100*(x-r.left)/Math.max(1,r.width),0,100)+'%');
  glass.style.setProperty('--res-y',clamp(100*(y-r.top)/Math.max(1,r.height),0,100)+'%');
  glass.classList.add('res-illuminated');
 }
}
document.addEventListener('pointermove',e=>{
 if(!fine.matches||e.pointerType!=='mouse'||!(e.target instanceof Element)||e.target.closest('input,textarea,select,[contenteditable]')){if(active)leave();return}
 if(!active){active=true;document.body.classList.add('vr-pointer')}
 x=e.clientX;y=e.clientY;
 const target=e.target.closest(control);
 cursor.classList.toggle('hot',!!target);
 cursor.classList.toggle('link',!!target?.matches('a,button.project'));
 const next=motion()&&!contrast.matches&&!transparency.matches?e.target.closest('.cosmic .pill:not(.primary),.cosmic .orb-btn,.cosmic .project-plus,.res-options'):null;
 if(next!==glass){clearGlass();glass=next}
 if(!frame)frame=requestAnimationFrame(position);
},{passive:true});
window.addEventListener('blur',leave);document.documentElement.addEventListener('pointerleave',leave);
function motionChanged(){if(!motion()){clearPulses();clearGlass();cursor.getAnimations?.().forEach(a=>a.cancel())}if(!fine.matches)leave()}
for(const mq of [fine,reduce,contrast,transparency])mq.addEventListener?.('change',()=>{clearGlass();motionChanged()});
if('MutationObserver'in window)new MutationObserver(motionChanged).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-flux-motion']});
let cursorPulse;
document.addEventListener('pointerdown',()=>{if(active&&motion()&&typeof cursor.animate==='function'){cursorPulse?.cancel();cursorPulse=cursor.animate([{scale:'1'},{scale:'.65',offset:.35},{scale:'1'}],{duration:240})}});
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
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*2){sound(dx<0?'next':'prev',0,panAt(e.changedTouches[0].clientX,innerWidth));$(dx<0?'#nextShape':'#previousShape').click()}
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
