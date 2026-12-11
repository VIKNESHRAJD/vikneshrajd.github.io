// Server-side voice tickets: only generated portfolio answers, bound to client IP.
export const VOICE_MODEL='@cf/deepgram/aura-2-en';
const encoder=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const key=env=>crypto.subtle.importKey('raw',encoder.encode(env.VOICE_SIGNING_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
export const voiceReady=env=>env.PUBLIC_AI_ENABLED==='true'&&env.PUBLIC_VOICE_ENABLED==='true'&&!!env.AI&&!!env.VOICE_CLIENT_LIMIT&&!!env.VOICE_BURST_LIMIT&&typeof env.VOICE_SIGNING_KEY==='string'&&env.VOICE_SIGNING_KEY.length>=32;
export async function makeVoiceTicket(answer,env,ip,lang){
 if(lang!=='en'||!voiceReady(env)||/[\u0B80-\u0BFF]/.test(answer))return undefined;
 let text=answer.replace(/\[[A-Z]\d+\]/g,'').replace(/https?:\/\/\S+/g,'').replace(/[*_`#]/g,'').replace(/\s+/g,' ').trim();
 if(text.length>1000){const cut=text.slice(0,1000),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('! '),cut.lastIndexOf('? '));text=end>500?cut.slice(0,end+1):cut.slice(0,cut.lastIndexOf(' ')>0?cut.lastIndexOf(' '):1000)+'…';}
 if(!text)return undefined;
 const payload=b64(encoder.encode(JSON.stringify({text,exp:Date.now()+15*60*1000})));
 if(payload.length>3700)return undefined;
 const sig=await crypto.subtle.sign('HMAC',await key(env),encoder.encode(payload+'\n'+ip));return payload+'.'+b64(new Uint8Array(sig));
}
export async function verifyVoiceTicket(ticket,env,ip){
 if(typeof ticket!=='string'||ticket.length>3800||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(ticket))return null;
 try{const [p,s]=ticket.split('.');if(!await crypto.subtle.verify('HMAC',await key(env),un64(s),encoder.encode(p+'\n'+ip)))return null;
 const b=JSON.parse(new TextDecoder().decode(un64(p)));if(typeof b.text!=='string'||!b.text.trim()||b.text.length>1001||!Number.isFinite(b.exp)||b.exp<Date.now()||b.exp>Date.now()+15*60*1000)return null;return b.text;}catch{return null;}
}
export async function synthesize(text,env){
 const speaker=['arcas','apollo','orpheus','orion'].includes(env.VOICE_SPEAKER)?env.VOICE_SPEAKER:'arcas';
 const audio=await env.AI.run(VOICE_MODEL,{text,speaker,encoding:'mp3'});
 if(!(audio instanceof ReadableStream))throw Error('Unexpected TTS output');return audio;
}
