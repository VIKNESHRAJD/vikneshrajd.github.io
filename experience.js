// V6.5.2 — accessible navigation and launch cards.
const $=id=>document.getElementById(id);
const menu=$('mobileNav'), toggle=$('menuToggle');
function menuOpen(open){menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');if(open)menu.querySelector('a').focus();}
toggle.onclick=()=>menuOpen(menu.hidden);menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menuOpen(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menuOpen(false);toggle.focus()}});
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))menuOpen(false)});
matchMedia('(min-width: 901px)').addEventListener('change',e=>{if(e.matches)menuOpen(false)});
$('launchFilm').onclick=()=>$('startStory').click();$('launchChat').onclick=()=>$('askTop').click();
let scheduled=false;function progress(){const h=document.documentElement, max=h.scrollHeight-innerHeight;$('readingProgress').style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`;scheduled=false}function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(progress)}}window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);schedule();
const navlinks=[...document.querySelectorAll('header nav a, #mobileNav a')];const sections=[...document.querySelectorAll('main section[id]')];
const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;navlinks.forEach(a=>{if(a.hash==='#'+visible.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})},{rootMargin:'-20% 0px -55% 0px'});sections.forEach(s=>observer.observe(s));
