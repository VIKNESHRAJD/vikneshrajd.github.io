import test from 'node:test';import assert from 'node:assert/strict';import {PHRASES,makeReceipt,readReceipt} from '../gift-messages.mjs';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test('20 distinct phrases',()=>{assert.equal(PHRASES.length,20);assert.equal(new Set(PHRASES).size,20)});
test('cycles through all 20 without repeats',()=>{const s=storage(),a=Array.from({length:21},()=>makeReceipt('Visitor',s,1000,()=>.4).phrase);assert.equal(new Set(a.slice(0,20)).size,20);assert.equal(a[0],a[20]);assert.notEqual(a[19],a[20])});
test('name trimmed and bounded',()=>{assert.equal(makeReceipt('  Visitor  ',null,1000).name,'Visitor');assert.equal(makeReceipt('a'.repeat(150),null,1000).name.length,100)});
test('receipt expires and rejects malformed input',()=>{const r=makeReceipt('Visitor',null,1000,()=>0);assert.deepEqual(readReceipt(JSON.stringify(r),1001),r);assert.equal(readReceipt(JSON.stringify(r),r.expires),null);assert.equal(readReceipt('{',1000),null);assert.equal(readReceipt(JSON.stringify({...r,phrase:20}),1000),null)});
test('blocked persistent storage still yields receipt',()=>{const r=makeReceipt('Visitor',{getItem(){throw Error('blocked')}},1000,()=>.5);assert.equal(r.phrase,10)});
