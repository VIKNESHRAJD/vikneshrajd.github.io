// V3.1.1 original procedural point clouds; not medical meshes or atomistic coordinates.
const TAU=2*Math.PI;
function rng(s){return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)}
export const sceneOrder=[0,1,2,3,5,4];
export const sceneGroups=[0,1,2,3,4,3];
export const sceneNames=['Personal portrait','Human brain','B-form DNA · 23 base pairs','1984-inspired Macintosh','Spiral galaxy','Vintage mainframe data centre'];
export const sceneTints=[[.64,.79,1],[.46,.66,1],[.62,.45,1],[.83,.73,.51],[.42,.66,1],[.32,.83,.78]];
export const SCENE_SECONDS=9;
export function nextScene(start,elapsed){return sceneOrder[(sceneOrder.indexOf(start)+Math.floor(Math.max(0,elapsed)/SCENE_SECONDS))%sceneOrder.length]}
export function pose(index,t,px=0,py=0,motion=true){
 const a=[0,.12,.24,.24,.12,.23][index], tilt=[0,.03,-.06,-.10,-.40,-.07][index];
 return {angle:a+(motion?Math.sin(t*.39)*[.085,.24,.6,.19,.55,.18][index]+px*.37:0),tilt:tilt+(motion?py*.23:0),scale:[.95,.89,.97,.96,.90,.88][index]};
}
export function buildScene(name,n){
 const rand=rng(({brain:18,dna:21,mac:84,mainframe:64,galaxy:42})[name]||1), out=[];
 const range=(a,b)=>a+(b-a)*rand(), pick=()=>rand()<.5?-1:1, gaussian=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,rand())))*Math.cos(TAU*rand());
 const point=(x,y,z,tone=1)=>out.push([x,y,z,.35+.65*rand(),Math.max(.025,Math.min(1,tone))]);
 const count=(p)=>Math.floor(n*p);
 function ball(cx,cy,cz,rx,ry,rz,k,tone=1){for(let i=0;i<k;i++){let u=range(-1,1),a=rand()*TAU,r=Math.sqrt(1-u*u);point(cx+rx*r*Math.cos(a),cy+ry*u,cz+rz*r*Math.sin(a),tone*range(.72,1))}}
 function rect(x,y,z,w,h,k,tone=1,mask=()=>true){let j=0,tries=0;while(j<k&&tries++<k*35+100){let u=range(-w/2,w/2),v=range(-h/2,h/2);if(mask(u,v)){point(x+u,y+v,z+range(-.006,.006),tone*range(.75,1));j++}}}
 function line(a,b,k,tone=1,r=.009){for(let i=0;i<k;i++){const t=rand();point(a[0]+(b[0]-a[0])*t+range(-r,r),a[1]+(b[1]-a[1])*t+range(-r,r),a[2]+(b[2]-a[2])*t+range(-r,r),tone*range(.75,1))}}
 function frame(cx,cy,z,w,h,k,tone=1){const a=[cx-w/2,cy-h/2,z],b=[cx+w/2,cy-h/2,z],c=[cx+w/2,cy+h/2,z],d=[cx-w/2,cy+h/2,z];for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])line(p,q,Math.ceil(k/4),tone)}
 function box(cx,cy,cz,w,h,d,k,tone=.4,front=true){for(let i=0;i<k;i++){let x=range(-w/2,w/2),y=range(-h/2,h/2),z=range(-d/2,d/2),face=Math.floor(rand()*6);if(!front&&face===0)face=4;if(face===0)z=d/2;else if(face===1)z=-d/2;else if(face===2)x=-w/2;else if(face===3)x=w/2;else if(face===4)y=-h/2;else y=h/2;point(cx+x,cy+y,cz+z,tone*range(.5,1))}}
 function ring(cx,cy,z,r,k,tone=1){for(let i=0;i<k;i++){let a=rand()*TAU,rad=r+range(-.011,.011);point(cx+rad*Math.cos(a),cy+rad*Math.sin(a),z+range(-.008,.008),tone*range(.7,1))}}
 if(name==='brain'){
  // Lateral cerebral silhouette: frontal, parietal, temporal and occipital contours,
  // two hemispheres, curved sulci, cerebellum and brain stem. Stylized anatomy.
  for(let i=0;i<count(.83);i++){
   const hemi=rand()<.90?1:-1,u=range(-1,1),a=rand()*TAU,r=Math.sqrt(1-u*u);
   const x=r*Math.cos(a), y=u,z=Math.abs(r*Math.sin(a));
   const f= Math.sin(17*x+3.7*Math.sin(5.5*y)+2*z)+.73*Math.sin(18*y+3.9*Math.sin(5*x)+3*z)+.24*Math.sin(22*z+6*x-3*y);
   const groove=Math.exp(-Math.pow(f/.43,2)); const depth=1-.082*groove+.023*Math.sin(19*x+9*y);
   // The upper cortex is broad, frontal lobe rounded and temporal lobe extends below.
   let xx=x*(1.04-.08*Math.max(0,y))*depth-.05, yy=y*.70*depth-.16+.095*x, zz=hemi*(.035+z*.65*depth);
   const sylvian=Math.exp(-Math.pow((yy-(.20+.13*xx))/.025,2))*Math.max(0,1-Math.abs(xx+.12)/.78);
   point(xx,yy,zz,(hemi===1?1:.09)*(.025+.975*Math.pow(1-groove,1.8))*(1-.94*sylvian));
  }
  // Cerebellum with narrow parallel folia; brainstem emerges below.
  for(let i=0;i<count(.12);i++){const u=range(-1,1),a=rand()*TAU,r=Math.sqrt(1-u*u),x=r*Math.cos(a),z=r*Math.sin(a),fold=.5+.5*Math.cos(42*u+3*x);point(.56+x*.36,.46+u*.29,.03+z*.38,.36+.52*fold)}
  for(let i=0;i<count(.05);i++){let t=rand(),a=rand()*TAU,r=.12-.05*t;point(.20+.09*t+r*Math.cos(a),.42+.49*t,.02+r*Math.sin(a),.57)}
 }else if(name==='dna'){
  // B-DNA-inspired model: right-handed, 10.5 bp/turn, 0.34 nm rise;
  // two unequal grooves, paired bases in discrete planes. Not atom coordinates.
  const bp=23, rise=.091, radius=.287, twist=TAU/10.5, phase=2.45;
  const base=(i,s)=>{const a=-i*twist+s*phase;return [radius*Math.cos(a),-(i-(bp-1)/2)*rise,radius*Math.sin(a)]};
  for(let i=0;i<count(.58);i++){const t=range(0,bp-1),s=i%2,b=base(t,s),a=rand()*TAU,r=range(.012,.044);point(b[0]+r*Math.cos(a),b[1]+range(-.023,.023),b[2]+r*Math.sin(a),range(.85,1))}
  // Phosphate/sugar beads at every nucleotide and separated base pair plates.
  for(let i=0;i<bp;i++){for(let s=0;s<2;s++){const b=base(i,s);ball(...b,.042,.033,.042,Math.floor(n*.15/(bp*2)),.95)}
   const a=base(i,0),b=base(i,1),k=Math.floor(n*.27/bp);for(let j=0;j<k;j++){let t=range(.12,.88);const mid=Math.abs(t-.5)<.048;if(mid&&rand()<.55)continue;const dx=b[0]-a[0],dz=b[2]-a[2],q=range(-.045,.045);point(a[0]+dx*t-dz*q,a[1]+range(-.015,.015),a[2]+dz*t+dx*q,(i%3===0?.87:.65)*(mid?.63:1))}}
 }else if(name==='mac'){
  // Original geometry inspired by a compact 1984 Macintosh, CRT and keyboard.
  box(0,-.20,0,1.26,1.35,.73,count(.22),.32,false);
  rect(0,-.20,.37,1.26,1.35,count(.23),.94,(u,v)=>!(Math.abs(u)<.50&&v>-.51&&v<.29)&&!(u>.03&&u<.49&&v>.43&&v<.48));
  frame(0,-.20,.385,1.26,1.35,count(.04),.95);frame(0,-.31,.40,1.00,.80,count(.07),.95);frame(0,-.32,.43,.81,.62,count(.05),.92);
  // Recessed curved CRT glass, faint scan lines and a classic text prompt.
  rect(0,-.32,.395,.79,.60,count(.07),.17,(u,v)=>Math.abs(u)<.37||Math.abs(v)<.25);
  for(let i=0;i<8;i++)line([-.32,-.53+i*.055,.425],[i===7?-.06:.29,-.53+i*.055,.425],Math.floor(n*.018/8),.34,.004);
  frame(.26,.255,.393,.49,.055,count(.025),.95);rect(-.44,.31,.39,.055,.055,count(.004),1);
  for(let i=0;i<7;i++)line([.64,-.53+i*.065,-.26],[.64,-.53+i*.065,.26],Math.floor(n*.025/7),.78,.004);
  box(0,.72,.46,1.50,.13,.64,count(.08),.38);frame(0,.655,.79,1.50,.04,count(.025),.95);
  for(let row=0;row<4;row++)for(let col=0;col<13;col++){let x=-.66+col*.102,z=.21+row*.12;box(x,.628,z,.077,.035,.087,Math.max(2,Math.floor(n*.12/52)),.85)}
  ball(.91,.73,.52,.15,.08,.20,count(.045),.83);line([.91,.69,.36],[.91,.69,.65],count(.008),.9);
 }else if(name==='mainframe'){
  // 1960s/70s room: magnetic tape cabinets, operator console and drive banks.
  for(let col=0;col<3;col++){const x=-.73+col*.73,z=.04-col*.09;
   box(x,-.05,z,.62,1.72,.61,count(.047),.29,false);frame(x,-.05,z+.31,.62,1.72,count(.023),.95);
   rect(x,-.05,z+.315,.60,1.67,count(.034),.70,(u,v)=>!(Math.abs(u)<.27&&v<.35&&v>-.73));
   frame(x,-.40,z+.33,.54,.97,count(.016),.79);
   for(let s of [-1,1]){const rx=x+s*.138,ry=-.49;ring(rx,ry,z+.35,.12,count(.025),1);ring(rx,ry,z+.35,.041,count(.009),.92);for(let k=0;k<6;k++){let a=k*TAU/6;line([rx,ry,z+.35],[rx+.105*Math.cos(a),ry+.105*Math.sin(a),z+.35],count(.002),.7)}}
   line([x-.13,-.49,z+.35],[x-.08,-.12,z+.35],count(.008),.76);line([x-.08,-.12,z+.35],[x+.13,-.49,z+.35],count(.008),.76);
   for(let k=0;k<7;k++)frame(x,.18+k*.073,z+.33,.48,.042,count(.003),.67);
   for(let k=0;k<6;k++)rect(x-.20+k*.076,.09,z+.345,.025,.026,count(.002),1);
  }
  // Foreground operator desk, vintage display and rows of controls.
  box(-.65,.82,.59,.95,.13,.54,count(.045),.56);box(-.99,.96,.55,.09,.28,.35,count(.018),.55);box(-.31,.96,.55,.09,.28,.35,count(.018),.55);
  box(-.72,.53,.54,.43,.42,.39,count(.034),.49,false);frame(-.72,.53,.75,.43,.42,count(.014),.93);frame(-.72,.51,.77,.32,.25,count(.013),.92);rect(-.72,.51,.765,.30,.23,count(.008),.17);
  for(let i=0;i<16;i++)rect(-.99+(i%8)*.081,.77,.70+Math.floor(i/8)*.025,.035,.017,count(.0017),.86);
 }else if(name==='galaxy'){
  for(let i=0;i<n;i++){let x,y,z,tone;const r=rand();if(r<.23){const a=rand()*TAU,rr=Math.abs(gaussian())*.20;x=rr*Math.cos(a);z=rr*Math.sin(a);y=gaussian()*.085;tone=range(.8,1)}else{let rad=.10+Math.pow(rand(),.72)*1.14;let a=(i%3)*TAU/3+rad*5.2+gaussian()*(.14+.13*rad);x=rad*Math.cos(a);z=rad*Math.sin(a);y=gaussian()*(.038+.035*(1-rad/1.24));tone=range(.24,.93)*(1-.25*rad)}point(x,y*.84+z*.53,z*.84-y*.53,tone)}
 }else return null;
 // Exact equal point counts for GPU morph attributes. Shuffle to avoid spatial-order streaks.
 const original=out.length;if(!original)throw Error('Empty geometry');while(out.length<n){let p=out[Math.floor(rand()*original)];point(p[0]+range(-.004,.004),p[1]+range(-.004,.004),p[2]+range(-.004,.004),p[4])}
 for(let i=out.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out.slice(0,n);
}
