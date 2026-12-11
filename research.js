(()=>{
'use strict';
const search=document.querySelector('#researchSearch');
if(search){const cards=[...document.querySelectorAll('.research-card')], filters=[...document.querySelectorAll('[data-kind-filter]')];let kind='All';function refresh(){const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);let count=0;for(const card of cards){const show=(kind==='All'||card.dataset.kind===kind)&&terms.every(t=>card.dataset.search.toLowerCase().includes(t));card.hidden=!show;if(show)count++}document.querySelector('#researchCount').textContent=`${count} RECORD${count===1?'':'S'}`;document.querySelector('#researchEmpty').hidden=count!==0}search.addEventListener('input',refresh);filters.forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kindFilter;filters.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refresh()}));refresh()}
const copy=document.querySelector('#copyReference');if(copy)copy.addEventListener('click',async()=>{const field=document.querySelector('#referenceText'),status=document.querySelector('#copyStatus');try{await Promise.race([navigator.clipboard.writeText(field.value),new Promise((_,reject)=>setTimeout(()=>reject(new Error("Clipboard unavailable")),1200))]);status.textContent='Reference copied.'}catch{field.focus();field.select();status.textContent='Reference selected. Use your device’s copy command.'}});

})();
