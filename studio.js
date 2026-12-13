(()=>{'use strict';
const body=document.body;if(!body||body.classList.contains('vr-studio'))return;
const ns='http://www.w3.org/2000/svg',mq=matchMedia('(prefers-reduced-motion: reduce)');
const el=(tag,attrs={})=>{const x=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x};
const draw=(svg,tag,a)=>svg.append(el(tag,a));const path=(svg,d,opacity=.65,width=1)=>draw(svg,'path',{d,stroke:'currentColor','stroke-width':width,fill:'none',opacity});const dot=(svg,x,y,r=1.8,opacity=.85)=>draw(svg,'circle',{cx:x,cy:y,r,fill:'currentColor',opacity});
function art(i){const s=el('svg',{viewBox:'0 0 300 250','aria-hidden':'true',focusable:'false',class:'vr-studio-art'});
 const cx=170,cy=115;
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
const cards=[...document.querySelectorAll('.vr-discover-grid > a')];cards.forEach((a,i)=>{const label=document.createElement('span');label.className='vr-studio-index';label.setAttribute('aria-hidden','true');label.textContent=`0${i+1} / ${['SYSTEMS','INQUIRY','EXPERIMENTS','CONNECT'][i]||'EXPLORE'}`;a.prepend(art(i%4),label);a.addEventListener('pointermove',e=>{if(!body.classList.contains('vr-studio')||mq.matches||e.pointerType!=='mouse')return;const r=a.getBoundingClientRect();a.style.setProperty('--px',`${100*(e.clientX-r.left)/r.width}%`);a.style.setProperty('--py',`${100*(e.clientY-r.top)/r.height}%`)},{passive:true});});
let observer;
const targets=[...document.querySelectorAll('main .section-head,main .launch-head,main .vr-discover-grid>a,main .story-copy,main .vr-discover>h2')];
function apply(){body.classList.add('vr-studio');if(observer)observer.disconnect();targets.forEach(t=>t.classList.remove('vr-studio-enter'));if(mq.matches||!('IntersectionObserver'in window))return;observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const t=e.target;observer.unobserve(t);if(t.getBoundingClientRect().top>innerHeight*.25){t.style.setProperty('--vr-delay',`${Math.min(cards.indexOf(t)<0?0:cards.indexOf(t)*70,210)}ms`);t.classList.add('vr-studio-enter')}}},{threshold:.12});targets.forEach(t=>observer.observe(t))}
mq.addEventListener('change',apply);apply();
})();
