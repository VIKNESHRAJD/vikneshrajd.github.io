import assert from 'node:assert/strict';
import test from 'node:test';
import {morphPoint,brainCloud,MORPH_SECONDS} from '../projects/orbit/metamorph.js';
import {readFile} from 'node:fs/promises';
const a=[-.8,.7,.3,.21,.4],b=[.5,-.4,.23,.77,.9];
test('six distinct motion paths and identical transition endpoints',()=>{
 const mid=new Set();
 for(let kind=0;kind<6;kind++){
  const start=morphPoint(a,b,0,kind),end=morphPoint(a,b,1,kind);
  for(const j of [0,1,2,4]){assert(Math.abs(start[j]-a[j])<1e-9);assert(Math.abs(end[j]-b[j])<1e-9)}
  mid.add(morphPoint(a,b,.5,kind).map(v=>v.toFixed(6)).join());
  for(let i=0;i<=100;i++)assert(morphPoint(a,b,i/100,kind).every(Number.isFinite));
 }assert.equal(mid.size,6);assert(MORPH_SECONDS<3);
});
test('brain sampling preserves aspect, exact count and deterministic points',()=>{
 globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData(){const a=new Uint8ClampedArray(400*200*4);for(let i=0;i<a.length;i+=4){a[i+1]=240;a[i+2]=255;a[i+3]=255}return {data:a}}})})};
 const image={naturalWidth:800,naturalHeight:400},pts=brainCloud(image,24000);
 assert.equal(pts.length,24000);assert(pts.every(v=>v.every(Number.isFinite)&&Math.abs(v[0])<=1.225&&Math.abs(v[1])<=.613));
 assert.deepEqual(pts.slice(0,4),brainCloud(image,4));
});
test('original brain asset, portrait particle path and no orbit wrapper',async()=>{
 const png=await readFile(new URL('../projects/orbit/brain-reference.png',import.meta.url));
 assert.equal(png.subarray(1,4).toString(),'PNG');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert(html.includes('brain-reference.png'));assert(!html.includes('class="orbit-track"'));assert(app.includes('material:isPortrait?0:index+1'));assert(app.includes('active>0'));
});
