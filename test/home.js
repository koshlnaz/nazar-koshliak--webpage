/* the first screen: the model on the table grows until you are inside the city; at the end you fly into one window, past a projector and along its light into the map */
(() => {
  const el = document.getElementById('trip'), s = window.Scrubs.find(x => x.el === el); if (!s) return; const q = i => el.querySelector(i), him = q('#him'), word = q('#word'), lo = [...el.querySelectorAll('.lo')], pins = q('#pins'), city = q('#city'), down = q('.down');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = t => t * t * (3 - 2 * t), S = +el.dataset.screens;
  /* screens of scroll -> picture of the flight (200 pictures), a smooth curve through these points */
  const X = [0, .5, 1.1, 1.75, 2.45, 2.95, 3.35, 3.8, 4.2, 4.6, S], Y = [0, 5, 32, 64, 110, 142, 163, 177, 186.5, 194.5, 200], M = X.map((x, i) => { if (!i || i === X.length - 1) return 0; const a = (Y[i] - Y[i - 1]) / (X[i] - X[i - 1]), b = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]); return 2 * a * b / (a + b); });
  s.warp = c => { const x = c * S; let i = 0; while (i < X.length - 2 && X[i + 1] <= x) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, u = t * t, v = u * t; return ((2 * v - 3 * u + 1) * Y[i] + (v - 2 * u + t) * h * M[i] + (3 * u - 2 * v) * Y[i + 1] + (v - u) * h * M[i + 1]) / 200; };
  s.box = (cur, x, y, w, h) => { const e = ez(cl(cur * S / .5)); if (e >= 1) return null; const c = city.getBoundingClientRect(), o = s.cv.getBoundingClientRect(), k = s.W / o.width, a = (c.left - o.left) * k, b = (c.top - o.top) * k; return [a + (x - a) * e, b + (y - b) * e, c.width * k + (w - c.width * k) * e, c.height * k + (h - c.height * k) * e]; };
  s.live = c => c * S < .52;   /* while the model grows the picture is painted anew all the time, not only when the next one comes */
  let was = false;
  s.onstep = p => {
    const x = p * S, go = p > .0008; if (go) { const ready = was || (!window.stageGo || window.stageGo(17, 320)) && s.blob.some(Boolean); if (ready !== was) { was = ready; el.classList.toggle('going', ready); } } else if (was) { was = false; el.classList.remove('going'); }
    const f = cl(1 - x / .26), u = ez(cl(x / .7)); for (const l of lo) { l.style.opacity = go ? f : ''; l.style.pointerEvents = go && f < .3 ? 'none' : ''; } pins.style.opacity = go ? cl(1 - x / .09) : ''; down.style.opacity = go ? cl(1 - x / .15) : '';
    him.style.opacity = go ? cl(1 - (x - .03) / .22) : ''; word.style.scale = go ? (1 + u * .9).toFixed(3) : ''; word.style.opacity = go ? cl(1 - (x - .1) / .34) : '';
    const lit = x > 2.75; el._lit = lit; el._veil = x > 3.1; el.style.setProperty('--hi', lit ? '#fff' : go ? '#2a1740' : el._ink || '#2a1740');
  };
})();
