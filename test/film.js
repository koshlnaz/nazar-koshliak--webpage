/* ordinary scrolling. The flights are ordinary films: the graphics chip plays them, the page only says when.
   A section with a film: <section data-film="name"> with <video class="vf">; words with data-a/data-b (seconds) come and go with the film */
(() => {
  const D = document.documentElement, R = D.dataset.root || '', small = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = t => t * t * (3 - 2 * t), $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], wait = ms => new Promise(r => setTimeout(r, ms));
  const src = v => { if (!v.src) { v.src = R + 'films/' + v.dataset.f + (small ? 'p' : '') + '.mp4?v=' + (D.dataset.v || 0); v.preload = 'auto'; v.load(); } return v; };
  /* words of a film */
  const words = (sec, v) => { const L = $$('[data-a]', sec).map(b => ({ b, a: +b.dataset.a, z: +b.dataset.b, on: -1 })); const at = t => { for (const o of L) { const s = t < o.a ? 0 : t > o.z ? 2 : 1; if (s !== o.on) { o.on = s; o.b.classList.toggle('on', s === 1); o.b.classList.toggle('past', s === 2); o.b.inert = s !== 1; } } }; let id = 0; const run = () => { id = 0; at(v.currentTime); if (sec._tick) sec._tick(v.currentTime); if (!v.paused && !v.ended) id = requestAnimationFrame(run); }; for (const e of ['play', 'seeked', 'pause', 'ended']) v.addEventListener(e, () => { if (!id) id = requestAnimationFrame(run); }); return at; };
  const play = v => { const p = v.play(); return p ? p.then(() => true, () => false) : Promise.resolve(true); };
  /* may = it can be played now without waiting */
  const may = (v, ms) => v.readyState >= 3 ? Promise.resolve(true) : new Promise(r => { const t = setTimeout(() => r(v.readyState >= 3), ms); v.addEventListener('canplay', () => { clearTimeout(t); r(true); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); r(false); }, { once: true }); });

  /* ---- films that play while they are on the screen */
  for (const sec of $$('[data-film]')) {
    if (sec.id === 'trip') continue; const v = $('.vf', sec), at = words(sec, v), last = Math.max(...$$('[data-a]', sec).map(b => +b.dataset.a), 0); at(0);
    if (v.dataset.p) v.poster = R + 'films/' + v.dataset.p + (small ? '_m' : '') + '.webp';
    new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); src(v); } }, { rootMargin: '120% 0px' }).observe(sec);
    new IntersectionObserver(l => { const on = l[l.length - 1].isIntersecting; if (!on) return v.pause(); if (v.ended && !v.loop) return; if (calm) return at(last); src(v); play(v).then(ok => { if (!ok && v.paused && !v.currentTime) at(last); }); }, { threshold: .3 }).observe(sec);
    $$('.stops button', sec).forEach(b => b.onclick = () => { src(v); v.currentTime = +b.dataset.at; play(v); });
    const S = $$('.stops button', sec); if (S.length) sec._tick = t => { let k = -1; S.forEach((b, i) => { if (t >= +b.dataset.at - .05) k = i; }); if (sec._k !== k) { sec._k = k; S.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); } };
    if (sec.dataset.day !== undefined) { const h0 = +sec.dataset.day, ink = h => h < 6.35 || h >= 18.3 ? '#ffffff' : h < 8 ? '#2a1740' : h < 15.8 ? '#12233f' : '#2a1740'; sec._tick = t => { const c = ink((h0 + t / v.duration * 24) % 24); if (sec._c !== c && v.duration) { sec._c = c; sec.style.color = c; sec.style.setProperty('--hi', c); } }; }
  }

  /* ---- home: the model grows, one flight into a window, the projector, and its map becomes the page */
  const trip = $('#trip'); if (!trip) return; const v = $('.vf', trip), pin = $('.pin', trip), map = $('#dubai'), mp = $('.pin', map), city = $('#city'), at = words(trip, v), FA = small ? 1000 / 1560 : 1.6, M = window.DubaiMap; let st = 'hero', run = 0, an = [];
  const QUAD = JSON.parse(trip.dataset.quad)[small ? 1 : 0], GROW = JSON.parse(trip.dataset.grow)[small ? 1 : 0];
  const cover = () => { const W = pin.clientWidth, H = pin.clientHeight, w = Math.max(W, H * FA), h = w / FA; return [(W - w) / 2, (H - h) / 2, w, h]; };
  const stop = () => { an.forEach(a => a.cancel()); an = []; }, hi = c => { trip._lit = true; trip.style.setProperty('--hi', c); window.Road && Road.theme(); };
  setTimeout(() => src(v), document.readyState === 'complete' ? 0 : 900);
  trip._tick = t => { if (st === 'go') { if (t > 4.6 && !trip._p) { trip._p = true; M.prep(); } const w = t > 3.05; if (trip._w !== w) { trip._w = w; trip._veil = t > 3.6; hi(w ? '#fff' : '#2a1740'); } } };
  /* the part s = [left, top, width, height] of the map exactly onto four corners */
  function onto(s, q) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q, a1 = x1 - x2, a2 = x3 - x2, a3 = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, b3 = y0 - y1 + y2 - y3, D = a1 * b2 - a2 * b1, g = (a3 * b2 - a2 * b3) / D, h = (a1 * b3 - a3 * b1) / D, [l, t, w, k] = s, m = (A, B, C) => [A / w, B / k, C - A * l / w - B * t / k], X = m(x1 - x0 + g * x1, x3 - x0 + h * x3, x0), Y = m(y1 - y0 + g * y1, y3 - y0 + h * y3, y0), Z = m(g, h, 1), n = v => +(v / Z[2]).toPrecision(8);
    return `matrix3d(${[X[0], Y[0], 0, Z[0], X[1], Y[1], 0, Z[1], 0, 0, Z[2], 0, X[2], Y[2], 0, Z[2]].map(n)})`;
  }
  let story = 0; const tell = () => { clearInterval(story); let n = 0; story = setInterval(() => { if (st !== 'map' || M.user() || M.deep() || ++n > 2) return clearInterval(story); M.set(['off', 'rdy', 'all'][n]); }, 3600); };
  const ready = () => { st = 'map'; map.classList.add('tools'); M.open(true); trip.classList.add('open'); v.pause(); trip._veil = true; hi('#fff'); };
  async function grow(id) {                                                     /* the last picture stands still: the real map lies down on the screen in it and grows */
    const f = cover(), q = QUAD.map((n, i) => i % 2 ? f[1] + n * f[3] : f[0] + n * f[2]), w = pin.clientWidth, h = pin.clientHeight, a = .5625, sw = Math.min(w, h / a), sh = sw * a, cy = h * (small ? (parseFloat(mp.style.getPropertyValue('--sh')) / 100 + .86) / 2 || .58 : .535), b0 = [(w - sw) / 2, Math.min(h - sh, Math.max(0, cy - sh / 2)), sw, sh], full = [0, 0, w, 0, w, h, 0, h], K = [];
    for (let i = 0; i <= 24; i++) { const e = ez(i / 24), b = b0.map((n, j) => n + ([0, 0, w, h][j] - n) * e); K.push({ transform: onto(b, q.map((n, j) => n + (full[j] - n) * e)), clipPath: `inset(${b[1].toFixed(1)}px ${(w - b[0] - b[2]).toFixed(1)}px ${(h - b[1] - b[3]).toFixed(1)}px ${b[0].toFixed(1)}px)` }); }
    M.set('off'); map.classList.add('on'); M.mark(); mp.style.transformOrigin = '0 0'; const o = { fill: 'both', easing: 'linear' }; an = [mp.animate(K, { ...o, duration: 820, delay: 170 }), mp.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 150 }), $('.lamp', mp).animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 820, delay: 170 })];
    await an[0].finished.catch(() => { }); if (id !== run) return; stop(); mp.style.transformOrigin = ''; $('.lamp', mp).style.opacity = 0; ready(); tell();
  }
  const straight = () => { run++; stop(); at(99); v.pause(); $('.lamp', mp).style.opacity = 0; trip.classList.add('going'); M.size(); if (M.mode() === '') M.set('off'); map.classList.add('on'); M.mark(); an = [mp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 })]; ready(); tell(); };
  const hero = () => { run++; stop(); clearInterval(story); st = 'hero'; v.pause(); at(-1); trip._w = undefined; trip._p = false; trip._lit = trip._veil = false; M.close(); M.open(false); map.classList.remove('on', 'tools'); trip.classList.remove('going', 'film', 'open'); trip.style.setProperty('--hi', trip._ink || '#2a1740'); try { v.currentTime = 0; } catch (e) { } window.Road && Road.theme(); };
  async function go() {
    const id = ++run; st = 'go'; if (calm) return straight(); src(v); M.size(); M.set('off'); const ok = await may(v, 1600); if (id !== run) return; if (!ok) return straight();
    for (let i = 0; i < 90 && window.stageGo && !window.stageGo(17, 260); i++) { await new Promise(r => requestAnimationFrame(r)); if (id !== run) return; }
    /* the model becomes the picture of the film */
    const c = city.getBoundingClientRect(), p = pin.getBoundingClientRect(), f = cover(), s = f[2] * GROW[0] / c.width, x = f[0] + f[2] * GROW[1] - (c.left - p.left), y = f[1] + f[3] * GROW[2] - (c.top - p.top);
    trip.classList.add('going'); const g = city.animate([{ transform: getComputedStyle(city).transform }, { transform: `translate(${(-c.width / 2 + x).toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})` }], { duration: 560, easing: 'cubic-bezier(.45,0,.75,.6)', fill: 'both' }); an = [g];
    await wait(400); if (id !== run) return; const yes = await play(v); if (id !== run) return; if (!yes) return straight(); trip.classList.add('film');
  }
  v.addEventListener('ended', () => { if (st === 'go') { const id = run; stop(); grow(id); } });
  let rq = 0, y0 = -1; const look = () => { rq = 0; const b = trip.getBoundingClientRect(), H = innerHeight, y = -b.top; if (y === y0) return; y0 = y; if (D.classList.contains('neon') || !M.ready()) return setTimeout(ask, 120), y0 = -1, 0; const seen = b.bottom > 0 && b.top < H; if (y < 6) { if (st !== 'hero' && b.top > -6) hero(); } else if (st === 'hero') { if (y > 24) y < trip.offsetHeight - H + 40 && seen ? go() : seen || b.bottom > -H ? straight() : 0; } else if (st === 'go' && !seen) straight(); }, ask = () => { if (!rq) rq = requestAnimationFrame(look); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('jumped', () => { y0 = -1; ask(); }); addEventListener('dubai', () => { y0 = -1; ask(); }); ask();
  $('.down', trip).onclick = () => scrollTo({ top: trip.offsetTop + trip.getBoundingClientRect().top * 0 + 60, behavior: 'smooth' });
  window.Trip = { state: () => st };
})();
