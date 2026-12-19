// Unlock a Web Audio context during the gift click, then play at reveal.
export function prepareGiftVoice(index){
 let context,buffer,source,armed=false,finished=false;
 const status=()=>document.getElementById('giftVoiceStatus');
 const file=new URL(`../../audio/assistant/danke-${index}.wav?v=prism-760`,import.meta.url);
 const bytes=fetch(file).then(r=>{if(!r.ok)throw Error('Missing recording');return r.arrayBuffer()}).catch(()=>null);
 function arm(){if(armed)return;armed=true;try{const Audio=window.AudioContext||window.webkitAudioContext;context=new Audio();context.resume().catch(()=>{});buffer=bytes.then(b=>b?context.decodeAudioData(b):null).catch(()=>null)}catch{}}
 async function reveal(){if(finished)return;finished=true;try{const decoded=await buffer;if(!decoded||document.hidden||!context||context.state!=='running')throw Error('Audio unavailable');source=context.createBufferSource();source.buffer=decoded;source.connect(context.destination);source.onended=()=>context.close().catch(()=>{});source.start()}catch{if(status())status().textContent='Thank you for visiting.'}}
 window.addEventListener('pagehide',()=>{try{source?.stop();context?.close().catch(()=>{})}catch{}},{once:true});
 return {arm,reveal};
}
