(()=>{'use strict';
const root=document.documentElement,body=document.body;if(!body||document.getElementById('vr-stars'))return;
const canvas=document.createElement('canvas');canvas.id='vr-stars';canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d');if(!ctx)return;
body.prepend(canvas);
const media=matchMedia('(prefers-reduced-motion: reduce)');
const efficient=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||innerWidth<600;
let w=0,h=0,dpr=1,stars=[],meteor=null,nextMeteor=0,frame=0,last=0,resizeFrame=0;
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,efficient?1:1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const r=seeded(65321),n=Math.max(180,Math.min(efficient?480:1100,Math.round(w*h/1450)));stars=Array.from({length:n},()=>{const depth=r(),size=depth>.96?1.3:depth>.72?.85:.42;return{x:r()*w,y:r()*h,size,alpha:.12+depth*.52,phase:r()*6.283,rate:.35+r()*.8,c:depth>.9?'220,211,255':depth>.55?'184,209,245':'131,162,204'}});meteor=null;nextMeteor=performance.now()+2300;draw(performance.now(),false)}
function draw(t,animate){ctx.clearRect(0,0,w,h);const secs=t/1000;for(const s of stars){const a=s.alpha*(animate?.77+.23*Math.sin(secs*s.rate+s.phase):.85);ctx.fillStyle=`rgba(${s.c},${a})`;ctx.beginPath();ctx.arc(s.x,s.y,s.size,0,Math.PI*2);ctx.fill();if(s.size>1){ctx.fillStyle=`rgba(${s.c},${a*.13})`;ctx.beginPath();ctx.arc(s.x,s.y,s.size*2.7,0,Math.PI*2);ctx.fill()}}
if(!animate)return;if(!meteor&&t>=nextMeteor){meteor={x:w*(.28+Math.random()*.67),y:h*(.04+Math.random()*.48),t,length:Math.min(w*.28,185)+Math.random()*45};nextMeteor=t+5500+Math.random()*4500}
if(meteor){const age=(t-meteor.t)/1000;if(age>1.2){meteor=null;return}const dx=-.85,dy=.53,v=Math.min(w*.48,530),x=meteor.x+dx*v*age,y=meteor.y+dy*v*age,fade=Math.max(0,Math.min(age*5,(1.2-age)*2,1)),len=meteor.length*Math.min(age*4,1);const tx=x-dx*len,ty=y-dy*len,g=ctx.createLinearGradient(tx,ty,x,y);g.addColorStop(0,'rgba(158,183,245,0)');g.addColorStop(.72,`rgba(171,195,250,${fade*.22})`);g.addColorStop(1,`rgba(231,238,255,${fade*.83})`);ctx.strokeStyle=g;ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=`rgba(239,244,255,${fade*.9})`;ctx.beginPath();ctx.arc(x,y,1.2,0,6.283);ctx.fill()}}
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;meteor=null}
function tick(t){frame=0;if(media.matches||document.hidden)return;if(t-last>=(efficient?50:32)){draw(t,true);last=t}frame=requestAnimationFrame(tick)}
function apply(){stop();root.classList.add('vr-star-root');body.classList.add('vr-star-preview');resize();if(!media.matches&&!document.hidden){last=0;frame=requestAnimationFrame(tick)}}
media.addEventListener('change',apply);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else apply()});addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(resize)},{passive:true});apply();
})();
