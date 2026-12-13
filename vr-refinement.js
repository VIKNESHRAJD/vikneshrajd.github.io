(()=>{'use strict';
const body=document.body;if(!body||body.classList.contains('vr-refinement'))return;
const ns='http://www.w3.org/2000/svg',mq=matchMedia('(prefers-reduced-motion: reduce)');
const el=(tag,attrs={})=>{const x=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x};
const draw=(svg,tag,a)=>svg.append(el(tag,a));const path=(svg,d,opacity=.65,width=1)=>draw(svg,'path',{d,stroke:'currentColor','stroke-width':width,fill:'none',opacity});const dot=(svg,x,y,r=1.8,opacity=.85)=>draw(svg,'circle',{cx:x,cy:y,r,fill:'currentColor',opacity});
function art(i){const s=el('svg',{viewBox:'0 0 300 250','aria-hidden':'true',focusable:'false',class:'vr-refine-art'});
 const cx=170,cy=115;
 if(i===4){ // code geometry
  path(s,'M118 66 L65 115 L118 164 M220 66 L273 115 L220 164 M193 45 L145 185',.85,2.5);
  for(let j=0;j<9;j++)path(s,`M${82+j*10} 207 H${220+j*4}`,.11,.7);
  return s;
 }
 if(i===5){ // layered network
  const layers=[3,5,4,2].map((n,l)=>Array.from({length:n},(_,j)=>[55+l*65,125+(j-(n-1)/2)*37]));
  layers.forEach((pts,l)=>{pts.forEach(([x,y])=>{if(l<layers.length-1)layers[l+1].forEach(([xx,yy])=>path(s,`M${x} ${y} L${xx} ${yy}`,.22,.7));dot(s,x,y,4,.85)})});return s;
 }
 if(i===6){ // probability distributions
  for(let j=0;j<3;j++){let d='';for(let k=0;k<=100;k++){const x=34+k*2.4,y=195-132*Math.exp(-Math.pow((x-(110+j*44))/(35+j*9),2));d+=(k?' L':'M')+x.toFixed(1)+' '+y.toFixed(1)}path(s,d,.48+j*.12,1.5)}path(s,'M34 40 V195 H277',.35);return s;
 }
 if(i===7){ // data landscape
  for(let j=0;j<7;j++){let d='';for(let k=0;k<12;k++){const x=65+k*16-j*4,y=55+j*20+Math.sin(k*.64+j*.37)*24;d+=(k?' L':'M')+x+' '+y.toFixed(1);dot(s,x,y,1.6,.55)}path(s,d,.4,.9)}return s;
 }
 if(i===9){ // terminal and system telemetry
  draw(s,'rect',{x:55,y:45,width:220,height:155,rx:10,fill:'none',stroke:'currentColor',opacity:.7,'stroke-width':1.4});path(s,'M55 76 H275 M78 100 L95 114 L78 128 M105 128 H146',.85,2);for(let j=0;j<3;j++){dot(s,70+j*13,60,2.5);path(s,`M78 ${148+j*12} H${217-j*13}`,.4,1.2)}return s;
 }
 if(i===8){ // systems stack
  for(let j=0;j<4;j++){const y=40+j*44;draw(s,'rect',{x:90,y,width:160,height:29,rx:5,fill:'none',stroke:'currentColor',opacity:.65,'stroke-width':1.2});dot(s,106,y+14,2.5);path(s,`M123 ${y+14} H${215-j*10}`,.5,1.2)}return s;
 }
 if(i===0){ // orbital computation / interconnected nodes
  for(let j=0;j<7;j++)draw(s,'ellipse',{cx,cy,rx:105-j*8,ry:33+j*5,transform:`rotate(${j*26-65} ${cx} ${cy})`,stroke:'currentColor','stroke-width':.8,fill:'none',opacity:.17+j*.04});
  for(let j=0;j<75;j++){const a=j*2.39996,z=1-2*(j+.5)/75,r=Math.sqrt(1-z*z);dot(s,cx+75*r*Math.cos(a),cy+75*z,j%9===0?2:1,.35+.5*r)}
  draw(s,'circle',{cx,cy,r:15,fill:'currentColor',opacity:.14});dot(s,cx,cy,4);
 }else if(i===1){ // waveforms and scientific measurement
  for(let j=0;j<9;j++){let d='';for(let k=0;k<=80;k++){const x=45+k*2.9,y=38+j*18+Math.sin(k*.22+j*.35)*Math.sin(k/80*Math.PI)*28;d+=(k?' L':'M')+x.toFixed(1)+' '+y.toFixed(1)}path(s,d,.22+j*.065)}
  for(let k=0;k<7;k++)path(s,`M${60+k*31} 30 V211`,.15,.6);dot(s,205,85,4);dot(s,116,150,3);
 }else if(i===2){ // double helix
  for(let j=0;j<39;j++){const a=j*.28,x=170+55*Math.sin(a),xx=170-55*Math.sin(a),y=16+j*5.7;path(s,`M${x} ${y} H${xx}`, .15+.2*Math.abs(Math.cos(a)),.8);dot(s,x,y,2.2,.8);dot(s,xx,y,1.7,.48)}
 }else{ // constellation / collaboration
  const pts=[[65,120],[118,45],[215,38],[260,112],[224,185],[130,207],[173,120],[100,152],[220,112]];
  pts.forEach(([x,y],j)=>{for(const k of [(j+1)%pts.length,6])if(k!==j)path(s,`M${x} ${y} L${pts[k][0]} ${pts[k][1]}`,.33,.8);draw(s,'circle',{cx:x,cy:y,r:j===6?12:6,fill:'currentColor',opacity:.12});dot(s,x,y,j===6?4:2.7)});
  for(let j=0;j<3;j++)draw(s,'ellipse',{cx,cy,rx:116-j*12,ry:53+j*16,transform:`rotate(${j*55-40} ${cx} ${cy})`,fill:'none',stroke:'currentColor',opacity:.19});
 }
 return s}

body.classList.add('vr-refinement');
const reduce=()=>mq.matches||document.documentElement.classList.contains('reduce-motion');
const cards=[...document.querySelectorAll('.vr-discover-grid > a')];
function decorate(a,i,skill=false){if(a.querySelector('.vr-refine-art'))return;const label=document.createElement('span');label.className='vr-refine-index';label.setAttribute('aria-hidden','true');label.textContent=skill?`0${i+1} / TOOLKIT`:`0${i+1} / ${['SYSTEMS','INQUIRY','EXPERIMENTS','CONNECT'][i]||'EXPLORE'}`;a.prepend(art(skill?i+4:i%4),label);if(!skill)a.addEventListener('pointermove',e=>{if(reduce()||e.pointerType!=='mouse')return;const r=a.getBoundingClientRect();a.style.setProperty('--px',`${100*(e.clientX-r.left)/r.width}%`);a.style.setProperty('--py',`${100*(e.clientY-r.top)/r.height}%`)},{passive:true});}
const seen=new WeakSet();
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{let n=0;for(const e of entries){if(!e.isIntersecting)continue;observer.unobserve(e.target);if(reduce())continue;const artwork=e.target.querySelector('.vr-refine-art');if(artwork&&typeof artwork.animate==='function'){const opacity=Number(getComputedStyle(artwork).opacity);artwork.animate([{opacity:opacity*.25,transform:'translateY(13px)'},{opacity,transform:'translateY(0)'}],{duration:680,delay:Math.min(n++*65,195),easing:'cubic-bezier(.22,1,.36,1)'});}}},{threshold:.18}):null;
function register(){cards.forEach((a,i)=>decorate(a,i));const skills=[...document.querySelectorAll('#skillsGrid > .skill')];skills.forEach((a,i)=>decorate(a,i,true));for(const a of [...cards,...skills]){if(!seen.has(a)){seen.add(a);observer?.observe(a)}}}
register();const grid=document.getElementById('skillsGrid');if(grid&&'MutationObserver'in window)new MutationObserver(register).observe(grid,{childList:true});
function cancel(){if(reduce())document.querySelectorAll('.vr-refine-art').forEach(a=>a.getAnimations?.().forEach(x=>x.cancel()))}mq.addEventListener?.('change',cancel);
})();
