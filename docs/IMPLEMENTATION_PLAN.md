# VANIK (वणिक्) — v1.1 Lean Implementation Plan

> **Status:** P0 Plan Locked & Ready for User Approval  
> **Target Scope:** v1.1 LEAN Sprint (FROZEN per `docs/CONTRACT.md` §10)  
> **Architecture Invariant:** Zero LLM math · Strict Zod contracts · Dual-gate verification · Immutable audit trail · RLS tenant boundary

---

## 1. Frozen v1.1 LEAN Scope Declaration

Per `docs/CONTRACT.md` §10, the MVP hard-freezes the lean scope to guarantee delivery within the sprint:

| Domain | In-Lean Scope (Built Now) | Deferred Post-Sprint (v1.0 Target) |
| :--- | :--- | :--- |
| **Database Tables (9)** | `merchants`, `products`, `transactions`, `inventory_events`, `agent_sessions`, `evidence_nodes`, `evidence_edges`, `approvals`, `audit_log` | `users` (auth mapped to `merchants.owner_auth_id`), `campaigns`, `campaign_events`, `anomalies`, `missions`, `mission_actions`, `executions` |
| **Tools (5)** | 1. `compareSalesPeriods`<br>2. `analyzeHourlySales`<br>3. `analyzeProductSales`<br>4. `checkInventoryEvents`<br>5. `draftCampaign` (embeds offer economics) | `querySalesSummary`, `analyzeWeekdaySales`, `analyzeCampaignPerformance`, `detectAnomalies`, `draftRestockOrder`, standalone `calculateOfferEconomics` |
| **Tenancy & Data** | 1 Demo Merchant, 90 days synthetic transactions (DPDP-safe), 3 labelled scenarios (2 faults + 1 clean control) | Multi-merchant self-service onboarding, 10+ scenario eval suite |
| **Resilience & Demo Shield** | Static **Replay Cache** (`src/fixtures/replay-cache.json`) for demo queries; **Simulate +7d** interactive result check | Long-running cron-based multi-day automated result poller |

---

## 2. Sprint Interview Decisions (Recorded)

The 5-question sprint interview concluded with the following locked architecture choices:

1. **Authentication & Session Bootstrapping:** Pre-seeded demo credentials (`demo@vanik.local` / `vanik-demo-2026`) plus a 1-click **"Quick Demo Login"** button on `/login` that executes Supabase `signInWithPassword` and sets the session cookie.
2. **Replay Cache Shield:** Automatic fallback upon Gemini rate-limit (HTTP 429), timeout (>15s), or quota exhaustion, plus explicit flag toggle (`REPLAY_CACHE_MODE=auto|always|never` / `?replay=true`) matching normalized prompts against `src/fixtures/replay-cache.json`.
3. **Database Driver:** `postgres` (`postgres.js`) configured with `{ prepare: false }` to comply with the Supabase connection pooler, utilizing `sql.begin` to enforce `SET LOCAL app.merchant_id = '...'` within a single isolated connection transaction.
4. **Simulate +7d Interaction:** Dedicated API route `POST /api/approvals/[id]/simulate-7d` generating 7 days of synthetic post-campaign transactions matching the campaign target uplift, creating an audit log entry, and returning achieved vs target lift comparison data.
5. **Dashboard Presentation:** 3-pane cockpit layout on desktop:
   - **Left:** Conversational Chat & streaming investigation steps.
   - **Center:** Evidence Graph DAG (fact vs hypothesis badges) + Recharts visual decomposition.
   - **Right:** Growth Radar alerts & Approval Console (canonical payload, SHA-256 hash, 15-min countdown, Simulate +7d). Responsive down to 375px.

---

## 3. Exact Folder & File Structure

```text
c:\Users\avadu\OneDrive\Desktop\Vanik
├── .agents/
│   ├── agents/
│   │   ├── backend-worker.md       # Flash model - migrations, lib, api routes
│   │   ├── frontend-worker.md      # Flash model - app, components, hooks
│   │   └── gate1-verifier.md       # Pro model - independent contract tests
│   ├── rules/
│   │   └── db-migrations.md        # Glob rule for supabase/** and vanik-brain/**
│   └── skills/
│       ├── deploy-mvp/SKILL.md     # Production deployment SOP
│       └── seed-demo/SKILL.md      # 90-second demo prep SOP
├── docs/
│   ├── CONTRACT.md                 # FROZEN single source of truth
│   └── PROMPTS_PLAYBOOK.md         # P0-P5 prompts
├── supabase/
│   └── migrations/
│       ├── 20261124000001_init_schema.sql         # 9 lean tables + PK/FK/indexes
│       ├── 20261124000002_rls_policies.sql        # RLS enabled + tenant_read policy
│       └── 20261124000003_analytics_role.sql      # analytics_readonly SELECT grants
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx        # Login page + 1-click Quick Demo Login
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx          # Merchant dashboard layout + navigation
│   │   │   └── page.tsx            # 3-pane cockpit view
│   │   ├── api/
│   │   │   ├── chat/
│   │   │   │   └── route.ts        # POST /api/chat (SSE, maxDuration=60)
│   │   │   ├── radar/
│   │   │   │   └── route.ts        # GET /api/radar (seeded alert items)
│   │   │   ├── sessions/
│   │   │   │   └── [id]/
│   │   │   │       └── report/
│   │   │   │           └── route.ts# GET /api/sessions/[id]/report
│   │   │   ├── approvals/
│   │   │   │   └── [id]/
│   │   │   │       ├── approve/
│   │   │   │       │   └── route.ts # POST /api/approvals/[id]/approve (hash check)
│   │   │   ├── reject/
│   │   │   │       │   └── route.ts # POST /api/approvals/[id]/reject
│   │   │   │       └── simulate-7d/
│   │   │   │           └── route.ts # POST /api/approvals/[id]/simulate-7d
│   │   │   ├── audit/
│   │   │   │   └── route.ts        # GET /api/audit (limit=50)
│   │   │   ├── health/
│   │   │   │   └── route.ts        # GET /api/health (infra smoke)
│   │   │   └── dev/
│   │   │       └── seed/
│   │   │           └── route.ts    # POST /api/dev/seed (dev-only)
│   │   ├── globals.css             # Tailwind v4 CSS-first theme
│   │   └── layout.tsx              # Root HTML & Supabase provider
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatContainer.tsx   # Chat stream container
│   │   │   ├── ChatMessage.tsx     # Message bubble (English/Hindi/Hinglish)
│   │   │   └── InvestigationSteps.tsx # Streamed ReAct status & tool indicators
│   │   ├── evidence/
│   │   │   ├── EvidencePanel.tsx   # Evidence DAG container
│   │   │   ├── EvidenceNodeCard.tsx# Fact vs Hypothesis badges, confidence bands
│   │   │   └── DecompositionChart.tsx # Recharts orders vs AOV log-share breakdown
│   │   ├── radar/
│   │   │   └── GrowthRadar.tsx     # Flagged anomalies & opportunity items
│   │   ├── approvals/
│   │   │   ├── ApprovalConsole.tsx # Canonical payload, SHA-256 hash, timer
│   │   │   └── SimulateResultCard.tsx # +7d uplift vs target visualization
│   │   └── ui/                     # shadcn/ui primitives (button, badge, dialog, etc.)
│   ├── fixtures/
│   │   └── replay-cache.json       # Golden SSE recordings for demo queries
│   ├── hooks/
│   │   ├── useChatStream.ts        # SSE parser & state accumulator
│   │   ├── useEvidenceGraph.ts     # Graph node & edge state
│   │   └── useApproval.ts          # Action approval & hash submission
│   ├── lib/
│   │   ├── db.ts                   # postgres.js pooler client (prepare: false)
│   │   ├── supabase/
│   │   │   ├── client.ts           # Browser Supabase client
│   │   │   └── server.ts           # Server-side auth & session utilities
│   │   ├── formatters.ts           # Indian currency formatting (₹1,00,000)
│   │   ├── vanik-brain/            # PURE TS KERNEL (Zero LLM, Zero Network)
│   │   │   ├── config.ts           # Frozen policy constants (caps, suppression, expiry)
│   │   │   ├── decomposeRevenue.ts # Orders/AOV log-share & multiplicative check
│   │   │   ├── weekdayBaseline.ts  # 4-week weekday level baseline
│   │   │   ├── modifiedZ.ts        # Robust z-score (0.6745 * (x - med) / MAD)
│   │   │   ├── evaluateOffer.ts    # Unit contribution & breakeven uplift gate
│   │   │   ├── citationGate.ts     # Provenance verification & claim validation
│   │   │   ├── enoughEvidence.ts   # Coverage rule engine
│   │   │   ├── hash.ts             # Canonical JSON sorting & SHA-256 generator
│   │   │   ├── index.ts            # Public kernel exports
│   │   │   └── kernel.test.ts      # §5 kernel invariant test suite
│   │   ├── tools/                  # TYPED SQL TOOLS (Zod .strict(), analytics_readonly)
│   │   │   ├── schemas.ts          # Input & Output Zod schemas
│   │   │   ├── compareSalesPeriods.ts
│   │   │   ├── analyzeHourlySales.ts
│   │   │   ├── analyzeProductSales.ts
│   │   │   ├── checkInventoryEvents.ts
│   │   │   ├── draftCampaign.ts
│   │   │   ├── registry.ts         # Tool map & dispatcher
│   │   │   └── tools.test.ts       # Tool execution & boundary unit tests
│   │   ├── orchestrator/           # BOUNDED REACT ORCHESTRATOR
│   │   │   ├── agent.ts            # Loop control (maxSteps=8, maxParallel=2)
│   │   │   ├── gemini.ts           # @google/genai client with structured tools
│   │   │   ├── prompt.ts           # System prompt (aggregates only, no PII)
│   │   │   └── replay.ts           # Replay cache interceptor
│   │   └── action-engine/          # CONTEXTUAL ACTION ENGINE
│   │       ├── executor.ts         # Precondition re-check & approval execution
│   │       └── audit.ts            # Append-only audit logger (Service Role)
│   └── scripts/
│       ├── seed.ts                 # Synthetic 90d data seeder (3 scenarios)
│       └── eval.ts                 # 3-scenario eval harness (recall, citation)
├── tests/
│   └── contract/                   # INDEPENDENT CONTRACT TESTS (Verifier-owned)
│       ├── api_routes.test.ts      # API schemas, status codes (401/409/410/412)
│       ├── kernel_invariants.test.ts # Re-verified §5 kernel identities
│       └── test_rls.test.ts        # Negative RLS test (Merchant B sees 0 of A)
├── e2e/
│   └── demo_flow.spec.ts           # Playwright: login -> ask -> evidence -> approve
├── AGENTS.md
├── package.json
└── tsconfig.json
```

---

## 4. Vertical Slices (S0..S6) — Independently Buildable & Testable

```mermaid
flowchart TD
    S0["S0: Infra & DB Schema (9 Tables + RLS + Seed)"] --> S1["S1: Pure TS VanikBrain Kernel"]
    S0 --> S2["S2: Typed Tools Registry (5 Lean Tools)"]
    S1 --> S2
    S2 --> S3["S3: ReAct Orchestrator & SSE Chat API"]
    S0 --> S4["S4: Frontend 3-Pane Cockpit (Fixtures first)"]
    S3 --> S4
    S0 --> S5["S5: Approval & Action Engine + Simulate +7d"]
    S4 --> S5
    S5 --> S6["S6: Verification Dual Gates, E2E & Vercel Deploy"]
```

### Slice S0: Foundation, DB Schema & Synthetic Data Seeder
- **Objective:** Provision local and cloud Supabase schema for the 9 lean tables, enforce RLS tenant isolation, create `analytics_readonly` role, and seed 90 days of deterministic synthetic merchant data with 3 labelled scenarios.
- **Components:**
  - `supabase/migrations/20261124000001_init_schema.sql` (9 tables).
  - `supabase/migrations/20261124000002_rls_policies.sql` (`ALTER TABLE ... ENABLE RLS; CREATE POLICY tenant_read ON ...`).
  - `supabase/migrations/20261124000003_analytics_role.sql` (`analytics_readonly` role + SELECT grants).
  - `src/lib/db.ts` (`postgres.js` with `prepare: false`).
  - `src/scripts/seed.ts` (1 merchant, 90 days, 3 scenarios: top-SKU stockout, evening-window collapse, clean control).
  - `src/app/api/health/route.ts`.
- **Exit Criteria (Testable):**
  - `GET /api/health` returns `200 { "db": "ok", "merchants": 1 }`.
  - Direct SQL query using `analytics_readonly` without setting `app.merchant_id` returns 0 rows.
  - Setting `app.merchant_id` returns all 90 days of transactions for that merchant.

---

### Slice S1: Pure TS VanikBrain Kernel & Invariant Suite
- **Objective:** Implement all deterministic mathematical and evaluation functions with ZERO LLM and ZERO network dependencies, strictly enforcing all §5 invariant rules.
- **Components:**
  - `src/lib/vanik-brain/config.ts` (Policy constants: `upliftCap = 0.30`, `discountDepthCap = 0.25`, `approvalExpiryMinutes = 15`, `bucketSuppressionK = 5`, `maxSteps = 8`, `maxParallelTools = 2`, `woWFlagPct = 15`, `gapFlagPct = 20`).
  - `src/lib/vanik-brain/decomposeRevenue.ts` (Log-share orders/AOV decomposition + multiplicative check).
  - `src/lib/vanik-brain/weekdayBaseline.ts`.
  - `src/lib/vanik-brain/modifiedZ.ts` ($0.6745 \times (x - \text{median}) / \text{MAD}$).
  - `src/lib/vanik-brain/evaluateOffer.ts` (Breakeven uplift calculation, unit contribution, 30% cap guard).
  - `src/lib/vanik-brain/citationGate.ts` (Enforces claim-to-node provenance and support/refute edge requirements).
  - `src/lib/vanik-brain/enoughEvidence.ts` (Coverage of $\ge 3$ of 4 dimensions + no open dangling hypotheses).
  - `src/lib/vanik-brain/hash.ts` (Canonical lexicographical JSON SHA-256).
  - `src/lib/vanik-brain/kernel.test.ts`.
- **Exit Criteria (Testable):**
  - All 7 §5 invariants pass in Vitest:
    1. Revenue ₹50k→₹40k: orders −10%, AOV −11.11%, multiplicativeCheck = 0.8 ± 1e-9.
    2. Modified Z on `[120, 118, 125, 122, 60]`: index 4 flag at score ≈ 20.23; others < 3.5.
    3. Evaluate offer with ₹20 discount on ₹120 (cost 80): `BLOCKED_ECONOMICS`.
    4. ₹10 discount: `BLOCKED_ECONOMICS` (+33.3% > 30% cap).
    5. ₹5 discount: `APPROVED_AS_DRAFT` (+14.3% ≤ 30% cap).
    6. Citation gate rejects unsupported causal claim; passes fully cited claim (`citationCompleteness = 1.0`).
    7. Canonical SHA-256: key order changes produce identical hash; value changes produce different hash.

---

### Slice S2: Typed Tool Registry & Selective DB Read Layer
- **Objective:** Construct the 5 lean tools with strict Zod validation, executing read queries via the `analytics_readonly` role and producing Evidence Graph node structures.
- **Components:**
  - `src/lib/tools/schemas.ts` (Zod `.strict()` schemas for inputs and outputs).
  - `src/lib/tools/compareSalesPeriods.ts` (Calls `decomposeRevenue`; enforces multiplicative check).
  - `src/lib/tools/analyzeHourlySales.ts` (Hourly breakdown vs weekday baseline).
  - `src/lib/tools/analyzeProductSales.ts` (SKU volume/revenue & category share shifts).
  - `src/lib/tools/checkInventoryEvents.ts` (Stockout & restock event correlation).
  - `src/lib/tools/draftCampaign.ts` (Runs `evaluateOffer`, generates canonical payload and SHA-256 hash, stages `approvals` row).
  - `src/lib/tools/registry.ts`.
  - `src/lib/tools/tools.test.ts`.
- **Exit Criteria (Testable):**
  - Passing unknown properties to any tool input throws a Zod validation error.
  - Queries return aggregates only (suppresses buckets where $k < 5$).
  - `draftCampaign` produces identical SHA-256 hash between tool runner and verifier test.

---

### Slice S3: ReAct Orchestrator, Gemini Streaming & Chat API
- **Objective:** Build the bounded ReAct reasoning loop (max 8 steps, max 2 parallel tools) with Gemini structured outputs, SSE event streaming, citation gate enforcement, and replay cache fallback.
- **Components:**
  - `src/lib/orchestrator/agent.ts` (Loop control, step budgeting, loop detection).
  - `src/lib/orchestrator/gemini.ts` (Gemini client via `@google/genai`, tool calling).
  - `src/lib/orchestrator/prompt.ts` (Hinglish-aware system prompt, DPDP-safe aggregates).
  - `src/lib/orchestrator/replay.ts` (Intercepts timeouts/429s or replay queries with `src/fixtures/replay-cache.json`).
  - `src/app/api/chat/route.ts` (`export const maxDuration = 60`, SSE streaming of status, tool, evidence, final, and error events).
  - `src/app/api/radar/route.ts` (Returns seeded anomaly and gap items).
  - `src/app/api/sessions/[id]/report/route.ts`.
- **Exit Criteria (Testable):**
  - `POST /api/chat` streams valid SSE events matching CONTRACT.md §2 shapes.
  - Rate limit simulation triggers fallback to `replay-cache.json` without failing the client.
  - Any report failing `citationGate()` returns `{ "type": "error", "code": "CITATION_GATE_REJECTED" }`.

---

### Slice S4: Merchant Cockpit Frontend (Fixtures -> Wired)
- **Objective:** Deliver the Next.js 16 App Router UI with the 3-pane cockpit, Indian currency formatting (₹1,00,000), fact vs hypothesis badges, interactive evidence graph, and Approval Console. Built first against mock fixtures, then wired to live APIs.
- **Components:**
  - `src/app/(auth)/login/page.tsx` (Login form + 1-click Quick Demo Login).
  - `src/app/(dashboard)/page.tsx` (Responsive 3-pane cockpit).
  - `src/components/chat/` (`ChatContainer.tsx`, `ChatMessage.tsx`, `InvestigationSteps.tsx`).
  - `src/components/evidence/` (`EvidencePanel.tsx`, `EvidenceNodeCard.tsx`, `DecompositionChart.tsx`).
  - `src/components/radar/GrowthRadar.tsx`.
  - `src/components/approvals/ApprovalConsole.tsx` (Full JSON payload display, SHA-256 hash, 15-minute countdown timer).
  - `src/lib/formatters.ts`.
  - `src/hooks/useChatStream.ts`, `src/hooks/useEvidenceGraph.ts`, `src/hooks/useApproval.ts`.
- **Exit Criteria (Testable):**
  - `npm run build` succeeds with zero TypeScript or JSX errors.
  - Numbers format cleanly as Indian currency (e.g., ₹1,00,000 instead of ₹100,000).
  - Fact nodes and Hypothesis nodes render with distinct visual badges and confidence indicators.

---

### Slice S5: Approval Engine, Hash Verification, Audit Log & Simulate +7d
- **Objective:** Enforce human-in-the-loop safety for write actions: canonical hash verification, 15-minute expiration enforcement, precondition re-checking, immutable audit log recording, and the Simulate +7d evaluation mechanism.
- **Components:**
  - `src/app/api/approvals/[id]/approve/route.ts` (Compares client hash with DB hash; enforces 15-min TTL; executes action; returns `200 { "status": "EXECUTED" }`, `409 PAYLOAD_HASH_MISMATCH`, `410 APPROVAL_EXPIRED`, or `412 PRECONDITION_FAILED`).
  - `src/app/api/approvals/[id]/reject/route.ts`.
  - `src/app/api/approvals/[id]/simulate-7d/route.ts` (Generates 7 days of post-campaign transaction records; logs to audit trail; returns uplift scorecard).
  - `src/app/api/audit/route.ts` (Returns recent audit log rows).
  - `src/lib/action-engine/executor.ts` & `audit.ts` (Uses `SUPABASE_SERVICE_ROLE_KEY` solely for executing approved actions and writing immutable audit rows).
  - `src/components/approvals/SimulateResultCard.tsx`.
- **Exit Criteria (Testable):**
  - Approving with an altered hash returns HTTP 409.
  - Approving after 15 minutes returns HTTP 410.
  - Approving with valid hash updates status to `EXECUTED` and appends an entry to `audit_log`.
  - Revocation of `UPDATE` and `DELETE` on `audit_log` prevents row modification.
  - Triggering `simulate-7d` generates simulated uplift metrics and updates the UI.

---

### Slice S6: Verification Dual Gates, E2E Smoke & Production Deployment
- **Objective:** Execute independent blind contract tests (Gate 1), run full Playwright E2E happy path, evaluate the 3-scenario scorecard, and deploy to Vercel and Supabase production via the `/deploy-mvp` skill.
- **Components:**
  - `tests/contract/api_routes.test.ts` (All endpoints and error codes from CONTRACT.md §2).
  - `tests/contract/test_rls.test.ts` (Merchant B cannot access Merchant A data).
  - `tests/contract/kernel_invariants.test.ts`.
  - `e2e/demo_flow.spec.ts` (Full flow: login -> prompt -> stream -> evidence -> approve -> audit -> simulate +7d).
  - `src/scripts/eval.ts` (3 scenarios: recall $\ge 0.8$, citation completeness 1.0, 0 blocked offer executions).
  - `.agents/skills/deploy-mvp/SKILL.md` execution.
- **Exit Criteria (Testable):**
  - Gate 1: `@verifier` tests pass on real local Supabase without mocks.
  - Gate 2: Playwright passes headless and `/browser` confirms zero console errors on deployed Vercel production URL.
  - Production `GET /api/health` returns `200 { "db": "ok" }`.

---

## 5. File Ownership Matrix Restated Per Slice

Strict separation prevents merge conflicts across parallel agents:

| Slice | Phase / Scope | `@backend` (Flash) | `@frontend` (Flash) | `@verifier` (Pro) | Coordinator / Human |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **S0** | Infra & DB Schema | `supabase/migrations/**`, `src/lib/db.ts`, `src/scripts/seed.ts`, `src/app/api/health/**` | Forbidden | Reads `docs/CONTRACT.md`; writes initial migration tests | Repo setup, Supabase link, pooler role setup |
| **S1** | Pure TS Kernel | `src/lib/vanik-brain/**` (all pure functions & config), beside tests | Forbidden | Writes independent §5 invariant tests in `tests/contract/` | Verifies zero network/LLM dependencies in kernel |
| **S2** | Typed SQL Tools | `src/lib/tools/**` (schemas, 5 tools, registry, tests) | Forbidden | Tests Zod strictness & DB role restrictions | Reviews tool boundaries |
| **S3** | ReAct Orchestrator & Chat API | `src/lib/orchestrator/**`, `src/app/api/chat/**`, `src/app/api/radar/**`, `src/app/api/sessions/**`, `src/fixtures/**` | Builds mock consumer on fixtures | Tests SSE streaming formats & error codes | Verifies Gemini model pinning |
| **S4** | Merchant Cockpit UI | Forbidden | `src/app/(dashboard)/**`, `src/components/**`, `src/hooks/**`, `src/app/(auth)/**` | Prepares Playwright E2E locators | Reviews visual compliance (₹ formatting, fact badges) |
| **S5** | Approvals & Action Engine | `src/app/api/approvals/**`, `src/app/api/audit/**`, `src/lib/action-engine/**` | `src/components/approvals/**`, wires approve / simulate buttons | Tests 409/410/412 error status codes & hash canonicalization | Audits service role isolation |
| **S6** | Verification & Deployment | Assists with bugfixes escalated by Verifier | Fixes UI console errors reported in E2E | Executes Gate 1 audit, runs all test suites, verifies RLS | Runs `/deploy-mvp`, merges branches, conducts `/browser` live smoke |

---

## 6. Definition of Done (DoD) Checks

Every slice and milestone must satisfy the strict DoD before handoff:
1. `npm run typecheck` $\rightarrow$ 0 errors
2. `npm run lint` $\rightarrow$ 0 errors
3. `npx vitest run --reporter=dot` $\rightarrow$ green (all kernel invariant tests included)
4. `npm run build --silent | tail -5` $\rightarrow$ exit code 0
5. Contract tests: Zero mocked database connections; hits local Supabase instance.
6. RLS safety: Negative tenant isolation verified (`test_rls.test.ts`).
