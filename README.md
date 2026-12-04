# VyaparPilot AI — VANIK (वणिक्) v1.4

**Live Demo:** https://vyapaar-pilot-ai.antideploy.app (hosted on Antideploy; `.antideploy.json`)

**VyaparPilot AI** (powered by the **VANIK** trust engine) is an explainable agentic AI business assistant for Indian retail merchants. A merchant asks a question in English or Hinglish → a bounded ReAct orchestrator (`src/lib/orchestrator/`) runs 5 strictly typed SQL tools → the pure TypeScript **`vanik-brain`** kernel (`src/lib/vanik-brain/`) computes every financial figure with zero LLM math → a top-to-bottom **Evidence Graph** records provenance and passes a hard **`citationGate()`** → growth campaign drafts execute **only** after hash-verified, 15-minute-expiring merchant approval → every state transition lands in an append-only **`audit_log`**.

> **Synthetic Data & Honesty Notice:** All preloaded merchant records, transaction ledgers, inventory events, and approval drafts are **seeded synthetic data** (DPDP-safe, zero real customer PII). Campaign projections from **Simulate +7d** are explicitly marked **`Simulated`** (`status: "SIMULATED"`), and cached transcripts are badged **`REPLAY`**.

---

## Architecture & 7 Non-Negotiable Invariants

1. **Zero LLM Math:** The LLM never computes money figures, percentages, or anomaly scores; all math lives in the pure TypeScript `vanik-brain` kernel (`src/lib/vanik-brain/`) and Postgres aggregates.
2. **Hard Citation Gate:** Every report claim must reference an Evidence Graph node (and every causal claim must connect to a `SUPPORTS`/`REFUTES` edge) — `citationGate()` rejects otherwise (`citationCompleteness === 1.0` required).
3. **Hash-Locked HITL Approvals:** Write tools (`draftCampaign`) only stage drafts; nothing consequential executes without a canonical SHA-256 `payloadHash` match, 15-minute expiry check (`410 APPROVAL_EXPIRED`), and economic precondition re-check (`412 PRECONDITION_FAILED`).
4. **Read-Only Tool Role & RLS Isolation:** Tool queries and `/api/radar` run under `analytics_readonly` with transaction-local `app.merchant_id` Postgres RLS; `SUPABASE_SERVICE_ROLE_KEY` / admin DB access is restricted to the Action Engine (`src/lib/action-engine/`).
5. **Strict Zod Contracts:** Every tool input/output schema (`src/lib/tools/schemas.ts`) and API response contract uses Zod `.strict()` — unknown keys fail parsing.
6. **DPDP Privacy & `k >= 5` Suppression:** Prompts carry aggregates only (`bucketSuppressionK = 5` in `src/lib/vanik-brain/config.ts`); customer PII is never included in prompts or stored by the CSV importer.
7. **Indian Number Formatting & Canonical Titles:** Currency and counts use Indian numbering (`₹1,00,000`) via `src/lib/formatters.ts` and `src/components/ui/formatters.ts`, with canonical-English Evidence Graph node titles.

---

## Stack

- **Framework:** Next.js `16.4.6` (App Router), React `19.0.0`, TypeScript `5.7.2` (strict), Tailwind CSS v4 (`src/app/globals.css`)
- **Database & Auth:** Supabase Postgres + Row-Level Security (`supabase/migrations/`), `postgres` (`prepare: false` for pooler hygiene), HMAC session tokens (`src/lib/auth.ts`)
- **AI & Streaming:** Gemini via `@google/genai` (server-only `GEMINI_API_KEY`) with deterministic replay cache fallback (`src/lib/orchestrator/replay.ts`, `src/fixtures/replay-cache.json`)
- **UI & Visualization:** `@xyflow/react` (interactive Evidence DAG), `recharts` (decomposition, profit frontier, +7d simulation charts), `framer-motion` (`transform` + `opacity` with `prefers-reduced-motion` guards)
- **Verification:** Vitest (`2.1.8`), `@electric-sql/pglite` (in-memory Postgres RLS contract suite), Playwright (`1.50.0`), ESLint (`9.16.0`)

---

## Repository Structure

```text
├── AGENTS.md                        # Always-on project rules & Definition of Done
├── .antideploy.json                 # Antideploy application ID & deploy note marker
├── CLAIMS_LEDGER.md                 # Auditable claims ledger (every number → reproduce-with command)
├── DEMO_DATA_GUIDE.md               # 60-second judge demo, CSV importer & S4–S7 richness walkthroughs
├── package.json                     # Scripts: dev, build, start, typecheck, lint, test, seed, import-data, eval, smoke
├── demo-data/
│   ├── sample_udhaar.csv            # 40-row sample CSV (30.0% CREDIT / udhaar mix)
│   └── sample_week.csv              # 60-row sample CSV (2 SKUs, visible dip week)
├── docs/
│   ├── CONTRACT.md                  # FROZEN v1.0/v1.1 DDL, API, tool, kernel & ownership contract
│   ├── IMPLEMENTATION_PLAN.md       # Implementation plan
│   ├── PROMPTS_PLAYBOOK.md          # Swarm & gate playbook
│   ├── evals/                       # Eval scorecard JSONs (2026-11-29, 2026-11-30, 2026-12-01)
│   └── evidence/                    # Smoke logs & profit-simulator screenshot proofs
├── e2e/
│   ├── vanik_flow.spec.ts           # 4-test Playwright E2E suite (happy path, approval, RLS 401, simulator)
│   └── walkthrough_screenshots.spec.ts
├── scripts/
│   └── smoke.mjs                    # 4-check live smoke script (/api/health, /api/radar 401, /api/chat SSE, approve 409)
├── supabase/
│   └── migrations/
│       ├── 20261124000000_v1_1_lean_schema.sql
│       └── 20261129000001_security_hardening.sql
├── tests/
│   ├── gate1-audit.ps1
│   └── contract/
│       ├── api-routes.test.ts       # Live-server API route shape tests
│       ├── approval-flow.test.ts    # Approval 409/410/412 & 15-min expiry contract tests
│       ├── b1-b10-cockpit.test.ts   # v1.4 B1–B10 cockpit & pipeline contract tests
│       ├── gate1-t1-t8.test.ts      # PGlite RLS, append-only audit_log, atomic claim & injection tests
│       ├── kernel-invariants.test.ts# Pure kernel invariant tests
│       ├── rls-negative.test.ts     # Cross-tenant RLS negative tests
│       └── test-server.ts
└── src/
    ├── app/
    │   ├── globals.css              # Tailwind v4 theme & tokens
    │   ├── layout.tsx               # Root layout
    │   ├── page.tsx                 # Public landing page
    │   ├── login/page.tsx           # Demo & merchant login with startViewTransition handoff
    │   ├── demo/page.tsx            # Interactive demo console wrapper
    │   ├── (dashboard)/
    │   │   ├── layout.tsx           # Cockpit header ("Sharma Kirana Store · Jaipur")
    │   │   └── page.tsx             # 3-pane cockpit (Chat, Evidence DAG, Radar & Approvals)
    │   └── api/
    │       ├── health/route.ts      # GET /api/health (select 1 via analytics_readonly)
    │       ├── radar/route.ts       # GET /api/radar (modifiedZ + weekdayBaseline + "demo data" fallback)
    │       ├── chat/route.ts        # POST /api/chat (SSE stream, maxDuration=60)
    │       ├── sessions/[id]/report/route.ts
    │       ├── approvals/[id]/approve/route.ts
    │       ├── approvals/[id]/reject/route.ts
    │       ├── approvals/[id]/simulate-7d/route.ts
    │       ├── audit/route.ts
    │       └── dev/seed/route.ts
    ├── components/
    │   ├── approvals/               # ApprovalConsole, SimulateResultCard, TamperSandbox
    │   ├── chat/                    # ChatContainer, ChatMessage, InvestigationSteps
    │   ├── evidence/                # EvidencePanel, EvidenceNodeCard, DecompositionChart, flow/ (dagLayout, EvidenceFlowCanvas, CustomEvidenceNode, CustomEvidenceEdge)
    │   ├── landing/                 # HeroSection, LandingNavbar, TrustStrip, ScrollInvestigation, FeatureShowcase, EvidenceGraphSection, ProfitSimulator, ProfitCurveChart, ProfileCard, FintechArtifacts, MobileProductShowcase
    │   ├── layout/                  # CockpitKpiStrip, CockpitSkeletons, DemoSessionBootstrap, MobileActionDrawer, SseReconnectBanner
    │   ├── radar/                   # GrowthRadar
    │   ├── ui/                      # badge, button, card, formatters, tabs
    │   └── __tests__/               # frontend-contract.test.tsx
    ├── fixtures/
    │   ├── contractFixtures.ts      # Pin-tested cockpit & API contract fixtures
    │   ├── replay-cache.json        # Recorded deterministic replay transcripts
    │   └── showcaseFixtures.ts      # Landing & canonical showcase fixtures
    ├── hooks/
    │   ├── useApproval.ts           # res.ok-only approval state, retryable error handling, simulate7d
    │   ├── useChatStream.ts         # SSE stream client, AbortController stop, per-turn DAG snapshots
    │   ├── useEvidenceGraph.ts      # Session graph loader & node state
    │   └── useSoundboxAudio.ts      # Web Audio chime + vernacular "अनुमानित" / "Estimated" speech
    ├── lib/
    │   ├── auth.ts                  # HMAC session verification & merchant session guard
    │   ├── db.ts                    # postgres pool (POOL_MAX=4, prepare:false) + withMerchantContext RLS helper
    │   ├── formatters.ts            # Indian currency & number formatting
    │   ├── security.test.ts         # Security, pooler & seed determinism tests
    │   ├── action-engine/           # executor.ts (executeApproval, rejectApproval, simulate7dCampaign), audit.ts
    │   ├── orchestrator/            # agent.ts, gemini.ts, prompt.ts, replay.ts, sessionCache.ts
    │   ├── supabase/                # client.ts, server.ts
    │   ├── tools/                   # compareSalesPeriods, analyzeHourlySales, analyzeProductSales, checkInventoryEvents, draftCampaign, registry.ts, schemas.ts
    │   └── vanik-brain/             # Pure TS kernel: config, decomposeRevenue, weekdayBaseline, modifiedZ, evaluateOffer, citationGate, enoughEvidence, hash
    └── scripts/
        ├── migrate.ts               # Direct-port (5432) SQL migration runner
        ├── seed.ts                  # Deterministic 90-day synthetic merchant seeder
        ├── importMerchantData.ts    # 8-column DPDP-safe CSV importer
        ├── eval.ts                  # Offline eval harness
        └── eval-live.ts             # Live-LLM eval harness
```

---

## Canonical Demo Narrative

- **Merchant:** Ramesh Sharma · **Sharma Kirana Store, Jaipur** (`merchant_id`: `00000000-0000-0000-0000-000000000001`)
- **Primary SKU:** **Tata Tea Gold 500g** (`₹240` sell price / `₹180` unit cost, canonical **ROP `33`**, 4-day stockout `2026-11-18`–`2026-11-22`)
- **WoW Revenue Drop:** `₹50,000 / 1,000 orders / ₹50.00 AOV` (Prev 7d) → `₹40,000 / 900 orders / ₹44.44 AOV` (Curr 7d) = **`−20.0%`** (`47.2%` log-share orders / `52.8%` log-share AOV)
- **Evening Peak Collapse (`18:00–21:59`):** `₹5,200/day` baseline → `₹3,978/day` observed = **`−23.5%`**
- **Seeded Dataset Totals:** `1` merchant · `7` SKUs · `13,716` transactions · `18` `inventory_events` · `3` approval drafts (`...0001` valid, `...0002` `120/80/20` `BLOCKED_ECONOMICS`, `...0098` expired `410`)

---

## Local Setup, Seeding & Running

### 1. Install & Configure Environment

```bash
npm install
cp .env.example .env.local
```

Required environment variables (see `.env.example`, never commit secrets):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (Action Engine only)
- `DATABASE_URL` (pooler URL using `analytics_readonly` role, `prepare: false`)
- `GEMINI_API_KEY` (server-only) and `GEMINI_MODEL` (default `gemini-3.8-flash`)
- `APP_SESSION_SECRET` (32+ chars)

### 2. Migrate, Seed & Optional CSV Import

```bash
# Run deterministic 90-day seed (idempotent; offline-safe fallback)
npm run seed

# Or import your own 8-column DPDP-safe CSV (see DEMO_DATA_GUIDE.md)
npm run import-data -- demo-data/sample_week.csv --store-name "Ramesh Kirana" --city "Pune" --category "Grocery"
```

### 3. Run Development & Production Servers

```bash
npm run dev      # Start Next.js dev server on http://localhost:3000
npm run build    # Production build
npm run start    # Start production server
```

---

## Verification & Quality Gates

All checks defined in `AGENTS.md`:

```bash
npm run typecheck                        # tsc --noEmit (0 errors)
npm run lint                             # eslint src/ (0 errors)
npm test                                 # vitest run --reporter=dot (unit + PGlite RLS + contract tests)
npm run build                            # Production build (exit 0)
npm run test:e2e                         # Playwright E2E suite (e2e/)
npm run smoke -- http://localhost:3000   # 4-check live smoke suite (idempotent across consecutive runs)
npm run eval                             # Deterministic eval harness
```

---

## Key Documentation

- [docs/CONTRACT.md](docs/CONTRACT.md) — Frozen DDL, API shapes, tool schemas, kernel signatures, and ownership rules
- [CLAIMS_LEDGER.md](CLAIMS_LEDGER.md) — Auditable claims ledger mapping every visible metric to a reproduction command
- [DEMO_DATA_GUIDE.md](DEMO_DATA_GUIDE.md) — 60-second judge demo, 8-column CSV importer, and S4–S7 richness scenarios
