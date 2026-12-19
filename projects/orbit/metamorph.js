// All six effects map exactly onto their source/target at the endpoints.
// Index order is portrait, brain, DNA, Macintosh, black hole, mainframe.
export const MORPH_SECONDS=2.35;
const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function waveMix(f,x,y,seed){
 const delay=.23*clamp(.5+x*.22+y*.16+(seed-.5)*.30);
 return smooth((f-delay)/.77);
}
export function morphPoint(a,b,f,kind){
 const m=waveMix(f,b[0],b[1],b[3]??.7),e=Math.sin(Math.PI*m),seed=b[3]??.7;
 let x=a[0]+(b[0]-a[0])*m,y=a[1]+(b[1]-a[1])*m,z=a[2]+(b[2]-a[2])*m;
 let q;
 switch(kind){
  case 0: x+=e*.20*Math.sin(y*12+seed*7); y-=e*.33*(seed-.5); z+=e*.25;break;
  case 1: x+=e*.28*Math.sin(y*9+seed*31); y+=e*.17*Math.sin(x*8+seed*17);z+=e*.34*Math.cos(seed*39);break;
  case 2: q=e*(2.8+y*2.3);[x,z]=[x*Math.cos(q)-z*Math.sin(q),x*Math.sin(q)+z*Math.cos(q)];y+=e*.18*Math.sin(seed*24);break;
  case 3: {const grid=.19; x+=(Math.round(x/grid)*grid-x)*e;y+=(Math.round(y/grid)*grid-y)*e;z+=e*(seed-.5)*.5;break;}
  case 4: q=e*2.6;[x,y]=[(x*Math.cos(q)-y*Math.sin(q))*(1-.76*e),(x*Math.sin(q)+y*Math.cos(q))*(1-.76*e)];z+=e*.23*Math.sin(seed*18);break;
  case 5: x+=e*.48*(Math.floor(seed*6)%2===0?-1:1);y+=e*.16*Math.sin(Math.floor(seed*6));z+=e*.25*seed;break;
 }
 return [x,y,z,seed,(a[4]??1)+((b[4]??1)-(a[4]??1))*m];
}
export const MORPH_GLSL=`
float waveMix(float f,vec3 target,float seed){
 float delay=.23*clamp(.5+target.x*.22+target.y*.16+(seed-.5)*.30,0.,1.);
 return smoothstep(0.,1.,(f-delay)/.77);
}
vec3 metamorph(vec3 p,float m,float seed,float kind){
 float e=sin(m*3.14159265),q;
 if(kind<.5)return p;
 if(kind<1.5){p.x+=e*.2*sin(p.y*12.+seed*7.);p.y-=e*.33*(seed-.5);p.z+=e*.25;}
 else if(kind<2.5){p.x+=e*.28*sin(p.y*9.+seed*31.);p.y+=e*.17*sin(p.x*8.+seed*17.);p.z+=e*.34*cos(seed*39.);}
 else if(kind<3.5){q=e*(2.8+p.y*2.3);p.xz=mat2(cos(q),sin(q),-sin(q),cos(q))*p.xz;p.y+=e*.18*sin(seed*24.);}
 else if(kind<4.5){p.xy+= (floor(p.xy/.19+.5)*.19-p.xy)*e;p.z+=e*(seed-.5)*.5;}
 else if(kind<5.5){q=e*2.6;p.xy=(mat2(cos(q),sin(q),-sin(q),cos(q))*p.xy)*(1.-.76*e);p.z+=e*.23*sin(seed*18.);}
 else{p.x+=e*.48*(mod(floor(seed*6.),2.)<.5?-1.:1.);p.y+=e*.16*sin(floor(seed*6.));p.z+=e*.25*seed;}
 return p;
}`;
