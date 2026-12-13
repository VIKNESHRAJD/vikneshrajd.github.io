import {challenge,mailEnabled,drain} from './notifications.mjs';
import * as phoneAPI from '../vendor/contact-phone.mjs';
import {validateContact} from '../contact-validation.mjs';
const PROD='https://vikneshrajd.github.io';
const ORIGINS=new Set([PROD,'http://127.0.0.1:8043','http://localhost:8043','http://127.0.0.1:8044','http://localhost:8044']);
const DEVICES=new Set(['Desktop','Mobile','Tablet','Unknown']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pagePattern=/^\/(?:index\.html|contact\.html|intelligence\.html|immersive\.html|(?:projects|research)\/(?:[a-z0-9-]+\.html)?)?$/;
function reply(status,data,origin){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(origin?{'Access-Control-Allow-Origin':origin}:{}),...(status===429?{'Retry-After':'60'}:{})}})}
async function body(req){const r=req.body?.getReader();if(!r)throw Error();let n=0;const d=new TextDecoder('utf-8',{fatal:true});let s='';try{while(true){const {done,value}=await r.read();if(done)break;n+=value.byteLength;if(n>32000){await r.cancel();throw Error()}s+=d.decode(value,{stream:true})}return JSON.parse(s+d.decode())}finally{r.releaseLock()}}
export async function purge(db){return db.prepare("DELETE FROM contacts WHERE created_at < strftime('%Y-%m-%dT%H:%M:%SZ','now','-180 days')").run()}
export default {async fetch(req,env,ctx){const origin=req.headers.get('Origin'),path=new URL(req.url).pathname;if(!ORIGINS.has(origin))return reply(403,{error:'Origin not allowed'});if(!['/api/visit','/api/contact'].includes(path))return reply(404,{error:'Not found'},origin);if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}});if(req.method!=='POST')return reply(405,{error:'Method not allowed'},origin);
 if(!env.VISITOR_DB)return reply(503,{error:'Service not configured'},origin);
 if(req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return reply(415,{error:'JSON required'},origin);
 const ip=req.headers.get('CF-Connecting-IP');if(!ip)return reply(403,{error:'Missing request identity'},origin);
 const visit=path==='/api/visit';try{const binding=visit?env.VISIT_LIMIT:env.CONTACT_LIMIT;if(!(await binding.limit({key:ip})).success||(!visit&&!(await env.CONTACT_GLOBAL.limit({key:'contact'})).success))return reply(429,{error:'Too many requests. Try later.'},origin)}catch{return reply(503,{error:'Service temporarily unavailable'},origin)}
 let b;try{b=await body(req)}catch{return reply(400,{error:'Invalid request'},origin)}
 if(!b||typeof b!=='object'||Array.isArray(b))return reply(400,{error:'Invalid request'},origin);
 if(visit){if(b.consent!==true||typeof b.page!=='string'||b.page.length>100||!pagePattern.test(b.page)||!DEVICES.has(b.device)||typeof b.session!=='boolean')return reply(400,{error:'Invalid analytics event'},origin);if(origin!==PROD)return reply(200,{ok:true,preview:true},origin);const page=b.page==='/'?'/index.html':b.page.endsWith('/')?b.page+'index.html':b.page;
 try{await env.VISITOR_DB.prepare('INSERT INTO page_stats(day,page,device,views,sessions) VALUES(?,?,?,?,?) ON CONFLICT(day,page,device) DO UPDATE SET views=views+1,sessions=sessions+excluded.sessions').bind(new Date().toISOString().slice(0,10),page,b.device,1,b.session?1:0).run();return reply(200,{ok:true},origin)}catch{return reply(503,{error:'Analytics unavailable'},origin)}}
 if(!UUID.test(typeof b.id==='string'?b.id:'')||b.website!=='')return reply(400,{error:'Check the required fields and consent.'},origin);
 const {errors,value:v}=validateContact(b,phoneAPI);if(Object.keys(errors).length)return reply(400,{error:'Please check the highlighted fields.',fields:errors},origin);
 if(!await challenge(env,b.turnstile,origin,ip))return reply(400,{error:'Please complete the security check and try again.'},origin);
 try{await env.VISITOR_DB.prepare('INSERT INTO contacts(id,name,email,phone,topic,message,consent_version,other_purpose,rating,feedback,notification_ready) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(b.id,v.name,v.email,v.phone,v.topic,v.message,'2026-12-v3',v.other,v.rating,v.feedback,mailEnabled(env)&&origin===PROD?1:0).run();if(ctx&&mailEnabled(env))ctx.waitUntil(drain(env,fetch,2).catch(()=>{}));return reply(200,{ok:true},origin)}catch{return reply(503,{error:'Message was not confirmed. Please retry or use email.'},origin)}
 },async scheduled(event,env,ctx){ctx.waitUntil((async()=>{if(event.cron==='17 3 * * *')await purge(env.VISITOR_DB);else await drain(env)})())}};
