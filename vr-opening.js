/* V3.5.4 — emerald timeline tree with a faint mathematical field. */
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
  try { if (sessionStorage.getItem('vr.opened')) return; } catch {}
  // A short first-entry animation, independent of the existing Three.js hero.
  // Dialog is removed even if graphics are unavailable; no input is blocked indefinitely.
  const d=document.createElement('dialog');d.id='vrOpening';d.setAttribute('aria-label','Welcome to Vikneshraj Durairaj’s portfolio');
  d.innerHTML='<canvas aria-hidden="true"></canvas><div class="vr-opening-brand"><b>VR</b><span>VIKNESHRAJ DURAIRAJ</span></div><button type="button" class="vr-opening-skip">Skip intro</button><div class="vr-opening-info"><p>FROM CURIOSITY TO CREATION</p><h2>Beyond the known.</h2></div><div class="vr-opening-meter" aria-hidden="true"><output>000</output><span class="vr-opening-track"><i></i></span></div>';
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
  // Original procedural artwork: a branching tree of luminous timelines.
  // The formulas are a separate background layer, never part of the tree.
  let seed=217301;
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const range=(a,b)=>a+(b-a)*rnd();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const seg=[],tips=[];
  function curve(x,y,z,ex,ey,ez,bend,r,depth){
    const pts=[];for(let i=0;i<=14;i++){const t=i/14,k=Math.sin(Math.PI*t)*bend;pts.push([x+(ex-x)*t+k,y+(ey-y)*t,z+(ez-z)*t+.055*Math.sin(Math.PI*t)]);}
    seg.push({pts,r,depth,weight:Math.hypot(ex-x,ey-y,ez-z)*Math.sqrt(r)});return [ex,ey,ez];
  }
  function fork(x,y,z,len,angle,depth,r){
    const ex=x+Math.sin(angle)*len,ey=y+Math.cos(angle)*len,ez=z+range(-.26,.26)*len;
    curve(x,y,z,ex,ey,ez,range(-.19,.19)*len,r,depth);
    if(!depth){tips.push([ex,ey,ez]);return;}
    const a=range(.34,.66),b=range(.26,.64);
    fork(ex,ey,ez,len*range(.53,.72),angle-a,depth-1,r*.59);
    fork(ex,ey,ez,len*range(.54,.76),angle+b,depth-1,r*.63);
    if(depth>=2)fork(ex,ey,ez,len*.47,angle+range(-.18,.18),depth-2,r*.46);
  }
  // Twisting trunk, broad ascending crown, and independent primary limbs.
  const trunk=[[0,0,0],[.015,.33,0],[-.045,.70,.02],[.035,1.04,0],[-.02,1.36,.01],[.035,1.65,0],[0,1.90,0]];
  for(let i=1;i<trunk.length;i++){const a=trunk[i-1],b=trunk[i];curve(...a,...b,i%2?.03:-.035,.083*(1-(i-1)/7),5);}
  for(let j=0;j<6;j++){
    const phase=j*Math.PI/3;
    for(let i=1;i<trunk.length;i++){
      const a=trunk[i-1],b=trunk[i],ra=.072*(1-a[1]/2.1),rb=.072*(1-b[1]/2.1),pa=phase+a[1]*7,pb=phase+b[1]*7;
      curve(a[0]+Math.sin(pa)*ra,a[1],a[2]+Math.cos(pa)*ra,b[0]+Math.sin(pb)*rb,b[1],b[2]+Math.cos(pb)*rb,.018*Math.sin((pa+pb)/2),.011,4);
    }
  }
  for(let side of [-1,1]){
    [[.50,.79,1.12],[.76,.90,.91],[1.02,.81,.71],[1.30,.65,.49],[1.56,.47,.30]].forEach(([y,len,angle],i)=>{
      fork(side*.022,y,range(-.11,.11),len*range(.94,1.06),side*angle,3-(i>2?1:0),.037*(1-i*.11));
    });
    for(let i=0;i<4;i++)curve(0,.05,0,side*(.18+i*.12),-.018-i*.012,range(-.22,.22),side*.08,.023-i*.003,2);
  }
  fork(0,1.65,0,.35,.02,2,.018);
  const all=seg.flatMap(s=>s.pts),maxX=Math.max(...all.map(v=>Math.abs(v[0]))),maxY=Math.max(...all.map(v=>v[1]));
  const total=seg.reduce((v,s)=>v+s.weight,0),n=innerWidth<650?2400:6200,points=[];
  for(let i=0;i<n;i++){
    let x,y,z;
    if(i<n*.87){let pick=rnd()*total,s=seg[0];for(const v of seg){pick-=v.weight;if(pick<=0){s=v;break}}
      const f=rnd()*14,j=Math.min(13,Math.floor(f)),u=f-j,a=s.pts[j],b=s.pts[j+1],r=s.r*(.28+.72*Math.sqrt(rnd())),ph=rnd()*Math.PI*2;
      x=a[0]+(b[0]-a[0])*u+r*Math.cos(ph);y=a[1]+(b[1]-a[1])*u+range(-r*.35,r*.35);z=a[2]+(b[2]-a[2])*u+r*Math.sin(ph);
    }else{const a=tips[Math.floor(rnd()*tips.length)],r=range(.008,.072),ph=rnd()*6.283;x=a[0]+r*Math.cos(ph);y=a[1]+r*Math.sin(ph);z=a[2]+range(-r,r);}
    const a=i*2.399963,u=1-2*(i+.5)/n,q=Math.sqrt(1-u*u);points.push({x,y,z,sx:q*Math.cos(a)*.69,sy:1.10+u*.69,sz:q*Math.sin(a)*.69,b:range(.25,.95),r:range(.55,1.3),p:rnd()*6.283});
  }
  // Actual ML/DL/CV and probability equations, plus methods used in the portfolio.
  const formulas=[
    'θ ← θ − η∇θL','∂L/∂W','L = −Σᵢ yᵢ log pᵢ','pᵢ = eᶻⁱ / Σⱼ eᶻʲ','σ(z) = 1/(1 + e⁻ᶻ)','ReLU(x) = max(0, x)',
    'a⁽ˡ⁾ = φ(W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾)','Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V','(I ∗ K)(x,y) = Σᵢⱼ I(x−i,y−j)K(i,j)',
    'hₜ = oₜ ⊙ tanh(cₜ)','cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ c̃ₜ','zₜ = σ(W_z xₜ + U_z hₜ₋₁ + b_z)','αₜ(j) = bⱼ(oₜ) Σᵢ αₜ₋₁(i)aᵢⱼ',
    'P(sₜ|sₜ₋₁)','MSE = Σᵢ(yᵢ − ŷᵢ)²/n','β̂ = (XᵀX)⁻¹Xᵀy','X = UΣVᵀ','H(p) = −Σᵢ pᵢ log pᵢ','Dₖₗ(P∥Q) = Σₓ P(x) log(P(x)/Q(x))',
    'P(A|B) = P(B|A)P(A)/P(B)','w ← w − ηm̂/(√v̂ + ε)','IoU = |A ∩ B| / |A ∪ B|','F₁ = 2PR/(P + R)','∇I = (∂I/∂x, ∂I/∂y)',
    'X[k] = Σₙ x[n]e⁻ⁱ²πkn/N','cos(u,v) = uᵀv/(∥u∥∥v∥)','∥W∥₂²','Av = λv','Var(X) = E[X²] − E[X]²','Brier = Σᵢ(pᵢ − yᵢ)²/n',
    'P(y|x)','Q(s,a)','∇θ J(θ)','∫ f(x)dx','π · σ · λ · ∇','p(x) ∼ N(μ,σ²)'
  ];
  const field=Array.from({length:66},(_,i)=>({p:rnd()*6.283,phase:rnd()*2500,scale:range(.83,1.25),x:range(-.05,.05),y:range(-.18,.18),alpha:range(.075,.17),id:i}));
  const start=performance.now(),duration=2350;
  const font=size=>`italic ${size}px Georgia, 'Times New Roman', serif`;
  function mathText(str,x,y,size,alpha,max){ctx.save();ctx.font=font(size);const w=ctx.measureText(str).width;if(w>max)ctx.font=font(size*max/w);ctx.globalAlpha=alpha;ctx.fillStyle='#9dc4da';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(str,x,y);ctx.restore();}
  function backgroundMath(t){const mobile=W<650,cols=mobile?3:6,rows=mobile?10:9,cellW=W/cols,cellH=H/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=j*cols+i,f=field[k],tt=(t+f.phase)/2600,step=Math.floor(tt),blend=smooth((tt-step-.60)/.40);
      const x=(i+.5+f.x)*cellW+Math.sin(t*.00045+f.p)*5,y=(j+.5+f.y)*cellH+Math.cos(t*.0004+f.p)*4;
      // Darken the area behind the trunk/crown and UI; equations stay secondary.
      const central=Math.exp(-Math.pow((x-W*.5)/(W*.27),2))*Math.exp(-Math.pow((y-H*.40)/(H*.32),2));
      const edge=(j===0||j===rows-1)?.55:1,alpha=f.alpha*(1-.46*central)*edge*smooth((t+f.phase*.15)/650);
      const size=Math.min(mobile?16:27,cellW*.16)*f.scale;
      const idx=(k*11+step*7)%formulas.length,next=(k*11+(step+1)*7)%formulas.length;
      mathText(formulas[idx],x,y,size,alpha*(1-smooth(blend*2)),cellW*.86);
      if(blend>0)mathText(formulas[next],x,y,size,alpha*smooth(blend*2-1),cellW*.86);
    }
  }
  function draw(now){if(ended)return;const t=Math.max(0,now-start),p=clamp(t/duration),mix=smooth((t-120)/1140),rot=Math.sin(t*.00032)*.10;
    const floor=H*(W<650?.60:.74),cx=W*.5,scale=Math.min(H*.59/maxY,W*.43/maxX),cs=Math.cos(rot),sn=Math.sin(rot);
    const project=(xx,yy,zz)=>{const px=xx*cs-zz*sn,pz=xx*sn+zz*cs,d=3.5/(3.5-pz);return [cx+px*scale*d,floor-yy*scale*d,d]};
    ctx.fillStyle='#02060e';ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(cx,floor-scale*.92,0,cx,floor-scale*.92,Math.max(W,H)*.53);glow.addColorStop(0,'#123631');glow.addColorStop(.45,'#081827');glow.addColorStop(1,'#02060e');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    const water=ctx.createLinearGradient(0,floor,0,H);water.addColorStop(0,'#0a201f');water.addColorStop(1,'#02060e');ctx.fillStyle=water;ctx.fillRect(0,floor,W,H-floor);
    backgroundMath(t);
    for(let i=0;i<16;i++){const k=(i+1)/17,y=floor+(H-floor)*k*k;ctx.strokeStyle=`rgba(71,167,148,${.09*(1-k)})`;ctx.lineWidth=.7;ctx.beginPath();for(let j=0;j<=28;j++){const x=W*j/28,yy=y+Math.sin(j*.67+i*1.9+t*.0013)*(.6+k*2.7);j?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.stroke()}
    ctx.globalCompositeOperation='lighter';
    // Luminous continuous timeline filaments become visible as the sphere resolves.
    const lineFade=smooth((mix-.58)/.42);
    if(lineFade>0)for(const s of seg){ctx.beginPath();for(let j=0;j<s.pts.length;j++){const v=project(...s.pts[j]);j?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]);}ctx.strokeStyle=`rgba(26,205,137,${lineFade*(.025+s.r*.9)})`;ctx.lineWidth=Math.max(2,s.r*scale*.65);ctx.stroke();ctx.strokeStyle=`rgba(66,240,172,${lineFade*(.12+s.r*2.1)})`;ctx.lineWidth=Math.max(1,s.r*scale*.22);ctx.stroke();ctx.strokeStyle=`rgba(191,255,223,${lineFade*(.32+s.r)})`;ctx.lineWidth=.8;ctx.stroke();}
    for(const a of points){const xx=a.sx+(a.x-a.sx)*mix,yy=a.sy+(a.y-a.sy)*mix,zz=a.sz+(a.z-a.sz)*mix;let [x,y,depth]=project(xx,yy,zz);y+=Math.sin(t*.0018+a.p)*.85;
      if(mouse){const dx=x-mouse.x,dy=y-mouse.y,dist=Math.hypot(dx,dy),force=Math.max(0,1-dist/95)*20;if(dist>0){x+=dx/dist*force;y+=dy/dist*force;}}
      const pulse=.82+.18*Math.sin(t*.0028-a.y*6+a.p),alpha=a.b*(.65+.35*depth)*pulse,r=a.r*depth*1.13;
      // Emerald branches, mint-white energy, and blue outer sparks.
      const col=a.b>.67?'185,255,224':a.p<.9?'75,182,236':'52,218,161';
      ctx.fillStyle=`rgba(${col},${alpha*.89})`;ctx.fillRect(x-r*.5,y-r*.5,r,r);
      if(a.b>.84){ctx.fillStyle=`rgba(109,255,198,${alpha*.12})`;ctx.fillRect(x-1.7,y-1.7,3.4,3.4);}
      const ry=floor+(floor-y)*.37,rx=x+Math.sin((ry-floor)*.12+t*.002+a.p*.3)*(2+(ry-floor)*.025);if(ry>=floor&&ry<H){ctx.fillStyle=`rgba(48,169,137,${alpha*.20*(1-(ry-floor)/(H-floor))})`;ctx.fillRect(rx,ry,r*1.8,Math.max(.7,r*.55));}
    }
    ctx.globalCompositeOperation='source-over';
    d.querySelector('output').textContent=String(Math.floor(p*100)).padStart(3,'0');d.querySelector('.vr-opening-track i').style.transform=`scaleX(${p})`;
    if(p>=1){finish();return;}raf=requestAnimationFrame(draw);
  }
  try{d.showModal();try{sessionStorage.setItem('vr.opened','1')}catch{}document.documentElement.style.overflow='hidden';resize();window.addEventListener('resize',resize,{passive:true});motion.addEventListener?.('change',motionChange);timer=setTimeout(()=>finish(true),7200);raf=requestAnimationFrame(draw);}catch{finish(true)}
})();
