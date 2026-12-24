// ดึงผลจากเว็บต้นทางของแต่ละหวยโดยตรง (ไม่ผ่าน exphuay) · คืน [{code,date,t,l,full}] ทั้งวันนี้และย้อนหลังเท่าที่เว็บให้มา
// 16 ธ.ค. 69: เพิ่มเพราะ exphuay ขึ้นหน้าตรวจบอต ทุกแหล่งเทียบกับผลเดิมในแอปแล้วก่อนเปิดใช้
const D5=/^\d{5}$/,ISO=/^\d{4}-\d\d-\d\d$/;
const get=async(u,text)=>{const r=await fetch(u,{headers:{referer:new URL(u).origin+'/','user-agent':'results-checker/1.0'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error(r.status);return text?r.text():r.json()};
const dmy=s=>{const m=String(s||'').match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
const prev=d=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);
// 2 ตัวล่างของลาว = 2 ตัวหน้า ยกเว้น 4 หวยนี้ใช้หลักที่ 2-3 (เทียบกับผลเดิมแล้ว)
const MID=new Set(['lk','l12','l07','l13']);
const lao=(code,date,n)=>{n=String(n||'');return /^\d{5,6}$/.test(n)&&ISO.test(date)?[{code,date,t:n.slice(-3),l:MID.has(code)?n.slice(1,3):n.slice(0,2),full:n}]:[]};
const two=(code,date,a,b)=>{a=String(a||'');b=String(b||'');return D5.test(a)&&D5.test(b)&&ISO.test(date)?[{code,date,t:a.slice(-3),l:b.slice(-2),full:a}]:[]};
const idx=(code,date,p,c)=>{const a=Math.abs(parseFloat(p)),b=Math.abs(parseFloat(c));if(p===''||c===''||p==null||c==null||!isFinite(a)||!isFinite(b)||!a||!ISO.test(date))return[];return[{code,date,t:a.toFixed(2).replace('.','').slice(-3),l:b.toFixed(2).slice(-2)}]};
const LAO={l01:'https://api.laopatuxay.com',l02:'https://api.laosantipap.com',l03:'https://api.laocitizen.com',l04:'https://api.laoextra.com',ls:'https://api.lao-tv.com',l08:'https://api.laoshd.com/api',l09:'https://api.laostars.com',lk:'https://public-api.laounion.com',l11:'https://hi.lotterylaosasean.com',l12:'https://api.laounionvip.com',l14:'https://api.laostars-vip.com',l15:'https://api.lao-redcross.com'};
const HANOI={h02:'https://gg.hanoiasean.com/api/result',h03:'https://api.xosohd.com/result',h04:'https://api.minhngocstar.com/result',h05:'https://api.minhngoctv.com/result',h06:'https://api.xosoredcross.com/result',h08:'https://api.xosounion.com/api/result',hd:'https://api.xosodevelop.com/api/result',h13:'https://api.xosoextra.com/result',jv:'https://api.dowjonespowerball.com/result?draw=',djs:'https://api.dowjonestar.com/result?draw='};
const VIP={jp:['nv','nw'],cn:['cn','cv'],hk:['hv','hw'],tw:['','tv'],kr:['','kv'],sg:['','sv']};
const TVS={1:'whk',2:'wlo',3:'whn',4:'wvt',5:'wlb',6:'wsl',14:'l07',15:'l05'},TVX={7:['wnk','wnp'],8:['whs','whp'],9:['wcn','wcp'],10:['wdj'],11:['wuk'],12:['wde'],13:['wru']};
const VNP={h01:['https://xsktvn.com/data.xsktvn.com','hanoi'],h10:['https://xosokqx.com/18/api.xosokqx.com','vietnam'],h11:['https://xosokqx.com/19/api.xosokqx.com','vietnam']};
// ช่องที่ 5 = เวลาซื้อขายล่าสุดของ CNBC ต้องถึงเวลานี้ก่อน (สิงคโปร์มีประมูลปิด 17:00–17:06 ราคาก่อนหน้านั้นยังไม่ใช่ราคาปิด)
// หุ้นปกติ: ราคาปิดดัชนีจริงจาก eastmoney (เทียบผลเดิม 2 เดือนแล้ว) · ปิดวันนี้รับหลังเวลาที่กำหนดของตลาดนั้น และต้องตรงกับ CNBC ด้วยถ้ามี
const DAY={np:['100.N225','Asia/Tokyo','15:50','.N225'],cp:['0.399001','Asia/Shanghai','15:15','.SZI'],hp:['100.HSI','Asia/Hong_Kong','16:25','.HSI'],sg:['100.STI','Asia/Singapore','17:30','.STI','17:01'],ind:['100.SENSEX','Asia/Kolkata','16:00'],uk:['100.FTSE','Europe/London','16:50','.FTSE'],de:['100.GDAXI','Europe/Berlin','17:50'],dj:['100.DJIA','America/New_York','16:50','.DJI']};
// ปิดเช้า = แท่งนาทีสุดท้ายก่อนพัก (เวลาจีน)
const NOON={nk:['100.N225','10:30','09:35'],cs:['0.399001','11:30','10:35'],hs:['100.HSI','12:00','11:05']};
const local=tz=>new Date().toLocaleString('sv-SE',{timeZone:tz}).slice(0,16);
const bars=async(id,klt,n)=>(((await get('https://push2his.eastmoney.com/api/qt/stock/kline/get?secid='+id+'&klt='+klt+'&fqt=0&lmt='+n+'&end=20500101&fields1=f1&fields2=f51,f53,f60')).data||{}).klines||[]).map(x=>x.split(','));
const cnbc=async s=>{const Q=((await get('https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols='+s+'&requestMethod=itv&noform=1&partnerId=2&fund=1&output=json')).FormattedQuoteResult||{}).FormattedQuote,q=Array.isArray(Q)?Q[0]:Q||{},n=v=>parseFloat(String(v).replace(/,/g,''));return{last:n(q.last),prev:n(q.previous_day_closing),date:String(q.last_time).slice(0,10),tm:String(q.last_time).slice(11,16)}};
const diff=(a,b)=>+(+a).toFixed(2)-+(+b).toFixed(2);
// เวลาผลออก (ไทย) · รอบแรกของวันถามทุกเว็บเพื่อเก็บของที่หลุด จากนั้นถามเฉพาะหวยที่ถึงเวลาแล้ว
const DUE={nk:'09:35',cs:'10:35',hs:'11:05',np:'13:50',kr:'13:45',cp:'14:15',hp:'15:25',sg:'16:30',ind:'17:30',eg:'19:00',tw:'12:36',l01:'05:45',l02:'06:45',l03:'07:45',l04:'08:30',l05:'08:30',l06:'09:00',ls:'10:30',l07:'12:00',l08:'13:45',l09:'15:45',lk:'20:30',l11:'21:00',l12:'21:30',l13:'21:30',l14:'22:00',l15:'23:30',h02:'09:30',h03:'11:30',h04:'12:30',h05:'14:30',h06:'16:30',h08:'17:30',hd:'19:30',h13:'22:30',uv:'21:50',dv:'22:50',rv:'23:50',wsl:'05:15',wlb:'06:15',wvt:'07:15',wlo:'08:15',whk:'12:15',whn:'16:15',wuk:'21:15',wde:'22:15',wru:'23:15'};
let firstDay='';
// now = "YYYY-MM-DD HH:MM" เวลาไทย · ไม่รับผลก่อนถึงเวลาประกาศ
async function fetchDirect(want,now,before){
  const day=now.slice(0,10),all=!want||firstDay!==day;if(want)firstDay=day;const W=c=>!want||want.has(c)&&(all||!DUE[c]||now.slice(11)>=DUE[c]),out=[],err=[],J=[],run=(codes,f)=>{codes=codes.filter(Boolean);if(codes.some(W))J.push(f().then(r=>out.push(...r.filter(x=>W(x.code))),e=>err.push(codes.join('/')+' '+String(e.cause&&e.cause.code||e.message||e).slice(0,40))))};
  const due=t=>!!t&&String(t).slice(0,16)<=now;
  for(const[c,b]of Object.entries(LAO))run([c],async()=>{const j=await get(b+'/result'),d=j.data||{},r=due(d.show_result)?lao(c,d.lotto_date,(d.results||{}).digit5):[];try{const h=await get(b+'/history');for(const x of h.data||[])r.push(...lao(c,x.lotto_date,(x.results||{}).digit5))}catch(e){}return r});
  for(const[c,u]of Object.entries(HANOI))run([c],async()=>{const d=(await get(u)).data||{},p=d.results||{};return due(d.show_1st)?two(c,d.lotto_date,p.prize_1st,p.prize_2nd):[]});
  run(['uv','dv','rv'],async()=>{const d=(await get('https://gcp.lottosuperrich.com/result')).data||{};return[['gb','uv'],['de','dv'],['ru','rv']].flatMap(([a,c])=>{const x=d[a]||{},p=x.results||{};return due(x.show_1st)?two(c,x.lotto_date,p.prize_1st,p.prize_2nd):[]})});
  for(const[k,cs]of Object.entries(VIP))run(cs,async()=>{const r=[];
    for(const x of (await get('https://api.stocks-vip.com/api/history/'+k)).data||[])['r1','r2'].forEach((q,i)=>{const a=x[q]||{};if(cs[i]&&/^\d{3}$/.test(a.prize_1st)&&/^\d{2}$/.test(a.prize_2nd))r.push({code:cs[i],date:x.date,t:a.prize_1st,l:a.prize_2nd})});
    const d=(await get('https://api.stocks-vip.com/api/'+k)).data||{};['r1','r2'].forEach((q,i)=>{const a=(d.results||{})[q];if(cs[i]&&a&&/^\d{3}$/.test(a.prize_1st)&&/^\d{2}$/.test(a.prize_2nd))r.push({code:cs[i],date:d.date,t:a.prize_1st,l:a.prize_2nd})});
    for(const p of [].concat(d.prices||[])){const n=String(p&&p.note||'');if(!p||!p.available||!/close/i.test(n))continue;const c=/morning/i.test(n)?cs[0]:cs[1];if(c)r.push(...idx(c,d.date,p.price,p.diff))}
    return r});
  for(const[n,c]of Object.entries(TVS))run([c],async()=>(await get('https://api-tvs.com/list-v2/'+n)).flatMap(x=>{if(!due(x.datetime))return[];const d=x.datetime.slice(0,10);if(n==='1')return /^\d{6}$/.test(x.six)?[{code:c,date:d,t:x.six.slice(3),l:x.six.slice(2,4),full:x.six}]:[];return n==='3'?two(c,d,x.five,x.five2):lao(c,d,x.five)}));
  for(const[n,cs]of Object.entries(TVX))run(cs,async()=>(await get('https://api-tvs.com/list-v2/'+n)).flatMap(x=>{if(!due(x.datetime))return[];const d0=x.datetime.slice(0,10),d=+x.datetime.slice(11,13)<4?prev(d0):d0;return idx(cs[0],d,x.threeall,x.twoall).concat(cs[1]?idx(cs[1],d,x.threeall2,x.twoall2):[])}));
  for(const[c,[u,p]]of Object.entries(VNP))run([c],async()=>{const j=await get(u);return two(c,dmy(j[p+'_date']),j[p+'_DB'],j[p+'_1p'])});
  run(['l13'],async()=>(await get('https://laosviplot.com/lastlottery')).flatMap(x=>lao('l13',dmy(x.DATE),x.NUMBER)));
  run(['l06'],async()=>{const r=(await get('https://www.laopattanamorning.com/lastlottery')).flatMap(x=>lao('l06',dmy(x.DATE),x.NUMBER)),j=await get('https://www.laopattanamorning.com/ltresult'),n=[0,1,2,3,4,5].map(i=>j['lotto_'+i]).join('');return /^\d{6}$/.test(n)?r.concat(lao('l06',dmy(j.date),n)):r});
  run(['eu'],async()=>{const j=await get('https://www.euluckynumber.com/result');return two('eu',dmy(j.lotto_date),j.prize_1st,j.prize_2nd).concat((await get('https://www.euluckynumber.com/lastprize')).flatMap(x=>two('eu',dmy(x.lotto_date),x.prize_1st,x.prize_2nd)))});
  run(['h09'],async()=>{const j=await get('https://www.xsthm.com/result'),I=j.items||[];return I.length===27&&I.every(x=>/^\d+$/.test(x))?two('h09',dmy(j.label),I[26],I[0]):[]});
  run(['hn'],async()=>{const j=await get('https://www.mlnhngoc.net/mlnhngoc'),i=j.item||{};return two('hn',dmy(j.label),i.no1,i.no2)});
  run(['hm'],async()=>{const j=await get('https://www.mlnhngoc.net/xo-so-truc-tiep/minhngocs'),L=j.lotData||{};return two('hm',j.resultDate,(L.DB||[])[0],(L['1']||[])[0])});
  for(const[c,[id,tz,gate,cs,fin]]of Object.entries(DAY))run([c],async()=>{const b=await bars(id,101,9),l=local(tz),r=[];
    for(let i=1;i<b.length;i++){const[d,p]=b[i];if(d===l.slice(0,10)){if(l.slice(11)<gate)continue;if(cs){const q=await cnbc(cs);if(q.date!==d||Math.abs(q.last-p)>=0.015||fin&&q.tm<fin)continue}}if(d<=l.slice(0,10))r.push(...idx(c,d,p,diff(p,b[i-1][1])))}return r});
  for(const[c,[id,hm,gate]]of Object.entries(NOON))run([c],async()=>{const D=await bars(id,101,9);return(await bars(id,1,600)).flatMap(([z,p])=>{const d=z.slice(0,10),pr=D.filter(x=>x[0]<d).pop();return z.slice(11)===hm&&pr&&(d<day||now.slice(11)>=gate)?idx(c,d,p,diff(p,pr[1])):[]})});
  // เกาหลี = ดัชนี KTOP30 · CNBC ต้องตรงกับ Yahoo · 22 ธ.ค. 69: ต้องรอให้ CNBC (ข้อมูลหน่วง) แสดงราคาหลังประมูลปิด 15:20–15:30 ก่อน ไม่งั้นได้ราคาก่อนปิดจริง (16–21 ธ.ค. ผิดเพราะเรื่องนี้) · 24 ธ.ค. 69: ข้อมูลหน่วง 20 นาที เวลา 15:45 ยังเห็นราคา 15:25 จึงรอถึง 16:05
  run(['kr'],async()=>{const l=local('Asia/Seoul'),q=await cnbc('.KTOP30'),y=(await get('https://query1.finance.yahoo.com/v8/finance/chart/KTOP30.KS?interval=1d&range=1d')).chart.result[0].meta;return(q.date<l.slice(0,10)||q.date===l.slice(0,10)&&l.slice(11)>='16:05'&&q.tm>='15:25')&&Math.abs(q.last-y.regularMarketPrice)<0.015?idx('kr',q.date,q.last,diff(q.last,q.prev)):[]});
  // อียิปต์ = EGX30 · TradingView ให้ทศนิยมหยาบ จึงใช้ปิดก่อนหน้าจากผลในแอปมาเติมทศนิยม ถ้าไม่ตรงกันไม่รับ
  if(before)run(['eg'],async()=>{const l=local('Africa/Cairo'),q=await cnbc('.EGX30'),v=await get('https://scanner.tradingview.com/symbol?symbol=EGX:EGX30&fields=close,close%5B1%5D,time'),b=before('eg',q.date);
    if(q.date===l.slice(0,10)&&l.slice(11)<'15:30'||new Date(v.time*1e3).toISOString().slice(0,10)!==q.date||Math.abs(q.last-v.close)>0.1||!b)return[];
    const base=Math.floor(v['close[1]']/10)*10,p=[-10,0,10].map(k=>base+k+ +b/100).find(x=>Math.abs(x-v['close[1]'])<0.1);return p?idx('eg',q.date,q.last,diff(q.last,p)):[]});
  // ไต้หวัน: ดัชนี TAIEX จากตลาดหลักทรัพย์ไต้หวันโดยตรง รับหลังตลาดปิด 13:35 เวลาไต้หวัน
  run(['tw'],async()=>{const x=(await get('https://www.twse.com.tw/res/data/zh/home/marquee.json')).mi.taiex,m=String(x.datetime).match(/^(\d{4})\/(\d\d)\/(\d\d) (\d\d:\d\d)/);return m&&m[4]>='13:30'&&now.slice(11)>='12:36'?idx('tw',m[1]+'-'+m[2]+'-'+m[3],x.index,x.diff):[]});
  await Promise.all(J);
  const seen=new Map(),bad=new Set();for(const x of out){const k=x.code+x.date,v=x.t+'-'+x.l;if(!seen.has(k))seen.set(k,x);else if(seen.get(k).t+'-'+seen.get(k).l!==v)bad.add(k)}
  return{rows:[...seen].filter(([k])=>!bad.has(k)).map(([,x])=>x),err,conflict:[...bad]};
}
// ฮานอย 4D และฮานอยดึก: อ่านจากข้อความบนหน้าเว็บ (ต้องเปิดด้วยเบราว์เซอร์)
const PAGES={h12:{url:'https://www.ketqua4d.org/',re:/(?:thêm|4d)[^\d]{0,20}(\d{1,2}\/\d{1,2}\/\d{4})[\s\S]{0,30}?Đặc biệt\s+(\d{5})\s+Giải nhất\s+(\d{5})(?!\d)/},h14:{url:'https://xsdky.net/',re:/đêm khuya\s+(\d{1,2}-\d{1,2}-\d{4})[\s\S]{0,30}?G\.ĐB\s+(\d{5})\s+G\.1\s+(\d{5})(?!\d)/}};
async function fetchPages(pg,want,hour){const out=[];for(const[c,P]of Object.entries(PAGES)){if(!want.has(c)||hour>=9&&hour<19)continue;try{await pg.goto(P.url,{waitUntil:'networkidle2'});const m=(await pg.evaluate(()=>document.body.innerText)).normalize("NFC").match(P.re);if(m)out.push(...two(c,dmy(m[1]),m[2],m[3]))}catch(e){}}return out}
module.exports={fetchDirect,fetchPages};
