/* Scroll moves the camera. One picture sequence per .scrub section, words appear at their place on the way. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches, ROOT = document.documentElement.dataset.root || '';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), all = [];
  let seqs = null;
  const seqInfo = () => seqs || (seqs = fetch(ROOT + 'seq/seq.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => ({})));

  /* very fine grain over the sky, so the long soft gradients show no stripes */
  const GRAIN = small ? null : (() => { const g = document.createElement('canvas'); g.width = g.height = 256; const q = g.getContext('2d'); if (!q) return null; const d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.round(Math.abs(v) * 7); } q.putImageData(d, 0, 0); return g; })();

  /* the flight travels as one video file: every eighth picture stands alone, the ones between are tiny. The video chip unpacks them, the page itself stays free.
     From it one chain goes four steps forward, another three steps back, so both directions are equally easy */
  const DEC = typeof VideoDecoder === 'function' && typeof EncodedVideoChunk === 'function', VID = DEC;
  /* a film with a see-through background: the picture stands on top, the map of what is solid below it. The graphics chip puts both together */
  let G = null; const glass = () => {
    if (G) return G; const cv = document.createElement('canvas'), g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!g) return null; const sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); return o; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 k;uniform vec3 s;void main(){vec3 c=texture2D(t,vec2(q.x,min(q.y*k.x,k.x-k.y))).rgb;float a=clamp((texture2D(t,vec2(clamp(q.x*.5,0.,.5-k.w),clamp(k.x+q.y*k.z,k.x+k.y,1.))).g-.02)/.96,0.,1.);gl_FragColor=vec4(clamp(c-s*(1.-a),vec3(0.),vec3(a)),a);}'));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v);
    cv.addEventListener('webglcontextlost', () => { G = null; }); return G = { cv, g, k: g.getUniformLocation(p, 'k'), s: g.getUniformLocation(p, 's') };
  };
  const cut = (v, j, i) => { const o = glass(), [w, h] = j.al, g = o.g, s = j.s[i]; if (o.cv.width !== w || o.cv.height !== h) { o.cv.width = w; o.cv.height = h; } g.viewport(0, 0, w, h); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.uniform4f(o.k, h / j.h, 1 / j.h, (h >> 1) / j.h, 1 / j.w); g.uniform3f(o.s, ...[0, 2, 4].map(q => parseInt(s.substr(q, 2), 16) / 255)); g.drawArrays(g.TRIANGLES, 0, 3); return o.cv; };
  class Clip {
    constructor(url, paint) { this.url = url; this.paint = paint; this.got = 0; this.cur = -1; this.want = -1; this.q = []; this.at = -1; this.bad = 0; this.slow = 0; this.ts = 0; this.pos = 0; this.mem = new Map(); this.fed = new Map(); }
    async head() { const r = await fetch(this.url + '.json'); if (!r.ok) throw 0; const j = await r.json(); if (j.al && !glass()) throw 0; this.cfg = { codec: j.codec, codedWidth: j.w, codedHeight: j.h, optimizeForLatency: true }; if (!(await VideoDecoder.isConfigSupported(this.cfg)).supported) throw 0; this.g = j.g || 1; this.n = j.i.length; this.size = j.f.reduce((m, f) => Math.max(m, f[0] + f[1]), 0); this.first = j.i[0]; this.st = j.i[1] - j.i[0]; this.j = j; j.p = j.p || [0, this.size]; this.gp = j.p.slice(0, -1); this.where = j.f.map(f => { let n = 0; while (n < j.p.length - 2 && f[0] >= j.p[n + 1]) n++; return n; }); return this; }
    /* the file comes in parts: first the pictures that stand alone, then always the part where the visitor is */
    async load() {
      const P = this.j.p, N = P.length - 1, st = this.pt = new Array(N).fill(0), part = async n => {
        st[n] = 1; const r = await fetch(this.url + '.' + n + '.bin', { priority: 'high' }); if (!r.ok) throw 0; let at = P[n]; if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); this.buf.set(b, at); this.gp[n] = at + b.length; this.got += b.length; return; } const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; this.buf.set(value, at); at += value.length; this.gp[n] = at; this.got += value.length; if (n === 0 && half && at - P[0] > (P[1] - P[0]) * .6) { half(); half = null; } }
      }, next = () => { const here = this.pk(Math.max(0, this.pos)); let b = -1, d = 1e9; for (let n = 1; n < N; n++) if (!st[n]) { const e = n >= here ? n - here : (here - n) * 1.6; if (e < d) { d = e; b = n; } } return b; };
      let half; const go = new Promise(r => { half = r; }), run = async () => { for (let n; (n = next()) > 0;) await part(n); }; this.buf = new Uint8Array(this.size); const first = part(0).then(() => { half && half(); }); await Promise.all([first.then(run), go.then(run)]);
    }
    pk(k) { return this.j.p.length < 3 ? 0 : 1 + Math.min(this.j.p.length - 3, Math.floor(Math.floor((k + (this.j.b || 0)) / this.g) / 8)); }
    has(k) { const f = this.j.f[k], n = this.where[k]; return f[0] + f[1] <= this.gp[n]; }
    near(f) { const k = Math.min(this.n - 1, Math.max(0, Math.round((f - this.first) / this.st))); this.pos = k; if (this.has(k)) return k; for (let d = 1; d < this.n; d++) { if (k - d >= 0 && this.has(k - d)) return k - d; if (k + d < this.n && this.has(k + d)) return k + d; } return -1; }
    open() {
      const d = this.dec = new VideoDecoder({ output: v => {
        const t = Math.round(v.timestamp), k = this.dec === d ? this.fed.get(t) : undefined; this.fed.delete(t); if (k === undefined) return v.close(); const i = this.q.findIndex(g => g.t === t); if (i < 0) return this.keep(k, v);
        this.q.splice(0, i + 1); if (!this.q.length) clearTimeout(this.tm); this.put(k, v); v.close(); this.pump();
      }, error: () => { if (this.dec === d) this.drop(); } }); this.at = -1; this.q = []; this.fed.clear(); d.configure(this.cfg);
    }
    put(k, v) { this.cur = k; try { this.paint(this.j.al && !this.raw ? cut(v, this.j, k) : v, this.j.i[k], k); } catch (e) { this.bad = 9; if (this.fail) this.fail(); } }
    /* the pictures passed on the way to the wanted one are the next ones the visitor needs: four of them are kept */
    keep(k, v) { if (this.lean) return v.close(); const o = this.mem.get(k); if (o) o.close(); this.mem.set(k, v); while (this.mem.size > 4) { let b = -1, d = -1; for (const q of this.mem.keys()) { const e = Math.abs(q - this.want); if (e > d) { d = e; b = q; } } this.mem.get(b).close(); this.mem.delete(b); } }
    free() { for (const v of this.mem.values()) v.close(); this.mem.clear(); }
    drop() { clearTimeout(this.tm); this.free(); this.dec = null; this.at = -1; this.q = []; if (++this.bad > 4 && this.fail) this.fail(); }
    show(k) { if (k < 0) return; this.want = k; this.pump(); }
    pump() {                                                                   /* never more than two pictures on the way, always the newest wish */
      let k = this.want; if (k < 0 || this.bad > 4 || this.q.length > 1) return; const g = this.g, had = this.q.length ? this.q[this.q.length - 1].k : this.cur; if (k === had) return; if (had >= 0 && Math.abs(k - had) > g * 1.5) { const q = Math.round(k / g) * g; if (q < this.n && this.has(q) && q !== had) k = q; }   /* a very fast scroll needs no exact picture */
      if (this.mem.has(k)) { this.q = []; clearTimeout(this.tm); return this.put(k, this.mem.get(k)); }
      try {
        if (!this.dec || this.dec.state === 'closed') this.open(); const d = this.dec, s = Math.min(Math.floor((k + (this.j.b || 0)) / g), Math.floor((this.n - 1) / g)) * g, w = k < s ? -1 : 1, e = (this.at - s) * w; let a = this.at >= 0 && e >= 0 && e < (k - s) * w ? this.at + w : s; for (; ; a += w) { const [o, l] = this.j.f[a]; d.decode(new EncodedVideoChunk({ type: a % g ? 'delta' : 'key', timestamp: this.fed.set(this.ts += 33000, a) && this.ts, data: this.buf.subarray(o, o + l) })); if (a === k) break; } this.at = k; const t = this.ts; this.q.push({ t, k });
        const push = () => { if (this.dec === d && this.q.some(x => x.t === t) && d.state === 'configured') { this.at = -1; d.flush().catch(() => { }); } }; clearTimeout(this.tm); if (this.slow > 3) push(); else this.tm = setTimeout(() => { if (this.q.some(x => x.t === t)) { this.slow++; if (this.mem.size) { this.lean = true; this.free(); } } push(); }, 90);
      } catch (e) { this.drop(); }
    }
    sleep() { clearTimeout(this.tm); this.cur = this.want = this.at = -1; this.q = []; this.free(); if (this.dec) { try { this.dec.close(); } catch (e) { } this.dec = null; } }
  }
  window.Clip = DEC ? Clip : null;

  /* a picture of the film goes straight from the video chip to the screen through its own layer. In Safari this is far cheaper than an ordinary canvas */
  const FV = 'attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}', NO = 'uniform sampler2D n;uniform float m;vec3 gr(vec3 c){if(m<=0.)return c;float v=texture2D(n,gl_FragCoord.xy/256.).r*2.-1.;return mix(c,vec3(step(0.,v)),abs(v)*m);}';
  class Layer {
    constructor(s) {
      const cv = this.cv = document.createElement('canvas'); cv.className = s.cv.className; cv.setAttribute('aria-hidden', 'true'); cv.style.display = 'none'; const al = this.al = !!s.clip.j.al, g = this.g = cv.getContext('webgl', { alpha: al, premultipliedAlpha: true, antialias: false, depth: false }); if (!g) throw 0;
      const sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, FV)); g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 k;uniform vec3 s;' + NO + (al ? 'void main(){vec3 c=texture2D(t,vec2(q.x,min(q.y*k.x,k.x-k.y))).rgb;float a=clamp((texture2D(t,vec2(clamp(q.x*.5,0.,.5-k.w),clamp(k.x+q.y*k.z,k.x+k.y,1.))).g-.02)/.96,0.,1.);gl_FragColor=vec4(gr(clamp(c-s*(1.-a),vec3(0.),vec3(a))/max(a,.001))*a,a);}' : 'void main(){gl_FragColor=vec4(gr(texture2D(t,q).rgb),1.);}')));
      g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw 0; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const tex = (w, f) => { g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, f], [g.TEXTURE_MAG_FILTER, f], [g.TEXTURE_WRAP_S, w], [g.TEXTURE_WRAP_T, w]]) g.texParameteri(g.TEXTURE_2D, a, v); }, u = n => g.getUniformLocation(p, n); this.k = u('k'); this.s = u('s'); this.m = u('m'); g.uniform1i(u('n'), 1);
      if (GRAIN) { g.activeTexture(g.TEXTURE1); tex(g.REPEAT, g.NEAREST); const d = new Uint8Array(65536); for (let i = 0; i < 65536; i++) d[i] = Math.round((Math.random() + Math.random()) * 127.5); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, 256, 256, 0, g.LUMINANCE, g.UNSIGNED_BYTE, d); } g.activeTexture(g.TEXTURE0); tex(g.CLAMP_TO_EDGE, g.LINEAR);
      cv.addEventListener('webglcontextlost', () => { this.dead = true; cv.remove(); }); s.cv.after(cv);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array(3)); g.viewport(0, 0, 1, 1); g.drawArrays(g.TRIANGLES, 0, 3);   /* the chip gets everything ready now, not in the middle of the flight */
    }
    draw(v, S, x, y, w, h, k) {
      const { g, cv } = this, j = S.clip && S.clip.j; if (cv.width !== S.W || cv.height !== S.H) { cv.width = S.W; cv.height = S.H; } if (this.al) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } g.viewport(Math.round(x), Math.round(S.H - y - h), Math.round(w), Math.round(h)); g.uniform1f(this.m, GRAIN && !light ? 7 / 255 : 0);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); if (this.al) { const H = j.al[1], c = j.s[k]; g.uniform4f(this.k, H / j.h, 1 / j.h, (H >> 1) / j.h, 1 / j.w); g.uniform3f(this.s, ...[0, 2, 4].map(q => parseInt(c.substr(q, 2), 16) / 255)); } g.drawArrays(g.TRIANGLES, 0, 3); if (!this.on) { this.on = true; cv.style.display = ''; }
    }
    hide() { if (this.on) { this.on = false; this.cv.style.display = 'none'; } }
  }

  class Scrub {
    constructor(el) {
      this.el = el; this.key = el.dataset.seq; this.cv = el.querySelector('.fc') || el.querySelector('canvas'); this.cx = this.cv.getContext('2d'); this.p = 0; this.cur = 0; this.drawn = -1; this.st = 1; this.cut = 0;
      this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.beats = [...el.querySelectorAll('.beat')].map(b => ({ b, a: +b.dataset.a, z: +b.dataset.b, on: null }));
      this.pin = el.querySelector('.pin'); this.rail = el.querySelector('.rail'); this.ent = 'enter' in el.dataset; this.lead = +(el.dataset.lead || 0); this.a = +(el.dataset.from || 0); this.z = +(el.dataset.to || 1); all.push(this); this.size();
      if (el.getBoundingClientRect().top < innerHeight * 1.5) this.load(); else new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); this.load(); } }, { rootMargin: '250% 0px' }).observe(el);
    }
    size() { const r = this.cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, VID && small ? 1000 / innerWidth : 1.5) * [1, .72, .5][light]; this.W = Math.max(1, Math.round((r.width || innerWidth) * q)); this.H = Math.max(1, Math.round((r.height || innerHeight) * q)); this.cv.width = this.W; this.cv.height = this.H; this.drawn = -1; }
    async load() {
      if (this.on_) return; this.on_ = true; const j = (await seqInfo())[this.key]; if (!j) return; this.n = j.n; const way = small ? 'm' : 'd'; this.wl = j.wall && j.wall[way]; let v = small && j.m ? j.m : j.d, only = null;
      if (VID && j.c && j.c[way] && !this.noclip) {
        const old = () => { if (this.noclip) return; this.noclip = true; this.clip = null; this.inClip = false; this.drawn = -1; this.st = 1; this.blob = []; this.on_ = false; this.load(); }, c = new Clip(ROOT + 'seq/' + j.c[way], (im, i, k) => { if (this.inClip) { this.paint(im, k); this.drawn = i; } }); c.raw = true; c.fail = old;
        try { await c.head(); } catch (e) { return old(); } this.clip = c; setTimeout(() => { if (this.clip === c && this.lay === undefined) try { this.lay = new Layer(this); } catch (e) { this.lay = 0; } }, this.near ? 60 : 0); only = c.first; c.load().then(() => { if (this.key === 'fly') { window.flown = true; dispatchEvent(new Event('flown')); } }).catch(old); if (!only || !j.h) return; v = j.h[way]; this.st = v.st; this.cut = only - v.st / 2;
      }
      this.dir = ROOT + 'seq/' + v.dir + '/'; const have = small && this.key === 'turn' ? v.f.filter((x, i) => i % 3 === 0) : v.f, st = this.st, first = this.idx();
      const order = [], seen = new Set(), add = i => { if (!seen.has(i)) { seen.add(i); order.push(i); } }, nearest = i => have.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a, have[0]);
      add(nearest(first)); for (const g of [24, 12, 6, 3, 1]) for (let i = 0; i < have.length; i += g) add(have[i]);
      const one = async i => { try { const r = await fetch(this.dir + String(Math.round(i / st)).padStart(3, '0') + '.webp?v=' + (j.v || 0)); if (r.ok) { this.blob[i] = await r.blob(); this.drawn = -1; } } catch (e) { } };
      await one(order.shift()); await Promise.all((small ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5]).map(async () => { while (order.length) await one(order.shift()); }));
    }
    idx() { return (this.a + (this.z - this.a) * (this.warp ? this.warp(this.cur) : this.cur)) * ((this.n || 2) - 1); }
    get(i) {
      if (this.bmp.has(i)) { const b = this.bmp.get(i); this.bmp.delete(i); this.bmp.set(i, b); return b; }
      if (this.blob[i] && !this.busy.has(i)) { this.busy.add(i); createImageBitmap(this.blob[i]).then(b => { this.bmp.set(i, b); this.busy.delete(i); this.drawn = -1; while (this.bmp.size > (small ? 7 : 18)) { const [k, o] = this.bmp.entries().next().value; this.bmp.delete(k); o.close(); } }).catch(() => this.busy.delete(i)); }
      return null;
    }
    pic(f) { const t = this.st, i = Math.round(f / t) * t, M = k => this.wrap ? ((k % this.n) + this.n) % this.n : k; for (let d = 0; d < (this.n || 1); d += t) for (const q of d ? [i - d, i + d] : [i]) { const k = M(q); if (this.blob[k]) { const b = this.get(k); if (b) return [b, q]; if (d > 6) return null; } } return null; }
    measure() { const r = this.el.getBoundingClientRect(), H = innerHeight, lead = this.lead * H, len = r.height - H - lead; this.p = len > 0 ? clamp((-r.top - lead) / len) : 0; this.near = r.top < H * 1.2 && r.bottom > -H * .2; this.hide = this.lead ? false : r.top > H * .16; this.bye = r.bottom < H * .86; if (this.ent) open(this.pin, r.top); }
    snap() { this.measure(); this.cur = this.p; this.drawn = -1; if (this.near) this.step(0); }
    step(dt) {
      this.measure(); if (!this.near) { this.cur = this.p; if (this.clip && this.clip.dec) { this.clip.sleep(); this.drawn = -1; } if (this.bmp.size && !this.keep) { for (const b of this.bmp.values()) b.close(); this.bmp.clear(); this.drawn = -1; } return; } const d = this.p - this.cur; this.cur = calm || Math.abs(d) < .0002 ? this.p : this.cur + d * (1 - Math.exp(-dt * 9)); const f = this.idx(), key = Math.round(f / this.st) * this.st;
      for (const o of this.beats) { const st = this.bye ? 2 : this.cur < o.a && o.a > 0 || o.a <= 0 && this.hide ? 0 : this.cur > o.z && o.z < 1 ? 2 : 1; if (st !== o.on) { o.on = st; o.b.classList.toggle('on', st === 1); o.b.classList.toggle('past', st === 2); o.b.inert = st !== 1; } }
      if (this.rail) this.rail.style.setProperty('--p', this.cur.toFixed(4)); if (this.onstep) this.onstep(this.cur);
      if (this.hold) return; const C = this.clip; this.inClip = !!(C && f >= this.cut); if (this.inClip) { const k = C.near(this.wrap ? ((f % this.n) + this.n) % this.n : f); if (k >= 0) { if (C.j.i[k] !== this.drawn) { if (C.cur === k) C.cur = -1; C.show(k); } return; } }
      if (key === this.drawn && !this.always) { if (this.live && this.live(this.cur) && this.cur !== this.pc) { const b = this.bmp.get(key); if (b) { this.pc = this.cur; this.paint(b); } } return; } const g = this.pic(f); if (!g) return; this.paint(g[0]); this.drawn = g[1] === key ? key : -1; for (const k of small ? [1] : [1, 2, -1, 3]) { const q = key + (d < 0 ? -k : k) * this.st; this.get(this.wrap ? ((q % this.n) + this.n) % this.n : q); }
    }
    paint(im, n = 0) {
      const c = this.cx, W = this.W, H = this.H, film = !!im.displayWidth && !!this.clip, al = film && this.clip.j.al, iw = al ? al[0] : im.displayWidth || im.width, ih = al ? al[1] : im.displayHeight || im.height, s = Math.max(W / iw, H / ih); let w = iw * s, h = ih * s, x = (W - w) / 2, y = (H - h) / 2; this.fit = [x, y, w, h, iw / ih]; if (this.box) { const b = this.box(this.cur, x, y, w, h); if (b) { [x, y, w, h] = b; c.clearRect(0, 0, W, H); } }
      if (film && this.lay !== 0) { try { const L = this.lay && !this.lay.dead ? this.lay : this.lay = new Layer(this); return L.draw(im, this, x, y, w, h, n); } catch (e) { if (this.lay) this.lay.hide(); this.lay = 0; } } if (this.lay) this.lay.hide(); if (al) im = cut(im, this.clip.j, n);
      c.drawImage(im, x, y, w, h); if (GRAIN && !light) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = this.gr || (this.gr = c.createPattern(GRAIN, 'repeat')); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; } }
  }
  /* a slow device: when the page cannot keep up while a flight is moving, the canvas gets smaller and the grain goes. A phone that saves battery (30 per second even at rest) is not slow */
  let light = 0, rest = 16, busy = [], still = 0; const watch = (dt, move) => { if (document.hidden || dt > .4) return; if (!move) { if (++still > 20) rest += (dt * 1000 - rest) * .05; return; } still = 0; busy.push(dt * 1000); if (busy.length < 70) return; const m = busy.reduce((a, b) => a + b) / busy.length; busy = []; if (m > 23 && m > rest * 1.45 && light < 2) { light++; all.forEach(s => s.size()); } };
  window.Scrubs = all; document.querySelectorAll('.scrub').forEach(e => new Scrub(e));
  let t0 = 0, y0 = 0; const loop = t => { requestAnimationFrame(loop); if (t0) { const y = scrollY; watch((t - t0) / 1000, y !== y0 && all.some(s => s.near)); y0 = y; } const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; for (const s of all) s.step(dt); doors(); };
  addEventListener('resize', () => all.forEach(s => s.size())); document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const s of all) { s.drawn = -1; if (s.clip) s.clip.cur = -1; } });

  /* a new chapter comes up as a window and is the whole screen when it arrives. Backwards it closes again */
  function open(pin, t) {
    const H = innerHeight, W = innerWidth; if (t <= 0 || t >= H || calm) { if (pin._o) { pin._o = 0; pin.style.clipPath = ''; } return; }
    const e = ease(clamp(1 - t / (H * .92))), k = 1 - e; pin._o = 1; pin.style.clipPath = `inset(${(H * .07 * k).toFixed(1)}px ${(W * (small ? .10 : .17) * k).toFixed(1)}px 0 round ${(44 * k).toFixed(1)}px)`;
  }
  const plain = [...document.querySelectorAll('.enter>*')]; const doors = () => { for (const e of plain) open(e, e.parentNode.getBoundingClientRect().top); };
  /* the first picture of every chapter is ready before anybody jumps there */
  addEventListener('load', () => setTimeout(async () => { const j = await seqInfo(); for (const s of all) if (!s.on_ && j[s.key] && !(VID && j[s.key].c && j[s.key].c[small ? 'm' : 'd'])) { const v = small && j[s.key].m ? j[s.key].m : j[s.key].d; fetch(ROOT + 'seq/' + v.dir + '/' + String(v.f[Math.round(s.a * (v.f.length - 1))]).padStart(3, '0') + '.webp?v=' + (j[s.key].v || 0)).catch(() => { }); } }, 2500));
  requestAnimationFrame(loop);
})();
