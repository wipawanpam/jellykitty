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
async function fetchResults(date,known){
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

http.createServer(async(q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);
if(p.startsWith('/api/')){
  if(q.method!=='POST'||!sameOrigin(q))return json(r,403,{error:'forbidden'});
  try{const b=await readBody(q);
    if(p==='/api/fetch'){if(busy)return json(r,429,{error:'กำลังดึงอยู่ รอสักครู่'});busy=true;
      try{return json(r,200,{items:await fetchResults(String(b.date),b.known||{})})}finally{busy=false}}
    if(p==='/api/save')return json(r,200,saveRows(b.rows||[]));
    if(p==='/api/saveClosed')return json(r,200,saveClosed(String(b.date),b.items));
    return json(r,404,{error:'not found'});
  }catch(e){return json(r,500,{error:String(e.message||e)})}
}
if(p.endsWith('/'))p+='index.html';
const f=path.join(root,p);if(!f.startsWith(root)||/node_modules|package/.test(p)){r.writeHead(403);return r.end()}
fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end('not found')}r.writeHead(200,{'content-type':type[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)})
}).listen(port,'127.0.0.1',()=>console.log('JellyKitty: http://127.0.0.1:'+port));
