export const PHRASES=Object.freeze([
 'Thank you for reaching out. Let’s turn curiosity into something meaningful.',
 'Great ideas begin with a conversation. Thank you for starting one.',
 'Thank you for making the first move toward something extraordinary.',
 'Every meaningful collaboration begins with a simple hello.',
 'Curiosity connects us. Thank you for sharing yours.',
 'Your message is the beginning of a new possibility.',
 'Thank you for taking the time to connect. Ideas grow when we share them.',
 'Here’s to new ideas, fresh perspectives and meaningful connections.',
 'Every question opens a door. Thank you for opening this one.',
 'Thank you for being part of the journey beyond the known.',
 'The future is built through conversations like this one.',
 'A small connection today can lead to something remarkable tomorrow.',
 'Thank you for bringing your perspective into this space.',
 'Good things begin when curious minds come together.',
 'Your time and ideas are appreciated. Thank you for reaching out.',
 'Here’s to exploring the unknown, one idea at a time.',
 'Thank you for sharing a moment of your curiosity with me.',
 'The best ideas are rarely built alone. Thank you for connecting.',
 'Possibility begins with a question. Thank you for yours.',
 'May this be the start of an inspiring exchange of ideas.'
]);
const KEY='vr-gift-next-phrase-v1';
export function makeReceipt(name,storage,now=Date.now(),random=Math.random){
 let phrase=Math.floor(random()*PHRASES.length);try{const raw=storage?.getItem(KEY);if(raw!==null&&raw!==undefined&&/^\d+$/.test(raw)&&Number(raw)<PHRASES.length)phrase=Number(raw);storage?.setItem(KEY,String((phrase+1)%PHRASES.length));}catch{}
 return {name:String(name).trim().slice(0,100),phrase,expires:now+15*60*1000};
}
export function readReceipt(raw,now=Date.now()){try{const r=JSON.parse(raw);if(!r||typeof r.name!=='string'||r.name.length>100||!Number.isInteger(r.phrase)||r.phrase<0||r.phrase>=PHRASES.length||!Number.isFinite(r.expires)||r.expires<=now||r.expires>now+15*60*1000)return null;return r}catch{return null}}
