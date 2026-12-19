import {MORPH_GLSL,morphPoint,waveMix} from './projects/orbit/metamorph.js?v=7.6.5';
// V2.2.0 — Shared GLSL, Three.js renderer, and native WebGL fallback.
// Three.js r160 is pinned for reproducibility; local copy optional.
const VERT = `precision highp float;
attribute vec3 position; attribute vec3 aTarget; attribute float aSeed; attribute float aTone; attribute float aTargetTone;
uniform float uNebula; uniform float uTransition; uniform float uMaterial; uniform float uMix,uAngle,uTilt,uScale,uDpr,uSize;
uniform mediump float uTime,uMotion,uLine;
uniform vec2 uViewport,uCenter;
varying mediump vec3 vPosition; varying mediump float vLight; varying mediump float vSeed; varying mediump float vTone;
${MORPH_GLSL}
void main(){
 float m=uTransition>0.0&&uMotion>0.0?waveMix(uMix,aTarget,aSeed):smoothstep(0.0,1.0,uMix); vec3 p=mix(position,aTarget,m);
 float arc=sin(m*3.14159265)*uMotion*(1.0-uLine);
 if(uTransition>0.0&&uMotion>0.0){p=metamorph(p,m,aSeed,uTransition);arc=0.;}
 else if(uNebula>0.0){
  float twist=arc*(aSeed-0.5)*0.72;
  p.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xy;
  arc*=0.48;
 }
 p+=vec3(sin(aSeed*42.0),cos(aSeed*31.0),sin(aSeed*72.0))*arc*0.18;
 p+=normalize(p+vec3(0.001))*sin(uTime*1.6+aSeed*21.0)*0.012*uMotion*(1.0-uLine);
 float co=cos(uAngle),si=sin(uAngle),ct=cos(uTilt),st=sin(uTilt);
 float x=p.x*co-p.z*si; float z=p.x*si+p.z*co;
 float y=p.y*ct-z*st; float zz=p.y*st+z*ct;
 float d=3.5/(3.5-zz); vec2 screen=uCenter+vec2(x,y)*uScale*d;
 gl_Position=vec4(screen.x/uViewport.x*2.0-1.0,1.0-screen.y/uViewport.y*2.0,0.0,1.0);
 gl_PointSize=clamp(uSize*uDpr*d*(0.65+aSeed*0.8),1.0,20.0);
 vLight=clamp((zz+1.4)/2.8,0.0,1.0);
 if(uNebula>0.0){
  float key=clamp(0.5-0.38*x-0.31*y,0.0,1.0);
  vLight=clamp(vLight*0.78+key*0.39,0.0,1.0);
  gl_PointSize*=0.91+0.18*vLight;
 }vPosition=p;vSeed=aSeed;vTone=mix(aTone,aTargetTone,m);
}`;
const FRAG = `precision mediump float;
uniform mediump float uTime,uMotion,uLine,uMaterial; uniform vec3 uTint; varying mediump vec3 vPosition;
varying mediump float vLight;varying mediump float vSeed; varying mediump float vTone;
void main(){
 if(uLine>0.5){gl_FragColor=vec4(uTint,0.16);return;}
 float r=length(gl_PointCoord-0.5)*2.0;if(r>1.0)discard;
 float core=exp(-r*r*12.0);float halo=exp(-r*r*3.2)*(1.0-smoothstep(0.75,1.0,r));
 float pulse=0.87+0.13*sin(uTime*2.0+vSeed*40.0)*uMotion;
 vec3 col=mix(uTint,vec3(0.88,0.96,1.0),vLight*0.75+core*0.25);
 if(uMaterial>0.5){
 vec3 p=vPosition; vec3 material=vec3(.72,.53,.42);
 if(uMaterial<1.5){material=mix(vec3(.20,.14,.12),vec3(.91,.69,.55),smoothstep(.12,.85,vTone));}
 else if(uMaterial<2.5){material=mix(vec3(.015,.19,.66),vec3(.62,.98,1.),vTone);}
 else if(uMaterial<3.5){float radial=length(p.xz);material=radial>.24?vec3(.77,.79,.72):mix(vec3(.24,.64,.57),vec3(.88,.48,.25),step(.5,fract(p.y*5.5+.5)));}
 else if(uMaterial<4.5){material=vec3(.79,.73,.60);if(abs(p.x)<.40&&p.y<-.02&&p.y>-.62&&p.z>.38)material=mix(vec3(.10,.20,.17),vec3(.52,.79,.56),vTone);}
 else if(uMaterial<5.5){material=mix(vec3(1.,.89,.61),vec3(.85,.32,.075),smoothstep(.12,.85,length(p)));}
 else {material=mix(vec3(.28,.34,.40),vec3(.75,.77,.72),vTone);if(p.y>.05&&p.y<.13)material=vec3(.83,.54,.24);}
 col=material*(.45+.55*vLight);float coverage=(1.0-smoothstep(.38,1.0,r))*(.25+.70*vTone);gl_FragColor=vec4(col,coverage);return;
 }
 gl_FragColor=vec4(col,(core*0.75+halo*0.27)*(0.45+0.55*vLight)*pulse*vTone);
}`;
const uniforms=()=>({uNebula:0,uTransition:0,uMaterial:0,uMix:1,uTime:0,uAngle:0,uTilt:0,uScale:1,uDpr:1,uMotion:1,uSize:3.6,uLine:0,uViewport:[1,1],uCenter:[0,0],uTint:[0.34,0.62,1]});
function flatten(points){return {pos:new Float32Array(points.flatMap(p=>p.slice(0,3))),seeds:new Float32Array(points.map(p=>p[3]??0.7)),tones:new Float32Array(points.map(p=>p[4]??1))}}
function threeBackend(T,canvas,context){
 const renderer=new T.WebGLRenderer({canvas,...(context?{context}:{}),alpha:true,antialias:false,powerPreference:'high-performance'});renderer.setClearColor(0x000000,0);renderer.autoClear=true;
 const scene=new T.Scene(),camera=new T.Camera(),objects=[];let size=[0,0,0];
 function clear(){for(const o of objects){scene.remove(o);o.geometry.dispose();o.material.dispose()}objects.length=0}
 return {name:'Three.js / WebGL',reset(){renderer.resetState()},resize(w,h,d){if(w!==size[0]||h!==size[1]||d!==size[2]){renderer.setPixelRatio(d);renderer.setSize(w,h,false);size=[w,h,d]}},draw(layers){while(objects.length>layers.length){const o=objects.pop();scene.remove(o);o.geometry.dispose();o.material.dispose()}
  layers.forEach((l,i)=>{let o=objects[i];if(!o||o.userData.key!==l.key){if(o){scene.remove(o);o.geometry.dispose();o.material.dispose()}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(l.a,3));g.setAttribute('aTarget',new T.BufferAttribute(l.b,3));g.setAttribute('aSeed',new T.BufferAttribute(l.s,1));g.setAttribute('aTone',new T.BufferAttribute(l.ta,1));g.setAttribute('aTargetTone',new T.BufferAttribute(l.tb,1));const u={};for(const [k,v] of Object.entries(l.u))u[k]={value:v};const mat=new T.RawShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:l.u.uMaterial?T.NormalBlending:T.AdditiveBlending});o=l.u.uLine?new T.LineSegments(g,mat):new T.Points(g,mat);o.frustumCulled=false;o.renderOrder=i;o.userData.key=l.key;objects[i]=o;scene.add(o)}for(const [k,v] of Object.entries(l.u))o.material.uniforms[k].value=v;const blending=l.u.uMaterial?T.NormalBlending:T.AdditiveBlending;if(o.material.blending!==blending){o.material.blending=blending;o.material.needsUpdate=true}});renderer.render(scene,camera)},dispose(){clear();renderer.dispose()}};
}
function nativeBackend(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl)throw Error('WebGL unavailable');
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const vs=shader(gl.VERTEX_SHADER,VERT),fs=shader(gl.FRAGMENT_SHADER,FRAG),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.deleteShader(vs);gl.deleteShader(fs);
 const attrs=['position','aTarget','aSeed','aTone','aTargetTone'].map(k=>gl.getAttribLocation(program,k)),locs=Object.fromEntries(Object.keys(uniforms()).map(k=>[k,gl.getUniformLocation(program,k)]));const slots=[];
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 return {name:'Native WebGL / GLSL',context:gl,resize(w,h,d){const x=Math.round(w*d),y=Math.round(h*d);if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}gl.viewport(0,0,x,y)},draw(layers){gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);layers.forEach((l,i)=>{let slot=slots[i];if(!slot){slot=slots[i]={buffers:attrs.map(()=>gl.createBuffer()),key:null}}const fresh=slot.key!==l.key;[l.a,l.b,l.s,l.ta,l.tb].forEach((v,j)=>{gl.bindBuffer(gl.ARRAY_BUFFER,slot.buffers[j]);if(fresh)gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);if(attrs[j]>=0){gl.enableVertexAttribArray(attrs[j]);gl.vertexAttribPointer(attrs[j],j>=2?1:3,gl.FLOAT,false,0,0)}});slot.key=l.key;for(const [k,v] of Object.entries(l.u)){const loc=locs[k];if(Array.isArray(v)){if(v.length===2)gl.uniform2fv(loc,v);else gl.uniform3fv(loc,v)}else gl.uniform1f(loc,v)}gl.blendFuncSeparate(gl.SRC_ALPHA,l.u.uMaterial?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(l.u.uLine?gl.LINES:gl.POINTS,0,l.s.length)})},dispose(){slots.forEach(s=>s.buffers.forEach(b=>gl.deleteBuffer(b)));gl.deleteProgram(program)}};
}
// Load the library asynchronously without blocking the offline WebGL experience.
let T=null;const params=new URLSearchParams(location.search);const nativeOnly=params.get('renderer')==='native';const canvasOnly=params.get('renderer')==='canvas';
const active=new Set();let libraryStatus='pending';
if(!nativeOnly&&!canvasOnly){(async()=>{try{T=await import('./vendor/three.module.js')}catch{libraryStatus='unavailable';return}libraryStatus='ready';for(const g of active)g.upgrade()})()}else libraryStatus='disabled';
function newCanvas(old){const c=old.cloneNode(false);old.replaceWith(c);return c}
export function makeGPU(canvas){if(canvasOnly)return null;let backend;
 try{backend=T?threeBackend(T,canvas):nativeBackend(canvas)}catch(e){console.warn('Graphics fallback:',e.message);return {failed:true,canvas:newCanvas(canvas)}}
 let current=null,target=null,start=0,serial=0,base=null,extra=[],lastLayers=null,priorTransition=0,priorDuration=1.65,mode=backend.name;let gpu;
 const onLost=e=>{e.preventDefault();gpu.lost=true;canvas.dataset.renderer='WebGL context lost';};const onRestore=()=>location.reload();
 function attach(){canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestore);canvas.dataset.renderer=mode}attach();
 gpu={get canvas(){return canvas},get mode(){return mode},lost:false,
 upgrade(){if(!T||mode.startsWith('Three'))return;let next;try{next=threeBackend(T,canvas,backend.context)}catch{return}backend.dispose();backend=next;backend.reset();mode=backend.name;canvas.dataset.renderer=mode;},
 cloud(points,{transition=0,material=0,nebula=false,dprCap=1.75,angle=0,tilt=.12,offset=.5,motion=true,t=0,scale=1,size=3.8,tint=[.32,.58,1],duration=1.65,centerX=.53}={}){
  if(gpu.lost)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(target!==points){const next=flatten(points);if(!base||base.s.length!==next.seeds.length){base={a:next.pos,b:next.pos,s:next.seeds,ta:next.tones,tb:next.tones};start=t-duration}else{const m=Math.max(0,Math.min(1,(t-start)/priorDuration));const ease=m*m*(3-2*m);const a=new Float32Array(base.a.length);for(let i=0;i<a.length;i++)a[i]=base.a[i]+(base.b[i]-base.a[i])*ease;if(priorTransition>0&&motion){for(let i=0;i<base.s.length;i++){const j=i*3,v=morphPoint([base.a[j],base.a[j+1],base.a[j+2],base.s[i]],[base.b[j],base.b[j+1],base.b[j+2],base.s[i]],m,priorTransition-1);a.set(v.slice(0,3),j)}}const ta=base.ta.map((v,i)=>v+(base.tb[i]-v)*(priorTransition>0&&motion?waveMix(m,base.b[i*3],base.b[i*3+1],base.s[i]):ease));base={a,b:next.pos,s:next.seeds,ta,tb:next.tones};start=t}target=points;priorTransition=transition;priorDuration=duration;serial++}
  const d=Math.min(devicePixelRatio||1,innerWidth<650?1.35:1.75,dprCap),u={...uniforms(),uNebula:nebula?1:0,uTransition:transition,uMaterial:material,uMix:motion?Math.min(1,Math.max(0,(t-start)/duration)):1,uTime:t,uAngle:angle,uTilt:tilt,uMotion:motion?1:0,uScale:Math.min(w*.35,h*.41)*scale,uDpr:d,uSize:size,uViewport:[w,h],uCenter:[w*centerX,h*offset],uTint:tint};backend.resize(w,h,d);const layers=[{...base,key:serial,u}];backend.draw(layers);lastLayers=layers;
 },
 constellation(stars,nodes,edges,{angle,tilt,t,motion=true,zoom=1,centerX=.5,centerY=.47}){if(gpu.lost)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,1.6);if(current!==stars){current=stars;extra=[edges,stars,nodes].map((p,i)=>{const f=flatten(p);return {a:f.pos,b:f.pos,s:f.seeds,ta:f.tones,tb:f.tones,key:'mind'+i}})}const u={...uniforms(),uTime:t,uAngle:angle,uTilt:tilt,uMotion:0,uScale:Math.min(w*.34,h*.35)*zoom,uDpr:d,uViewport:[w,h],uCenter:[w*centerX,h*centerY],uTint:[.32,.59,.95]};backend.resize(w,h,d);backend.draw(extra.map((l,i)=>({...l,u:{...u,uLine:i===0?1:0,uSize:i===2?12:2.2,uMotion:motion&&i===1?1:0,uTint:i===2?[.66,.81,1]:u.uTint}})));},dispose(){active.delete(gpu);backend.dispose()}};active.add(gpu);return gpu;
}
export function getLibraryStatus(){return libraryStatus}
