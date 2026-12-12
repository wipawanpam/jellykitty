---
name: preview-storage-isolation
description: "Never clear/reload the user's preview tab storage; test on a separate origin (127.0.0.1 vs localhost)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b535d852-a56f-4e5c-a524-247ba131df51
  modified: 2026-12-03T15:33:26.167Z
---

On 2026-12-03 I ran `localStorage.clear()` and reloaded the Streamer DB preview tab (http://localhost:5300) while the user was using it to run a real YouTube sync. That wiped their API key and ~950 synced channels, stopped the run and wasted ~8,000 units of quota.

**Why:** the in-app browser pane is shared with the user. localStorage is per origin, so my mock tests and their real data were in the same store.

**How to apply:**
- Before running scripts that clear storage, reload, or navigate in a preview tab, check whether the user is using it. Tab-context notes like "the user clicked in this page" are the signal.
- Run mock or destructive tests in a new background tab on a different origin. For a server bound to 127.0.0.1, use http://127.0.0.1:PORT while the user uses localhost:PORT.
- Never call `localStorage.clear()` on the user's origin. Remove only the specific test keys, and only on an origin I own.

Related: [[streamer-db-sync]]
