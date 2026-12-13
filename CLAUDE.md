# JellyKitty: notes for Claude

JellyKitty is a private lottery-statistics web app. It is one page, `site/index.html`, and all of its data lives inside that page.

- **On the computer:** `node serve.js` runs it at http://127.0.0.1:5330.
- **Online:** a Cloudflare Worker (`wrangler.jsonc`, `src/worker.js`) serves only `site/` at https://jellykitty29.wipawan-wpb.workers.dev. It is view-only by link (paste and fetch buttons are hidden online). Results are entered on the computer, and serve.js pushes them. Online saving code (needs `SAVE_PIN` + `GITHUB_TOKEN` secrets) exists but is not set up.
- **Saving online:** `functions/api/[[path]].js` commits `site/index.html` to the private GitHub repo.

Background notes from earlier sessions are in `docs/claude-memory/`. Read `MEMORY.md` there first.

## Files
- `site/index.html` holds the app and all its data.
  - Result rows are `YYYY-MM-DD ttt ll` inside the `RAW*` blocks or inline `k:{raw:\`…\`}` blocks.
  - Openings are in `const OP={…}`.
  - Closed numbers are in `const CLOSED={…}` (one line of JSON).
- `lib/store.mjs` has the save logic (`applyRows`, `applyClosed`). The local server and the online function both use it.
- `serve.js` is the local server. It also has the ExpHuay fetch button, which uses hidden Edge and only works on the computer. If a git remote is set, it runs `git pull` before saving and `git push` after.
- `functions/api/[[path]].js` is the Cloudflare Pages Function for `/api/save` and `/api/saveClosed`. It refuses to save without the save PIN or a Cloudflare Access user.

## Rules the user set
- Reply in Thai and refer to the user neutrally. End result reports with: "ทั้งหมดนี้เป็นสถิติย้อนหลัง ไม่ใช่การทำนายค่ะ".
- The user bets real money. Be honest that the formula's edge is tiny, about random. Never oversell it.
- Never overwrite an existing result. If only the lower number is given, don't record it; ask for the 3-digit top.
- Remove a lottery's opening from `OP` once its result is recorded. Openings are not results. Say "ตัวเปิดมีเลขในวินกี่ตัว", never "เข้า". Hanoi images headed "TIẾP XỔ SỐ" are live openings, not results.
- Win hit: a 2-digit number with two different digits, both in the 6-digit win, on the top's last 2 digits or the lower. Rut only uses 2-digit numbers.
- Always check predictions with the last 30 draws only (`rows.filter(x=>x.d<d).slice(-30)`).
- Change the formula only when the evidence clears z ≥ 2.58. When a change is approved, apply it to every page that depends on it.
- Closed numbers stay out of "สรุปพร้อมส่ง", except lower closed numbers that are "เด่น + ชนวิน".
- Keep it private. Never make the repo public, publish it as an artifact, or put it in any team repo. Keep personal details out of the repo.
- Before editing `site/index.html`, make a backup. Use scripts that check each anchor appears exactly once.
