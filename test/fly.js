/* Scroll moves the camera. One picture sequence per .scrub section, words appear at their place on the way. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches, ROOT = document.documentElement.dataset.root || '';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), all = [];
  let seqs = null;
  const seqInfo = () => seqs || (seqs = fetch(ROOT + 'seq/seq.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => ({})));

  /* very fine grain over the sky, so the long soft gradients show no stripes */
  const GRAIN = (() => { const g = document.createElement('canvas'); g.width = g.height = 256; const q = g.getContext('2d'); if (!q) return null; const d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.round(Math.abs(v) * 7); } q.putImageData(d, 0, 0); return g; })();

  class Scrub {
    constructor(el) {
      this.el = el; this.key = el.dataset.seq; this.cv = el.querySelector('.fc') || el.querySelector('canvas'); this.cx = this.cv.getContext('2d'); this.p = 0; this.cur = 0; this.drawn = -1;
      this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.beats = [...el.querySelectorAll('.beat')].map(b => ({ b, a: +b.dataset.a, z: +b.dataset.b, on: null }));
      this.a = +(el.dataset.from || 0); this.z = +(el.dataset.to || 1); all.push(this); this.size();
      if (el.getBoundingClientRect().top < innerHeight * 1.5) this.load(); else new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); this.load(); } }, { rootMargin: '160% 0px' }).observe(el);
    }
    size() { const r = this.cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, small ? 2 : 1.5); this.W = Math.max(1, Math.round((r.width || innerWidth) * q)); this.H = Math.max(1, Math.round((r.height || innerHeight) * q)); this.cv.width = this.W; this.cv.height = this.H; this.drawn = -1; }
    async load() {
      const j = (await seqInfo())[this.key]; if (!j) return; this.n = j.n; const v = small && j.m ? j.m : j.d; this.dir = ROOT + 'seq/' + v.dir + '/'; const have = v.f, first = Math.round(this.idx());
      const order = [], seen = new Set(), add = i => { if (!seen.has(i)) { seen.add(i); order.push(i); } }, nearest = i => have.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a, have[0]);
      add(nearest(first)); for (const g of [24, 12, 6, 3, 1]) for (let i = 0; i < have.length; i += g) add(have[i]);
      const one = async i => { try { const r = await fetch(this.dir + String(i).padStart(3, '0') + '.webp?v=' + (j.v || 0)); if (r.ok) { this.blob[i] = await r.blob(); this.drawn = -1; } } catch (e) { } };
      await one(order.shift()); await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (order.length) await one(order.shift()); }));
    }
    idx() { return (this.a + (this.z - this.a) * (this.warp ? this.warp(this.cur) : this.cur)) * ((this.n || 2) - 1); }
    get(i) {
      if (this.bmp.has(i)) { const b = this.bmp.get(i); this.bmp.delete(i); this.bmp.set(i, b); return b; }
      if (this.blob[i] && !this.busy.has(i)) { this.busy.add(i); createImageBitmap(this.blob[i]).then(b => { this.bmp.set(i, b); this.busy.delete(i); this.drawn = -1; while (this.bmp.size > 18) { const [k, o] = this.bmp.entries().next().value; this.bmp.delete(k); o.close(); } }).catch(() => this.busy.delete(i)); }
      return null;
    }
    pic(f) { const i = Math.round(f), M = k => this.wrap ? ((k % this.n) + this.n) % this.n : k; for (let d = 0; d < (this.n || 1); d++) for (const q of d ? [i - d, i + d] : [i]) { const k = M(q); if (this.blob[k]) { const b = this.get(k); if (b) return [b, q]; if (d > 6) return null; } } return null; }
    measure() { const r = this.el.getBoundingClientRect(), len = r.height - innerHeight; this.p = len > 0 ? clamp(-r.top / len) : 0; this.near = r.top < innerHeight * 1.2 && r.bottom > -innerHeight * .2; }
    step(dt) {
      this.measure(); if (!this.near) return; const d = this.p - this.cur; this.cur = calm || Math.abs(d) < .0002 ? this.p : this.cur + d * (1 - Math.exp(-dt * 8)); const f = this.idx(), key = Math.round(f);
      for (const o of this.beats) { const w = .028, i = o.a <= 0 ? 1 : ease(clamp((this.cur - o.a) / w)), e = o.z >= 1 ? 1 : ease(clamp((o.z - this.cur) / w)), v = Math.min(i, e), on = v > .5; o.b.style.opacity = v.toFixed(3); o.b.style.transform = `translate3d(0,${((1 - i) * 46 - (1 - e) * 46).toFixed(1)}px,0)`; if (on !== o.on) { o.on = on; o.b.classList.toggle('on', on); o.b.inert = !on; } }
      this.el.style.setProperty('--p', this.cur.toFixed(4)); if (this.onstep) this.onstep(this.cur);
      if (key === this.drawn && !this.always) return; const g = this.pic(f); if (!g) return; this.paint(g[0]); this.drawn = g[1] === key ? key : -1; for (const k of [1, 2, -1, 3]) { const q = key + (d < 0 ? -k : k); this.get(this.wrap ? ((q % this.n) + this.n) % this.n : q); }
    }
    paint(im) { const c = this.cx, W = this.W, H = this.H, s = Math.max(W / im.width, H / im.height); let w = im.width * s, h = im.height * s, x = (W - w) / 2, y = (H - h) / 2; if (this.box) { const b = this.box(this.cur, x, y, w, h); if (b) { [x, y, w, h] = b; c.clearRect(0, 0, W, H); } } c.drawImage(im, x, y, w, h); if (GRAIN) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = this.gr || (this.gr = c.createPattern(GRAIN, 'repeat')); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; } }
  }
  window.Scrubs = all; document.querySelectorAll('.scrub').forEach(e => new Scrub(e));
  let t0 = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; for (const s of all) s.step(dt); door(); };
  addEventListener('resize', () => all.forEach(s => s.size()));

  /* the last window of every page: it opens while you scroll and you are on the next page */
  const D = document.querySelector('.door'); let armed = false, gone = false, low = 0;
  function door() {
    if (!D || gone) return; const r = D.getBoundingClientRect(), len = r.height - innerHeight, p = clamp(-r.top / len); if (r.top > innerHeight) return;
    const e = ease(clamp((p - .04) / .9)), w = innerWidth, h = innerHeight, bw = small ? w * .56 : w * .20, bh = small ? h * .34 : h * .44, cw = bw + (w - bw) * e, ch = bh + (h - bh) * e, cy = h * (small ? .60 : .5) * (1 - e) + h * .5 * e, cxx = (small ? w * .5 : w * .74) * (1 - e) + w * .5 * e;
    D.style.setProperty('--l', (cxx - cw / 2).toFixed(1) + 'px'); D.style.setProperty('--t', (cy - ch / 2).toFixed(1) + 'px'); D.style.setProperty('--r', (w - cxx - cw / 2).toFixed(1) + 'px'); D.style.setProperty('--b', (h - cy - ch / 2).toFixed(1) + 'px'); D.style.setProperty('--e', e.toFixed(4));
    if (p < .9) armed = true; if (armed && p > .985 && performance.now() - low > 0) { gone = true; location.href = D.dataset.next; }
  }
  /* coming back with the browser button must not throw the visitor forward again */
  addEventListener('pageshow', e => { gone = false; armed = false; if (e.persisted || (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward') setTimeout(() => { if (D && D.getBoundingClientRect().top < innerHeight * .2) scrollTo({ top: D.offsetTop - innerHeight * .9, behavior: 'instant' }); }, 60); });
  requestAnimationFrame(loop);
})();
