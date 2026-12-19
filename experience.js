// V3.0.0 — accessible navigation, launch cards, saved display preferences.
const $=id=>document.getElementById(id);
const key='vd-experience-v3';let prefs={};try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
const settings=$('experienceSettings'), menu=$('mobileNav'), toggle=$('menuToggle');
function menuOpen(open){menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');if(open)menu.querySelector('a').focus();}
toggle.onclick=()=>menuOpen(menu.hidden);menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menuOpen(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menuOpen(false);toggle.focus()}});
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))menuOpen(false)});
matchMedia('(min-width: 901px)').addEventListener('change',e=>{if(e.matches)menuOpen(false)});
$('launchFilm').onclick=()=>$('startStory').click();$('launchChat').onclick=()=>$('askTop').click();
$('settingsOpen').onclick=()=>{menuOpen(false);$('qualitySelect').value=['auto','eco','high'].includes(prefs.quality)?prefs.quality:'auto';$('motionPreference').checked=prefs.reduced===true;$('dustPreference').checked=prefs.dust===true;settings.showModal()};
function save(value){try{localStorage.setItem(key,JSON.stringify(value))}catch{alert('Browser storage is unavailable; settings could not be saved.');return}location.reload()}
$('applySettings').onclick=()=>save({dust:$('dustPreference').checked,quality:$('qualitySelect').value,reduced:$('motionPreference').checked});$('resetSettings').onclick=()=>save({quality:'auto',reduced:false});
let scheduled=false;function progress(){const h=document.documentElement, max=h.scrollHeight-innerHeight;$('readingProgress').style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`;scheduled=false}function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(progress)}}window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);schedule();
const navlinks=[...document.querySelectorAll('header nav a, #mobileNav a')];const sections=[...document.querySelectorAll('main section[id]')];
const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;navlinks.forEach(a=>{if(a.hash==='#'+visible.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})},{rootMargin:'-20% 0px -55% 0px'});sections.forEach(s=>observer.observe(s));
