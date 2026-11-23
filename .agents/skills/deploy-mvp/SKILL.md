---
name: deploy-mvp
description: Deterministic procedure to deploy VANIK to Vercel + Supabase free tiers and smoke-test the production URL with /browser proof.
---

# Deploy VANIK MVP (invoke with /deploy-mvp)

## Preconditions
- `npm run typecheck`, `npm run lint`, `npx vitest run --reporter=dot`, `npm run build --silent | tail -5` all exit 0 (Next.js 16 no longer lints at build — lint is its own gate).
- `.env.example` lists every name from CONTRACT.md §8 (incl. `GEMINI_MODEL`); local `.env` never committed.

## Steps
1. **Supabase**: apply migrations (`npx supabase db push` or the SQL editor). Confirm per table: RLS **enabled** AND a `tenant_read` SELECT policy for `analytics_readonly` (grants alone return ZERO rows — verified). Confirm `audit_log` update/delete is revoked for all app roles.
2. **Pooler env (verified format)**: `DATABASE_URL=postgresql://analytics_readonly.<PROJECT-REF>:<pw>@<host-from-Connect-dialog>:6543/postgres` — copy the host from the Connect dialog; the driver must set `prepare: false` (the shared pooler drops prepared statements).
3. **Vercel**: `vercel link` → `vercel env add <NAME>` for every name in CONTRACT.md §8 (values pasted interactively, never written to files).
4. **Preview gate**: `vercel deploy` → `GET /api/health` returns `{ "db": "ok", ... }` via `analytics_readonly`, and `GET /api/radar` answers 401 (unauthenticated), not 500.
5. **Production**: `vercel deploy --prod`.
6. **Seed the prod demo merchant ONCE**: `/api/dev/seed` stays dev-only — run the seeder with `--emit-sql` and paste the output into the Supabase SQL editor (synthetic data only), then re-check `/api/health`.
7. **Smoke proof (mandatory)**: `/browser` on the production URL — login → ask "Meri sales kam kyu ho rahi hai?" → evidence panel renders cited nodes → approve a campaign draft → audit row visible → Simulate +7d → reload persists. Zero console errors, zero unexpected 4xx/5xx. Screenshots into the Walkthrough artifact. If Gemini rate-limits mid-smoke: serve the replay cache, never debug live.
8. **Rollback plan**: `vercel rollback` target noted in the walkthrough.

## Notes
- Free-tier quotas: Gemini Flash free-tier caps are not published in the docs (AI Studio shows them per project) — keep the paid key as backup and the replay cache ready.
- Never print env values in logs or the walkthrough.
