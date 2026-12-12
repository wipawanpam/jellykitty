---
name: jellykitty-formula-updates
description: "JellyKitty — after each new lottery result that misses, re-check the formula; change it only on significant evidence"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 6033d1b9-dd32-41b5-8931-4d708456e14a
  modified: 2026-12-10T08:57:09.975Z
---

The user asked (2026-12-10) that whenever a new result arrives and the picks missed, I adjust or improve the formula if possible.

**Why:** they want the tool to keep getting better as data comes in.

**How to apply:** after adding a result, run card 10 "ตรวจสูตรรวมทุกหวย" (checkAll() in JellyKitty/index.html), which compares every preset against random across all lotteries. Change the default formula only if something beats random at z ≥ 2.58 and holds up after more draws; otherwise say plainly that changing would be chasing noise. Never tune to one draw.

Changes the user approved on 2026-12-10, so I don't re-litigate them:
- The rut and win stay as the original formula. The user rejected skipping digits in the rut because it made the rut and the featured numbers disagree.
- The featured 2-digit numbers (o.all, the 6 sets, card 5 ⭐, 2.1) push the exact numbers from the last draw (its top-2 and its lower) to the end. That is the user's preference; backtest z = 2.0, with no hits lost.
- Card 6 (4-digit) uses only win digits that are also in the day's digits (CR.d), with 4 distinct digits. The user asked for this as a preference, not because it is more accurate.

Re-check the rut change as more draws come in. Related: [[preview-storage-isolation]].

- 2026-12-10: 3-digit sets (tri) now also require each pair of sets to share at most 1 digit (no permutations), at the user's request after ฮานอย VIP showed 975 597 759. Backtest 1,405 draws: straight 4 vs 4, tod 13 vs 10 (noise). India (ind) added to the table card (24/27 fit).

- 2026-12-11 per-lottery persistence test (46 played lotteries): win hit rate carries over borderline (top third by prior 7 days → next day 0.67 vs bottom 0.52 hits/draw, z 2.80; split-half r 0.39, z 2.55). Reversed sets (z 0.91), lower straight (z −0.17) and total profit (z −0.21) do NOT carry over. Re-check win persistence with more data before acting on it. Chat-only, not in the app.
- 2026-12-11 user approved adding the win-form badge to the app: winForm(d) ranks lotteries by win hits/draw over the 7 calendar days before d (≥4 draws); top third with rate >0.6 = 🔥 "วินเข้าดีต่อเนื่อง", bottom third with rate <0.5 = 🧊. Shown on card 3 and in the daily summary table; the table footnote tallies how 🔥/🧊 groups did that day, so track whether 🔥 keeps beating 0.60. Display only, the formula is unchanged.
- 2026-12-11 doubles study (exphuay.com/backward/<slug> history read via UI paging, ~14 pages ≈ 13 months; payload JSON is encrypted, so read the rendered DOM only): eu (euluckynumber), h09 (xsthm), h03 (xosohd). No significant cycle: weekday chi² 6.4/3.6/4.5 (df 6), 4-week block variance ratio 0.50/0.99/0.94, mean gaps match 1/p (memoryless). User hypotheses to track forward: ยูโร lower double on Fridays, esp. the Friday after a Friday double (3/8 historically); ฮานอยพิเศษ Thu–Fri doubles; ฮานอย HD Saturday 12/60. Next-day double after a double: 6/131 (4.6%) across the 3 — not significant.
- 2026-12-11 user asked for a daily double prediction despite no method beating chance; added "🔮 ทำนายเลขเบิ้ลประจำวัน" at the top of the 👯 เบิ้ล tab: lottery lower-double rate shrunk to 9% (k=60), featured doubles = win rank-1 and rank-2 digits doubled (backtest 17/1437 lower ≈1.2% vs 1%). It shows its own backtest line and stays labelled as display-only.
- 2026-12-11 added the 📅 กำลังวัน dashboard tab (user approved). It replaces the traditional weekday-number image with stats: top-3 digits per weekday from all prior results (lower + top's last 2 digits), plus 6 ordered pairs. Backtest: lower hit 106/1389 = 7.6% vs 6% (z 2.56). Forward tracking starts 2026-12-12 (PW_START) and passes only if z ≥ 2.58 on new data. Single digits are not elevated; weekday digit distribution chi² 48.6 (df 54) shows no difference.
- 2026-12-11 doubles backtest of 46 played lotteries, 13 months of ExpHuay data (17,234 draws). Train/test split at 2026-05-01. Weekday cycles do not repeat: 24 train-hot cells averaged 10.9% in test (z 0.78). After a double, the next draw is a lower double only 7.7% of the time. Real signal: ฮานอยสตาร์ (h04) lower doubles 65/420 = 15.5% (z 3.74, both halves). Weak candidate: ฮานอยกาชาด (h06) top double on Fridays (21%→22%). Both were added to DBL_H (user approved); h04 was also added to DBL_LONG.
- 2026-12-11 13-month win backtest (ExpHuay, 46 lotteries, 16,100 draws; the JS port of the win scoring was verified against the app). The current top-6 win hits 50.66% vs a 52.21% random baseline (z −3.94): worse than random.
  - Bottom-6 ("cold" digits, rank 5–10 of the same score) hits 53.92% (z +4.33). By half: H1 z1.6, H2 z4.3; last 60 days z1.7.
  - The effect is only in operator-run lotteries (VIP/Lao/Hanoi etc.): bottom 54.48% vs 52.44 (z 4.78), current z −4.20. Real stock indices (nikkei/szse/hsi/twse/ktop30/sgx regular) are random both ways.
  - Window 10/20/60 gives similar results; "pos" and "hist" components drive it.
  - 🔥/🧊 7-day persistence does NOT hold on 13 months (hot 53.5%, mid 54.6%, cold 52.5%).
  - Proposed switching the win to cold-6 for operator lotteries and awaited the user's approval.
- 2026-12-11 SWITCHED (user approved): predict() now uses the cold-6 win and cold-2 rut (lowest scores) for all lotteries except WIN_STOCK (real indices plus official lotteries: nk np cs cp hs hp tw kr sg te ind eg uk ru de dj gov gsb bk my), which keep the hot top-6.
  - out.winHot / out.rutHot keep the old picks. Rows are tagged with .k in rowsOf.
  - The dashDay footer ❄️ line compares new vs old from WIN_COLD_START 2026-12-11.
  - On 11 Dec the new formula would have hit 7/8 vs the old 0/8. Today's results inspired the switch, so a fair evaluation starts 12 Dec.
- 2026-12-11 whole-set follow-up to the cold switch (13-month backtest, 13,694 operator-lottery draws):
  - Doubles pick: hot 1.62% vs cold 1.78% (base 2%). dblPick follows the win, so it is now cold.
  - 6 sets lower straight: old 6.43%, new 6.48% (cold win, hot ordering kept). Reversed either side: 21.8% → 24.2%.
  - 3-digit: hot 35 vs cold 44 (expected 41). It switched to cold ordering when out.cold.
  - Closed "ชนวิน" uses the active win, so it is now cold (in-app sample too small: cold 3.2% vs hot 4.5%, 8 vs 11 hits).
  - 🔥/🧊 winForm is disabled (WF_OFF=true) because 13-month data disproved persistence.
- 2026-12-11 tested a top-side cold win (13 months, 14,054 operator draws).
  - A cold win from top-digit history hits the top 31.6%, worse than the current lower-history cold win (32.1%). Rejected.
  - A cold win from combined lower+top history: top 32.1% (same), lower 32.5% vs 31.7%, either side 55.1% vs 54.5%. The paired McNemar test vs the current formula gives z 1.21 (either side) and 1.85 (lower), below 2.58, so no change. Re-test when there is more data.

- 2026-12-11 full audit (user asked, after a day that felt bad):
  - App rows matched ExpHuay for all 70 lotteries. The only differences were explainable (ExpHuay stale te 10 Dec holiday copy, gsb 1 Dec not on ExpHuay yet, today's hw not posted yet).
  - predict matched an independent rewrite on 204/205 (one float tie).
  - Window test on 13,463 draws: 30 is best (non-stock cold 54.7% vs 53.8/54.3/53.5/53.5% for 60/90/120/200). Keep 30.
  - Daily rate over 389 days: average 53.8%, range 33–74%, and 32% of days are ≤50%. A bad day is normal.
  - Fixed: `rows()` and two `.map` copies dropped `.k`, so analysis backtests and the closed-page top ranking used the dropdown's lottery for hot/cold. Betting numbers were never affected.
- 2026-12-11 added the 🧭 วันนี้ไปไหนดี ? tab (dbGo, `dashGo`/`goData`, with `GO13` baked from ExpHuay for Dec 2025–10 Dec 2026). It ranks today's lotteries by a shrunk score `(h30+40*r13)/(n30+40)`.
  - Persistence test: the top quarter by the past 30 days hit 55.9% vs 54.6% for non-stock (z 1.6), and 54.4% vs 50.2% for stock (z 2.57, only in H2). Both are weak, so the tab says the ranking helps only a little.
- 2026-12-11 tested the user's Excel sheet "Jelly<3Kit" (Jellykitty29.xlsx): 12 formulas on the previous top/lower (A×1.732, ACOSH, AVEDEV, A×0.88/0.52/0.56/0.17/0.18/0.002), taking the most-repeated displayed digits as win. ExpHuay 25,204 draws: most-repeated digit appears 35.6% vs least 35.1% (flat), sheet top-6 win 52.4% vs random 53.1%, non-stock blend best +0.2pp (z 0.9). Stock lotteries λ=1 51.6% vs ours 49.7% (z 2.61), but that only moves toward random, out of 9 weights tried. Not added. Sheet bugs: G16/H16 use B22, G22/H22 #REF!, I30:I31 use E31.
- 2026-12-11 user asked for a 5-digit กำลังวัน win (top-5 weekday digits, pooled across lotteries) + backtest. Added a 🎯 box in the กำลังวัน tab (pw5/pw5Stats, backup index.bak57) showing today's hits and in-app + forward stats (from PW_START). Random baseline ≈37% (exact over all 252 5-sets). ExpHuay non-stock: 39.0% vs 37.3%, but H1 37.8% vs 37.3% (none), H2 39.9%, last 60 days 40.6%; stock none. Non-weekday controls (all-days, last-30) show nothing. In-app data: 36.7% vs 37.2% (z -0.35). Inconsistent; track forward and pass only on z ≥ 2.58.
- 2026-12-12 added 🎲 โอกาสเข้า cards to the การคำนวณ page (ODDS13 per-lottery 13-month backtest, shrunk K=100 to pooled): pooled 25,206 draws: win top2 31.1% / lower 31.4% (rand 30), win 3-top 21.9% (21.6), straight 6 sets (p.all top 6, card 2.1) top 6.3% / lower 6.3% (6), doubles pick 1.7% (2). All ≈ random. Also added 💌 น้องเจลฝากเบิ้ล copy text in the เบิ้ล tab (dblShare: top-10 pl lotteries drawing that day, weekend excludes หุ้นปกติ, grouped with flags, day-colour emoji) and the "วิน 3 ตัวบน" column in the daily table.
