import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../scene-geometry.js',import.meta.url),'utf8');
const {buildScene,sceneOrder,sceneGroups,SCENE_SECONDS,nextScene,pose}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
assert.deepEqual(sceneOrder,[0,1,2,3,5,4]);
assert.deepEqual(sceneOrder.map(i=>sceneGroups[i]),[0,1,2,3,3,4]);
for(const start of sceneOrder)for(let j=0;j<12;j++){
 const i=sceneOrder[(sceneOrder.indexOf(start)+j)%6];assert.equal(nextScene(start,j*SCENE_SECONDS),i);assert.equal(nextScene(start,(j+1)*SCENE_SECONDS-.001),i);
}
for(const n of [1000,5000,9000,24000])for(const name of ['brain','dna','mac','mainframe','blackhole']){
 const cloud=buildScene(name,n);assert.equal(cloud.length,n);
 assert(cloud.every(p=>p.length===5&&p.every(Number.isFinite)&&p[3]>=0&&p[3]<=1&&p[4]>=0&&p[4]<=1&&Math.max(...p.slice(0,3).map(Math.abs))<1.5));
}
for(const i of sceneOrder){assert(Object.values(pose(i,12,.4,.3)).every(Number.isFinite));assert.deepEqual(pose(i,1,0,0,false),pose(i,100,0,0,false));}
console.log('PASS: deterministic scene order, timing boundaries, restart from any scene, 20 exact-size finite point clouds, static poses.');
