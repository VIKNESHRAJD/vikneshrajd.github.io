// Offline Web Audio contract tests. No microphone, audio device, browser or network required.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../projects/orbit/studio.js'),'utf8');
const engine=source.slice(source.indexOf('const motifs='),source.indexOf('function motif(el)'));
function harness({stereo=true,compressor=true}={}){
 const log={osc:[],pan:[],contexts:0,compressors:0};
 function param(value=0){return {value,setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}}}
 function node(){return {connected:[],disconnected:false,connect(x){this.connected.push(x);return x},disconnect(){this.disconnected=true}}}
 class Audio{
  constructor(){log.contexts++;this.currentTime=0;this.state='running';this.destination=node();
   if(!stereo)this.createStereoPanner=undefined;if(!compressor)this.createDynamicsCompressor=undefined}
  createGain(){return {...node(),gain:param()}}
  createStereoPanner(){const p={...node(),pan:param()};log.pan.push(p);return p}
  createDynamicsCompressor(){log.compressors++;return {...node(),threshold:param(),knee:param(),ratio:param()}}
  createOscillator(){
   const o={...node(),frequency:param(),start(t){this.started=t;this.first=this.frequency.value},stop(t){this.stopped=t}};
   log.osc.push(o);return o
  }
  resume(){return Promise.resolve()}
 }
 const ctx={window:{AudioContext:Audio},document:{hidden:false},log,console,Math};
 vm.createContext(ctx);
 vm.runInContext("const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));let enabled=true,volume=.72,spatial=true,ctx,output,previous=0;const voices=new Set();const session=()=>null;const write=()=>{};"+engine+
 "\n;globalThis.api={motifs,pitch,panAt,sound,get previous(){return previous},get voices(){return voices},get output(){return output},set enabled(v){enabled=v},set volume(v){volume=v},set spatial(v){spatial=v}};",ctx);
 return {...ctx.api,api:ctx.api,log,doc:ctx.document};
}
test('28 unique action patterns; 2,800 successive pitches never repeat',()=>{
 const {api}=harness();assert.equal(Object.keys(api.motifs).length,28);
 const signatures=new Set(Object.values(api.motifs).map(JSON.stringify));assert.equal(signatures.size,28);
 let previous=0,n=0;
 for(const [notes] of Object.values(api.motifs))for(let i=0;i<100;i++){
  const next=api.pitch(notes[0],i,previous,()=>.4);
  assert(Number.isFinite(next)&&Math.abs(next-previous)>18);
  previous=next;n++;
 }
 assert.equal(n,2800)
});
test('stereo field, clamped edges, center keyboard and invalid coordinate',()=>{
 const {api,log}=harness();assert.equal(api.panAt(0,1000),-.72);assert.equal(api.panAt(500,1000),0);assert.equal(api.panAt(1000,1000),.72);assert.equal(api.panAt(NaN,1000),0);
 api.sound('open',0,-.5);api.sound('next',0,.5);
 assert.deepEqual(log.pan.map(p=>p.pan.value),[-.5,.5]);assert.equal(log.compressors,1);assert.equal(log.contexts,1)
});
test('no autoplay, mute, zero volume, hidden tab, unsupported stereo fallback',()=>{
 const {api,log,doc}=harness({stereo:false,compressor:false});
 assert.equal(log.contexts,0);api.enabled=false;api.sound('tap');assert.equal(log.contexts,0);
 api.enabled=true;api.volume=0;api.sound('tap');assert.equal(log.contexts,0);
 api.volume=.4;doc.hidden=true;api.sound('tap');assert.equal(log.contexts,0);
 doc.hidden=false;api.sound('tap');assert.equal(log.contexts,1);assert.equal(log.pan.length,0);assert.equal(api.output.gain.value,.4)
});
test('all sound cues short, bounded gain/voice count and node cleanup',()=>{
 const {api,log}=harness();
 for(const cue of Object.keys(api.motifs)){
  const start=log.osc.length,prior=api.previous;
  api.sound(cue,0,.1);assert(Math.abs(api.previous-prior)>18);
  const oscillators=log.osc.slice(start);assert.equal(oscillators.length,api.motifs[cue][0].length);
  assert(oscillators.every(o=>o.started>=0&&o.stopped>o.started&&o.stopped<.3&&o.frequency.value>=100&&o.frequency.value<2500));
  oscillators.forEach(o=>o.onended());assert.equal(api.voices.size,0);assert(oscillators.every(o=>o.disconnected));
 }
 for(let i=0;i<100;i++)api.sound('gift');
 assert.equal(api.voices.size,8);
 for(const v of [...api.voices])v.stop();assert.equal(api.voices.size,0);
 assert(log.osc.every(o=>o.disconnected));
});
test('spatial preference turns panner off without silencing feedback',()=>{
 const {api,log}=harness();api.spatial=false;api.sound('filter',0,.6);
 assert.equal(log.pan.length,0);assert.equal(log.osc.length,2)
});
