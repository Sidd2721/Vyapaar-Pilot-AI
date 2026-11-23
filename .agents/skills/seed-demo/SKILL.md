---
name: seed-demo
description: Seeds synthetic merchant data with labelled fault scenarios, records the replay cache, and preps the 90-second judge demo — run before every demo or eval session.
---

# Seed demo data & prep the 90-second demo (invoke with /seed-demo)

## Steps
1. Run the seeder locally (v1.1 lean default): `npx tsx src/scripts/seed.ts --merchants 1 --days 90 --faults all` — 1 demo merchant × 90 days × 3 labelled scenarios (top-SKU stockout + evening-window collapse faults, plus 1 clean control). The full 10-scenario, 3-merchant set is the v1.0 post-sprint pass.
2. Verify counts via SQL: transactions cover 90 days; every scenario has ground-truth label rows; `analytics_readonly` can SELECT but not INSERT; `tenant_read` RLS policy present per table.
3. Print the scenario table (id, fault type, expected diagnosis hint) for the demo notes.
4. **Record the replay cache**: run each of the 2 demo queries once against live Gemini and store the transcript (per CONTRACT.md §10) — this is the rate-limit shield for demo day.
5. Prep the demo merchant session: login as the owner; confirm `GET /api/radar` returns the seeded flagged items with nodeIds.
6. 90-second demo checklist (verify each in `/browser`, screenshots into the walkthrough):
   - Hinglish question streams an investigation (≤60s to final report, `maxDuration = 60` holds)
   - Evidence panel shows the −20% revenue node decomposed into orders/AOV with cited provenance
   - Hypothesis cards show SUPPORTS/REFUTES edges + confidence bands (facts vs hypotheses distinct)
   - One campaign draft lands in the Approval Console with full payload + hash; approve it
   - Audit log fills live; **Simulate +7d** button shows the scheduled result check
7. Reset for repeat demos: `npx tsx src/scripts/seed.ts --reset --seed 42` (deterministic).

## Notes
- Synthetic data only — never seed real merchant/customer data (DPDP).
- Eval scorecard (3 scenarios): `npx tsx src/scripts/eval.ts --scenarios all` after seeding; targets: recall ≥ 0.8, citationCompleteness = 1.0, zero BLOCKED-offer executions, ≤ 8 steps/session.
