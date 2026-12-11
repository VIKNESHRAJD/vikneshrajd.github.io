/* V3.5.1: progressive, accessible scroll choreography. */
(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => media.matches || root.classList.contains('reduce-motion');
  if (!('IntersectionObserver' in window)) return;
  const selector = [
    '.launch-head > *','.launch-card','#story > *',
    '#mind > .section-head > *','#mind > .universe-shell',
    '#work > .section-head > *','#work > .showcase-entry','#work > .filters','#projects > *',
    '#research > .section-head > *','#research > .paper','#research > .actions',
    '#skills > .eyebrow','#skills > h2','#skillsGrid > *',
    '#github > .section-head > *','#github > p','#gitStats','#github > .sync-head','.sync-panel','#github > .sync-toolbar','#gitRepos > *','#gitMore',
    '#contact > *', '.case-section > h2', '.case-section > p', '.case-section > .stage-list', '.case-section > .case-note', '.article-section > h2', '.article-section > p', '.article-section > ul', '.case-pagination'
  ].join(',');
  const pending = new Set();
  const seen = new WeakSet();
  let observer;
  function reveal(el, delay=0) {
    el.style.setProperty('--scroll-delay', `${delay}ms`);
    el.classList.remove('scroll-pending');
    el.classList.add('scroll-shown');
    pending.delete(el); observer?.unobserve(el);
  }
  observer = new IntersectionObserver(entries => {
    let i=0;
    for (const e of entries.sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)) {
      if(e.isIntersecting) reveal(e.target, reduced()?0:Math.min(i++*85,255));
    }
  }, {rootMargin:'0px 0px -8% 0px',threshold:0});
  function register() {
    for(const el of [...pending]) if(!el.isConnected){pending.delete(el);observer.unobserve(el);}
    for(const el of document.querySelectorAll(selector)) {
      if(seen.has(el)) continue;
      seen.add(el);
      const r=el.getBoundingClientRect();
      // Never hide content already visible or above the viewport (including deep links).
      if(reduced() || r.top < innerHeight*.92 || r.height===0 || el.parentElement?.closest(".scroll-pending")) continue;
      el.classList.add('scroll-pending'); pending.add(el); observer.observe(el);
    }
  }
  function flush() { for(const el of [...pending]) reveal(el); }
  media.addEventListener?.('change',()=>{if(reduced())flush()});
  document.addEventListener('focusin',e=>{for(const el of [...pending])if(el.contains(e.target))reveal(el)});
  window.addEventListener('beforeprint',flush);
  window.addEventListener('hashchange',()=>{let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return;}const t=document.getElementById(id);if(t)for(const el of [...pending])if(t.contains(el)||el.contains(t))reveal(el)});
  // Register new cards after filters and GitHub synchronization, not on every animation frame.
  let queued=false;
  const dynamic = new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;register()})}});
  function init(){register();for(const id of ['projects','skillsGrid','gitRepos']){const el=document.getElementById(id);if(el)dynamic.observe(el,{childList:true})}}
  if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();
