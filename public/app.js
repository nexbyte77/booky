const $=s=>document.querySelector(s),app=$('#app'),tok=()=>localStorage.getItem('bk_t');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const money=n=>Number(n).toLocaleString('ru-RU')+' soʻm',MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'],WD=['Yak','Dush','Sesh','Chor','Pay','Jum','Shan'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const nice=s=>{const d=new Date(s+'T00:00');return WD[d.getDay()]+', '+d.getDate()+' '+MON[d.getMonth()]};
const toast=m=>{const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(t._);t._=setTimeout(()=>t.className='',2600)};
async function api(p,o={}){const r=await fetch('/api'+p,{method:o.m||'GET',headers:{'Content-Type':'application/json',...(tok()?{Authorization:'Bearer '+tok()}:{})},body:o.b?JSON.stringify(o.b):undefined});const j=await r.json();if(!r.ok)throw Error(j.error||'Xatolik');return j}
const go=p=>{history.pushState(0,'',p);route()};
addEventListener('popstate',route);
addEventListener('pointermove',e=>{const s=document.documentElement.style;s.setProperty('--mx',e.clientX+'px');s.setProperty('--my',e.clientY+'px')});
const logo='<div class="logo">Book<b>ly</b></div>',thb='<button class="btn g ic" id="th" aria-label="Yorugʻ/qorongʻi rejim"></button>';
addEventListener('click',e=>{if(e.target.closest('#th')){const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('bk_th',t)}catch(x){}}});
function route(){const p=location.pathname,m=p.match(/^\/b\/([\w-]+)/);m?book(m[1]):p==='/app'?(tok()?dash():go('/')):landing()}

/* ---------- Landing / auth ---------- */
function landing(){
  let reg=true;
  const draw=()=>{app.innerHTML=`<div class="wrap"><div class="top">${logo}<div class="acts">${tok()?'<button class="btn g s" id="op">Panelga kirish</button>':''}${thb}</div></div>
  <div class="hero"><div><h1>Mijozlaringiz <em>oʻzi bron qiladi</em></h1><p class="mu" style="font-size:17px">Barber, salon va ustalar uchun: shaxsiy bron sahifasi, xizmatlar, boʻsh vaqtlar va bronlar boshqaruvi — bitta joyda.</p><div class="pills"><span class="pill">✂️ Barberlar</span><span class="pill">💅 Salonlar</span><span class="pill">🛠 Ustalar</span><span class="pill">24/7 bron</span></div></div>
  <form class="glass" id="f"><h2>${reg?'Biznesingizni roʻyxatdan oʻtkazing':'Kirish'}</h2>
  ${reg?'<input name="name" placeholder="Biznes nomi (masalan: Ustoz Barber)" required><div><label>Bron havolangiz</label><input name="slug" placeholder="ustoz-barber" required></div>':''}
  <input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Parol (kamida 6 belgi)" required>
  <button class="btn w">${reg?'Boshlash':'Kirish'}</button><p class="mu" style="text-align:center;margin:12px 0 0"><a href="#" id="sw" style="color:var(--gold)">${reg?'Akkauntim bor':'Roʻyxatdan oʻtish'}</a></p></form></div></div>`;
  const n=$('[name=name]'),sl=$('[name=slug]');if(n)n.oninput=()=>{if(!sl._t)sl.value=n.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')};if(sl)sl.oninput=()=>sl._t=1;
  $('#sw').onclick=e=>{e.preventDefault();reg=!reg;draw()};const op=$('#op');if(op)op.onclick=()=>go('/app');
  $('#f').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));try{const r=await api(reg?'/register':'/login',{m:'POST',b});localStorage.setItem('bk_t',r.token);go('/app')}catch(x){toast(x.message)}}};
  draw();
}

/* ---------- Dashboard ---------- */
let tab='bk',flt='today';
async function dash(){
  let D;try{D=await api('/me')}catch{localStorage.removeItem('bk_t');return go('/')}
  const {biz,services,bookings}=D,today=iso(new Date()),svc=id=>services.find(s=>s.id===id)||{name:'?',price:0};
  const act=bookings.filter(b=>b.status!=='cancel'),link=location.origin+'/b/'+biz.slug;
  const rev=act.filter(b=>b.status==='done').reduce((a,b)=>a+svc(b.sid).price,0);
  const list=bookings.filter(b=>flt==='all'||(flt==='today'?b.date===today:b.date>=today)).sort((a,b)=>(a.date+a.time)<(b.date+b.time)?-1:1);
  const row=b=>`<div class="item"><div><b>${b.time}</b><span class="tag ${b.status}">${{new:'yangi',done:'bajarildi',cancel:'bekor'}[b.status]}</span><br>${esc(b.name)} · <a class="mu" href="tel:${esc(b.phone)}">${esc(b.phone)}</a><br><span class="mu">${esc(svc(b.sid).name)} · ${money(svc(b.sid).price)}</span></div>${b.status==='new'?`<div style="display:flex;gap:6px"><button class="btn s k" data-st="done" data-id="${b.id}">Bajarildi</button><button class="btn s r" data-st="cancel" data-id="${b.id}">Bekor</button></div>`:''}</div>`;
  const T={
   bk:`<div class="stats"><div class="stat"><b>${act.filter(b=>b.date===today).length}</b><span>Bugun</span></div><div class="stat"><b>${act.length}</b><span>Faol bronlar</span></div><div class="stat"><b>${money(rev)}</b><span>Daromad</span></div></div>
   <div class="glass"><div class="chips">${[['today','Bugun'],['up','Kelgusi'],['all','Hammasi']].map(([k,v])=>`<button class="chip ${flt===k?'on':''}" data-f="${k}">${v}</button>`).join('')}</div>${list.length?[...new Set(list.map(b=>b.date))].map(d=>`<div class="dh">${d===today?'Bugun · ':''}${nice(d)}</div>`+list.filter(b=>b.date===d).map(row).join('')).join(''):'<div class="empty">📭<br>Bu boʻlimda bronlar yoʻq<br><span class="mu">Havolangizni mijozlarga yuboring 👇</span></div>'}</div>
   <div class="glass"><h3>Sizning bron havolangiz</h3><div class="row"><input value="${link}" readonly id="lk" style="margin:0"><button class="btn" id="cp">Nusxa olish</button></div></div>`,
   sv:`<div class="glass"><h2>Xizmatlar</h2>${services.map(s=>`<div class="item"><div><b>${esc(s.name)}</b><br><span class="mu">${s.dur} daq · ${money(s.price)}</span></div><button class="btn s r" data-del="${s.id}">Oʻchirish</button></div>`).join('')}
   <form class="row" id="sf" style="margin-top:14px"><div style="flex:2"><label>Nomi</label><input name="name" required style="margin:0"></div><div><label>Daqiqa</label><input name="dur" type="number" min="15" step="15" value="30" style="margin:0"></div><div><label>Narx</label><input name="price" type="number" min="0" step="1000" style="margin:0"></div><button class="btn">Qoʻshish</button></form></div>`,
   st:`<form class="glass" id="bf"><h2>Biznes sozlamalari</h2><label>Nomi</label><input name="name" value="${esc(biz.name)}"><label>Manzil</label><input name="addr" value="${esc(biz.addr)}"><div class="row"><div><label>Ochilish</label><input name="start" type="time" value="${biz.start}"></div><div><label>Yopilish</label><input name="end" type="time" value="${biz.end}"></div></div><label>Dam olish kunlari</label><div class="chk">${WD.map((w,i)=>`<label><input type="checkbox" value="${i}" ${biz.off.includes(i)?'checked':''}>${w}</label>`).join('')}</div><button class="btn">Saqlash</button></form>`};
  app.innerHTML=`<div class="wrap dw"><div class="top">${logo}<div class="acts">${thb}<a class="btn g s" href="/b/${biz.slug}" target="_blank" style="text-decoration:none">Mijoz sahifasi ↗</a><button class="btn g s" id="lo">Chiqish</button></div></div>
  <div class="tabs dt">${[['bk','Bronlar'],['sv','Xizmatlar'],['st','Sozlamalar']].map(([k,v])=>`<button data-t="${k}" class="${tab===k?'on':''}">${v}</button>`).join('')}</div>${T[tab]}</div>`;
  document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;dash()});
  $('#lo').onclick=()=>{localStorage.removeItem('bk_t');go('/')};
  const run=async f=>{try{await f();dash()}catch(x){toast(x.message)}};
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;dash()});
  document.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>b.dataset.st==='cancel'&&!confirm('Bronni bekor qilasizmi?')||run(()=>api('/bookings/'+b.dataset.id,{m:'PATCH',b:{status:b.dataset.st}})));
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>!confirm('Xizmat oʻchirilsinmi?')||run(()=>api('/services/'+b.dataset.del,{m:'DELETE'})));
  const cp=$('#cp');if(cp)cp.onclick=()=>{navigator.clipboard?.writeText(link);toast('Havola nusxalandi')};
  const sf=$('#sf');if(sf)sf.onsubmit=e=>{e.preventDefault();run(()=>api('/services',{m:'POST',b:Object.fromEntries(new FormData(sf))}))};
  const bf=$('#bf');if(bf)bf.onsubmit=e=>{e.preventDefault();const b=Object.fromEntries(new FormData(bf));b.off=[...bf.querySelectorAll('.chk input:checked')].map(x=>+x.value);run(async()=>{await api('/business',{m:'PUT',b});toast('Saqlandi')})};
}

/* ---------- Public booking page ---------- */
async function book(slug){
  let P;try{P=await api('/public/'+slug)}catch{app.innerHTML='<div class="wrap"><div class="glass"><h2>Sahifa topilmadi</h2><a href="/" style="color:var(--gold)">Bookly bosh sahifasi</a></div></div>';return}
  const S={sid:null,date:iso(new Date()),time:null,slots:[],done:null};
  const draw=()=>{
    if(S.done){const s=P.services.find(x=>x.id===S.done.sid);app.innerHTML=`<div class="wrap"><div class="top">${logo}${thb}</div><div class="glass done-box"><div class="c">✓</div><h2>Bron qabul qilindi!</h2><p>${esc(P.name)}<br><b>${esc(s?.name)}</b><br>${nice(S.done.date)}, soat <b>${S.done.time}</b></p><p class="mu">${esc(P.addr)}</p><button class="btn" id="ag">Yana bron qilish</button></div></div>`;$('#ag').onclick=()=>{S.done=null;S.sid=S.time=null;draw()};return}
    const days=[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return iso(d)});
    app.innerHTML=`<div class="wrap"><div class="top">${logo}${thb}</div><div class="glass"><h2 style="font-size:26px;letter-spacing:-.8px">${esc(P.name)}</h2><span class="mu">${esc(P.addr)} ${P.addr?'· ':''}${P.start}–${P.end}</span></div>
    <div class="glass"><h3>1 · Xizmat</h3><div class="grid">${P.services.map(s=>`<button class="opt ${S.sid===s.id?'on':''}" data-s="${s.id}">${esc(s.name)}<small>${s.dur} daq · ${money(s.price)}</small></button>`).join('')||'<p class="mu">Xizmatlar hali qoʻshilmagan.</p>'}</div></div>
    ${S.sid?`<div class="glass" id="st-day"><h3>2 · Kun</h3><div class="days">${days.map(k=>{const d=new Date(k+'T00:00');return`<button class="opt ${S.date===k?'on':''}" data-d="${k}"><small>${k===days[0]?'Bugun':k===days[1]?'Ertaga':WD[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small></button>`}).join('')}</div></div>
    <div class="glass" id="st-time"><h3>3 · Vaqt</h3>${S.slots.length?`<div class="grid">${S.slots.map(t=>`<button class="opt c ${S.time===t?'on':''}" data-t="${t}">${t}</button>`).join('')}</div>`:'<p class="mu">Bu kunda boʻsh vaqt yoʻq.</p>'}</div>`:''}
    ${S.time?`<form class="glass" id="f"><h3>4 · Maʼlumotlaringiz</h3><input name="name" placeholder="Ismingiz" required><input name="phone" type="tel" placeholder="+998 90 123 45 67" required><button class="btn w">Bron qilish · ${nice(S.date)}, ${S.time}</button></form>`:''}</div>`;
    document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.sid=b.dataset.s;S.time=null;S.sc='st-day';load()});
    document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.date=b.dataset.d;S.time=null;S.sc='st-time';load()});
    document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.time=b.dataset.t;draw();$('#f').scrollIntoView({behavior:'smooth',block:'center'})});
    const f=$('#f');if(f){const ph=f.phone;ph.value='+998 ';ph.oninput=()=>{let d=ph.value.replace(/\D/g,'');if(d.startsWith('998'))d=d.slice(3);d=d.slice(0,9);ph.value='+998 '+[d.slice(0,2),d.slice(2,5),d.slice(5,7),d.slice(7,9)].filter(Boolean).join(' ')}}if(f)f.onsubmit=async e=>{e.preventDefault();try{S.done=await api('/public/'+slug+'/book',{m:'POST',b:{...Object.fromEntries(new FormData(f)),sid:S.sid,date:S.date,time:S.time}});draw()}catch(x){toast(x.message);S.time=null;load()}};
  };
  const load=async()=>{S.slots=S.sid?await api(`/public/${slug}/slots?date=${S.date}&sid=${S.sid}`):[];draw();if(S.sc){document.getElementById(S.sc)?.scrollIntoView({behavior:'smooth',block:'start'});S.sc=null}};
  draw();
}
route();
