const base=new URL('../../audio/assistant/',import.meta.url);
let model,approved=false,clips;
export function splitText(text){
  const chunks=[];
  let line='';
  for(const word of text.replace(/https?:\/\/\S+/g,'website').match(/\S{1,160}/gu)||[]){
    if(line && line.length+word.length>=200){chunks.push(line);line=''}
    line=line?line+' '+word:word;
    if(line.length>100 && /[.!?]$/.test(word)){chunks.push(line);line=''}
  }
  if(line)chunks.push(line);
  return chunks;
}
async function prepared(text,signal){
  if(!clips){
    const response=await fetch(new URL('manifest.json',base),{cache:'no-store',signal});
    if(!response.ok)return [];
    const data=await response.json();
    clips=new Map(data.version===1 && data.voice==='af_bella' ?
      data.clips.filter(c=>/^[a-z0-9-]+\.wav$/.test(c.file)).map(c=>[c.text,c.file]):[]);
  }
  const parts=clips.has(text)?[text]:text.split('\n\n');
  return parts.every(p=>clips.has(p))?parts.map(p=>new URL(clips.get(p)+'?v=bella-751',base).href):[];
}
function synthesize(text,signal){
  return new Promise((resolve,reject)=>{
    model??=new Worker(new URL('bella-worker.js?v=7.5.1',import.meta.url),{type:'module'});
    const timer=setTimeout(fail,180000);
    function clean(){
      clearTimeout(timer);
      signal.removeEventListener('abort',fail);
      model.onerror=model.onmessage=null;
    }
    function fail(){
      clean();model.terminate();model=null;reject(Error('Bella unavailable'));
    }
    signal.addEventListener('abort',fail,{once:true});
    model.onerror=fail;
    model.onmessage=({data})=>{
      if(!(data instanceof Blob)||!data.size)return fail();
      clean();resolve(data);
    };
    model.postMessage(text);
  });
}
export async function narrate(text,signal,play){
  const files=await prepared(text,signal).catch(()=>[]);
  signal.throwIfAborted();
  if(files.length){
    for(const file of files){signal.throwIfAborted();await play(file)}
    return true;
  }
  if(['localhost','127.0.0.1','[::1]'].includes(location.hostname) && text.length<=1500){
    const r=await fetch('/api/speak',{method:'POST',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({text})}).catch(()=>null);
    signal.throwIfAborted();
    if(r?.ok && r.headers.get('X-Voice')==='af_bella'){
      const url=URL.createObjectURL(await r.blob());
      try{signal.throwIfAborted();await play(url)}finally{URL.revokeObjectURL(url)}
      return true;
    }
  }
  if(!approved){
    approved=window.confirm('Download Bella for on-device English narration? The first download is over 80 MB. Cancel to keep reading.');
    if(!approved)return false;
  }
  for(const chunk of splitText(text)){
    signal.throwIfAborted();
    const url=URL.createObjectURL(await synthesize(chunk,signal));
    try{signal.throwIfAborted();await play(url)}finally{URL.revokeObjectURL(url)}
  }
  return true;
}

export function addReader(anchor){
  const gift=anchor.id==='giftMessage';
  const button=document.createElement('button');
  button.type='button';button.className='bella-listen';button.setAttribute('aria-live','polite');
  const label=gift?'▶  Listen to Danke':'▶  Listen to summary';
  button.textContent=label;anchor.after(button);
  let current;
  const player=new Audio();
  function stop(){
    current?.abort();current=null;
    player.pause();player.removeAttribute('src');player.load();
    button.textContent=label;button.setAttribute('aria-pressed','false');
  }
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  button.onclick=async ()=>{
    if(current){stop();return}
    const controller=current=new AbortController();
    const {signal}=controller;
    button.textContent='■  Preparing Bella…';button.setAttribute('aria-pressed','true');
    const text=(gift?'Danke! ':'')+anchor.textContent.trim();
    try{
      await narrate(text,signal,url=>new Promise((resolve,reject)=>{
        player.src=url;
        player.onplaying=()=>{button.textContent='■  Stop narration'};
        player.onended=resolve;player.onerror=reject;
        signal.addEventListener('abort',resolve,{once:true});
        player.play().catch(reject);
      }));
      if(current===controller)stop();
    }catch{
      if(current===controller){stop();button.textContent='↻  Retry Bella audio'}
    }
  };
}
