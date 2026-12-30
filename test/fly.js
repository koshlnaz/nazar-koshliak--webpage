/* Scroll moves the camera. One picture sequence per .scrub section, words appear at their place on the way. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches, ROOT = document.documentElement.dataset.root || '';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), all = [];
  let seqs = null;
  const seqInfo = () => seqs || (seqs = fetch(ROOT + 'seq/seq.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => ({})));

  /* very fine grain over the sky, so the long soft gradients show no stripes */
  const GRAIN = small ? null : (() => { const g = document.createElement('canvas'); g.width = g.height = 256; const q = g.getContext('2d'); if (!q) return null; const d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.round(Math.abs(v) * 7); } q.putImageData(d, 0, 0); return g; })();

  /* phones: the pictures travel as one video file in which every picture stands alone. The video chip unpacks them, the page itself stays free */
  const DEC = typeof VideoDecoder === 'function' && typeof EncodedVideoChunk === 'function', VID = small && DEC;
  class Clip {
    constructor(url, paint) { this.url = url; this.paint = paint; this.got = 0; this.cur = -1; this.next = -1; this.busy = 0; this.bad = 0; }
    async load() {
      const r = await fetch(this.url + '.bin'); if (!r.ok) throw 0; this.buf = new Uint8Array(this.size); if (!r.body) { this.buf.set(new Uint8Array(await r.arrayBuffer())); this.got = this.size; return; } const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; this.buf.set(value, this.got); this.got += value.length; if (this.wake) this.wake(); }
    }
    async head() { const r = await fetch(this.url + '.json'); if (!r.ok) throw 0; const j = await r.json(); this.cfg = { codec: j.codec, codedWidth: j.w, codedHeight: j.h, optimizeForLatency: true }; if (!(await VideoDecoder.isConfigSupported(this.cfg)).supported) throw 0; this.size = j.f.reduce((m, f) => Math.max(m, f[0] + f[1]), 0); this.first = Math.min(...j.i); this.j = j; return this; }
    near(f) { let b = -1, d = 1e9; const { i, f: L } = this.j; for (let k = 0; k < i.length; k++) if (L[k][0] + L[k][1] <= this.got) { const e = Math.abs(i[k] - f); if (e < d) { d = e; b = k; } } return b; }
    open() { this.dec = new VideoDecoder({ output: v => { clearTimeout(this.tm); const k = this.busy - 1; this.busy = 0; if (k >= 0) { this.cur = k; this.paint(v, this.j.i[k]); } v.close(); if (this.next >= 0) { const n = this.next; this.next = -1; this.show(n); } }, error: () => { this.dec = null; this.busy = 0; this.bad++; } }); this.dec.configure(this.cfg); }
    show(k) { if (k < 0) return; if (this.bad > 4) { if (this.fail) this.fail(); return; } if (this.busy) { this.next = k; return; } try { if (!this.dec || this.dec.state === 'closed') this.open(); this.busy = k + 1; const [o, l] = this.j.f[k]; this.dec.decode(new EncodedVideoChunk({ type: 'key', timestamp: k * 1000, data: this.buf.subarray(o, o + l) })); const d = this.dec; this.tm = setTimeout(() => { if (d.state === 'configured') d.flush().catch(() => { }); }, 30); } catch (e) { this.dec = null; this.busy = 0; this.bad++; } }
    sleep() { this.cur = -1; this.next = -1; if (this.dec && !this.busy) { try { this.dec.close(); } catch (e) { } this.dec = null; } }
  }
  window.Clip = DEC ? Clip : null;

  class Scrub {
    constructor(el) {
      this.el = el; this.key = el.dataset.seq; this.cv = el.querySelector('.fc') || el.querySelector('canvas'); this.cx = this.cv.getContext('2d'); this.p = 0; this.cur = 0; this.drawn = -1;
      this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.beats = [...el.querySelectorAll('.beat')].map(b => ({ b, a: +b.dataset.a, z: +b.dataset.b, on: null }));
      this.pin = el.querySelector('.pin'); this.rail = el.querySelector('.rail'); this.ent = 'enter' in el.dataset; this.lead = +(el.dataset.lead || 0); this.a = +(el.dataset.from || 0); this.z = +(el.dataset.to || 1); all.push(this); this.size();
      if (el.getBoundingClientRect().top < innerHeight * 1.5) this.load(); else new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); this.load(); } }, { rootMargin: small ? '90% 0px' : '160% 0px' }).observe(el);
    }
    size() { const r = this.cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, VID ? 1000 / innerWidth : 1.5); this.W = Math.max(1, Math.round((r.width || innerWidth) * q)); this.H = Math.max(1, Math.round((r.height || innerHeight) * q)); this.cv.width = this.W; this.cv.height = this.H; this.drawn = -1; }
    async load() {
      if (this.on_) return; this.on_ = true; const j = (await seqInfo())[this.key]; if (!j) return; this.n = j.n; let v = small && j.m ? j.m : j.d, only = null;
      if (VID && j.c && !this.noclip) {
        const old = () => { if (this.noclip) return; this.noclip = true; this.clip = null; this.inClip = false; this.drawn = -1; this.on_ = false; this.load(); }, c = new Clip(ROOT + 'seq/' + j.c, (im, i) => { if (this.inClip) { this.paint(im); this.drawn = i; } }); c.wake = () => { this.drawn = -1; c.wake = null; }; c.fail = old;
        try { await c.head(); } catch (e) { return old(); } this.clip = c; only = c.first; const rest = c.load().then(() => { this.drawn = -1; }).catch(old); if (!only) return;
      }
      this.dir = ROOT + 'seq/' + v.dir + '/'; const have = small && this.key === 'turn' ? v.f.filter((x, i) => i % 3 === 0) : only ? v.f.filter(i => i < only) : v.f, first = Math.round(this.idx());
      const order = [], seen = new Set(), add = i => { if (!seen.has(i)) { seen.add(i); order.push(i); } }, nearest = i => have.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a, have[0]);
      add(nearest(first)); for (const g of [24, 12, 6, 3, 1]) for (let i = 0; i < have.length; i += g) add(have[i]);
      const one = async i => { try { const r = await fetch(this.dir + String(i).padStart(3, '0') + '.webp?v=' + (j.v || 0)); if (r.ok) { this.blob[i] = await r.blob(); this.drawn = -1; } } catch (e) { } };
      await one(order.shift()); await Promise.all((small ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5]).map(async () => { while (order.length) await one(order.shift()); }));
    }
    idx() { return (this.a + (this.z - this.a) * (this.warp ? this.warp(this.cur) : this.cur)) * ((this.n || 2) - 1); }
    get(i) {
      if (this.bmp.has(i)) { const b = this.bmp.get(i); this.bmp.delete(i); this.bmp.set(i, b); return b; }
      if (this.blob[i] && !this.busy.has(i)) { this.busy.add(i); createImageBitmap(this.blob[i]).then(b => { this.bmp.set(i, b); this.busy.delete(i); this.drawn = -1; while (this.bmp.size > (small ? 7 : 18)) { const [k, o] = this.bmp.entries().next().value; this.bmp.delete(k); o.close(); } }).catch(() => this.busy.delete(i)); }
      return null;
    }
    pic(f) { const i = Math.round(f), M = k => this.wrap ? ((k % this.n) + this.n) % this.n : k; for (let d = 0; d < (this.n || 1); d++) for (const q of d ? [i - d, i + d] : [i]) { const k = M(q); if (this.blob[k]) { const b = this.get(k); if (b) return [b, q]; if (d > 6) return null; } } return null; }
    measure() { const r = this.el.getBoundingClientRect(), H = innerHeight, lead = this.lead * H, len = r.height - H - lead; this.p = len > 0 ? clamp((-r.top - lead) / len) : 0; this.near = r.top < H * 1.2 && r.bottom > -H * .2; this.hide = this.lead ? false : r.top > H * .16; this.bye = r.bottom < H * .86; if (this.ent) open(this.pin, r.top); }
    snap() { this.measure(); this.cur = this.p; this.drawn = -1; if (this.near) this.step(0); }
    step(dt) {
      this.measure(); if (!this.near) { this.cur = this.p; if (this.clip && this.clip.dec) { this.clip.sleep(); this.drawn = -1; } if (this.bmp.size && !this.keep) { for (const b of this.bmp.values()) b.close(); this.bmp.clear(); this.drawn = -1; } return; } const d = this.p - this.cur; this.cur = calm || Math.abs(d) < .0002 ? this.p : this.cur + d * (1 - Math.exp(-dt * 9)); const f = this.idx(), key = Math.round(f);
      for (const o of this.beats) { const st = this.bye ? 2 : this.cur < o.a && o.a > 0 || o.a <= 0 && this.hide ? 0 : this.cur > o.z && o.z < 1 ? 2 : 1; if (st !== o.on) { o.on = st; o.b.classList.toggle('on', st === 1); o.b.classList.toggle('past', st === 2); o.b.inert = st !== 1; } }
      if (this.rail) this.rail.style.setProperty('--p', this.cur.toFixed(4)); if (this.onstep) this.onstep(this.cur);
      if (this.hold) return; const C = this.clip; this.inClip = !!(C && f >= C.first - 1); if (this.inClip) { const k = C.near(f); if (k >= 0) { if (C.j.i[k] !== this.drawn) { C.cur = -1; C.show(k); } return; } if (!this.n) return; }
      if (key === this.drawn && !this.always) return; const g = this.pic(f); if (!g) return; this.paint(g[0]); this.drawn = g[1] === key ? key : -1; for (const k of small ? [1] : [1, 2, -1, 3]) { const q = key + (d < 0 ? -k : k); this.get(this.wrap ? ((q % this.n) + this.n) % this.n : q); }
    }
    paint(im) { const c = this.cx, W = this.W, H = this.H, iw = im.displayWidth || im.width, ih = im.displayHeight || im.height, s = Math.max(W / iw, H / ih); let w = iw * s, h = ih * s, x = (W - w) / 2, y = (H - h) / 2; this.fit = [x, y, w, h, iw / ih]; if (this.box) { const b = this.box(this.cur, x, y, w, h); if (b) { [x, y, w, h] = b; c.clearRect(0, 0, W, H); } } c.drawImage(im, x, y, w, h); if (GRAIN) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = this.gr || (this.gr = c.createPattern(GRAIN, 'repeat')); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; } }
  }
  window.Scrubs = all; document.querySelectorAll('.scrub').forEach(e => new Scrub(e));
  let t0 = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; for (const s of all) s.step(dt); doors(); };
  addEventListener('resize', () => all.forEach(s => s.size()));

  /* a new chapter comes up as a window and is the whole screen when it arrives. Backwards it closes again */
  function open(pin, t) {
    const H = innerHeight, W = innerWidth; if (t <= 0 || t >= H || calm) { if (pin._o) { pin._o = 0; pin.style.clipPath = ''; } return; }
    const e = ease(clamp(1 - t / (H * .92))), k = 1 - e; pin._o = 1; pin.style.clipPath = `inset(${(H * .07 * k).toFixed(1)}px ${(W * (small ? .10 : .17) * k).toFixed(1)}px 0 round ${(44 * k).toFixed(1)}px)`;
  }
  const plain = [...document.querySelectorAll('.enter>*')]; const doors = () => { for (const e of plain) open(e, e.parentNode.getBoundingClientRect().top); };
  /* the first picture of every chapter is ready before anybody jumps there */
  addEventListener('load', () => setTimeout(async () => { const j = await seqInfo(); for (const s of all) if (!s.on_ && j[s.key] && !(VID && j[s.key].c)) { const v = small && j[s.key].m ? j[s.key].m : j[s.key].d; fetch(ROOT + 'seq/' + v.dir + '/' + String(v.f[Math.round(s.a * (v.f.length - 1))]).padStart(3, '0') + '.webp?v=' + (j[s.key].v || 0)).catch(() => { }); } }, 2500));
  requestAnimationFrame(loop);
})();
