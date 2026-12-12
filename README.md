# JellyKitty 🐱

เว็บสถิติหวยส่วนตัว · repo นี้ต้องเป็น **Private** เท่านั้น

## ใช้ในคอม
```
npm install
node serve.js
```
เปิด http://127.0.0.1:5330 · ปุ่ม 🔄 ดึงผลวันนี้ ใช้ได้เฉพาะในคอม (ต้องมี Microsoft Edge)
บันทึกผลในคอมแล้ว ระบบจะส่งขึ้น GitHub ให้อัตโนมัติ และเว็บออนไลน์จะอัปเดตเองใน 1–2 นาที

## ใช้ในมือถือ / เว็บออนไลน์
เปิดลิงก์ `https://<ชื่อโปรเจกต์>.pages.dev` → ใส่อีเมลที่อนุญาต → ใส่รหัสที่ได้ทางอีเมล
ใส่ผลหรือเลขปิดด้วยปุ่ม 📋 วางผล/เลขปิด ได้ตามปกติ (หน้าเว็บจะอัปเดตใน 1–2 นาทีหลังบันทึก)

## ตั้งค่าครั้งแรก (Cloudflare)
1. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → เลือก repo นี้
   - Framework preset: None · Build command: (เว้นว่าง) · Build output directory: `site`
2. Settings → Variables and Secrets (Production)
   - `GITHUB_REPO` = `ชื่อบัญชี/ชื่อ repo`
   - `GITHUB_TOKEN` (เลือกแบบ Secret) = GitHub fine-grained token: Repository access = เฉพาะ repo นี้ · Permissions → Contents = Read and write
3. Zero Trust → Access → Applications → Add → Self-hosted
   - Domain: `<ชื่อโปรเจกต์>.pages.dev` (และ `*.<ชื่อโปรเจกต์>.pages.dev`)
   - Policy: Allow · Include → Emails → อีเมลของคุณ (และคนที่อนุญาต)
4. Deploy ใหม่ 1 ครั้งหลังตั้งค่าตัวแปร

## โครงสร้าง
- `site/` หน้าเว็บ (ขึ้นออนไลน์เฉพาะโฟลเดอร์นี้)
- `functions/api/` ระบบบันทึกบนเว็บ (Cloudflare Pages Functions)
- `lib/store.mjs` ตรรกะบันทึกข้อมูลที่ใช้ร่วมกัน
- `serve.js` เซิร์ฟเวอร์ในคอม
- `CLAUDE.md`, `docs/claude-memory/` บันทึกสำหรับ Claude (ใช้ต่อกับแอคเคาน์อื่นได้)
