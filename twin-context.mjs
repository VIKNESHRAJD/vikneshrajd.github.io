/* V4.3 — bounded, opt-in browser memory and concept-aware retrieval. */
export const MEMORY_KEY='vr-digital-twin-v430';
export const TTL=7*24*60*60*1000;
const enc=new TextEncoder();
const clean=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export function sanitizeTurns(value){
 if(!Array.isArray(value))return [];
 return value.slice(-4).filter(t=>t&&typeof t.question==='string'&&typeof t.answer==='string'&&t.question.trim()&&t.answer.trim()).map(t=>({question:clean(t.question,500),answer:clean(t.answer,1600),ids:Array.isArray(t.ids)?[...new Set(t.ids.filter(id=>typeof id==='string'&&/^[A-Z][0-9]+$/.test(id)))].slice(0,8):[]}));
}
export function createMemory(storage,now=()=>Date.now()){
 let enabled=false,turns=[];
 try{const raw=storage?.getItem(MEMORY_KEY);if(raw){const d=JSON.parse(raw);if(d?.version===1&&d.enabled===true&&Number.isFinite(d.expires)&&d.expires>now()&&d.expires<=now()+TTL){enabled=true;turns=sanitizeTurns(d.turns)}else storage.removeItem(MEMORY_KEY)}}catch{try{storage?.removeItem(MEMORY_KEY)}catch{}}
 const write=()=>{try{if(!storage)return false;if(!enabled){storage.removeItem(MEMORY_KEY);return true}storage.setItem(MEMORY_KEY,JSON.stringify({version:1,enabled:true,expires:now()+TTL,turns}));return true}catch{return false}};
 return {get enabled(){return enabled},get turns(){return sanitizeTurns(turns)},enable(value){enabled=!!value;if(!enabled)turns=[];const ok=write();if(!ok){enabled=false;turns=[];try{storage?.removeItem(MEMORY_KEY)}catch{}}return ok},save(value){if(!enabled)return false;turns=sanitizeTurns(value);const ok=write();if(!ok){enabled=false;turns=[];try{storage?.removeItem(MEMORY_KEY)}catch{}}return ok},clear(){turns=[];return write()}};
}
export function isFollowUp(q){return /\b(it|that|this|those|its|they|them|both|more|their|these|previous|earlier)\b|^(?:why|how so|and why|what else|continue|elaborate|explain further)\s*[?.!]*$/i.test(q.trim())||/மேலும்|அதை|அதன்|அவை/.test(q)}
// Curated concept aliases, not vector embeddings. Original query remains intact.
const concepts=[[/genetic (?:variation|mutation|variants?)|genome variants?|variant pathogenicity/i,'DNA variant effect prediction ClinVar'],[/marine (?:mammals?|sounds?|acoustics)|underwater (?:sound|audio)|ocean (?:sounds?|acoustics)/i,'Aquatic AI bioacoustic'],[/synthetic (?:video|face)|manipulated (?:video|face)|video forgery/i,'Deepfake Detection'],[/automated (?:data science|research workflows?)|multi.agent research/i,'DataPilot AI'],[/fire (?:safety|alert)|emergency wearable/i,'IoT safety'],[/linear algebra|matrix decompositions?/i,'NeuroMath mathematics']];
export function expandConcepts(q){return q+concepts.filter(([r])=>r.test(q)).map(([,v])=>' '+v).join('')}
export function contextualQuery(q,previous=''){const expanded=expandConcepts(q);return isFollowUp(q)&&previous&& !/\b(accuracy|salary|phone|gpa|age|address|doi|rank|grade|performance|benchmark|metrics|results)\b/i.test(q)?expanded+' '+previous.slice(0,500):expanded}
export function publicContext(turns,q){if(!isFollowUp(q))return [];const out=[];for(const t of sanitizeTurns(turns).slice(-2)){let s=t.question.slice(0,180);while(enc.encode(s).length>300)s=s.slice(0,-1);if(s.trim())out.push(s)}return out}
export function validContext(value){return Array.isArray(value)&&value.length<=2&&value.every(v=>typeof v==='string'&&v.trim()&&v.length<=180&&enc.encode(v).length<=300)}
