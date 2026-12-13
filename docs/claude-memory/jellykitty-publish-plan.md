---
name: jellykitty-publish-plan
description: "JellyKitty is in private GitHub repo wipawanpam/jellykitty (pushed 2026-12-12); hosting via Cloudflare Pages + Access, set up by the user"
metadata:
  node_type: memory
  type: project
  originSessionId: dd103948-3c2c-416d-881f-b5117ecbd695
  modified: 2026-12-12T10:23:30.622Z
---

On 2026-12-12 the user asked to put JellyKitty online (mobile too, with result entry on mobile) and to move everything to their personal accounts.

**Done**
- Private repo `wipawanpam/jellykitty` on the user's personal GitHub. gh is signed in as wipawanpam. Commits use the GitHub noreply email, never the real one.
- Layout:
  - `site/index.html` holds the app and data; this folder is the deploy output.
  - `lib/store.mjs` has the shared save logic.
  - `functions/api/[[path]].js` is the Cloudflare Pages Function that commits `site/index.html` through the GitHub API. It needs the `GITHUB_TOKEN` and `GITHUB_REPO` env vars and the Cloudflare Access header.
  - `serve.js` is the local server. It serves `site/`, runs `git pull --ff-only` before saving and commits and pushes after.
- `CLAUDE.md` and `docs/claude-memory/` are in the repo so the user's personal Claude account gets the same rules. Chat history can't move between accounts.

**Hosting choice:** the user wanted free GitHub. Free GitHub Pages can't serve a private repo, so the user chose GitHub private + Cloudflare Pages with Access locked to their email.

**How to apply:**
- Never make the repo public or put it in a team repo.
- After editing `site/index.html` locally, commit and push only if the user wants it online. The app's own save buttons already push.
- Edit paths now point at `site/index.html`, not `index.html`.

Related: [[jellykitty-formula-updates]].

**Update 2026-12-12 (later):** Cloudflare created a Worker, not Pages, so the repo now has `wrangler.jsonc` + `src/worker.js` (serves only `site/`). Live at https://jellykitty29.wipawan-wpb.workers.dev. The user found Cloudflare Access too hard and chose "share by link": viewing is open to anyone with the link, saving needs a save PIN (`SAVE_PIN` secret, stored per device in localStorage `jkPin`) plus a `GITHUB_TOKEN` secret. The user rejected Access, and a public GitHub repo was advised against (it would expose the notes and history).

**Update 2026-12-13:** the user found the Cloudflare secrets too hard and chose "enter results on the computer only". Online is view-only: the 📋 paste and 🔄 fetch buttons are hidden off 127.0.0.1. Local saves push to GitHub and the live site updates in about 1 minute. `SAVE_PIN` and `GITHUB_TOKEN` are not set; the PIN code stays in place for later if the user wants phone entry.
