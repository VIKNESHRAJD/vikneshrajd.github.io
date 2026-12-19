import assert from 'node:assert/strict';
import test from 'node:test';
import {builders} from '../projects/orbit/dimension.js';
import {portraitPoints} from '../portrait.js';
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
for(const [i,name] of ['portrait relief','brain','DNA','Macintosh','black hole','mainframe'].entries()){
 test(name+' has finite nonempty surface geometry',()=>{
  const g=builders[i](i===0?portraitPoints(24000):undefined);
  let count=0;g.traverse(o=>{if(!o.isMesh)return;count++;const p=o.geometry.getAttribute('position');
   assert(p.count>0);assert(p.array.every(Number.isFinite));o.geometry.computeBoundingBox();
   const b=o.geometry.boundingBox;assert([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite));
   if(o.geometry.index)assert(o.geometry.index.array.every(v=>v>=0&&v<p.count));
  });assert(count>0);
  if(i===0){const geometry=g.children[0].geometry;assert(geometry.index.count>10000);assert(geometry.getAttribute('color').count===geometry.getAttribute('position').count)}
  if(i===4)assert(g.userData.blackHole.uniforms.time);
  if(i===5)assert.equal(g.userData.reels.length,6);
 });
}
