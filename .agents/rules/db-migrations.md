---
trigger: glob
globs:
  - "supabase/**"
  - "src/lib/vanik-brain/**"
description: Migration, RLS, and kernel-purity rules for schema changes and kernel code
---

# DB & Kernel rules (loaded only when touching supabase/** or src/lib/vanik-brain/**)

## Migrations
- Every schema change is a NEW timestamped migration file in `supabase/migrations/`; never edit an applied migration.
- Every business table enables Row Level Security with a `merchant_id` policy: `using (merchant_id = current_setting('app.merchant_id', true)::uuid);`
- The tool path connects as the SELECT-only role `analytics_readonly`; never grant it write.
- Any schema change must add/update the negative RLS test in `tests/contract/test_rls.test.ts`.

## Kernel purity (src/lib/vanik-brain/**)
- ZERO imports of LLM SDKs, `fetch`, or environment secrets. Pure functions only.
- Every numeric identity gets a test (e.g., `multiplicativeCheck` must equal `(1+revenueDelta) ± 1e-9`).
- Thresholds and policy constants (uplift cap 30%, discount depth cap 25%, approval expiry 15 min, k≥5 suppression) live in `src/lib/vanik-brain/config.ts` — never hardcode them elsewhere.
