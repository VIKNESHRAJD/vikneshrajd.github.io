import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const reader=fs.readFileSync(new URL('../projects/orbit/bella.js',import.meta.url),'utf8');
async function load(voice,approve){
 const sandbox={URL,Blob,location:{hostname:'example.org'},setTimeout,clearTimeout,
    window:{confirm:()=>approve},fetch:async()=>({ok:true,json:async()=>({
      clips:[{text:'Hello',file:'greeting.wav'}],version:1,voice
    })})};
 vm.runInNewContext(reader.replaceAll('export ','').replaceAll('import.meta.url',"'https://example.org/projects/orbit/bella.js'")+';globalThis.api={narrate,splitText}',sandbox);
 return sandbox;
}
test('Bella clip works without downloading model',async()=>{
 const {api}=await load('af_bella',false);
 const urls=[];
 assert(await api.narrate('Hello',new AbortController().signal,url=>urls.push(url)));
 assert.deepEqual(urls,['https://example.org/audio/assistant/greeting.wav?v=bella-751']);
});
test('Old voice is skipped and declining the model stays silent',async()=>{
 const {api}=await load('bm_lewis',false);
 assert.equal(await api.narrate('Hello',new AbortController().signal,assert.fail),false);
});
test('Dynamic narration splits long text, plays and cancels',async()=>{
 const ctx=await load('bm_lewis',true);
 let stopped=false;
 const abort=new AbortController();
 ctx.Worker=class {
   postMessage(text){
     assert(text.length<=200);
     if(text==='Cancel')queueMicrotask(()=>abort.abort());
     else queueMicrotask(()=>this.onmessage({data:new Blob(['test'])}));
   }
   terminate(){stopped=true}
 };
 const urls=[];
 await ctx.api.narrate('Hello '.repeat(80),abort.signal,url=>urls.push(url));
 assert(urls.length>=3&&urls.every(url=>url.startsWith('blob:')));
 await assert.rejects(ctx.api.narrate('Cancel',abort.signal,assert.fail));
 assert(stopped);
});
test('Worker requests only af_bella',async()=>{
 const code=fs.readFileSync(new URL('../projects/orbit/bella-worker.js',import.meta.url),'utf8');
 let name;
 const self={postMessage(){}};
 vm.runInNewContext(code.replace(/^import .*$/m,''),{self,KokoroTTS:{from_pretrained:()=>({
   generate:async(text,options)=>{name=options.voice;return {toBlob(){return new Blob(['test'])}}}
 })}});
 await self.onmessage({data:'Danke!'});
 assert.equal(name,'af_bella');
});
