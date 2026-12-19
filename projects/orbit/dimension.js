// Original procedural geometry. No external models, textures or network requests.
import * as T from '../../vendor/three.module.js';
import {cortexParts,cortexVertex} from './cortex.js?v=7.6.5';
const TAU=Math.PI*2;
const mat=(color,roughness=.62,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(group,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);group.add(m);return m;
}
function box(g,w,h,d,x,y,z,m){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function ball(g,r,x,y,z,m,sx=1,sy=1,sz=1){const o=mesh(g,new T.SphereGeometry(r,24,16),m,x,y,z);o.scale.set(sx,sy,sz);return o}
function rod(g,a,b,r,m){const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);const o=mesh(g,new T.CylinderGeometry(r,r,v.length(),10),m);o.position.copy(av.add(bv).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function face(points){
 const g=new T.Group(),step=.025,W=81,H=101,grid=new Map();
 for(const [x,y,z,,tone] of points){
  const ix=Math.round((x+1)/step),iy=Math.round((y+1.25)/step);
  if(ix<0||ix>=W||iy<0||iy>=H)continue;
  const k=iy*W+ix,v=grid.get(k)||[0,0,0,0,0];
  v[0]+=x;v[1]+=y;v[2]+=z;v[3]+=tone;v[4]++;grid.set(k,v);
 }
 const positions=[],colors=[],indices=[],lookup=new Map(),dark=new T.Color('#261b19'),skin=new T.Color('#d6a186');
 for(const [k,[x,y,z,t,n]] of grid){
  lookup.set(k,positions.length/3);positions.push(x/n,-y/n,z/n);
  const tone=t/n,c=dark.clone().lerp(skin,Math.max(0,Math.min(1,(tone-.04)/.86)));colors.push(c.r,c.g,c.b);
 }
 for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
  const k=y*W+x,a=lookup.get(k),b=lookup.get(k+1),c=lookup.get(k+W),d=lookup.get(k+W+1);
  if(a!==undefined&&b!==undefined&&c!==undefined)indices.push(a,c,b);
  if(b!==undefined&&c!==undefined&&d!==undefined)indices.push(b,c,d);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 mesh(g,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide}));
 return g;
}
// View-dependent blue/cyan optical material. The folds are actual displaced
// geometry, not a texture; specular light and transmission-like rim respond
// to mesh rotation. This is an artistic material, not a tissue simulation.
export const CORTEX_VERT=`
 attribute float aFold;
 varying vec3 vNormal,vView,vLocal;
 varying float vFold;
 void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  vNormal=normalize(normalMatrix*normal);vView=-view.xyz;
  vLocal=position;vFold=aFold;gl_Position=projectionMatrix*view;
 }`;
export const CORTEX_FRAG=`
 varying vec3 vNormal,vView,vLocal;
 varying float vFold;
 void main(){
  vec3 n=normalize(vNormal),v=normalize(vView);
  vec3 light=normalize(vec3(-.65,.8,1.));
  float diffuse=max(dot(n,light),0.);
  float rim=pow(1.-max(dot(n,v),0.),2.8);
  float spec=pow(max(dot(n,normalize(light+v)),0.),26.);
  float fine=.022*sin(vLocal.x*143.+sin(vLocal.y*98.))*sin(vLocal.z*117.+vLocal.y*91.);
  vec3 blue=mix(vec3(.012,.13,.48),vec3(.015,.48,.94),diffuse);
  vec3 cyan=vec3(.13,.83,1.);
  vec3 col=mix(blue,cyan,clamp(vFold*.80+rim*.65,0.,1.));
  col=mix(col,vec3(.67,.95,1.),clamp(pow(vFold,3.)*.57+rim*.25,0.,1.));
  col+=vec3(.33,.79,1.)*spec*.44+vec3(.36,.80,1.)*rim*.30+fine;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;
function brain(){
 const g=new T.Group(),material=new T.ShaderMaterial({vertexShader:CORTEX_VERT,fragmentShader:CORTEX_FRAG,toneMapped:false,side:T.DoubleSide});
 for(const part of cortexParts){
  const cerebral=part==='left'||part==='right',geo=new T.SphereGeometry(1,cerebral?192:104,cerebral?128:72),p=geo.attributes.position,fold=[];
  for(let i=0;i<p.count;i++){
   const [x,y,z,f]=cortexVertex(part,p.getX(i),p.getY(i),p.getZ(i));
   p.setXYZ(i,x,y,z);fold.push(f);
  }
  // Reflection of the left hemisphere reverses winding; restore outward normals.
  if(part==='left'){
   const ix=geo.index.array;for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  }
  geo.setAttribute('aFold',new T.Float32BufferAttribute(fold,1));geo.computeVertexNormals();
  const m=mesh(g,geo,material);m.name=part;
 }
 return g;
}
function dna(){
 const g=new T.Group(),back=mat('#d6d3bb'),bases=['#d27842','#489b92','#728bc7','#c9b04c'].map(c=>mat(c,.42));
 const coord=(i,s)=>{const a=i*TAU/10.5+s*2.45;return [.34*Math.cos(a),(i-11)*.090,.34*Math.sin(a)]};
 for(let i=0;i<23;i++){
  const a=coord(i,0),b=coord(i,1),mid=a.map((v,j)=>(v+b[j])/2);
  for(let s=0;s<2;s++){const p=coord(i,s);ball(g,.052,...p,back);if(i<22)rod(g,p,coord(i+1,s),.031,back)}
  const ca=bases[i%4],cb=bases[[1,0,3,2][i%4]];
  rod(g,a,mid,.035,ca);rod(g,mid,b,.035,cb);ball(g,.04,...mid,ca);
 }return g;
}
function mac(){
 const g=new T.Group(),beige=mat('#c7bda5'),edge=mat('#a89e88'),dark=mat('#222824'),key=mat('#ded5c2');
 box(g,1.16,1.25,.76,0,.19,0,beige);box(g,1.09,1.18,.09,0,.19,.415,edge);box(g,1.045,1.13,.055,0,.19,.48,beige);
 box(g,.91,.70,.055,0,.35,.52,dark);ball(g,1,0,.35,.552,mat('#6e9275',.29),.421,.307,.045);
 // Original handwritten-style pixel lettering painted on the CRT.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=360;const c=canvas.getContext('2d');c.fillStyle='#769c82';c.fillRect(0,0,512,360);c.font='italic 150px cursive';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#142c21';c.fillText('hello',256,180);c.fillStyle='#1d3a2820';for(let y=0;y<360;y+=5)c.fillRect(0,y,512,1);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 mesh(g,new T.PlaneGeometry(.78,.54),new T.MeshBasicMaterial({map:tex}),0,.35,.602);
 box(g,.42,.028,.024,.23,-.24,.515,dark);box(g,.065,.04,.018,-.39,-.24,.514,edge);
 for(let i=0;i<8;i++)box(g,.012,.027,.42,.586,.52-i*.055,-.08,dark);
 box(g,1.46,.11,.60,0,-.59,.57,beige);
 for(let row=0;row<4;row++)for(let col=0;col<14;col++)box(g,.085,.035,.087,-.64+col*.098,-.516,.36+row*.115,key);
 box(g,.42,.035,.086,0,-.513,.82,key);ball(g,1,.93,-.55,.62,beige,.14,.09,.20);
 return g;
}
function mainframe(){
 const g=new T.Group(),steel=mat('#58616a',.45,.58),trim=mat('#b9bdba',.35,.55),black=mat('#171d20'),red=mat('#8e342a'),paper=mat('#d6d0b9'),lit=new T.MeshStandardMaterial({color:'#e5bb6c',emissive:'#8b4e0d',emissiveIntensity:.7});
 g.userData.reels=[];
 for(let i=0;i<3;i++){let x=(i-1)*.72;box(g,.65,1.68,.62,x,.02,0,steel);box(g,.58,1.54,.035,x,.02,.33,black);box(g,.52,.74,.04,x,.38,.355,trim);
  for(const s of [-1,1]){const r=new T.Group();r.position.set(x+s*.125,.50,.405);g.add(r);mesh(r,new T.TorusGeometry(.105,.023,10,36),red);mesh(r,new T.CircleGeometry(.088,32),black);for(let a=0;a<6;a++){const q=a*TAU/6;rod(r,[0,0,.015],[Math.cos(q)*.09,Math.sin(q)*.09,.015],.012,trim)}g.userData.reels.push(r)}
  for(let row=0;row<6;row++)box(g,.43,.03,.03,x,-.12-row*.069,.36,trim);
  for(let col=0;col<5;col++)box(g,.027,.025,.017,x-.16+col*.079,.01,.38,lit);
 }
 box(g,.89,.10,.58,-.50,-.64,.57,steel);box(g,.44,.27,.27,-.67,-.42,.56,trim);box(g,.34,.16,.02,-.67,-.42,.706,black);for(let i=0;i<12;i++)box(g,.042,.028,.052,-.88+i*.07,-.572,.75,paper);
 return g;
}
// Optical approximation: bent disk images and a narrow photon-ring highlight.
// This is an artistic shader, not a relativistic ray tracer.
function blackHole(){
 const g=new T.Group(),m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 vUv; uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(123.34,456.21)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float band(float x,float w){return exp(-pow(x/w,2.));}
 void main(){
  vec2 p=(vUv-.5)*vec2(3.5,2.5);float r=length(p),a=atan(p.y,p.x);
  float n=noise(vec2(r*44.,a*12.-time*.36))*.5+noise(vec2(r*100.,a*21.-time*.2))*.35+.15;
  float edge=1.-smoothstep(1.15,1.72,abs(p.x));
  float disk=(band(p.y+.045+.08*p.x,.085+.045*r)*.80+band(p.y+.045+.08*p.x,.018)*.70)*edge;
  float shade=smoothstep(.42,.51,r);
  float arc=band(r-.59,.067)*(p.y>0.?1.:.49)*(.72+.28*sin(a+1.8));
  float outer=band(r-.67,.10)*.28;
  float photon=band(r-.48,.012)*.92;
  float intensity=(arc+outer+photon)*shade+disk*(p.y<.08?1.:shade);
  float fade=1.-smoothstep(1.35,1.77,r);
  float asym=.75+.40*smoothstep(-.6,.8,p.x);
  vec3 warm=mix(vec3(.76,.19,.025),vec3(1.,.86,.58),clamp(intensity*n*1.5,0.,1.));
  vec3 col=warm*intensity*n*asym*1.8;
  float shadow=(1.-smoothstep(.44,.49,r));
  float halo=band(r-.6,.24)*.07;
  col+=vec3(1.,.39,.09)*halo;
  float alpha=clamp(max(shadow,intensity*.94+halo),0.,1.)*fade;
  gl_FragColor=vec4(col,alpha);
 }`});
 mesh(g,new T.PlaneGeometry(3.5,2.5),m);g.userData.blackHole=m;return g;
}
export const builders=[face,brain,dna,mac,blackHole,mainframe];
export function createDimension(canvas,portrait){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50);camera.position.z=6;
 scene.add(new T.HemisphereLight('#dbeaff','#5c4140',2.0));
 const key=new T.DirectionalLight('#fff0da',2.3);key.position.set(-3,4,6);scene.add(key);
 const rim=new T.DirectionalLight('#83b9ee',1.35);rim.position.set(4,1,-3);scene.add(rim);
 const models=new Map();let current=-1,lastW=0,lastH=0,lastD=0;
 function draw(index,{angle,tilt,scale,time,dpr=1.4}){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio||1,dpr);
  if(w!==lastW||h!==lastH||d!==lastD){renderer.setPixelRatio(d);renderer.setSize(w,h,false);lastW=w;lastH=h;lastD=d}
  if(index!==current){if(models.has(current))scene.remove(models.get(current));if(!models.has(index))models.set(index,builders[index](portrait));scene.add(models.get(index));current=index}
  const g=models.get(index),aspect=w/h,extent=Math.max(1.32,1.65/aspect);
  camera.left=-extent*aspect;camera.right=extent*aspect;camera.top=extent;camera.bottom=-extent;camera.updateProjectionMatrix();
  g.position.x=extent*aspect*.06;g.scale.setScalar(scale);
  if(index!==4){g.rotation.y=-angle;g.rotation.x=tilt}
  if(g.userData.blackHole)g.userData.blackHole.uniforms.time.value=time;
  if(g.userData.reels)g.userData.reels.forEach((r,i)=>{r.rotation.z=time*(i%2?-.6:.75)});
  key.position.x=-3+angle*2;renderer.render(scene,camera);
 }
 return {draw};
}
