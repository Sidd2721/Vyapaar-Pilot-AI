# VANIK (वणिक्) — Project Rules & Token Discipline

> Always-on rules — keep lean. Folder-specific rules live in `.agents/rules/*.md` with glob triggers; procedures live in `.agents/skills/`. Contracts are the single source of truth: `docs/CONTRACT.md` (FROZEN).

## Stack & Structure
- **App**: Next.js 16 App Router, React 19, TypeScript strict (`src/app/`, `src/lib/`) · Tailwind v4 (CSS-first — no tailwind.config.ts; theme lives in `src/app/globals.css`)
- **DB/Auth**: Supabase Postgres + RLS (`supabase/migrations/`) — RLS keyed on `merchant_id` is THE tenant boundary
- **LLM**: Gemini via `@google/genai` (server-only, `GEMINI_API_KEY`); streaming/tools/HITL via Vercel AI SDK + Zod
- **Kernel**: `src/lib/vanik-brain/` — pure TypeScript, ZERO LLM calls, ZERO network, fully unit-tested
- **Tests**: Vitest (unit/contract), Playwright (e2e) · **Deploy**: Vercel + Supabase free tiers
- **Data**: synthetic seeded data only for the MVP (DPDP-safe); no real merchant/customer data

## Non-negotiable architecture invariants
1. The LLM NEVER computes money figures — all math lives in the vanik-brain kernel (SQL + TS).
2. Every report claim must reference an Evidence Graph node — `citationGate()` rejects otherwise.
3. Write tools only create drafts; nothing consequential executes without a hash-verified approval (15-min expiry, precondition re-check).
4. Tool path uses a SELECT-only DB role; `SUPABASE_SERVICE_ROLE_KEY` is used only by the Action Engine, never in LLM-adjacent code.
5. Every tool contract is Zod `.strict()` — unknown keys must fail parsing.
6. Prompts carry aggregates only (suppress buckets with k<5); no customer PII in any prompt.
7. Indian number formatting (₹1,00,000) everywhere; canonical-English Evidence Graph node titles.

## Token & editing rules
- Read ONLY files relevant to the requested slice; never scan the repo.
- Before using unfamiliar Next.js 16 / AI SDK / Gemini SDK APIs, query the `context7` MCP once instead of guessing.
- Never dump full command logs; use quiet flags (`npx vitest run --reporter=dot`, `npm run build --silent | tail -5`, `npx playwright test --reporter=line`).
- Do not refactor unrelated code, do not add unrequested abstractions, do not upgrade dependencies.

## Definition of Done (mandatory — zero errors)
A task is NOT complete until all applicable checks pass:
1. `npm run typecheck` → 0 errors
2. `npm run lint` → 0 errors (verified: Next.js 16 no longer runs ESLint during `next build`)
3. `npx vitest run --reporter=dot` → all pass, kernel invariant tests included
4. `npm run build --silent | tail -5` → exit 0
5. UI changes: Playwright e2e for the touched flow + `/browser` walkthrough with screenshots; 0 console errors
6. DB changes: new migration + RLS enabled AND a `tenant_read` SELECT policy per table + updated negative RLS test (merchant B cannot read merchant A)


## Deploying this project
This project is hosted on Antideploy. The application id is in .antideploy.json.
When the user asks to ship or update it, deploy to Antideploy: follow https://antideploy.com/agent.md,
or use the Antideploy tools if they are installed. Do not set up another host unless the user asks.
The account token lives in ~/.antideploy/config.json, outside this repo. Never write it into the project.
