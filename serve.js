// เซิร์ฟเวอร์ดูหน้าเว็บในเครื่อง (127.0.0.1 เท่านั้น ไม่เปิดให้เครื่องอื่นเข้า)
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'site'),port=+process.argv[2]||5330;
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
const INDEX=path.join(root,'index.html'),BACKUP=path.join(__dirname,'archive','autosave');
const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
const SITE='https://exphuay.com';
const json=(r,c,o)=>{r.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});r.end(JSON.stringify(o))};
const readBody=q=>new Promise((ok,no)=>{let b='';q.on('data',c=>{b+=c;if(b.length>2e5){no(new Error('too big'));q.destroy()}});q.on('end',()=>{try{ok(JSON.parse(b||'{}'))}catch(e){no(e)}})});
// อนุญาตเฉพาะหน้า JellyKitty เอง (กันเว็บอื่นในเบราว์เซอร์ยิงมาที่เครื่องเรา)
const sameOrigin=q=>{const o=q.headers.origin||'';return q.headers['x-jk']==='1'&&(o===''||/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o))};

// ===== ดึงผลจาก exphuay.com ด้วย Edge แบบซ่อน (อ่านจากหน้าจอที่แสดงผลแล้ว) =====
let busy=false;
// หวยลาวที่อ่านผลจากแหล่งข้อมูลของเว็บต้นทางโดยตรง (เลข 5 หลัก: 3 ตัวบน = 3 ตัวท้าย, 2 ตัวล่าง = 2 ตัวหน้า)
const FEEDS={
  savannakhet:{name:'ลาวสะหวันนะเขต',url:'https://supercore-node.net/lotto-history?code=savannakhet&openTime=07:30',ref:'https://lao-suvannakhet.com/'},
  savannakhetv:{name:'ลาวสะหวันนะเขต V',url:'https://synapse-hub.net/lotto-history?code=savannakhetv&openTime=8:00',ref:'https://savannakhet-v.com/'},
  luangprabangv:{name:'ลาวหลวงพระบาง V',url:'https://synapse-hub.net/lotto-history?code=luangprabangv&openTime=08:50',ref:'https://luangprabang-v.com/'},
  vientiane:{name:'ลาวเวียงจันทร์ V',url:'https://synapse-hub.net/lotto-history?code=vientiane&openTime=7:00',ref:'https://vientianev.com/'},
  laosaov:{name:'ลาวเช้า V',url:'https://synapse-hub.net/lotto-history?code=laosaov&openTime=09:05',ref:'https://laosao-v.com/'},
  champasak:{name:'ลาวจำปาศักดิ์ V',url:'https://synapse-hub.net/lotto-history?code=champasak&openTime=6:00',ref:'https://champasakv.com/'},
  pongsali:{name:'ลาวพงสาลี',url:'https://supercore-node.net/lotto-history?code=pongsali&openTime=06:30',ref:'https://lao-pongsalee.com/'},
  laopakses:{name:'ลาวปากเซ',url:'https://supercore-node.net/lotto-history?code=laopakses&openTime=05:30',ref:'https://lao-pakkse.com/'},
  vvip:{name:'ลาว VVIP',url:'https://supercore-node.net/lotto-history?code=vvip&openTime=08:30',ref:'https://laos-vvip.com/'},
};
// ฮานอยแบบ V (ดานัง V, ฮองอันห์ยาลาย V): 3 ตัวบน = 3 ตัวท้ายรางวัลพิเศษ, 2 ตัวล่าง = 2 ตัวท้ายรางวัลที่ 1
const HANOI_V={danangv:{name:'ดานัง V',site:'https://danang-v.com/'},haglv:{name:'ฮองอันห์ยาลาย V',site:'https://haglv.com/'}};
async function fetchHanoiV(date,known){
  const out=[];
  for(const [slug,F] of Object.entries(HANOI_V)){if(!(slug in known))continue;const it={slug,name:F.name};
    try{const r=await fetch(F.site+'hanoi-bridge.php?action=history&date='+date,{headers:{referer:F.site}}),j=await r.json();
      if(j.status!=='OK'||!/^\d{5}$/.test(String(j.db))||!/^\d{5}$/.test(String(j.g1))){out.push({...it,status:'wait'});continue}
      const top=j.db.slice(2),low=j.g1.slice(3);out.push({...it,top,low,full:j.db,status:known[slug]===top+'-'+low?'old':'new'});
    }catch(e){out.push({...it,status:'wait'})}}
  return out;
}
// ลาวพิเศษ (ประตูชัยพิเศษ, สันติภาพพิเศษ): ฐานข้อมูล Firebase ของเว็บ, เลข 5 หลักแบบเดียวกับลาวอื่น
const FB_LAO={patuxayspc:{name:'ลาวประตูชัยพิเศษ',id:37},santipapspc:{name:'ลาวสันติภาพพิเศษ',id:38},luangnamtha:{name:'ลาวหลวงน้ำท่า',id:2}};
async function fetchFbLao(date,known){
  const out=[];
  for(const [slug,F] of Object.entries(FB_LAO)){if(!(slug in known))continue;const it={slug,name:F.name};
    try{const o=await (await fetch('https://lotto-landingpage2-default-rtdb.asia-southeast1.firebasedatabase.app/huay/'+F.id+'.json?orderBy=%22datetime%22&limitToLast=5')).json();
      const x=Object.values(o||{}).find(e=>String(e.datetime).slice(0,10)===date&&/^\d{5}$/.test(e.five));
      if(!x){out.push({...it,status:'wait'});continue}
      const p=x.five,top=p.slice(2),low=p.slice(0,2);out.push({...it,top,low,full:p,status:known[slug]===top+'-'+low?'old':'new'});
    }catch(e){out.push({...it,status:'wait'})}}
  return out;
}
async function fetchFeeds(date,known){
  const out=[];
  for(const [slug,F] of Object.entries(FEEDS)){if(!(slug in known))continue;const it={slug,name:F.name};
    try{const r=await fetch(F.url+'&t='+Date.now(),{headers:{referer:F.ref}}),L=await r.json(),x=(Array.isArray(L)?L:[]).find(e=>e.date===date);
      if(!x||!/^\d{5}$/.test(String(x.prize5))){out.push({...it,status:'wait'});continue}
      const p=String(x.prize5),top=p.slice(2),low=p.slice(0,2);out.push({...it,top,low,full:p,status:known[slug]===top+'-'+low?'old':'new'});
    }catch(e){out.push({...it,status:'wait'})}}
  return out;
}
// หุ้น VVIP: อ่านตารางผลย้อนหลังจากหน้าเว็บ (เว็บเช้า/บ่ายอยู่หน้าเดียวกัน)
const VVIP_SITES=[
  {url:'https://nikvvip2.com/',am:'vv_xnk',pm:'vv_xnp'},{url:'https://chivvip2.com/',am:'vv_xcn',pm:'vv_xcp'},
  {url:'https://hang-eng3.com/',am:'vv_xhs',pm:'vv_xhp'},{url:'https://thiwanvvip2.com/',am:'vv_xtw',pm:'vv_xtp'},
  {url:'https://englan355.com/',one:'vv_xuk'},{url:'https://germanvvip2.com/',one:'vv_xde'},{url:'https://ru3vvip5.com/',one:'vv_xru'},
  {url:'http://sps00.com/',one:'vv_xsp'},{url:'https://downjvvip6.com/',one:'vv_xdj'},{url:'https://nas657d-qaqivvip.com/',one:'vv_xnq'},
];
const VVIP_NAME={vv_xnk:'นิเคอิ VVIP เช้า',vv_xnp:'นิเคอิ VVIP บ่าย',vv_xcn:'จีน VVIP เช้า',vv_xcp:'จีน VVIP บ่าย',vv_xhs:'ฮั่งเส็ง VVIP เช้า',vv_xhp:'ฮั่งเส็ง VVIP บ่าย',vv_xtw:'ไต้หวัน VVIP เช้า',vv_xtp:'ไต้หวัน VVIP บ่าย',vv_xuk:'อังกฤษ VVIP',vv_xde:'เยอรมัน VVIP',vv_xru:'รัสเซีย VVIP',vv_xsp:'S&P500 VVIP',vv_xdj:'ดาวโจนส์ VVIP',vv_xnq:'แนสแด็ก100 VVIP'};
// hist=true: ส่งผล 3 วันก่อนหน้าในตารางมาด้วย (status 'hist') กันผลที่ออกดึกแล้วหลุด
async function fetchVVIP(pg,date,known,hist){
  const out=[],mk=(slug,top,low)=>{const it={slug,name:VVIP_NAME[slug]};if(!top)return {...it,status:'wait'};return {...it,top,low,status:known[slug]===top+'-'+low?'old':'new'}};
  for(const S of VVIP_SITES){const want=[S.am,S.pm,S.one].filter(x=>x&&(x in known));if(!want.length)continue;
    let txt='';try{await pg.goto(S.url,{waitUntil:'networkidle2'});await new Promise(z=>setTimeout(z,3000));txt=await pg.evaluate(()=>document.body.innerText)}catch(e){}
    const D=date.replace(/-/g,'/');
    if(hist)for(let i=1;i<=3;i++){const d=dayAdd(date,-i),add=(slug,t,l)=>{if(t&&l)out.push({slug,name:VVIP_NAME[slug],top:t,low:l,date:d,status:'hist'})};
      if(S.one){const m=txt.match(new RegExp(d+'\\s+(\\d{3})\\s+(\\d{2})(?!\\d)'));if(m)add(S.one,m[1],m[2])}
      else{const m=txt.match(new RegExp(d.replace(/-/g,'/')+'\\s+\\S+\\s+(\\d{3})\\s+\\S+\\s+(\\d{2})(?!\\d)(?:\\s+\\S+\\s+(\\d{3})\\s+\\S+\\s+(\\d{2})(?!\\d))?'));if(m){add(S.am,m[1],m[2]);add(S.pm,m[3],m[4])}}}
    if(S.one){const m=txt.match(new RegExp(date+'\\s+(\\d{3})\\s+(\\d{2})(?!\\d)'));if(S.one in known)out.push(mk(S.one,m&&m[1],m&&m[2]))}
    else{const m=txt.match(new RegExp(D+'\\s+\\S+\\s+(\\d{3})\\s+\\S+\\s+(\\d{2})(?!\\d)(?:\\s+\\S+\\s+(\\d{3})\\s+\\S+\\s+(\\d{2})(?!\\d))?'));
      if(S.am in known)out.push(mk(S.am,m&&m[1],m&&m[2]));if(S.pm in known)out.push(mk(S.pm,m&&m[3],m&&m[4]))}}
  return out;
}
// ลาวไชยสมบูรณ์: อ่านตารางผลจากหน้าเว็บ laochaisomboon.com (3 ตัวบน = 3 ตัวท้าย, 2 ตัวล่าง = 2 ตัวหน้าของเลข 5 ตัว · 27 ธ.ค. 69 เจ้าของยืนยัน 50684 = 684-50 ไม่ใช่ช่อง "เลข 2 พิเศษ")
const LAO_MON=['ມັງກອນ','ກຸມພາ','ມີນາ','ເມສາ','ພຶດສະພາ','ມິຖຸນາ','ກໍລະກົດ','ສິງຫາ','ກັນຍາ','ຕຸລາ','ພະຈິກ','ທັນວາ'];
async function fetchChaisomboon(pg,date,known){
  const it={slug:'chaisomboon',name:'ลาวไชยสมบูรณ์'};
  try{await pg.goto('https://laochaisomboon.com/',{waitUntil:'networkidle2'});await pg.waitForFunction(()=>document.querySelectorAll('table tr').length>3,{timeout:20000});
    const rows=await pg.$$eval('table tr',T=>T.map(r=>[...r.cells].map(c=>c.innerText.trim())));
    for(const c of rows){const m=(c[0]||'').match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);if(!m)continue;const mi=LAO_MON.indexOf(m[2]);if(mi<0)continue;
      const d=m[3]+'-'+String(mi+1).padStart(2,'0')+'-'+m[1].padStart(2,'0');if(d!==date)continue;
      const p=c[1];if(!/^\d{5}$/.test(p))break;const top=p.slice(2),l=p.slice(0,2);
      return {...it,top,low:l,full:p,status:known.chaisomboon===top+'-'+l?'old':'new'}}
    return {...it,status:'wait'};
  }catch(e){return {...it,status:'wait'}}
}
// exphuay เข้าไม่ได้ (เช่น ขึ้นหน้าตรวจบอต) ไม่ทำให้แหล่งอื่นหยุด และพัก 30 นาทีก่อนลองใหม่ (กดปุ่มเอง = ลองทันที)
const EX_REST=30*60000;let exRetry=0,exDown='';
async function fetchExphuay(pg,date,known,force){
  if(!force&&Date.now()<exRetry)return [];
  try{const r=await readExphuay(pg,date,known);if(exDown)console.log('['+stamp()+'] exphuay กลับมาใช้ได้แล้ว');exDown='';exRetry=0;return r}
  catch(e){let ti='';try{ti=await pg.title()}catch(_){}
    exDown=/just a moment|security|รอสักครู่/i.test(ti)?'ขึ้นหน้าตรวจบอต':String(e.message||e).slice(0,120);exRetry=Date.now()+EX_REST;
    console.log('['+stamp()+'] exphuay เข้าไม่ได้ ('+exDown+') · ดึงแหล่งอื่นต่อ · ลองใหม่ใน 30 นาที');return []}
}
async function readExphuay(pg,date,known){
    await pg.goto(SITE+'/result',{waitUntil:'networkidle2'});
    await pg.waitForSelector('main li a[href^="/result/"]');
    const list=await pg.$$eval('main li',L=>L.map(l=>{const a=l.querySelector('a[href^="/result/"]');if(!a)return null;const t=l.innerText.split('\n').map(s=>s.replace(/[\u200b-\u200f\u2060]/g,'').trim()).filter(Boolean);return{slug:a.getAttribute('href').slice(8),name:t[0],time:t[1]||'',top:t[2]||'',low:t[3]||''}}).filter(Boolean));
    const out=[];
    for(const it of list){
      if(!(it.slug in known))continue;
      if(!/^\d{3}$/.test(it.top)||!/^\d{2}$/.test(it.low)){out.push({...it,status:'wait'});continue}
      if(known[it.slug]===it.top+'-'+it.low){out.push({...it,status:'old'});continue}
      // ยืนยันวันที่ของงวดจากหน้าผลรายวัน (หน้ารวมอาจค้างผลของเมื่อวาน)
      await pg.goto(SITE+'/result/'+it.slug+'?date='+date,{waitUntil:'networkidle2'});
      const txt=await pg.evaluate(()=>{const e=[...document.querySelectorAll('main *')].find(x=>/ออกเลข/.test(x.textContent)&&x.children.length===0);return e?e.textContent:''});
      const m=txt.match(/ออกเลข\s*(\d{3,6})\s*รางวัล 3 ตัวบน\s*(\d{3})\s*และ 2 ตัวล่าง\s*(\d{2})/);
      if(!m){out.push({...it,status:'nodate'});continue}
      out.push({...it,top:m[2],low:m[3],full:m[1],status:(m[2]+'-'+m[3])===known[it.slug]?'old':'new'});
    }
    return out;
}
// เว็บต้นทางของแต่ละหวย (sources.js): ไม่ต้องพึ่ง exphuay · ได้ผลวันนี้เป็น new/old และย้อนหลัง 7 วันเป็น hist
const {fetchDirect,fetchPages}=require('./sources.js');let dirErr='';
async function fetchOrigin(date,known,hist,pg){
  const S=fs.readFileSync(INDEX,'utf8'),SL=Function('return '+S.match(/const JK_SLUG=(\{[^}]*\})/)[1])(),nm=c=>(S.match(new RegExp('<option value="'+c+'"[^>]*>([^<]*)'))||[])[1]||c,by={};for(const s of Object.keys(known))if(SL[s]&&!by[SL[s]])by[SL[s]]=s;
  const now=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'}).slice(0,16),r=pg?{rows:await fetchPages(pg,new Set(Object.keys(by)),+now.slice(11,13)),err:[],conflict:[]}:await fetchDirect(new Set(Object.keys(by)),now,(c,d)=>{const b=S.match(new RegExp('[{,]'+c+':\\{raw:(?:`([^`]*)`|(\\w+))')),raw=b&&(b[1]||(S.match(new RegExp('const '+b[2]+'\\s*=\\s*`([^`]*)`'))||[])[1])||'';return([...raw.matchAll(/(\d{4}-\d\d-\d\d) (\d{3}) \d\d/g)].map(m=>[m[1],m[2]]).filter(m=>m[0]<d).sort().pop()||[])[1]}),from=dayAdd(date,-7),out=[];
  const e=[...r.err,...r.conflict.map(x=>'ผลขัดกัน '+x)].join(' · ');if(!pg){if(e&&e!==dirErr)console.log('['+stamp()+'] เว็บต้นทางที่อ่านไม่ได้: '+e);dirErr=e}
  for(const x of r.rows){const slug=by[x.code],it={slug,name:nm(x.code),top:x.t,low:x.l,full:x.full};if(x.date===date)out.push({...it,status:!hist&&known[slug]===x.t+'-'+x.l?'old':'new'});else if(hist&&x.date<date&&x.date>=from)out.push({...it,date:x.date,status:'hist'})}
  return out;
}
async function fetchResults(date,known,opt={}){
  const extra=(await fetchFeeds(date,known)).concat(await fetchHanoiV(date,known),await fetchFbLao(date,known));
  try{extra.push(...await fetchOrigin(date,known,opt.hist))}catch(e){console.log('['+stamp()+'] เว็บต้นทาง: '+String(e.message||e).slice(0,120))}
  if(!EDGE)throw new Error('ไม่พบ Microsoft Edge ในเครื่อง');
  const puppeteer=require('puppeteer-core');
  // Edge 158 ปิดตัวเองทันทีเมื่อ puppeteer.launch เปิดให้ จึงเปิด Edge เองแล้วค่อยเชื่อมต่อ
  const cp=require('child_process'),os=require('os'),net=require('net');
  const port=await new Promise(ok=>{const v=net.createServer();v.listen(0,'127.0.0.1',()=>{const n=v.address().port;v.close(()=>ok(n))})});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jk-edge-'));
  const ch=cp.spawn(EDGE,['--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'--remote-debugging-port='+port,'about:blank'],{stdio:'ignore',windowsHide:true});
  let br;for(let i=0;i<60&&!br;i++){await new Promise(z=>setTimeout(z,250));try{br=await puppeteer.connect({browserURL:'http://127.0.0.1:'+port})}catch(e){}}
  const stop=()=>{try{ch.kill()}catch(e){}setTimeout(()=>{try{fs.rmSync(dir,{recursive:true,force:true})}catch(e){}},2000)};
  if(!br){stop();throw new Error('เปิด Edge แบบซ่อนไม่สำเร็จ')}
  try{
    const pg=await br.newPage();pg.setDefaultTimeout(30000);
    if('chaisomboon' in known)extra.push(await fetchChaisomboon(pg,date,known));
    extra.push(...await fetchVVIP(pg,date,known,opt.hist));
    extra.push(...await fetchOrigin(date,known,opt.hist,pg));
    // เปิดหน้าใหม่ให้ exphuay และทำท้ายสุด ถ้าล้มผลจากแหล่งอื่นยังอยู่ครบ
    const px=await br.newPage();px.setDefaultTimeout(30000);
    const ex=await fetchExphuay(px,date,known,opt.force),got=new Set(extra.filter(x=>x.status==='new'||x.status==='old').map(x=>x.slug));
    return ex.filter(x=>!got.has(x.slug)).concat(extra);
  }finally{try{await br.close()}catch(e){}stop()}
}

// ===== บันทึกข้อมูล: ใช้ตรรกะเดียวกับบนเว็บ (lib/store.mjs) · สำรองไฟล์ก่อนทุกครั้ง =====
let store;import(require('url').pathToFileURL(path.join(__dirname,'lib','store.mjs')).href).then(m=>store=m);
// ซิงก์กับ GitHub repo ส่วนตัว (ถ้าตั้งค่าไว้): ดึงของใหม่ก่อนบันทึก แล้วส่งขึ้นหลังบันทึก
const cpx=require('child_process'),HAS_GIT=fs.existsSync(path.join(__dirname,'.git'));
const git=(...a)=>cpx.execFileSync('git',a,{cwd:__dirname,timeout:60000,stdio:'pipe'}).toString();
const hasRemote=()=>{if(!HAS_GIT)return false;try{return git('remote').trim()!==''}catch(e){return false}};
function pull(){if(!hasRemote())return;try{git('pull','--ff-only','--quiet')}catch(e){throw new Error('ดึงข้อมูลล่าสุดจาก GitHub ไม่ได้ (เน็ตหลุดหรือไฟล์ชนกัน): '+String(e.stderr||e.message).trim().slice(0,200))}}
function push(msg){if(!hasRemote())return 'local';try{git('add','site/index.html');git('commit','-m',msg,'--quiet');git('push','--quiet');return 'pushed'}catch(e){return 'บันทึกในเครื่องแล้ว แต่ส่งขึ้น GitHub ไม่ได้: '+String(e.stderr||e.message).trim().slice(0,200)}}
function write(s){fs.mkdirSync(BACKUP,{recursive:true});fs.copyFileSync(INDEX,path.join(BACKUP,'index.'+new Date().toISOString().replace(/[:.]/g,'-')+'.html'));fs.writeFileSync(INDEX,s)}
function saveRows(rows){pull();const [s,done]=store.applyRows(fs.readFileSync(INDEX,'utf8'),rows);if(!done.length)return {saved:done};write(s);return {saved:done,sync:push('บันทึกผล '+done.join(' '))}}
function saveClosed(date,items){pull();const [s,done]=store.applyClosed(fs.readFileSync(INDEX,'utf8'),date,items);if(!done.length)return {saved:done};write(s);return {saved:done,sync:push('บันทึกเลขปิด '+date+' ('+done.length+' หวย)')}}

// ===== ดึงผลอัตโนมัติทุก JK_EVERY นาที (ค่าเริ่มต้น 3) — บันทึกเฉพาะหวยที่ยังไม่มีผลของวันนั้น ไม่ทับผลเดิม · ปิดได้ด้วย JK_AUTO=0 =====
function blockOf(s,code){const m=s.match(new RegExp('[{,]'+code+':\\{raw:(`|RAW\\d*)'));if(!m)return null;let at;
  if(m[1]==='`')at=m.index+m[0].length;else{const d='const '+m[1]+'=`',i=s.indexOf(d);if(i<0)return null;at=i+d.length}return s.slice(at,s.indexOf('`',at))}
function autoPlan(s,date){const SL=Function('return '+s.match(/const JK_SLUG=(\{[^}]*\})/)[1])(),F4=new Set(Function('return '+s.match(/const JK_F4=new Set\((\[[^\]]*\])\)/)[1])());
  const known={},has={};for(const [slug,k] of Object.entries(SL)){const b=blockOf(s,k);if(b==null)continue;
    const L=b.split('\n').map(x=>x.trim().split(/\s+/)).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x[0])).sort((a,b)=>a[0]<b[0]?-1:1),y=L[L.length-1];
    known[slug]=y?y[1]+'-'+y[2]:'';has[k]=L.some(x=>x[0]===date)}return {SL,F4,known,has}}
const bkkDate=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Bangkok'}),stamp=()=>new Date().toLocaleTimeString('th-TH',{timeZone:'Asia/Bangkok',hour12:false});
// ย้อนเก็บผลที่หลุด (เครื่องปิดตอนผลออก ฯลฯ) ของทุกหวย จากหน้า "ผลย้อนหลัง" ของ exphuay: 7 วันล่าสุด ไม่ทับผลเดิม
// ทำตอนเปิดเซิร์ฟเวอร์ แล้วทุก 1 ชั่วโมง · ข้ามถ้าผลเดียวกันอยู่ในวันใกล้ๆ แล้ว (กันวันที่เหลื่อม เช่นหุ้นไทยวันหยุด)
const TH_MON={'ม.ค.':1,'ก.พ.':2,'มี.ค.':3,'เม.ย.':4,'พ.ค.':5,'มิ.ย.':6,'ก.ค.':7,'ส.ค.':8,'ก.ย.':9,'ต.ค.':10,'พ.ย.':11,'ธ.ค.':12};
const BF_EVERY=60*60000,noBackward=new Set();let lastBackfill=0;
const dayAdd=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
async function backfillAll(s,SL,today,force){if(!force&&Date.now()-lastBackfill<BF_EVERY)return [];lastBackfill=Date.now();
  const out=[],from=dayAdd(today,-7),done=new Set();
  for(const [slug,k] of Object.entries(SL)){if(done.has(k)||noBackward.has(slug))continue;const b=blockOf(s,k);if(b==null)continue;
    const have=new Map(b.split('\n').map(x=>x.trim().split(/\s+/)).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x[0])).map(x=>[x[0],x[1]+'-'+x[2]]));
    try{const r=await fetch('https://exphuay.com/backward/'+slug,{headers:{'user-agent':'Mozilla/5.0'}});if(r.status===403||r.status===429||r.status===503){console.log('['+stamp()+'] ย้อนเก็บ: exphuay ไม่ให้เข้า ('+r.status+') หยุดรอบนี้');break}
      if(!r.ok){if(r.status===404)noBackward.add(slug);continue}
      const t=(await r.text()).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');let n=0;
      for(const m of t.matchAll(/\| (\d{1,2}) (\S+) (\d{2}) (\d{3}) (\d{2})(?!\d)/g)){const mo=TH_MON[m[2]];if(!mo)continue;n++;
        const d=(2000+ +m[3]-43)+'-'+String(mo).padStart(2,'0')+'-'+m[1].padStart(2,'0'),v=m[4]+'-'+m[5];
        if(d<from||d>=today||have.has(d)||out.some(x=>x.code===k&&x.date===d))continue;
        if([-3,-2,-1,1,2,3].some(i=>have.get(dayAdd(d,i))===v)){console.log('['+stamp()+'] ย้อนเก็บ: ข้าม '+k+' '+d+' '+v+' (มีผลนี้ในวันใกล้ๆ แล้ว)');continue}
        out.push({code:k,date:d,t:m[4],l:m[5]})}
      if(n){done.add(k)}else noBackward.add(slug);
    }catch(e){}
    await new Promise(r=>setTimeout(r,200))}
  if(out.length)console.log('['+stamp()+'] ย้อนเก็บผลที่หลุด: '+out.map(x=>x.code+' '+x.date).join(', '));
  return out}
// หวยที่ไม่มีเว็บต้นทางตรง (หรือต้นทางลงผลหลังเที่ยงคืน): อ่านผลของ "วันนี้" จากหน้าย้อนหลังเดียวกัน ทุก 10 นาทีหลังเวลาออกผล
// [เวลาเริ่มเช็ก, เฉพาะจันทร์-ศุกร์] · ไม่ทับผลเดิม · ไม่รับผลที่ซ้ำกับ 3 วันก่อนหน้า
const LATE={te:['16:40',1],h07:['17:50'],hm:['18:30'],hn:['19:10'],lp:['19:35'],l13:['21:33'],ru:['22:00',1]},LATE_EVERY=10*60000;let lastLate=0;
async function lateToday(s,SL,today,hhmm,force){if(!force&&Date.now()-lastLate<LATE_EVERY)return [];
  const wd=new Date(today+'T12:00:00Z').getUTCDay(),we=wd===0||wd===6,out=[],need=[];
  for(const [slug,k] of Object.entries(SL)){const L=LATE[k];if(!L||hhmm<L[0]||L[1]&&we)continue;const b=blockOf(s,k);if(b==null)continue;
    const have=new Map(b.split('\n').map(x=>x.trim().split(/\s+/)).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x[0])).map(x=>[x[0],x[1]+'-'+x[2]]));if(!have.has(today))need.push([slug,k,have])}
  if(!need.length)return [];lastLate=Date.now();
  for(const [slug,k,have] of need){if(out.some(x=>x.code===k))continue;
    try{const r=await fetch('https://exphuay.com/backward/'+slug,{headers:{'user-agent':'Mozilla/5.0'},signal:AbortSignal.timeout(15000)});if(r.status===403||r.status===429||r.status===503){console.log('['+stamp()+'] ผลวันนี้จากหน้าย้อนหลัง: exphuay ไม่ให้เข้า ('+r.status+') หยุดรอบนี้');break}
      if(!r.ok)continue;const t=(await r.text()).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      for(const m of t.matchAll(/\| (\d{1,2}) (\S+) (\d{2}) (\d{3}) (\d{2})(?!\d)/g)){const mo=TH_MON[m[2]];if(!mo)continue;
        const d=(2000+ +m[3]-43)+'-'+String(mo).padStart(2,'0')+'-'+m[1].padStart(2,'0'),v=m[4]+'-'+m[5];if(d!==today)continue;
        if([-3,-2,-1].some(i=>have.get(dayAdd(d,i))===v))break;
        out.push({code:k,date:d,t:m[4],l:m[5]});break}
    }catch(e){}
    await new Promise(r=>setTimeout(r,200))}
  if(out.length)console.log('['+stamp()+'] ผลวันนี้จากหน้าย้อนหลัง: '+out.map(x=>x.code+' '+x.t+'-'+x.l).join(', '));
  return out}
async function autoFetch(){if(busy){console.log('['+stamp()+'] ดึงอัตโนมัติ: มีการดึงอยู่แล้ว ข้ามรอบนี้');return}busy=true;
  try{const date=bkkDate();pull();const {SL,F4,known,has}=autoPlan(fs.readFileSync(INDEX,'utf8'),date);
    const want=Object.fromEntries(Object.entries(known).filter(([sl])=>!has[SL[sl]]));const t0=Date.now();
    const items=Object.keys(want).length?await fetchResults(date,want,{hist:true}):[],seen=new Set();
    const rows=items.filter(x=>x.status==='new'&&SL[x.slug]&&!has[SL[x.slug]]&&/^\d{3}$/.test(x.top)&&/^\d{2}$/.test(x.low)).map(x=>{const k=SL[x.slug];return {code:k,date,t:x.top,l:x.low,f:F4.has(k)&&x.full&&String(x.full).length>=4?String(x.full).slice(-4):undefined}}).filter(r=>!seen.has(r.code)&&seen.add(r.code));
    const S0=fs.readFileSync(INDEX,'utf8');
    for(const x of items.filter(x=>x.status==='hist'&&SL[x.slug])){const k=SL[x.slug],b=blockOf(S0,k);if(b==null)continue;
      const have=new Map(b.split('\n').map(l=>l.trim().split(/\s+/)).map(l=>[l[0],l[1]+'-'+l[2]])),v=x.top+'-'+x.low;
      if(have.has(x.date)||[-1,1].some(i=>have.get(dayAdd(x.date,i))===v))continue;
      rows.push({code:k,date:x.date,t:x.top,l:x.low});console.log('['+stamp()+'] ย้อนเก็บจากเว็บต้นทาง: '+k+' '+x.date+' '+v)}
    rows.push(...await backfillAll(S0,SL,date));
    const hhmm=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'}).slice(11,16);rows.push(...(await lateToday(S0,SL,date,hhmm)).filter(x=>!rows.some(r=>r.code===x.code&&r.date===x.date)));
    if(!rows.length){let dirty='';try{dirty=hasRemote()?git('status','--porcelain','site/index.html').trim():''}catch(e){}if(dirty){console.log('['+stamp()+'] ดึงอัตโนมัติ: ยังไม่มีผลใหม่ · ส่งการแก้ไขที่ค้างอยู่ (ตัวเปิด ฯลฯ) · '+push('อัปเดตตัวเปิด/หน้าเว็บ'))}else console.log('['+stamp()+'] ดึงอัตโนมัติ: ยังไม่มีผลใหม่');return}
    const j=saveRows(rows);console.log('['+stamp()+'] ดึงอัตโนมัติ: บันทึก '+j.saved.length+' หวย ('+j.saved.join(' ')+') · '+(j.sync||'')+' · '+Math.round((Date.now()-t0)/1000)+' วิ')}
  catch(e){console.log('['+stamp()+'] ดึงอัตโนมัติไม่สำเร็จ: '+String(e.message||e).slice(0,200))}
  finally{busy=false}}
const EVERY=Math.max(1,Math.min(60,parseInt(process.env.JK_EVERY,10)||3)); // ดึงทุกกี่นาที (ตั้งได้ด้วย JK_EVERY) · ข้ามหวยที่มีผลวันนี้แล้ว
function scheduleAuto(){const n=new Date(),ms=(EVERY-n.getMinutes()%EVERY)*60000-n.getSeconds()*1000-n.getMilliseconds()+5000;setTimeout(()=>{autoFetch().finally(scheduleAuto)},ms)}
if(process.env.JK_AUTO!=='0'){scheduleAuto();console.log('ดึงผลอัตโนมัติ: เปิดอยู่ (ทุก '+EVERY+' นาที เฉพาะหวยที่ยังไม่มีผลวันนี้)')}
if(process.argv.includes('--auto-once'))setTimeout(autoFetch,1500);

http.createServer(async(q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);
if(p.startsWith('/api/')){
  if(q.method!=='POST'||!sameOrigin(q))return json(r,403,{error:'forbidden'});
  try{const b=await readBody(q);
    if(p==='/api/fetch'){if(busy)return json(r,429,{error:'กำลังดึงอยู่ รอสักครู่'});busy=true;
      try{const items=await fetchResults(String(b.date),b.known||{},{force:true});return json(r,200,{items,exDown})}finally{busy=false}}
    if(p==='/api/save')return json(r,200,saveRows(b.rows||[]));
    if(p==='/api/saveClosed')return json(r,200,saveClosed(String(b.date),b.items));
    return json(r,404,{error:'not found'});
  }catch(e){return json(r,500,{error:String(e.message||e)})}
}
if(p.endsWith('/'))p+='index.html';
const f=path.join(root,p);if(!f.startsWith(root)||/node_modules|package/.test(p)){r.writeHead(403);return r.end()}
fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end('not found')}r.writeHead(200,{'content-type':type[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)})
}).listen(port,'127.0.0.1',()=>console.log('JellyKitty: http://127.0.0.1:'+port));
