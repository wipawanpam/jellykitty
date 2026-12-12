---
name: jellykitty-hit-rules
description: "How to count win/rut hits when checking JellyKitty results — 2-digit only, win = both digits in win set, no doubles"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 6033d1b9-dd32-41b5-8931-4d708456e14a
  modified: 2026-12-11T09:35:24.541Z
---

When checking a result against the prediction, a **win hit** counts only when the 2-digit number (top 2 = last 2 digits of the 3-digit top, or the lower 2) can be formed from two *different* win digits (15 pairs, no doubles). One digit matching, or using the hundreds digit of the top, does NOT count. Rut likewise uses only the 2-digit numbers.

**Why:** The user corrected me on 2026-12-10 (India 977-68 vs win 395127: I called "top 9 7 hit" but 77 is a double and 9 is the hundreds digit, so it's a miss). The app's daily summary already counts this way ("วิน 2 ตัว 15 คู่ ไม่รวมเบิ้ล").

**How to apply:** In every result report, check top2 and lower separately as pairs; say ✅ only if both digits are distinct and both in the win set. Related: [[jellykitty-formula-updates]].

- **Always predict from the last 30 draws** (`A.filter(x=>x.d<d).slice(-30)`, matching the app's `per` select, default 30), never the full history. On 2026-12-11 I checked with the full history and reported ฮั่งเส็ง VIP บ่าย win 910752 "hit 52". The app showed 915078 (a miss), and the user caught it. Rut order and sets also change with the window.
- Hanoi images headed "TIẾP XỔ SỐ MIỀN NAM" (live draw, columns relabelled พิเศษ/วีไอพี/ปกติ = h09/hn/hm) are **openings (ตัวเปิด), not results**. On 2026-12-11 I recorded 876-09/126-63/768-42 as results and the user corrected me. Put them in `OP` with an empty prev close, never in the raw rows.
- ลาวพัฒนา (lp) result shape is XYZ-AX (user, 2026-12-11): the lower's 2nd digit always equals the top's 1st digit. The 4-digit number is A+XYZ, fully derived, so never ask the user for lp 4-digit. Verified on 31 app rows and 409 ExpHuay draws (2024-09 to 2026-12). The lower is therefore not independent of the top.
