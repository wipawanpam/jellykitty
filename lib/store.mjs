// ตรรกะบันทึกข้อมูลลง site/index.html — ใช้ร่วมกันทั้งเซิร์ฟเวอร์ในเครื่อง (serve.js) และบนเว็บ (functions/api)
// รับข้อความ index.html เดิม แล้วคืน [ข้อความใหม่, รายการรหัสหวยที่บันทึก]

// บันทึกผล: ใส่บรรทัด "YYYY-MM-DD ttt ll" ลงในบล็อกข้อมูลของหวย และลบตัวเปิด (OP) ของหวยนั้น
export function applyRows(s, rows) {
  const done = [];
  for (const r of rows) {
    if (!/^[a-z0-9]{2,4}$/.test(r.code) || !/^\d{4}-\d\d-\d\d$/.test(r.date) || !/^\d{3}$/.test(r.t) || !/^\d{2}$/.test(r.l) || (r.f && !/^\d{4}$/.test(r.f)))
      throw new Error('ข้อมูลไม่ถูกต้อง: ' + JSON.stringify(r));
    const m = s.match(new RegExp('[{,]' + r.code + ':\\{raw:(`|RAW\\d*)'));
    if (!m) throw new Error('ไม่พบหวย ' + r.code);
    let at;
    if (m[1] === '`') at = m.index + m[0].length;
    else { const d = 'const ' + m[1] + '=`', i = s.indexOf(d); if (i < 0) throw new Error('ไม่พบ ' + m[1]); at = i + d.length; }
    const end = s.indexOf('`', at), blk = s.slice(at, end), line = r.date + ' ' + r.t + ' ' + r.l + (r.f ? ' ' + r.f : '');
    const re = new RegExp('^' + r.date + ' .*$', 'm');
    s = s.slice(0, at) + (re.test(blk) ? blk.replace(re, line) : line + '\n' + blk) + s.slice(end);
    s = s.replace(/const OP=\{[^}]*\}/, o => o.replace(new RegExp(r.code + ':\\[[^\\]]*\\],?'), '').replace(/,\}/, '}'));
    done.push(r.code);
  }
  return [s, done];
}

// บันทึกเลขปิด: เพิ่มเฉพาะหวยที่ยังไม่มีของวันนั้น (ไม่ทับของเดิม)
export function applyClosed(s, date, items) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error('วันที่ไม่ถูกต้อง');
  const m = s.match(/const CLOSED=(\{.*?\});\n/);
  if (!m) throw new Error('ไม่พบ CLOSED');
  const C = JSON.parse(m[1]); C[date] = C[date] || {}; const done = [];
  for (const [k, v] of Object.entries(items || {})) {
    if (!/^[a-z0-9]{2,4}$/.test(k) || !/^[บล\d ]+$/.test(v) || !/\d\d/.test(v)) throw new Error('ข้อมูลไม่ถูกต้อง: ' + k);
    if (C[date][k]) continue;
    C[date][k] = v.trim().replace(/\s+/g, ' '); done.push(k);
  }
  const C2 = {}; Object.keys(C).sort().forEach(d => C2[d] = C[d]);
  return [s.replace(m[0], 'const CLOSED=' + JSON.stringify(C2) + ';\n'), done];
}
