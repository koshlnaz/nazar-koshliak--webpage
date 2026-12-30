/* the opening: the city is drawn in neon, then a line of light turns it into the real one. About two seconds, once per visit */
(() => {
  const D = document.documentElement, box = document.getElementById('neon'), trip = document.getElementById('trip'); if (!box) return; if (!D.classList.contains('neon')) { box.remove(); return; }
  const im = [...box.querySelectorAll('img')], line = box.querySelector('i'), cl = v => Math.min(1, Math.max(0, v)), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; let quick = 0, t0 = 0, ended = false; trip._neon = true;
  const word = box.querySelector('.nw'), real = document.getElementById('word'), him = document.getElementById('him'), hn = box.querySelector('.nh'); const same = () => { word.style.fontSize = real.style.fontSize; hn.style.clipPath = him.style.clipPath; };
  const end = () => { if (ended) return; ended = true; trip._neon = false; D.classList.remove('neon'); box.remove(); try { sessionStorage.setItem('neon', '1'); } catch (e) { } dispatchEvent(new Event('neonend')); };
  const step = t => {
    if (ended) return; requestAnimationFrame(step); if (!t0) t0 = t; same(); const s = (t - t0) / 1000 + quick, draw = cl(s / .75), y = io(cl((s - 1.05) / 1.05)); box.style.setProperty('--m', (draw * 125).toFixed(1) + '%'); box.style.setProperty('--w', cl((s - .15) / .5).toFixed(3)); box.style.clipPath = `inset(${(y * 100).toFixed(2)}% 0 0 0)`; line.style.top = (y * 100).toFixed(2) + '%'; line.style.opacity = s < 1.0 ? 0 : 1; if (y > .06) { trip._neon = false; } if (y >= 1) end();
  };
  /* a hurry: any touch or scroll goes straight to the city */
  const hurry = () => { quick = Math.max(quick, 1.3); }; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, hurry, { passive: true, once: true }));
  const ready = Promise.all([...im.map(i => i.decode().catch(() => { })), new Promise(r => window.stageOn ? r() : addEventListener('stageon', r, { once: true }))]); Promise.race([ready.then(() => 1), new Promise(r => setTimeout(() => r(0), 5000))]).then(ok => { if (!ok) return end(); if (scrollY > 60) return end(); requestAnimationFrame(step); });
})();
