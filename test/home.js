/* the first screen: the model on the table grows until you are inside the city */
(() => {
  const el = document.getElementById('trip'), s = window.Scrubs.find(x => x.el === el); if (!s) return; const q = i => el.querySelector(i), him = q('#him'), word = q('#word'), lo = [...el.querySelectorAll('.lo')], pins = q('#pins'), city = q('#city'), down = q('.down');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = t => t * t * (3 - 2 * t);
  s.box = (cur, x, y, w, h) => { const e = ez(cl(cur / .066)); if (e >= 1) return null; const c = city.getBoundingClientRect(), o = s.cv.getBoundingClientRect(), k = s.W / o.width, a = (c.left - o.left) * k, b = (c.top - o.top) * k; return [a + (x - a) * e, b + (y - b) * e, c.width * k + (w - c.width * k) * e, c.height * k + (h - c.height * k) * e]; };
  /* first the model grows to the whole screen, only then the camera flies: the picture must never show its straight edge */
  s.warp = c => { if (c >= .2) return c; const u = c / .2; return .2 * u * u * (2 - u); };
  let was = false;
  s.onstep = p => {
    const go = p > .0008; if (go) { const ready = was || (!window.stageGo || window.stageGo(17, 420)) && s.blob.some(Boolean); if (ready !== was) { was = ready; el.classList.toggle('going', ready); } } else if (was) { was = false; el.classList.remove('going'); }
    const f = cl(1 - p / .035), u = ez(cl(p / .10)); for (const l of lo) { l.style.opacity = go ? f : ''; l.style.pointerEvents = go && f < .3 ? 'none' : ''; } pins.style.opacity = go ? cl(1 - p / .012) : ''; down.style.opacity = go ? cl(1 - p / .02) : '';
    him.style.opacity = go ? cl(1 - (p - .004) / .03) : ''; word.style.scale = go ? (1 + u * .9).toFixed(3) : ''; word.style.opacity = go ? cl(1 - (p - .012) / .048) : '';
    document.getElementById('top').classList.toggle('veil', p > .74 && p < .955); document.documentElement.style.setProperty('--hi', p > .63 ? '#fff' : ''); if (p <= .63) document.documentElement.style.removeProperty('--hi'), go || dispatchEvent(new Event('words'));
  };
})();
