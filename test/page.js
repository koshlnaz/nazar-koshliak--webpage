/* words and films. The older translations come from /assets/translations.js (const I18N) */
const SUP=['en','ru','ua','de','cz'],WA=t=>'https://wa.me/971525337580?text='+encodeURIComponent(t),qs=q=>document.querySelector(q),qa=q=>[...document.querySelectorAll(q)];
let LG='en';const getLang=()=>{let s=null;try{s=localStorage.getItem('nk_lang');}catch(e){}if(SUP.includes(s))return s;const n=(navigator.language||'en').slice(0,2).toLowerCase();return n==='uk'?'ua':n==='cs'?'cz':SUP.includes(n)?n:'en';};
const t=k=>(NEW[LG]&&NEW[LG][k])??NEW.en[k]??k,old=k=>(typeof I18N!=='undefined'&&(I18N[LG][k]??I18N.en[k]))||'';
window.tr=t;const nf=n=>new Intl.NumberFormat('en-US').format(Math.round(n));
qs('.reel').innerHTML=[['inside','f.1'],['motf','f.2'],['ain','f.3'],['fire','f.4'],['jbr','f.5'],['build','f.6']].map(([v,k])=>`<figure><video muted loop playsinline preload="none" poster="film/${v}.jpg" src="film/${v}.mp4"></video><figcaption data-t="${k}"></figcaption></figure>`).join('');
function words(l){LG=l;document.documentElement.lang=l==='ua'?'uk':l==='cz'?'cs':l;qa('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));qa('[data-ph]').forEach(e=>e.placeholder=t(e.dataset.ph));
 if(typeof I18N!=='undefined'){qa('[data-i18n]').forEach(e=>{const v=old(e.dataset.i18n);if(v)e.textContent=v.replace(/<[^>]+>/g,'').replace(/(\d[^\s—]*) — (?=\d)/g,'$1–').replace(/ — /g,', ');});qa('[data-i18n-placeholder]').forEach(e=>e.placeholder=old(e.dataset.i18nPlaceholder));}
 qa('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===l));qs('.lang-now').textContent=l.toUpperCase();window.dispatchEvent(new Event('words'));}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b){try{localStorage.setItem('nk_lang',b.dataset.lang);}catch(x){}qs('#ll').hidden=true;qs('#lb').setAttribute('aria-expanded','false');setTimeout(()=>words(b.dataset.lang));}
 else if(e.target.closest('#lb')){const o=qs('#ll').hidden;qs('#ll').hidden=!o;qs('#lb').setAttribute('aria-expanded',o);}else if(!e.target.closest('#ll')){qs('#ll').hidden=true;qs('#lb').setAttribute('aria-expanded','false');}
 if(e.target.closest('#mb')){const o=qs('#menu').hidden;qs('#menu').hidden=!o;qs('#mb').setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':'';}else if(e.target.closest('#menu a')){qs('#menu').hidden=true;qs('#mb').setAttribute('aria-expanded','false');document.body.style.overflow='';}});
qa('.wa').forEach(a=>a.href=WA("Hi Nazar, I came from your website. I'd like to talk about a property in Dubai."));
/* films play only while they are on the screen */
{const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,o=new IntersectionObserver(l=>l.forEach(e=>{const v=e.target;if(e.isIntersecting&&!calm)v.play().catch(()=>{});else v.pause();}),{threshold:.35});qa('.reel video').forEach(v=>{o.observe(v);v.onclick=()=>v.paused?v.play():v.pause();});
const r=qs('.reel');r.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();r.scrollBy({left:d*r.querySelector('figure').offsetWidth,behavior:'smooth'});}});}
{const h=qs('#top'),f=()=>h.classList.toggle('solid',scrollY>24);addEventListener('scroll',f,{passive:true});f();}
words(getLang());
