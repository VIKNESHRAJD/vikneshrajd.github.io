import assert from 'node:assert/strict';
import test from 'node:test';
import {morphPoint,waveMix,MORPH_SECONDS} from '../projects/orbit/metamorph.js';
import {cortexCloud,cortexVertex,cortexParts} from '../projects/orbit/cortex.js';
import {builders} from '../projects/orbit/dimension.js';
import {scrollState,departure} from '../projects/orbit/kinetic-scroll.js';
import {readFile,access} from 'node:fs/promises';
const a=[-.8,.7,.3,.21,.4],b=[.5,-.4,.23,.77,.9];
test('six distinct spatially staggered motion paths and exact endpoints',()=>{
 const mid=new Set();
 for(let kind=0;kind<6;kind++){
  const start=morphPoint(a,b,0,kind),end=morphPoint(a,b,1,kind);
  for(const j of [0,1,2,4]){assert(Math.abs(start[j]-a[j])<1e-9);assert(Math.abs(end[j]-b[j])<1e-9)}
  mid.add(morphPoint(a,b,.5,kind).map(v=>v.toFixed(6)).join());
  for(let i=0;i<=100;i++)assert(morphPoint(a,b,i/100,kind).every(Number.isFinite));
 }assert.equal(mid.size,6);assert(MORPH_SECONDS<3);
 assert(waveMix(.5,-1,-.5,.2)>waveMix(.5,1,.5,.8));
 for(const x of [-1.5,0,1.5])for(const y of [-1.5,0,1.5])for(const seed of [0,.5,1]){
  assert.equal(waveMix(0,x,y,seed),0);assert.equal(waveMix(1,x,y,seed),1);
 }
});
test('brain points are deterministic, full-volume and share the solid mesh formula',()=>{
 const pts=cortexCloud(24000);assert.equal(pts.length,24000);
 assert.deepEqual(pts.slice(0,25),cortexCloud(25));
 assert(pts.every(v=>v.every(Number.isFinite)&&v[4]>=0&&v[4]<=1));
 for(const i of [0,1,2])assert(Math.max(...pts.map(p=>p[i]))-Math.min(...pts.map(p=>p[i]))>1);
 const g=builders[1]();assert.deepEqual(g.children.map(m=>m.name),cortexParts);
 for(const mesh of g.children){
  const p=mesh.geometry.attributes.position,fold=mesh.geometry.attributes.aFold;
  assert(p.count>7000&&fold.count===p.count);assert(mesh.material.isShaderMaterial);
  assert(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  assert(Math.max(...fold.array)-Math.min(...fold.array)>.2);
 }
 assert(cortexVertex('right',0,0,1)[2]>.5);
 assert(cortexVertex('left',0,0,1)[2]<-.5);
});
test('scroll choreography is reversible, clamped, staggered, and settled before reading',()=>{
 const p=scrollState(720,350,800),q=scrollState(500,350,800),r=scrollState(100,350,800);
 assert(p.progress<q.progress&&q.progress<r.progress);assert.equal(r.progress,1);assert.equal(r.cut,0);
 assert.equal(scrollState(900,400,800).progress,0);assert.deepEqual(scrollState(720,350,800),p);
 assert(scrollState(500,350,800,.07).progress<q.progress);
 assert.equal(departure(0,800,800),0);assert.equal(departure(-800,800,800),1);
});
test('no brain image, original portrait and scoped accessible scroll script',async()=>{
 await assert.rejects(access(new URL('../projects/orbit/brain-reference.png',import.meta.url)));
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),app=await readFile(new URL('../app.js',import.meta.url),'utf8'),scroll=await readFile(new URL('../projects/orbit/kinetic-scroll.js',import.meta.url),'utf8');
 assert(!html.includes('brain-reference.png'));assert(!html.includes('class="orbit-track"'));assert(app.includes('material:isPortrait?0:index+1'));assert(app.includes('active>0&&surface'));assert(app.includes('cortexCloud(count)'));assert(html.includes('kinetic-scroll.js'));
 assert(scroll.includes('prefers-reduced-motion'));assert(scroll.includes('focus-within'));assert(scroll.includes('passive:true'));assert(!scroll.includes('preventDefault'));
});
