import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,PARAMS,DNA,complement,descent,spectrum,project,loss} from '../immersive-model.mjs';
test('synthetic DNA 24 complementary base pairs',()=>{assert.equal(DNA.length,24);for(const b of DNA)assert.equal(complement(complement(b)),b);for(let i=1;i<=24;i++)assert.match(geometry(1,i).text,/Base pair \d+ of 24 · [ATCG]–[ATCG]/)});
test('computed Fourier peaks at all selectable integer frequencies',()=>{for(let f=1;f<=30;f++){const r=spectrum(f);assert.equal(r.peak,f);assert.ok(Math.abs(r.mag[f]-1)<1e-10)}});
test('quadratic loss strictly descends',()=>{const p=descent();assert.equal(p.length,25);assert.ok(p.every((v,i)=>i===0||v.loss<p[i-1].loss));assert.ok(p.at(-1).loss<.001);assert.equal(loss(0,0),0)});
test('valid finite line and point geometry across control ranges',()=>{for(let i=0;i<4;i++){const [,min,max]=PARAMS[i];for(const v of [min,Math.round((min+max)/2),max]){const g=geometry(i,v);assert.ok(g.lines.length>0&&g.lines.length%14===0);assert.ok(g.points.length>0&&g.points.length%7===0);assert.ok([...g.lines,...g.points].every(Number.isFinite))}}});
test('projection centers origin and preserves positive depth',()=>{assert.deepEqual(project([0,0,0],0,0,100,500,300),[250,150,1]);assert.ok(project([1,0,1],0,0,100,500,300)[2]>1)});
test('activation and loss control changes geometry',()=>{assert.notDeepEqual(geometry(0,0).points,geometry(0,55).points);assert.notDeepEqual(geometry(3,0).points,geometry(3,24).points)});
