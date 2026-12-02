// Bookly backend — zero-dependency Node.js (>=18). Run: node server.js
const http=require('http'),fs=require('fs'),path=require('path'),c=require('crypto');
const PORT=process.env.PORT||3000,DB=path.join(__dirname,'data','db.json'),PUB=path.join(__dirname,'public');
const TZ=+(process.env.TZ_OFFSET||5); // Toshkent UTC+5
fs.mkdirSync(path.dirname(DB),{recursive:true});
let db=fs.existsSync(DB)?JSON.parse(fs.readFileSync(DB)):{secret:c.randomBytes(32).toString('hex'),users:[],biz:[],services:[],bookings:[]};
const save=()=>{fs.writeFileSync(DB+'.tmp',JSON.stringify(db));fs.renameSync(DB+'.tmp',DB)};save();
const id=()=>c.randomBytes(6).toString('hex');
const hash=(p,s=c.randomBytes(16).toString('hex'))=>s+':'+c.scryptSync(p,s,32).toString('hex');
const check=(p,h)=>{const a=Buffer.from(hash(p,h.split(':')[0])),b=Buffer.from(h);return a.length===b.length&&c.timingSafeEqual(a,b)};
const mac=b=>c.createHmac('sha256',db.secret).update(b).digest('base64url');
const sign=u=>{const b=Buffer.from(JSON.stringify({u,e:Date.now()+30*864e5})).toString('base64url');return b+'.'+mac(b)};
const auth=q=>{try{const[b,s]=(q.headers.authorization||'').slice(7).split('.');if(!b||s!==mac(b))return null;const d=JSON.parse(Buffer.from(b,'base64url'));return d.e>Date.now()?d.u:null}catch{return null}};
const json=(r,k,o)=>{r.writeHead(k,{'Content-Type':'application/json'});r.end(JSON.stringify(o))};
const body=q=>new Promise(ok=>{let d='';q.on('data',x=>{d+=x;if(d.length>1e5)q.destroy()});q.on('end',()=>{try{ok(JSON.parse(d||'{}'))}catch{ok({})}})});
const min=t=>+t.slice(0,2)*60+ +t.slice(3),hm=x=>String(x/60|0).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
const str=(v,n=80)=>String(v||'').trim().slice(0,n);
const HH=/^([01]\d|2[0-3]):[0-5]\d$/;
function slots(b,date,sid){
  const s=db.services.find(x=>x.id===sid&&x.biz===b.id);
  if(!s||!/^\d{4}-\d\d-\d\d$/.test(date))return[];
  if(b.off.includes(new Date(date+'T00:00:00Z').getUTCDay()))return[];
  const n=new Date(Date.now()+TZ*36e5),today=n.toISOString().slice(0,10),nm=n.getUTCHours()*60+n.getUTCMinutes();
  if(date<today)return[];
  const busy=db.bookings.filter(x=>x.biz===b.id&&x.date===date&&x.status!=='cancel').map(x=>{const v=db.services.find(y=>y.id===x.sid);return[min(x.time),min(x.time)+(v?v.dur:30)]});
  const out=[];
  for(let t=min(b.start);t+s.dur<=min(b.end);t+=30){
    if(date===today&&t<=nm)continue;
    if(busy.some(r=>t<r[1]&&t+s.dur>r[0]))continue;
    out.push(hm(t));
  }
  return out;
}
const pub=b=>({name:b.name,addr:b.addr,start:b.start,end:b.end,off:b.off,services:db.services.filter(x=>x.biz===b.id)});
async function api(q,r,p){
  const m=q.method,B=m==='GET'?{}:await body(q),uid=auth(q),biz=uid&&db.biz.find(x=>x.owner===uid);let a;
  if(p==='/api/register'&&m==='POST'){
    const email=str(B.email).toLowerCase(),slug=str(B.slug,30).toLowerCase().replace(/[^a-z0-9-]/g,'');
    if(!/^\S+@\S+\.\S+$/.test(email)||str(B.password,100).length<6||!str(B.name)||slug.length<3)return json(r,400,{error:'Maʼlumotlar notoʻgʻri (parol ≥ 6, havola ≥ 3 belgi)'});
    if(db.users.some(x=>x.email===email))return json(r,409,{error:'Bu email band'});
    if(db.biz.some(x=>x.slug===slug))return json(r,409,{error:'Bu havola band'});
    const u={id:id(),email,pass:hash(B.password)};db.users.push(u);
    db.biz.push({id:id(),owner:u.id,slug,name:str(B.name),addr:'',start:'09:00',end:'19:00',off:[0]});save();
    return json(r,200,{token:sign(u.id)});
  }
  if(p==='/api/login'&&m==='POST'){
    const u=db.users.find(x=>x.email===str(B.email).toLowerCase());
    if(!u||!check(String(B.password||''),u.pass))return json(r,401,{error:'Email yoki parol xato'});
    return json(r,200,{token:sign(u.id)});
  }
  if((a=p.match(/^\/api\/public\/([\w-]+)(\/slots|\/book)?$/))){
    const b=db.biz.find(x=>x.slug===a[1]);if(!b)return json(r,404,{error:'Topilmadi'});
    if(!a[2])return json(r,200,pub(b));
    if(a[2]==='/slots'){const u=new URL(q.url,'http://x');return json(r,200,slots(b,u.searchParams.get('date'),u.searchParams.get('sid')))}
    const name=str(B.name,60),phone=str(B.phone,25);
    if(name.length<2||phone.replace(/\D/g,'').length<9)return json(r,400,{error:'Ism va telefon notoʻgʻri'});
    if(!slots(b,B.date,B.sid).includes(B.time))return json(r,409,{error:'Bu vaqt band boʻlib qoldi'});
    const bk={id:id(),biz:b.id,sid:B.sid,date:B.date,time:B.time,name,phone,status:'new',at:Date.now()};
    db.bookings.push(bk);save();return json(r,200,bk);
  }
  if(!biz)return json(r,401,{error:'Kirish talab qilinadi'});
  if(p==='/api/me')return json(r,200,{biz,services:db.services.filter(x=>x.biz===biz.id),bookings:db.bookings.filter(x=>x.biz===biz.id)});
  if(p==='/api/business'&&m==='PUT'){
    if(str(B.name))biz.name=str(B.name);biz.addr=str(B.addr,120);
    if(HH.test(B.start)&&HH.test(B.end)&&min(B.start)<min(B.end)){biz.start=B.start;biz.end=B.end}
    if(Array.isArray(B.off))biz.off=B.off.filter(n=>n>=0&&n<=6);
    save();return json(r,200,biz);
  }
  if(p==='/api/services'&&m==='POST'){
    const s={id:id(),biz:biz.id,name:str(B.name,50),dur:Math.max(15,Math.min(480,+B.dur||30)),price:Math.max(0,+B.price||0)};
    if(!s.name)return json(r,400,{error:'Nom kerak'});db.services.push(s);save();return json(r,200,s);
  }
  if((a=p.match(/^\/api\/services\/(\w+)$/))&&m==='DELETE'){db.services=db.services.filter(x=>!(x.id===a[1]&&x.biz===biz.id));save();return json(r,200,{ok:1})}
  if((a=p.match(/^\/api\/bookings\/(\w+)$/))&&m==='PATCH'){
    const b=db.bookings.find(x=>x.id===a[1]&&x.biz===biz.id);
    if(!b||!['new','done','cancel'].includes(B.status))return json(r,400,{error:'Xato'});b.status=B.status;save();return json(r,200,b);
  }
  json(r,404,{error:'Topilmadi'});
}
const MIME={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
http.createServer(async(q,r)=>{
  const p=new URL(q.url,'http://x').pathname;
  try{
    if(p.startsWith('/api/'))return await api(q,r,p);
    let f=path.join(PUB,path.normalize(p));
    if(!f.startsWith(PUB)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(PUB,'index.html');
    r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'text/html;charset=utf-8'});fs.createReadStream(f).pipe(r);
  }catch(e){console.error(e);json(r,500,{error:'Server xatosi'})}
}).listen(PORT,()=>console.log('Bookly: http://localhost:'+PORT));
