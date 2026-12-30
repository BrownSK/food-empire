/* Only in the app version: install help, updates and playing without internet. */
{
const A = globalThis.foodEmpireApp, $ = i => document.getElementById(i), installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), phone = ios || /Android/.test(navigator.userAgent); let ask = null;
/* install card on the first screen, in the browser only */
if (phone && !installed && $('intro')) {
  const c = document.createElement('div'); c.id = 'inst'; c.innerHTML = '<img src="icon-192.png" alt=""><div><b></b><p></p><button class="big" hidden></button></div>'; $('intro').querySelector('section').prepend(c); $('iho').remove(); $('ist').remove();
  const t = () => { c.querySelector('b').textContent = A.tx('inst'); c.querySelector('p').textContent = A.tx(ios ? 'instIos' : 'instAnd'); c.querySelector('button').textContent = A.tx('instBtn'); let n = null; try { n = localStorage.getItem('foodEmpire.save'); } catch { } if (!n) $('go').textContent = A.tx('instSkip'); };
  addEventListener('fe-lang', t); t(); c.querySelector('button').addEventListener('click', async () => { if (!ask) return; ask.prompt(); const r = await ask.userChoice; ask = null; if (r.outcome === 'accepted') c.remove(); else c.querySelector('button').hidden = true; });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; c.querySelector('button').hidden = false; c.querySelector('p').hidden = true; }); addEventListener('appinstalled', () => c.remove());
}
/* updates: a new version is fetched by itself. On the first screen it starts at once; while playing it waits. */
if ('serviceWorker' in navigator) {
  let ready = false; const had = !!navigator.serviceWorker.controller, apply = () => { A.save(); location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had && !ready) { ready = null; return; } if (!A.playing()) return apply(); ready = true; A.toast(A.tx('upd'), 'g', 5000); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => {}); setInterval(() => r.update().catch(() => {}), 30 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (ready) apply(); else r.update().catch(() => {}); } }); }).catch(() => {});
}
}
