/* the model on the first screen: pre-rendered frames of one full day, names, places */
const $=q=>document.querySelector(q),wa=t=>'https://wa.me/971525337580?text='+encodeURIComponent(t);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)').matches,ROOT=document.documentElement.dataset.root||'',DIR=ROOT+(small?'fs/':'f/'),cv=$('#cv'),cx=cv.getContext('2d');if(small){cv.width=1080;cv.height=675;}
/* ---- colours of the page by the hour: sky, text, big word */
const C=[[0,'#12143f','#ffffff','#ffc928'],[4.8,'#1b1a52','#ffffff','#ffc928'],[5.9,'#7a5695','#ffffff','#ffd9b0'],[6.9,'#f2ab8c','#2a1740','#fff1df'],[8.5,'#a3cfea','#12233f','#ffffff'],[12,'#97cbe9','#12233f','#ffffff'],[15.4,'#9ccbe2','#12233f','#ffffff'],[16.3,'#f3d08f','#2b1c3c','#ffffff'],[17,'#f5b476','#2a1740','#fff3d6'],[17.9,'#e8735a','#2a1033','#ffe2a8'],[18.7,'#5c3d86','#ffffff','#ffb45e'],[20,'#1c1e58','#ffffff','#ffc928'],[24,'#12143f','#ffffff','#ffc928']];
const hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)),mix=(a,b,t)=>{a=hex(a);b=hex(b);return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join()})`;};
const LINES=[[0,'t0'],[5.3,'t1'],[7.6,'t2'],[11,'t3'],[14.5,'t4'],[16.8,'t5'],[18.2,'t6'],[23,'t0']];
/* ---- the models: hx = half width in metres, places in metres on the model */
const AREAS={
downtown:{t:'Downtown',w:'NAZAR',hx:1100,vs:1,p:[
 {n:'Burj Khalifa',x:0,y:-350,z:840,h:9,v:'burj',c:'#1d4680',t:'pl.burj'},
 {n:'Dubai Mall',x:-400,y:-90,z:60,h:17,v:'mall',c:'#4a3f35',t:'pl.mall'},
 {n:'Dubai Canal',x:950,y:800,z:10,h:16,v:'canal',c:'#1f4450',w:1,t:'pl.canal'}]},
marina:{t:'Marina',w:'NAZAR',hx:1750,vs:1,p:[
 {n:'Dubai Marina',x:200,y:270,z:10,h:17,t:'pl.marina',c:'#174a5c'},
 {n:'Address Beach Resort',x:1380,y:-59,z:305,h:16,v:'jbr',c:'#2b5f93',t:'pl.jbr'},
 {n:'Ain Dubai',x:976,y:-950,z:262,h:14,v:'ain',c:'#2a5f96',t:'pl.ain'}]},
abudhabi:{t:'Abu Dhabi',w:'ABU DHABI',hx:17000,vs:1.9,p:[]}};
let N=120;
const dz=$('#dive'),dx=dz.getContext('2d'),stage=$('#stage'),city=$('#city'),root=stage.style,out=$('#time'),line=$('#line'),day=$('#day'),him=$('#him');
/* the camera of the renders, so that names sit on the right roofs */
let A=AREAS.downtown,FR={};
const proj=(x,y,z,h)=>{const g=FR[cur_]||{},K=14.5/(g.hx||A.hx),X=(x+(g.dx||0))*K,Y=(y+(g.dy||0))*K,Z=z*K*A.vs,t=(48-h*15)*Math.PI/180,e=25*Math.PI/180,r=153,c=[r*Math.cos(e)*Math.cos(t),r*Math.cos(e)*Math.sin(t),r*Math.sin(e)];let f=[-c[0],-c[1],1.2-c[2]];const l=Math.hypot(...f);f=f.map(v=>v/l);const R=[f[1],-f[0]],rl=Math.hypot(...R);R[0]/=rl;R[1]/=rl;const U=[R[1]*f[2],-R[0]*f[2],R[0]*f[1]-R[1]*f[0]],d=[X-c[0],Y-c[1],Z-c[2]],D=d[0]*f[0]+d[1]*f[1]+d[2]*f[2],k=.5/Math.tan(8.5*Math.PI/180);return[.5+(d[0]*R[0]+d[1]*R[1])/D*k,.5-(d[0]*U[0]+d[1]*U[1]+d[2]*U[2])/D*k*1.6,D];};
const pins=$('#pins');let PB=[];const setPins=()=>{pins.innerHTML=A.p.map(p=>`<button type="button"><span>${p.n}</span><i></i></button>`).join('');PB=[...pins.children];PB.forEach((b,i)=>b.onclick=()=>land(i));};
/* ---- frames: coarse first, then all of them; only a few stay unpacked in memory */
const store={},name=(k,i)=>`${DIR}${k}/${String(i).padStart(3,'0')}.webp`;let blob=[],bmp=new Map(),busy=new Set(),cur_='downtown';
let hour=17,vel=0,dragging=null,zoom=0,zx=.5,zy=.5,dirty=true,lock=false;
let Q=N/24,turned=false;const turnOn=()=>{if(!turned){turned=true;dispatchEvent(new Event('turned'));}};
function open_(k){cur_=k;A=AREAS[k];N=(FR[k]&&FR[k].n)||120;Q=N/24;if(!store[k]){const st=store[k]={blob:new Array(N),order:[]},s0=Math.round(hour*Q)%N;st.order.push(s0);for(const g of[N/10,N/20,N/40,1])for(let j=0;j<N;j+=g){const i=(s0+j)%N;if(!st.order.includes(i))st.order.push(i);}
  const have=FR[k]&&FR[k].f;if(have){st.order=st.order.filter(i=>have.includes(i));if(!st.order.length)st.order=[...have];}
  const one=async i=>{if(st.blob[i])return;try{const r=await fetch(name(k,i));if(r.ok){st.blob[i]=await r.blob();if(cur_===k)dirty=true;}}catch(e){}};
  st.first=one(st.order.shift());st.first.then(()=>Promise.all([0,1,2,3].map(async()=>{while(st.order.length){if(small&&!turned&&st.blob.filter(Boolean).length>=9)await new Promise(r=>addEventListener('turned',r,{once:true}));if(cur_!==k)await new Promise(r=>setTimeout(r,900));await one(st.order.shift());}})));}
 blob=store[k].blob;for(const b of bmp.values())b.close();bmp=new Map();busy=new Set();last=null;setPins();return store[k].first;}
const want=i=>{if(bmp.has(i)){const b=bmp.get(i);bmp.delete(i);bmp.set(i,b);return b;}if(blob[i]&&!busy.has(i)){const m=bmp,z=busy;z.add(i);createImageBitmap(blob[i]).then(b=>{if(m!==bmp){b.close();return;}m.set(i,b);z.delete(i);dirty=true;while(m.size>16){const[k,o]=m.entries().next().value;m.delete(k);if(o!==last)o.close();}});}return null;};
/* the sharpest picture of the very frame that stands still */
let hd=null,hdT=0;const hdOK=h=>!small&&FR[cur_]&&(FR[cur_].hd||[]).includes(h);
function sharp(h){if(!hdOK(h)||hd&&hd.k===cur_&&hd.h===h)return;const k=cur_,q=hd={k,h,b:null};clearTimeout(hdT);hdT=setTimeout(async()=>{try{const r=await fetch(`${ROOT}hd/${k}/${String(h).padStart(2,'0')}.webp`);if(!r.ok||hd!==q)return;q.b=await createImageBitmap(await r.blob());dirty=true;}catch(e){}},120);}
/* a rest is always on an hour that has a picture */
const rest=h=>{const f=FR[cur_];if(!f)return h;const L=(f.hd&&f.hd.length&&!small)?f.hd:f.f.map(i=>i/Q),m=((h%24)+24)%24;let b=0,d=99;for(const x of L){let e=x-m;if(e>12)e-=24;if(e<-12)e+=24;if(Math.abs(e)<Math.abs(d)){d=e;b=x;}}return h+d;};
const him0=()=>document.querySelector('#him').decode().catch(()=>{});
const near=f=>{for(let d=0;d<N/2;d++)for(const s of[1,-1]){const i=((Math.round(f)+d*s)%N+N)%N;if(blob[i]){const b=want(i);if(b)return[b,i];}}return null;};
function trim(){const c=city.getBoundingClientRect(),b=him.getBoundingClientRect();if(b.height<50)return;him.style.clipPath=`inset(0 0 ${Math.max(0,b.bottom-(c.top+c.height*.64)).toFixed(0)}px 0)`;}addEventListener('resize',trim);him.addEventListener('load',trim);him0().then(trim);new ResizeObserver(trim).observe(city);
function paint(){const f=((hour*Q)%N+N)%N,a=Math.floor(f),t=f-a,W=cv.width,H=cv.height;cx.clearRect(0,0,W,H);const moving=Math.abs(vel)>.02||dragging||lock||glide;let X0=want(a),X1=want((a+1)%N),one=null;
 const put=(img,al,s=1)=>{cx.globalAlpha=al;const w=W*s,h=H*s;cx.drawImage(img,(W-w)*zx,(H-h)*zy,w,h);};
 const draw=(s,al)=>{if(X0&&X1&&moving&&t>.02){put(X0,al,s);put(X1,al*t,s);}else{const n_=Math.round(f)%N,hh_=((Math.round(hour)%24)+24)%24,on=!moving&&Math.abs(hour-Math.round(hour))<.03;if(on)sharp(hh_);one=one||(on&&hd&&hd.b&&hd.k===cur_&&hd.h===hh_?hd.b:null)||(t<.5?X0:X1)||(near(f)||[])[0]||last;if(one){last=one;put(one,al,s);}}};
 if(zoom<=0)draw(1,1);else{const im=(t<.5?X0||X1:X1||X0)||last;if(im){const c=city.getBoundingClientRect(),o=stage.getBoundingClientRect(),q=small?1:1,w=dz.width=Math.round(o.width*q),h=dz.height=Math.round(o.height*q),X=(c.left-o.left+c.width*zx)*q,Y=(c.top-o.top+c.height*zy)*q,tx=X+(w/2-X)*Math.min(1,zoom*1.3),ty=Y+(h/2-Y)*Math.min(1,zoom*1.3),fly=(k,al)=>{dx.globalAlpha=al;const W2=c.width*q*k,H2=c.height*q*k;dx.drawImage(im,tx-W2*zx,ty-H2*zy,W2,H2);},s=1+zoom*zoom*9;fly(s,1);for(let k=1;k<9;k++)fly(s*(1+k*.03*zoom),.30*(1-k/10));dx.globalAlpha=1;}}cx.globalAlpha=1;
 for(const k of[2,3,-1,-2,4])want(((a+k*(vel<0?-1:1))%N+N)%N);}
let last=null,said='';
function page(){const h=((hour%24)+24)%24;let i=0;while(i<C.length-2&&C[i+1][0]<=h)i++;const a=C[i],b=C[i+1],t=(h-a[0])/(b[0]-a[0]),q=t>.5?b:a;root.setProperty('--sky',mix(a[1],b[1],t));root.setProperty('--ink',mix(q[2],q[2],0));root.setProperty('--word',mix(a[3],b[3],t));
 const night=Math.max(0,Math.min(1,h<6?1:h<7.5?(7.5-h)/1.5:h<17.6?0:(h-17.6)/1.6)),gold=Math.max(0,1-Math.abs(h-17.6)/1.5);him.style.filter=`brightness(${(1-.20*night).toFixed(3)}) saturate(${(1-.10*night+.12*gold).toFixed(3)}) sepia(${(.16*gold).toFixed(3)})`;
 const m=Math.floor(h*12)*5;out.textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');if(document.activeElement!==day||dragging||lock||glide)day.value=h;let L=LINES[0][1];for(const l of LINES)if(h>=l[0])L=l[1];if(L==='t6'&&cur_==='marina')L='t6.marina';L=tr(L);if(L!==said){said=L;line.textContent=L;}{const T=document.getElementById('trip');T._ink=q[2];if(!T._lit)T.style.setProperty('--hi',q[2]);};
 const w=city.clientWidth,hh=city.clientHeight,P=A.p.map(p=>proj(p.x,p.y,p.z,h));const L0=(innerWidth-w)/2,B0=small?16:26,H0=small?27:31,put_=[];/* names never cover each other: the farther one stands higher */
 for(const k of P.map((q,i)=>i).sort((a,b)=>P[b][1]-P[a][1])){const e=PB[k];if(!e)continue;const[x,y,d]=P[k],sp=e.querySelector('span'),st=e.querySelector('i'),W=e._w||(e._w=sp.offsetWidth),hw=W/2+8,X=L0+x*w,sx=X<hw?hw-X:X>innerWidth-hw?innerWidth-hw-X:0;let up=0;
  for(const q of put_)if(Math.abs(X+sx-q.x)<(W+q.w)/2+5){const b=y*hh-B0-up;if(b>q.t-4&&b-H0<q.b)up+=b-(q.t-4);}
  put_.push({x:X+sx,w:W,t:y*hh-B0-up-H0,b:y*hh-B0-up});up=Math.round(up);if(e._d!==sx){e._d=sx;sp.style.transform=sx?`translateX(${sx.toFixed(1)}px)`:'';}if(e._u!==up){e._u=up;st.style.height=up?B0+up+'px':'';}
  e.style.transform=`translate(${(x*w).toFixed(1)}px,${(y*hh).toFixed(1)}px) translate(-50%,-100%)`;e.style.zIndex=Math.round(400-d);}}
let t0=0,glide=null;const settle=()=>{const b=rest(hour);if(Math.abs(b-hour)>.004)glide={a:hour,b,s:performance.now(),d:calm?1:360+Math.abs(b-hour)*260};else{hour=b;dirty=true;}};
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-t0)/1000||.016);t0=t;
 if(!dragging&&!lock){if(glide){const p=Math.min(1,Math.max(0,(t-glide.s)/glide.d)),e=glide.io?1-Math.pow(1-p,3):p*p*(3-2*p);hour=glide.a+(glide.b-glide.a)*e;dirty=true;if(p>=1){hour=glide.b;glide=null;}}else if(Math.abs(vel)>.35){hour+=vel*dt;vel*=Math.exp(-dt*3.2);dirty=true;if(Math.abs(vel)<=.35){vel=0;settle();}}}
 if(dirty&&stage.getBoundingClientRect().bottom>0){dirty=false;paint();page();}}requestAnimationFrame(loop);addEventListener('resize',()=>dirty=true);
/* ---- turning: a sweep across the whole screen is half a day */
stage.addEventListener('pointerdown',e=>{if(e.target.closest('a,button,input')||lock)return;glide=null;vel=0;dragging={x:e.clientX,h:hour,t:e.timeStamp};stage.setPointerCapture(e.pointerId);stage.classList.add('drag');});
stage.addEventListener('pointermove',e=>{if(!dragging)return;if(Math.abs(e.clientX-dragging.x)>2){moved=true;turnOn();}const k=(small?20:13)/innerWidth,n=dragging.h+(e.clientX-dragging.x)*k,dt=Math.max(1,e.timeStamp-dragging.t);vel=vel*.6+(n-hour)/dt*1000*.4;hour=n;dragging={x:e.clientX,h:n,t:e.timeStamp,m:moved};dirty=true;});
const drop=()=>{if(!dragging)return;dragging=null;stage.classList.remove('drag');vel=Math.max(-14,Math.min(14,vel));if(calm||Math.abs(vel)<=.35){vel=0;settle();}dirty=true;};stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
day.addEventListener('input',()=>{turnOn();glide=null;vel=0;hour=+day.value;dirty=true;});day.addEventListener('change',settle);
/* ---- choosing a model */
const tabs=$('#areas'),word=$('#word');tabs.innerHTML=Object.keys(AREAS).map(k=>`<button type="button" role="tab" data-k="${k}" aria-selected="${k==='downtown'}">${AREAS[k].t}</button>`).join('');
const fitWord=()=>{word.style.fontSize='';const m=innerWidth*(small?.97:.925),w=word.scrollWidth;if(w>m)word.style.fontSize=parseFloat(getComputedStyle(word).fontSize)*m/w+'px';};addEventListener('resize',fitWord);document.fonts.ready.then(fitWord);
async function swap(k){if(!k||k===cur_||lock)return;lock=true;glide=null;vel=0;for(const b of tabs.children)b.setAttribute('aria-selected',b.dataset.k===k);stage.classList.add('swap');await new Promise(r=>setTimeout(r,calm?0:420));word.textContent=AREAS[k].w;fitWord();await Promise.race([open_(k),new Promise(r=>setTimeout(r,6000))]);dirty=true;await new Promise(r=>setTimeout(r,140));stage.classList.remove('swap');lock=false;settle();}tabs.onclick=e=>swap(e.target.dataset.k);
let moved=false;
/* ---- flying down to a place and back */
const box=$('#place'),film=box.querySelector('video');let cur=null,back=null;const run=(ms,f)=>new Promise(r=>{if(calm){f(1);dirty=true;return r();}const s=performance.now(),k=t=>{const p=Math.min(1,(t-s)/ms);f(p);dirty=true;p<1?requestAnimationFrame(k):r();};requestAnimationFrame(k);});const io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
async function land(i){if(lock)return;turnOn();const p=A.p[i];cur=p;back=PB[i];glide=null;vel=0;lock=true;document.body.classList.add('away');film.style.display=p.v?'':'none';if(p.v){film.poster=`${ROOT}place/${p.v}.jpg`;film.src=`${ROOT}place/${p.v}.mp4`;}const a=((hour%24)+24)%24;let d=p.h-a;if(d>12)d-=24;if(d<-12)d+=24;await run(Math.min(1100,260+Math.abs(d)*110),u=>{hour=a+d*io(u);});
 const q=proj(p.x,p.y,p.z*.4,p.h);zx=q[0];zy=q[1];box.style.setProperty('--pc',p.c);box.classList.toggle('wide',!!p.w);box.querySelector('h2').textContent=p.n;box.querySelector('p').textContent=tr(p.t);box.querySelector('a.go').href=wa(`Hi Nazar, I came from your website. I'd like to ask about ${p.n}.`);
 stage.classList.add('fly');await run(720,u=>{zoom=u*u;if(u>.55&&!box.classList.contains('on')){box.classList.add('on');requestAnimationFrame(()=>box.classList.add('in'));film.play().catch(()=>{});}});box.querySelector('a.go').focus({preventScroll:true});document.body.style.overflow='hidden';}
async function rise(){if(!cur)return;cur=null;document.body.style.overflow='';box.classList.remove('in');await run(620,u=>{zoom=(1-u)*(1-u);});zoom=0;stage.classList.remove('fly');box.classList.remove('on');document.body.classList.remove('away');film.pause();lock=false;settle();back&&back.focus({preventScroll:true});}
box.querySelector('.txt').onclick=rise;addEventListener('keydown',e=>{if(e.key==='Escape'&&cur)rise();});addEventListener('words',()=>{said='';dirty=true;});
const start=()=>fetch(ROOT+'frames.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{FR=j;}).catch(()=>{}).then(()=>{for(const b of [...tabs.children])if(!FR[b.dataset.k]||FR[b.dataset.k].f.length<8)b.remove();if(tabs.children.length<2)tabs.style.display='none';const f=open_('downtown');/* the first picture does not wait for the animation loop */f.then(()=>{want(Math.round(hour*Q)%N);setTimeout(()=>{paint();page();},140);setTimeout(()=>{paint();page();},600);});/* one quick morning-to-sunset turn, then the city stands still */if(document.documentElement.classList.contains('neon')){f.then(()=>{settle();const o=()=>{window.stageOn=true;dispatchEvent(new Event('stageon'));};setTimeout(o,320);});}else if(!calm&&!small)f.then(()=>setTimeout(()=>{if(!dragging&&!lock&&store.downtown.blob.filter(Boolean).length>=10){glide={a:9,b:rest(17),s:performance.now(),d:2600,io:1};}else settle();},1600));else settle();});
if(stage.getBoundingClientRect().bottom>-innerHeight*2)start();else new IntersectionObserver((l,o)=>{if(l[0].isIntersecting){o.disconnect();start();}},{rootMargin:'200% 0px'}).observe(stage);

let goT=0;window.stageGo=(h,ms)=>{if(lock)return false;/* the flight starts from Downtown: change the model first */if(cur_!=='downtown'){lock=true;glide=null;vel=0;for(const b of tabs.children)b.setAttribute('aria-selected',b.dataset.k==='downtown');stage.classList.add('swap');setTimeout(()=>open_('downtown').then(()=>{hour=h;dirty=true;setTimeout(()=>{stage.classList.remove('swap');lock=false;},90);}),calm?0:240);return false;}const now=performance.now();if(now-goT>1500)goT=now;if(now-goT>ms+250){hour=h+24*Math.round((hour-h)/24);glide=null;vel=0;dirty=true;return true;}vel=0;dragging=null;stage.classList.remove('drag');const b=h+24*Math.round((hour-h)/24);if(Math.abs(b-hour)<.02){hour=b;glide=null;dirty=true;return true;}if(!glide||glide.b!==b)glide={a:hour,b,s:performance.now(),d:ms};return false;};
