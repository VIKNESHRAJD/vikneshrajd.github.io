// V3.0.0 — accessible navigation, launch cards, saved display preferences.
const $=id=>document.getElementById(id);
const key='vd-experience-v3';let prefs={};try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
const settings=$('experienceSettings'), menu=$('mobileNav'), toggle=$('menuToggle');
const bar=$('auroraBar'),rail=$('auroraRail');
function menuOpen(open,focusFirst=false){
 menu.hidden=!open;
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Close explore menu':'Explore all sections');
 toggle.querySelector('span').textContent=open?'Close':'Explore';
 if(open){
  menu.scrollTop=0;
  if(focusFirst)menu.querySelector('a').focus({preventScroll:true});
 }
}
toggle.onclick=e=>menuOpen(menu.hidden,e.detail===0);
toggle.addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'){e.preventDefault();menuOpen(true,true)}
});
menu.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 menuOpen(false);
 if(a.hash){
  const dest=$(a.hash.slice(1));
  if(dest){dest.tabIndex=-1;dest.focus({preventScroll:true})}
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){menuOpen(false);toggle.focus({preventScroll:true})}
});
function dismiss(e){
 if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))menuOpen(false);
}
document.addEventListener('pointerdown',dismiss);
document.addEventListener('focusin',dismiss);
window.addEventListener('pageshow',()=>menuOpen(false));
$('launchFilm').onclick=()=>$('startStory').click();$('launchChat').onclick=()=>$('askTop').click();
$('settingsOpen').onclick=()=>{menuOpen(false);$('qualitySelect').value=['auto','eco','high'].includes(prefs.quality)?prefs.quality:'auto';$('motionPreference').checked=prefs.reduced===true;$('dustPreference').checked=prefs.dust===true;settings.showModal()};
function save(value){try{localStorage.setItem(key,JSON.stringify(value))}catch{alert('Browser storage is unavailable; settings could not be saved.');return}location.reload()}
$('applySettings').onclick=()=>save({dust:$('dustPreference').checked,quality:$('qualitySelect').value,reduced:$('motionPreference').checked});$('resetSettings').onclick=()=>save({quality:'auto',reduced:false});
// The header and menu share one scroll position and one current section.
const navlinks=[...document.querySelectorAll('#auroraRail a, #mobileNav a')];
const sections=[...document.querySelectorAll('main > section[id]')];
let current='',scheduled=false;
function progress(){
 scheduled=false;
 const max=document.documentElement.scrollHeight-innerHeight;
 const ratio=max>0?Math.min(1,Math.max(0,scrollY/max)):0;
 const line=Math.min(innerHeight*.4,Math.max(128,innerHeight*.29));
 let id=sections[0]?.id;
 for(const section of sections){
  const rect=section.getBoundingClientRect();
  if(rect.height>0&&rect.top<=line)id=section.id;
 }
 if(max>0&&scrollY>=max-2)id=sections.at(-1)?.id;
 $('readingProgress').style.transform='scaleX('+ratio+')';
 if(id!==current){
  current=id;
  for(const a of navlinks){
   if(a.hash==='#'+id)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
  toggle.classList.toggle('aurora-here',!rail.querySelector('a[aria-current]'));
 }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(progress)}}
for(const event of ['scroll','resize','pageshow','load','hashchange'])window.addEventListener(event,schedule,{passive:true});
if('ResizeObserver' in window)new ResizeObserver(schedule).observe($('main'));
document.fonts?.ready.then(schedule);
schedule();
// Move only the reflected highlight. Scrolling stays under native control.
let lightFrame=0,lightX=0;
bar.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||document.documentElement.dataset.fluxDepth!=='on')return;
 lightX=e.clientX;
 if(!lightFrame)lightFrame=requestAnimationFrame(()=>{
  lightFrame=0;
  const r=bar.getBoundingClientRect();
  bar.style.setProperty('--reflection',Math.round(lightX-r.left)+'px');
 });
},{passive:true});
bar.addEventListener('pointerleave',()=>{cancelAnimationFrame(lightFrame);lightFrame=0;bar.style.removeProperty('--reflection')});
