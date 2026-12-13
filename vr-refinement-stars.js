/* VR local refinement: static starfield; draw only during a brief, occasional meteor. */
(()=>{'use strict';
const root=document.documentElement,body=document.body;
if(!body||document.getElementById('vr-stars'))return;
const canvas=document.createElement('canvas');canvas.id='vr-stars';canvas.setAttribute('aria-hidden','true');
const ctx=canvas.getContext('2d'), background=document.createElement('canvas'), bg=background.getContext('2d');if(!ctx||!bg)return;
body.prepend(canvas);root.classList.add('vr-star-root');body.classList.add('vr-refinement-stars');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const efficient=()=> (navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||innerWidth<600;
let w=0,h=0,dpr=1,timer=0,frame=0,resizeFrame=0;
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function paint(){ctx.clearRect(0,0,w,h);ctx.drawImage(background,0,0,w,h)}
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,efficient()?1:1.5);canvas.width=background.width=Math.max(1,Math.round(w*dpr));canvas.height=background.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);bg.setTransform(dpr,0,0,dpr,0,0);
const r=seeded(65321),n=Math.max(180,Math.min(efficient()?480:1100,Math.round(w*h/1450)));
for(let i=0;i<n;i++){const depth=r(),size=depth>.96?1.3:depth>.72?.85:.42,x=r()*w,y=r()*h,a=(.12+depth*.52)*.85,c=depth>.9?'220,211,255':depth>.55?'184,209,245':'131,162,204';r();r();bg.fillStyle=`rgba(${c},${a})`;bg.beginPath();bg.arc(x,y,size,0,Math.PI*2);bg.fill();if(size>1){bg.fillStyle=`rgba(${c},${a*.13})`;bg.beginPath();bg.arc(x,y,size*2.7,0,Math.PI*2);bg.fill()}}
paint()}
const allowed=()=>!media.matches&&!root.classList.contains('reduce-motion')&&!document.hidden;
function stop(){clearTimeout(timer);cancelAnimationFrame(frame);timer=frame=0}
function schedule(){if(!allowed()||timer||frame)return;timer=setTimeout(()=>{timer=0;if(allowed())meteor()},(efficient()?26000:18000)+Math.random()*10000)}
function meteor(){const start=performance.now(),ox=w*(.3+Math.random()*.62),oy=h*(.05+Math.random()*.35),speed=Math.min(w*.34,380),length=Math.min(w*.18,125),duration=1.25;let last=-Infinity;
function tick(t){frame=0;if(!allowed()){paint();return}const age=(t-start)/1000;if(age>=duration){paint();schedule();return}if(t-last>=40){last=t;paint();const x=ox-.85*speed*age,y=oy+.53*speed*age,fade=Math.max(0,Math.min(age*4,(duration-age)*2.5,1))*.65,len=length*Math.min(age*4,1),tx=x+.85*len,ty=y-.53*len,g=ctx.createLinearGradient(tx,ty,x,y);g.addColorStop(0,'rgba(158,183,245,0)');g.addColorStop(.72,`rgba(171,195,250,${fade*.22})`);g.addColorStop(1,`rgba(231,238,255,${fade*.83})`);ctx.strokeStyle=g;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke()}
frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick)}
function apply(){stop();paint();schedule()}
media.addEventListener('change',apply);if('MutationObserver'in window)new MutationObserver(apply).observe(root,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',apply);
addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{stop();resize();schedule()})},{passive:true});resize();schedule();
})();
