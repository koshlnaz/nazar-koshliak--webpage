/* a film starts the ordinary way. Some older iPhones refuse films from a host that does not send them in parts: then the page fetches the whole film itself */
window.Film = (v, url) => { const k = v._n = (v._n || 0) + 1; let used = false; const own = async () => { if (used || v._n !== k) return; used = true; try { const r = await fetch(url); if (!r.ok) return; const b = await r.blob(); if (v._n !== k) return; const go = v._go; v.src = URL.createObjectURL(b.type.startsWith('video') ? b : new Blob([b], { type: 'video/mp4' })); v.load(); if (go) v.play().catch(() => { }); } catch (e) { } }; v.addEventListener('error', own, { once: true }); v.src = url; v.load(); if (/Apple/.test(navigator.vendor)) setTimeout(() => { if (v.readyState < 1 && v.networkState !== 2) own(); }, 3000); return v; };
/* the five main pages are one long road: it scrolls forward and back, no page is ever loaded again.
   Every address (services/, about/ ...) still has its own page; the other chapters wait inside <template> */
(() => {
  const D = document.documentElement, BASE = new URL(D.dataset.root || './', location.href).href, J = document.getElementById('journey'), qa = (q, e = document) => [...e.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  D.dataset.root = BASE; const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)); let L = [], own = null;
  if (J) {
    own = J.querySelector('.chap'); const ord = J.dataset.order.split('|');
    for (const u of ord) { let d = own; if (u !== own.dataset.u) { const t = qa('template', J).find(t => t.dataset.u === u); d = document.createElement('div'); d.className = 'chap'; d.dataset.u = u; d.dataset.title = t.dataset.title; d.dataset.k = t.dataset.k; d.append(t.content); t.remove(); } J.append(d); L.push(d); }
  }
  /* the address in the bar changes while you scroll, so every link and picture gets its full address now */
  for (const a of qa('a[href]')) if (!/^([a-z]+:|#)/i.test(a.getAttribute('href'))) a.setAttribute('href', a.href); for (const i of qa('source[srcset]')) i.setAttribute('srcset', new URL(i.getAttribute('srcset'), location.href).href); for (const i of qa('img[src]')) i.setAttribute('src', i.src);
  const rel = u => new URL(u, BASE).href, top = e => e.getBoundingClientRect().top + scrollY, by = u => L.find(d => d.dataset.u === u);
  /* ---- header: colour of the block under it */
  const head = document.getElementById('top'), blocks = () => qa('.full,.ctc,.lift,.g-top,section,footer').filter(e => !e.closest('#place')); let B = blocks(), last = -1, cur = null, seg = [], sg = null, nav = qa('#top nav a,#menu a');
  const under = () => { let r = null; for (const e of B) { const b = e.getBoundingClientRect(); if (b.top <= 40 && b.bottom > 40) r = e; } return r; };
  function theme() { const e = under(); if (!e) return; const clear = e.matches('.full,.ctc,.lift,.g-top') && !(e.matches('.full:not(#trip)') && e.getBoundingClientRect().top < -innerHeight * .3); head.classList.toggle('solid', !clear); const c = e._neon ? '#fff' : clear ? (e.style.getPropertyValue('--hi') || e.dataset.hi || '#fff') : '#171433'; if (head._c !== c) { head._c = c; head.style.color = c; if (sg) sg.style.color = c; } head.classList.toggle('veil', !!e._veil); head.classList.toggle('navy', e.matches('.ctc') && e.getBoundingClientRect().top < -8); }
  /* ---- where am I: one bar per chapter */
  if (J) {
    const n = document.createElement('nav'); n.id = 'seg'; n.setAttribute('aria-label', 'Chapters'); n.innerHTML = L.map(d => `<a href="${rel(d.dataset.u)}"><i></i><span data-t="${d.dataset.k}"></span></a>`).join(''); head.after(n); sg = n; seg = [...n.children];
  }
  function where() {
    if (!J) return; const H = innerHeight; let c = L[0], i = 0; L.forEach((d, k) => { const b = d.getBoundingClientRect(); if (b.top <= H * .5) { c = d; i = k; } const f = cl((H * .5 - b.top) / Math.max(1, b.height - (k === L.length - 1 ? H * .4 : 0))); d._f = f; seg[k].style.setProperty('--f', f.toFixed(3)); });
    for (const a of nav) if (a._u === undefined) { const d = L.find(d => rel(d.dataset.u) === a.href); a._u = d || null; } for (const a of nav) if (a._u) a.style.setProperty('--f', a._u._f.toFixed(3));
    if (c !== cur) { cur = c; seg.forEach((s, k) => k === i ? s.setAttribute('aria-current', 'page') : s.removeAttribute('aria-current')); nav.forEach(a => a._u === c ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); document.title = c.dataset.title; if (!hold) try { history.replaceState({ j: 1 }, '', rel(c.dataset.u)); } catch (e) { } }
  }
  /* ---- arrive at the chapter of this address, and stay there while pictures and fonts settle */
  let hold = !!J, aim = null; const put = () => { if (aim) scrollTo({ top: Math.round(aim()), behavior: 'instant' }); };
  if (J) {
    history.scrollRestoration = 'manual'; const nt = (performance.getEntriesByType('navigation')[0] || {}).type; let s = null; try { s = JSON.parse(sessionStorage.getItem('road')); } catch (e) { }
    const h = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (h) aim = () => top(h) - 70; else if ((nt === 'reload' || nt === 'back_forward') && s && s.u === own.dataset.u) aim = () => top(own) + s.o * innerHeight; else if (own !== L[0]) aim = () => top(own); else hold = false;
    put(); if (hold) { const ro = new ResizeObserver(() => hold && put()); ro.observe(J); const free = () => { if (!hold) return; hold = false; ro.disconnect(); }; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, free, { passive: true, once: true })); setTimeout(free, 3500); }
    addEventListener('pagehide', () => { if (cur) try { sessionStorage.setItem('road', JSON.stringify({ u: cur.dataset.u, o: (scrollY - top(cur)) / innerHeight })); } catch (e) { } });
  }
  /* the neon opening belongs to the first screen only */
  { let was = false; try { was = !!sessionStorage.getItem('neon'); } catch (e) { } const nt = (performance.getEntriesByType('navigation')[0] || {}).type; if (own && own === L[0] && scrollY < 40 && !calm && (!was || nt === 'reload')) D.classList.add('neon'); }
  /* ---- a jump from the menu: the new chapter opens like a window */
  function go(d, push) {
    hold = false; const jump = () => { scrollTo({ top: Math.round(top(d)), behavior: 'instant' }); dispatchEvent(new Event('jumped')); last = -1; tick(); };
    if (push) history.pushState({ j: 1 }, '', rel(d.dataset.u)); if (document.startViewTransition && !calm) { D.classList.add('jump'); document.startViewTransition(jump).finished.finally(() => D.classList.remove('jump')); } else jump();
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || !J || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const d = L.find(d => rel(d.dataset.u) === a.href); if (!d) return; e.preventDefault(); document.getElementById('menu').hidden = true; document.getElementById('mb').setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; go(d, true); });
  addEventListener('popstate', () => { const d = L.find(d => rel(d.dataset.u) === location.href.split('#')[0]); if (d) go(d, false); });
  function tick() { if (scrollY === last && !tick.force) return; last = scrollY; where(); theme(); }
  let rq = 0; const ask = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; tick(); }); }; addEventListener('scroll', ask, { passive: true }); setInterval(() => { last = -1; ask(); }, 400); ask(); addEventListener('resize', () => { last = -1; });
  window.Road = { go: u => by(u) && go(by(u), true), theme };
})();
