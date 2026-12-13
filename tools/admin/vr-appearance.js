/* VR 6.1.6. Local visual preferences only; no network or private data. */
(() => {
  'use strict';
  const root = document.documentElement, key = 'vr-appearance-v1';
  const modes = ['dark', 'light', 'system'];
  const media = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'dark';
  try { const saved = localStorage.getItem(key); if (modes.includes(saved)) mode = saved; } catch {}
  function render() {
    root.dataset.vrAppearance = mode;
    root.dataset.vrTheme = mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
    document.querySelectorAll('[data-vr-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vrMode === mode)));
  }
  function init() {
    render();
    document.querySelectorAll('[data-vr-mode]').forEach(b => b.addEventListener('click', () => {
      if (!modes.includes(b.dataset.vrMode)) return;
      mode = b.dataset.vrMode;
      try { localStorage.setItem(key, mode); } catch {}
      render();
    }));
    document.querySelectorAll('.vr-workspace-menu a').forEach(a => {
      if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current','page');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') document.querySelectorAll('.vr-workspace-menu[open]').forEach(menu => {menu.open = false; menu.querySelector('summary')?.focus();});
    });
    document.addEventListener('click', e => document.querySelectorAll('.vr-workspace-menu[open]').forEach(menu => { if (!menu.contains(e.target)) menu.open = false; }));
  }
  render();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
  if (media.addEventListener) media.addEventListener('change', render); else media.addListener(render);
  window.addEventListener('storage', e => { if (e.key === key) { mode = modes.includes(e.newValue) ? e.newValue : 'dark'; render(); }});
})();
