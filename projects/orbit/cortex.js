// Original procedural, stylized lateral neuroanatomy. No image or model assets.
// Shared 3D coordinates for the solid mesh and the point-cloud morph.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const gauss=(x,w)=>Math.exp(-(x*x)/(w*w));
export const cortexParts=['left','right','cerebellum','stem'];
export function cortexVertex(part,x,y,z){
 if(part==='stem'){
  const taper=.93+.07*y, bend=.10*(1-y)*.5;
  return [.14-bend+x*.135*taper,-.70+Math.sign(y)*Math.pow(Math.abs(y),.73)*.29,z*.145*taper-.03,.30+.18*Math.sin(y*4)];
 }
 if(part==='cerebellum'){
  const wave=26*y+3*Math.sin(x*3)+1.3*Math.cos(z*4),fold=gauss(Math.sin(wave),.30),r=1-.077*fold;
  return [.51+x*.42*r,-.46+y*.31*r-.07*x,z*.34*r,.18+.65*fold];
 }
 const side=part==='right'?1:-1;
 // Domain-warped, irregular bands with broad rounded gyri and recessed sulci.
 // A major lateral fissure curves above the temporal lobe; a second
 // oblique groove breaks the regularity of the frontal/parietal folds.
 const u=x+.16*Math.sin(4.6*y+1.3*z)+.05*Math.sin(11*y-3*x);
 const v=y+.15*Math.sin(5.3*x-1.9*z)+.045*Math.sin(13*x+4*z);
 const flow=Math.sin(10.8*u+3.1*Math.sin(4*v+2.5*z))+
  .76*Math.sin(12.2*v+2.4*Math.sin(3.8*u-2.2*z))+.25*Math.sin(10*z+6*u-2*v);
 const fold=gauss(flow,.28), shoulder=gauss(flow,.73);
 const lateral=gauss(y+.24-.15*Math.sin(3.2*x+.4)-.11*x,.045)*gauss(x-.06,.84);
 const central=gauss(x+.16+.31*y+.10*Math.sin(6*y),.052)*gauss(y-.21,.78);
 const groove=clamp(Math.max(fold,lateral*.96,central*.8));
 const r=1-.044*shoulder-.049*groove+.0035*Math.sin(43*u+9*v)*Math.sin(36*v+7*z);
 const xx=x*1.08*(1-.055*y)*r-.055;
 const yy=y*.70*r+.19+.06*x-.05*x*x;
 // Each hemisphere occupies a real half volume with a narrow medial gap.
 // The hemisphere facing the camera presents the lateral (not frontal) silhouette.
 const zz=side*(.336+.31*z*r);
 return [xx,yy,zz,clamp(.13+.72*groove+.08*shoulder)];
}
export function cortexCloud(count){
 let seed=76519;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:count},()=>{
  const q=rand(),part=q<.43?'right':q<.86?'left':q<.97?'cerebellum':'stem';
  const y=2*rand()-1,a=TAU*rand(),r=Math.sqrt(1-y*y);
  const [x,yy,z,tone]=cortexVertex(part,r*Math.cos(a),y,r*Math.sin(a));
  return [x,-yy,z,rand(),tone];
 });
}
