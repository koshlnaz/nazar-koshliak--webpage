/* pictures of a small film, in both directions: for turning the model by hand */
(() => {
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
})();
