/* the answers go to WhatsApp, already written. Nothing is stored here */
(() => {
  document.documentElement.style.setProperty('--hi', '#fff'); const f = document.getElementById('ask'), d = document.querySelector('.done'); if (!f) return;
  const text = () => { const L = ['Hi Nazar, I came from your website.', ''], a = (k, v) => v && L.push(k + ': ' + v), e = f.elements; a('Name', e.name.value.trim()); a('Contact', e.reach.value.trim()); a('Looking for', [...f.querySelectorAll('[name=want]:checked')].map(i => i.value).join(', ')); a('Budget', e.budget.value); a('Notes', e.note.value.trim()); a('Language', document.documentElement.lang.toUpperCase()); return L.join('\n'); };
  f.addEventListener('submit', e => { e.preventDefault(); const t = text(), u = 'https://wa.me/971525337580?text=' + encodeURIComponent(t); document.getElementById('again').href = u; document.getElementById('mail').href = 'mailto:nazar@nazar-koshliak.com?subject=' + encodeURIComponent('From the website') + '&body=' + encodeURIComponent(t); f.hidden = true; d.hidden = false; d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' }); const w = open(u, '_blank'); if (w) w.opener = null; });
  document.getElementById('edit').onclick = () => { d.hidden = true; f.hidden = false; f.elements.name.focus(); };
})();
