/* about: Kyiv, Prague, Munich, Dubai. The line grows with the scroll, at the end Dubai fills the screen */
(() => {
  const el = document.querySelector('.route'); if (!el) return; const cv = el.querySelector('canvas'), c = cv.getContext('2d'), R = document.documentElement.dataset.root || ''; let G = null, W = 0, H = 0, q = 1, P = 0;
  const my = a => Math.log(Math.tan(Math.PI / 4 + a * Math.PI / 360)) * 180 / Math.PI, S = [[30.52, 50.45, 'UKR'], [14.43, 50.08, 'CZE'], [11.58, 48.14, 'DEU'], [55.27, 25.2, 'ARE']].map(s => [s[0], my(s[1]), s[2]]), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = t => t * t * (3 - 2 * t);
  /* time, centre, width of the view in degrees */
  const K = [[0, 30, my(42), 74], [.10, 30, my(44), 66], [.20, 31, my(48.6), 24], [.30, 30.5, my(48.8), 22], [.42, 16.6, my(49.8), 17], [.50, 16, my(49.9), 16], [.60, 12.2, my(48), 12], [.68, 13, my(47.5), 13], [.76, 35, my(37.5), 70], [.84, 53.8, my(25), 19], [.93, 54.6, my(25.1), 9], [1, 55.27, my(25.2), .5]];
  const cam = p => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= p) i++; const a = K[i], b = K[i + 1], t = ez(cl((p - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * t)]; };
  const legs = [[0, 1, .33, .44], [1, 2, .52, .60], [2, 3, .69, .84]], arc = (a, b, t) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = d * .16 * 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + k]; };
  const size = () => { q = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * q; H = cv.height = cv.clientHeight * q; draw(P); };
  function draw(p) {
    P = p; if (!G || !W) return; const small = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches, [x0, y0, w] = cam(p), k = Math.max(W, H * (small ? .62 : 1)) / w, X = x => W * (small ? .5 : .56) + (x - x0) * k, Y = y => H * (small ? .38 : .48) - (y - y0) * k; c.fillStyle = '#0f1138'; c.fillRect(0, 0, W, H);
    const poly = r => { c.moveTo(X(r[0] / 100), Y(r[1] / 100)); for (let i = 2; i < r.length; i += 2)c.lineTo(X(r[i] / 100), Y(r[i + 1] / 100)); c.closePath(); };
    c.beginPath(); for (const r of G.land) poly(r); c.fillStyle = '#2b2f7e'; c.fill('evenodd');
    S.forEach((s, i) => { const on = i ? cl((p - legs[i - 1][3] + .03) / .05) : cl((p - .12) / .05); if (!on) return; c.globalAlpha = on; c.beginPath(); for (const r of G.c[s[2]]) poly(r); c.fillStyle = i === 3 ? '#ffc928' : '#6a6fe0'; c.fill(); c.globalAlpha = 1; });
    c.lineCap = 'round'; for (const [a, b, t0, t1] of legs) { const t = ez(cl((p - t0) / (t1 - t0))); if (t <= 0) continue; const A = S[a], B = S[b]; c.beginPath(); for (let i = 0; i <= 60; i++) { const z = arc(A, B, t * i / 60); i ? c.lineTo(X(z[0]), Y(z[1])) : c.moveTo(X(z[0]), Y(z[1])); } c.strokeStyle = '#fff'; c.lineWidth = 5 * q; c.stroke(); if (t < 1) { const z = arc(A, B, t), z2 = arc(A, B, Math.min(1, t + .01)), an = Math.atan2(Y(z2[1]) - Y(z[1]), X(z2[0]) - X(z[0])); c.save(); c.translate(X(z[0]), Y(z[1])); c.rotate(an); c.fillStyle = '#ffc928'; c.beginPath(); const u = 15 * q; c.moveTo(u * 1.25, 0); c.lineTo(-u, u * .95); c.lineTo(-u * .5, 0); c.lineTo(-u, -u * .95); c.closePath(); c.fill(); c.restore(); } }
    S.forEach((s, i) => { const on = i ? cl((p - legs[i - 1][3] + .02) / .03) : cl((p - .10) / .04); if (!on) return; c.beginPath(); c.arc(X(s[0]), Y(s[1]), 11 * q * on, 0, 7); c.fillStyle = i === 3 ? '#171433' : '#ffc928'; c.fill(); c.lineWidth = 4 * q; c.strokeStyle = '#fff'; c.stroke(); });
    const z = cl((p - .955) / .04); if (z > 0) { c.fillStyle = '#ffc928'; c.beginPath(); c.arc(X(S[3][0]), Y(S[3][1]), ez(z) * Math.hypot(W, H), 0, 7); c.fill(); }
  }
  fetch(R + 'route.json').then(r => r.json()).then(j => { G = j; size(); }); addEventListener('resize', size);
  addEventListener('DOMContentLoaded', () => { }); const hook = () => { const s = (window.Scrubs || []).find(x => x.el === el); if (!s) return setTimeout(hook, 30); s.size = () => { }; s.onstep = p => { if (Math.abs(p - P) > 1e-5) draw(p); el.style.setProperty('--hi', p > .975 ? '#171433' : '#fff'); }; size(); }; hook();
})();
