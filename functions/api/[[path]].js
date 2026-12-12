// Cloudflare Pages Function: บันทึกผล/เลขปิดจากเว็บ (รวมถึงมือถือ) โดยแก้ site/index.html ใน GitHub repo ส่วนตัว
// ตั้งค่าใน Cloudflare (Settings → Variables and Secrets):
//   GITHUB_TOKEN  = fine-grained token ที่ให้สิทธิ์ Contents: Read and write เฉพาะ repo นี้ (ตั้งเป็น Secret)
//   GITHUB_REPO   = ชื่อบัญชี/ชื่อ repo เช่น yourname/jellykitty
//   GITHUB_BRANCH = main (ไม่ใส่ก็ได้)
// ทั้งเว็บต้องล็อกด้วย Cloudflare Access — ถ้าไม่มีหัวข้อมูลผู้ใช้จาก Access จะไม่ยอมให้บันทึก
import { applyRows, applyClosed } from '../../lib/store.mjs';

const json = (o, c = 200) => new Response(JSON.stringify(o), { status: c, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
const b64e = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };

export async function onRequest({ request, env, params }) {
  const p = '/' + [].concat(params.path || []).join('/');
  if (request.method !== 'POST' || request.headers.get('x-jk') !== '1') return json({ error: 'forbidden' }, 403);
  const who = request.headers.get('cf-access-authenticated-user-email');
  if (!who) return json({ error: 'ต้องเข้าเว็บผ่าน Cloudflare Access ก่อนจึงจะบันทึกได้' }, 403);
  if (p === '/fetch') return json({ error: 'ปุ่มดึงผลอัตโนมัติใช้ได้เฉพาะในคอม · บนเว็บ/มือถือให้ใช้ 📋 วางผล' }, 501);
  if (p !== '/save' && p !== '/saveClosed') return json({ error: 'not found' }, 404);
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: 'ยังไม่ได้ตั้งค่า GITHUB_TOKEN / GITHUB_REPO ใน Cloudflare' }, 500);
  const b = await request.json().catch(() => ({}));
  const branch = env.GITHUB_BRANCH || 'main';
  const url = 'https://api.github.com/repos/' + env.GITHUB_REPO + '/contents/site/index.html';
  const H = { authorization: 'Bearer ' + env.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'jellykitty', 'x-github-api-version': '2022-11-28' };
  for (let attempt = 0; attempt < 3; attempt++) {
    const g = await fetch(url + '?ref=' + branch, { headers: H });
    if (!g.ok) return json({ error: 'อ่านข้อมูลจาก GitHub ไม่ได้ (' + g.status + ')' }, 502);
    const f = await g.json();
    let s = b64d(f.content), done, msg;
    try {
      if (p === '/save') { [s, done] = applyRows(s, b.rows || []); msg = 'บันทึกผล ' + done.join(' '); }
      else { [s, done] = applyClosed(s, String(b.date), b.items); msg = 'บันทึกเลขปิด ' + b.date + ' (' + done.length + ' หวย)'; }
    } catch (e) { return json({ error: String(e.message || e) }, 400); }
    if (!done.length) return json({ saved: [], online: true });
    const u = await fetch(url, { method: 'PUT', headers: H, body: JSON.stringify({ message: msg + ' · จากเว็บ', content: b64e(s), sha: f.sha, branch }) });
    if (u.ok) return json({ saved: done, online: true });
    if (u.status !== 409 && u.status !== 422) return json({ error: 'บันทึกขึ้น GitHub ไม่ได้ (' + u.status + ')' }, 502);
  }
  return json({ error: 'มีการแก้ไขพร้อมกัน ลองกดบันทึกอีกครั้ง' }, 409);
}
