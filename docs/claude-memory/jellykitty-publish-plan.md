---
name: jellykitty-publish-plan
description: JellyKitty sharing plan (decided 2026-12-10) — local entry + publish to a private repo later; not until the formula settles
metadata:
  node_type: memory
  type: project
  originSessionId: 6033d1b9-dd32-41b5-8931-4d708456e14a
  modified: 2026-12-10T09:19:06.322Z
---

On 2026-12-10 the user chose "option 2" for letting other people use JellyKitty.

**The plan:**
- Each morning the user opens JellyKitty locally and pastes the daily result summary and the daily closed numbers into an input box, or uses the 🔄 refresh button.
- Later, one publish button pushes to the user's own **private** repo. It must never be the team repo.
- Other people only view the site. Access must be locked separately; Cloudflare Pages + Access was suggested.

**Why:** the user wants others to use it, but it must stay non-public. Static hosting can't run serve.js or Edge, so fetching and saving have to stay on the local machine.

**How to apply:**
- Build the paste box first. The user will send a sample of their daily summary and closed-number text so the parser matches it.
- Do NOT deploy or push anywhere until the user says the formula is stable and explicitly asks.
- Confirm again before publishing.

Related: [[jellykitty-formula-updates]].
