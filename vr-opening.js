/* V3.5.2. Original procedural particle opening and delegated card proximity. */
(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => {let p={};try{p=JSON.parse(localStorage.getItem('vd-experience-v3')||'{}')||{}}catch{}return motion.matches||p.reduced===true||document.documentElement.classList.contains('reduce-motion');};
  const cards='.project,.directory-card,.launch-card';
  let active=null, frame=0, pointer=null;
  function near(card){if(active===card)return;active?.classList.remove('vr-near');active=card;active?.classList.add('vr-near');}
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;pointer={x:e.clientX,y:e.clientY,target:e.target};
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!pointer)return;const {x,y,target}=pointer;
      if(document.querySelector('dialog[open]'))return near(null);
      const hit=target instanceof Element?target.closest(cards):null;if(hit)return near(hit);
      // Only one nearby card lights up, including the region just outside its edge.
      let best=null,distance=46;
      for(const card of document.querySelectorAll(cards)){
        if(card.closest('[hidden]')||card.classList.contains('scroll-pending'))continue;
        const r=card.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)continue;
        const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=Math.hypot(dx,dy);
        if(d<distance){distance=d;best=card;}
      }near(best);
    });
  },{passive:true});
  document.addEventListener('pointerleave',()=>{pointer=null;near(null)});
  window.addEventListener('scroll',()=>{pointer=null;near(null)},{passive:true});
  window.addEventListener('blur',()=>{pointer=null;near(null)});
  if(!document.getElementById('heroCanvas')||reduce()||(location.hash&&location.hash!=='#home'))return;
  // A short first-entry animation, independent of the existing Three.js hero.
  // Dialog is removed even if graphics are unavailable; no input is blocked indefinitely.
  const d=document.createElement('dialog');d.id='vrOpening';d.setAttribute('aria-label','Welcome to Vikneshraj Durairaj’s portfolio');
  d.innerHTML='<canvas aria-hidden="true"></canvas><div class="vr-opening-brand"><b>VR<span>.</span></b><span>VIKNESHRAJ DURAIRAJ</span></div><button type="button" class="vr-opening-skip">Skip intro ↗</button><div class="vr-opening-info"><p>FROM CURIOSITY TO CREATION</p><h2>Beyond the known.</h2></div><div class="vr-opening-meter" aria-hidden="true"><output>000</output><span class="vr-opening-track"><i></i></span></div>';
  if(typeof d.showModal!=='function')return;
  const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
  document.body.append(d);
  let raf=0,timer=0,exitTimer=0,ended=false,W=0,H=0,mouse=null;
  const overflow=document.documentElement.style.overflow;
  function cleanup(){cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(exitTimer);window.removeEventListener('resize',resize);motion.removeEventListener?.('change',motionChange);if(d.open)d.close();d.remove();document.documentElement.style.overflow=overflow;}
  function finish(immediate=false){if(ended){if(immediate)cleanup();return;}ended=true;cancelAnimationFrame(raf);clearTimeout(timer);if(immediate||reduce())cleanup();else{d.classList.add('vr-exit');exitTimer=setTimeout(cleanup,570);}}
  function motionChange(){if(reduce())finish(true);}
  d.querySelector('button').addEventListener('click',()=>finish(true));
  d.addEventListener('cancel',e=>{e.preventDefault();finish(true)});
  d.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')mouse={x:e.clientX,y:e.clientY}});
  d.addEventListener('pointerleave',()=>mouse=null);
  function resize(){const ratio=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=Math.max(1,Math.round(W*ratio));canvas.height=Math.max(1,Math.round(H*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);}
  // Seeded procedural branching; points are sampled along branches and foliage clusters.
  let seed=217301;const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const range=(a,b)=>a+(b-a)*rnd(), seg=[], tips=[];
  function branch(x,y,z,length,angle,depth,radius){
    const nx=x+Math.sin(angle)*length,ny=y+Math.cos(angle)*length,nz=z+range(-.16,.16)*length;
    seg.push({x,y,z,nx,ny,nz,r:radius,weight:length*radius});
    if(depth===0){tips.push([nx,ny,nz]);return;}
    const next=length*range(.60,.79);
    branch(nx,ny,nz,next,angle-range(.32,.70),depth-1,radius*.69);
    branch(nx,ny,nz,next*range(.83,1.16),angle+range(.30,.73),depth-1,radius*.65);
    if(depth>=3)branch(nx,ny,nz,next*.78,angle+range(-.20,.20),depth-2,radius*.53);
  }
  branch(0,0,0,.68,.02,5,.056);
  const sum=seg.reduce((v,s)=>v+s.weight,0), n=innerWidth<650?1400:3200, points=[];
  for(let i=0;i<n;i++){
    let x,y,z;
    if(i<n*.48){let pick=rnd()*sum,s=seg[0];for(const a of seg){pick-=a.weight;if(pick<=0){s=a;break}}const t=rnd(),a=rnd()*Math.PI*2,rr=s.r*(1-t*.5)*Math.sqrt(rnd());x=s.x+(s.nx-s.x)*t+Math.cos(a)*rr;y=s.y+(s.ny-s.y)*t;z=s.z+(s.nz-s.z)*t+Math.sin(a)*rr;}
    else{const a=tips[Math.floor(rnd()*tips.length)],r=Math.cbrt(rnd())*.18,phi=rnd()*Math.PI*2,u=range(-1,1),q=Math.sqrt(1-u*u);x=a[0]+r*q*Math.cos(phi);y=a[1]+r*u;z=a[2]+r*q*Math.sin(phi);}
    const a=i*2.399963,u=1-2*(i+.5)/n,q=Math.sqrt(1-u*u);points.push({x,y,z,sx:q*Math.cos(a)*.73,sy:1.02+u*.73,sz:q*Math.sin(a)*.73,b:range(.25,.95),r:range(.55,1.25),p:rnd()*6.283});
  }
  const start=performance.now(),duration=4400;
  const smooth=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function draw(now){if(ended)return;const t=Math.max(0,now-start),p=Math.min(1,t/duration),mix=smooth((t-450)/2050),rot=Math.sin(t*.00036)*.16;
    const floor=H*.73,cx=W*.5,scale=Math.min(H*.285,W*.47),cs=Math.cos(rot),sn=Math.sin(rot);
    ctx.fillStyle='#02060e';ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(cx,floor-scale*.9,0,cx,floor-scale*.9,Math.max(W,H)*.48);glow.addColorStop(0,'#102743');glow.addColorStop(.43,'#061120');glow.addColorStop(1,'#02060e');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    const water=ctx.createLinearGradient(0,floor,0,H);water.addColorStop(0,'#0a1929');water.addColorStop(1,'#02060e');ctx.fillStyle=water;ctx.fillRect(0,floor,W,H-floor);
    for(let i=0;i<19;i++){const k=(i+1)/20,y=floor+(H-floor)*k*k;ctx.strokeStyle=`rgba(55,124,192,${.11*(1-k)})`;ctx.lineWidth=.7;ctx.beginPath();for(let j=0;j<=28;j++){const x=W*j/28,yy=y+Math.sin(j*.67+i*1.9+t*.0013)*(.6+k*2.7);j?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.stroke()}
    ctx.globalCompositeOperation='lighter';
    for(const a of points){let xx=a.sx+(a.x-a.sx)*mix,yy=a.sy+(a.y-a.sy)*mix,zz=a.sz+(a.z-a.sz)*mix;const px=xx*cs-zz*sn,pz=xx*sn+zz*cs,depth=3.5/(3.5-pz);let x=cx+px*scale*depth,y=floor-yy*scale*depth+Math.sin(t*.0018+a.p)*1.4;
      if(mouse){const dx=x-mouse.x,dy=y-mouse.y,dist=Math.hypot(dx,dy),force=Math.max(0,1-dist/95)*29;if(dist>0){x+=dx/dist*force;y+=dy/dist*force;}}
      const alpha=a.b*(.65+.35*depth),r=a.r*depth;ctx.fillStyle=`rgba(93,186,255,${alpha*.88})`;ctx.fillRect(x-r*.5,y-r*.5,r,r);
      if(iAmBright(a)){ctx.fillStyle=`rgba(148,218,255,${alpha*.12})`;ctx.fillRect(x-1.5,y-1.5,3,3);}
      const ry=floor+(floor-y)*.42,rx=x+Math.sin((ry-floor)*.12+t*.002+a.p*.3)*(2+(ry-floor)*.025);if(ry>=floor&&ry<H){ctx.fillStyle=`rgba(49,137,215,${alpha*.24*(1-(ry-floor)/(H-floor))})`;ctx.fillRect(rx,ry,r*1.9,Math.max(.7,r*.55));}
    }ctx.globalCompositeOperation='source-over';
    d.querySelector('output').textContent=String(Math.floor(p*100)).padStart(3,'0');d.querySelector('.vr-opening-track i').style.transform=`scaleX(${p})`;
    if(p>=1){finish();return;}raf=requestAnimationFrame(draw);
  }
  function iAmBright(a){return a.b>.76;}
  try{d.showModal();document.documentElement.style.overflow='hidden';resize();window.addEventListener('resize',resize,{passive:true});motion.addEventListener?.('change',motionChange);timer=setTimeout(()=>finish(true),6000);raf=requestAnimationFrame(draw);}catch{finish(true)}
})();
