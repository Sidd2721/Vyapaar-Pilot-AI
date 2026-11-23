# VANIK — Feature Contract (FROZEN v1.0 · 2026-11-23)

> **Single source of truth.** Do NOT alter without Coordinator approval (escalation rule §7).
> `@verifier` writes its tests against THIS file only — it must never read builders' implementation code while designing tests. Builders conform to THIS file byte-for-byte.
> **v1.1 lean-sprint revision (2026-11-23 · verified twice against official docs).** For the 5-hour sprint, build the LEAN scope in §10 first; everything in §1–§9 stays the target architecture via additive migrations — no rework.

## 0. Product spec (one paragraph)

**VANIK (वणिक्, "merchant/trader")** — an explainable agentic AI business assistant for merchants (Paytm merchant context; synthetic data only for the MVP). The merchant asks in English/Hindi/Hinglish → a bounded ReAct orchestrator runs typed SQL tools → the **VanikBrain** kernel (pure TS, zero LLM) computes every figure → an **Evidence Graph** records each claim with provenance → the report passes a hard **citation gate** → Growth Mission drafts execute **only** after a hash-verified merchant approval → everything lands in an append-only audit log.

**Core user flow:** login → ask *"Meri sales kam kyu ho rahi hai?"* → watch the streamed investigation → read the evidence-backed report (facts vs hypotheses visually distinct) → open the Approval Console → approve a campaign draft (full payload + hash shown) → see the audit row + scheduled 7-day result check.

## 1. Shared DB contract (FROZEN DDL — implement as `supabase/migrations/`)

```sql
-- Tenancy (VERIFIED: RLS with SELECT grants but NO policy returns ZERO rows — do BOTH steps per table):
--   alter table <t> enable row level security;
--   create policy tenant_read on <t> for select to analytics_readonly
--     using (merchant_id = current_setting('app.merchant_id', true)::uuid);
-- Every business table has merchant_id uuid not null.

merchants(id uuid PK default gen_random_uuid(), name text, category text, city text, tz text default 'Asia/Kolkata')
users(id uuid PK, merchant_id uuid → merchants, role text check (role in ('owner','staff')))
products(id uuid PK, merchant_id, name text, category text, unit_cost numeric, sell_price numeric, is_active bool default true)
transactions(id uuid PK, merchant_id, product_id → products, qty int, gross numeric, discount numeric, net numeric, payment_method text, occurred_at timestamptz)
inventory_events(id uuid PK, merchant_id, product_id, delta_qty int, reason text check (reason in ('sale','restock','stockout','expiry')), occurred_at timestamptz)
campaigns(id uuid PK, merchant_id, kind text, discount_pct numeric, start_at timestamptz, end_at timestamptz, status text)
campaign_events(id uuid PK, campaign_id → campaigns, kind text check (kind in ('impression','redemption')), occurred_at timestamptz)
anomalies(id uuid PK, merchant_id, metric text, window daterange, score numeric, method text, detected_at timestamptz)

agent_sessions(id uuid PK, merchant_id, user_id → users, status text, memory jsonb default '{}', budget_used int default 0, created_at timestamptz)
tool_calls(id uuid PK, session_id → agent_sessions, tool text, args jsonb, result_summary jsonb, duration_ms int, ok bool)
evidence_nodes(id uuid PK, session_id → agent_sessions, merchant_id, kind text check (kind in ('metric','observation','hypothesis','evidence','assumption','recommendation')), title text, payload jsonb, confidence numeric check (confidence between 0 and 1), provenance jsonb, created_at timestamptz)
evidence_edges(id uuid PK, src uuid → evidence_nodes, dst uuid → evidence_nodes, relation text check (relation in ('SUPPORTS','REFUTES','INCONCLUSIVE','DECOMPOSES','LEADS_TO')), strength numeric check (strength between 0 and 1), note text)
missions(id uuid PK, merchant_id, objective text, diagnosis_node_ids uuid[], success_metric jsonb, horizon_days int, status text)
mission_actions(id uuid PK, mission_id → missions, type text check (type in ('campaign','restock','followup')), payload jsonb, economics jsonb, requires_approval bool default true, status text)
approvals(id uuid PK, mission_action_id → mission_actions, payload jsonb, payload_hash text, status text default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED','EXPIRED','EXECUTED','FAILED')), requested_by uuid, decided_by uuid, created_at timestamptz, expires_at timestamptz not null default now() + interval '15 minutes')
executions(id uuid PK, approval_id → approvals, result jsonb, at timestamptz)
audit_log(id bigint generated always as identity PK, actor uuid, actor_role text, action text, object_type text, object_id uuid, meta jsonb, at timestamptz default now())
-- audit_log: REVOKE update/delete from all app roles (append-only)
```

**Canonical payload hash definition (FROZEN):** `sha256` of the payload JSON with keys sorted lexicographically, separators `,`/`:`, no whitespace, UTF-8 — identical in TS (`JSON.stringify` of a pre-sorted object) and in verifier tests.

## 2. API contract (FROZEN — Next.js route handlers under `src/app/api/`)

Auth: Supabase JWT; each request opens ONE pool transaction and sets `set local app.merchant_id = '<uuid from verified JWT>'` before any query.

- `POST /api/chat`
  - File-level: `export const maxDuration = 60` and STREAM the response (verified: Vercel Hobby Fluid compute = 300 s default/max, so an 8-step run fits; pinning 60 keeps demo cold-starts safe)
  - Request: `{ "message": string (1..2000), "sessionId": uuid | null }`
  - Response: `text/event-stream`, events (exact shapes):
    - `{ "type": "status", "step": string }`
    - `{ "type": "tool", "name": string, "summary": string }`
    - `{ "type": "evidence", "node": { "id": uuid, "kind": <evidence kind>, "title": string } }`
    - `{ "type": "final", "report": { "sessionId": uuid, "summary": string, "claims": [{ "text": string, "kind": "metric"|"causal"|"recommendation", "nodeRefs": [uuid] }], "citationCompleteness": number } }`
    - `{ "type": "error", "code": "BUDGET_EXCEEDED"|"CITATION_GATE_REJECTED"|"INTERNAL" }`
- `GET /api/radar` → `200 { "items": [{ "id": uuid, "kind": "anomaly"|"gap"|"stockout"|"campaign_decay", "metric": string, "gapPct": number, "window": string, "nodeId": uuid, "note": string }] }`
- `GET /api/sessions/[id]/report` → `200 { "session": {...}, "report": {...}, "graph": { "nodes": [...], "edges": [...] } }` · `404 { "error": "NOT_FOUND" }`
- `POST /api/approvals/[id]/approve` — body `{ "payloadHash": string }` → `200 { "status": "EXECUTED" }` · `409 { "error": "PAYLOAD_HASH_MISMATCH" }` · `410 { "error": "APPROVAL_EXPIRED" }` · `412 { "error": "PRECONDITION_FAILED", "detail": string }`
- `POST /api/approvals/[id]/reject` — body `{ "reason": string }` → `200 { "status": "REJECTED" }`
- `GET /api/audit?limit=50` → `200 { "rows": [{ "id", "actor", "actorRole", "action", "objectType", "objectId", "meta", "at" }] }`
- `POST /api/dev/seed` — allowed only when `NODE_ENV !== 'production'` → lean: `200 { "merchants": 1, "days": 90, "scenarios": 3 }` (full v1.0 pass: 3 merchants × 10 scenarios)
- `GET /api/health` — infra smoke: `200 { "db": "ok", "merchants": <count> }` via `analytics_readonly` (the first route that must pass on the deployed URL)
- Common errors: `401 { "error": "UNAUTHENTICATED" }` · `403 { "error": "FORBIDDEN" }` · `400 { "error": "VALIDATION_ERROR", "detail": string }`

## 3. Tool registry (FROZEN — Zod `.strict()` in and out; max 1000 rows/response)

**v1.1 lean set (build these 5 first — see §10):** `compareSalesPeriods`, `analyzeHourlySales`, `analyzeProductSales`, `checkInventoryEvents`, `draftCampaign` (which runs `calculateOfferEconomics` internally). The rest follow after feature freeze.

| # | Tool | Tier | Purpose |
| --- | --- | --- | --- |
| 1 | `querySalesSummary` | read | daily revenue/orders/AOV series for a window |
| 2 | `compareSalesPeriods` | read | WoW comparison + log-share decomposition |
| 3 | `analyzeHourlySales` | read | revenue by hour vs weekday-adjusted baseline |
| 4 | `analyzeWeekdaySales` | read | day-of-week mix |
| 5 | `analyzeProductSales` | read | top/bottom SKUs + category share deltas |
| 6 | `checkInventoryEvents` | read | stockout/restock days per SKU in window |
| 7 | `analyzeCampaignPerformance` | read | campaign lift + decay vs baseline |
| 8 | `detectAnomalies` | read | robust-z + WoW flags per metric (methods frozen) |
| 9 | `calculateOfferEconomics` | brain | unit contribution + breakeven uplift → verdict |
| 10 | `draftCampaign` | write→HITL | create campaign draft + mission action + approval |
| 11 | `draftRestockOrder` | write→HITL | create restock draft for flagged SKUs |

**Frozen schema for the riskiest tool** (`compareSalesPeriods`):
- In: `{ metric: 'revenue'|'orders'|'aov', current: {from,to}, previous: {from,to}, segmentBy: 'none'|'hour'|'weekday'|'category' (default 'none') }`
- Out: `{ rows: [{segment, current, previous, deltaPct|null}].max(60), decomposition?: { ordersDeltaPct, aovDeltaPct, multiplicativeCheck, logShareOrdersPct, logShareAovPct }, brainNotes: { computedBy: 'vanikbrain' } }`
- **Invariant:** `|multiplicativeCheck − (1 + revenueDelta)| ≤ 1e-9` else THROW (kernel audits itself).

**Frozen schema for the riskiest write** (`draftCampaign`):
- In: `{ objective: string, discountPct: number 0..25, productIds: [uuid].min(1), horizonDays: 1..14, scheduledStart: string }`
- Behavior: runs `calculateOfferEconomics` first; blocked verdict still creates the draft (shown with reasons) but flags `economics.verdict`; creates `mission_action` + `approval` with `payload_hash`.
- Out: `{ missionActionId, approvalId, economics: { unitContribution, breakevenUpliftPct, verdict: 'APPROVED_AS_DRAFT'|'BLOCKED_ECONOMICS'|'NEEDS_PARAMS', reasons: [string] } }`

## 4. Kernel signatures (FROZEN — `src/lib/vanik-brain/`)

```ts
decomposeRevenue(prev: {revenue, orders, aov}, curr): { deltaPct, ordersDeltaPct, aovDeltaPct, multiplicativeCheck, logShareOrdersPct, logShareAovPct }
weekdayBaseline(dailyTotals: {date, total}[], targetWeekday: 0..6, weeks = 4): { expected, levelRatio }
modifiedZ(series: number[]): { scores: number[], flags: boolean[] }   // 0.6745*(x−median)/MAD; flag |M| > 3.5
evaluateOffer({ price, unitCost, discount, baselineUnits, upliftCap = 0.30 }):
  { verdict: 'APPROVED_AS_DRAFT'|'BLOCKED_ECONOMICS'|'NEEDS_PARAMS', unitContribution, breakevenUpliftPct, reasons: string[] }
citationGate(report, graph): { pass: boolean, citationCompleteness: number, violations: string[] }
enoughEvidence(state): boolean
// coverage rule: decomposition present ∧ ≥3 of 4 dimensions examined (hour|category|inventory|campaign)
//               ∧ every open hypothesis has ≥1 SUPPORTS/REFUTES edge
```

Policy constants (in `src/lib/vanik-brain/config.ts`): `upliftCap = 0.30`, `discountDepthCap = 0.25` of price, `approvalExpiryMinutes = 15`, `bucketSuppressionK = 5`, `maxSteps = 8`, `maxParallelTools = 2`, flag thresholds (`woWFlagPct = 15`, `gapFlagPct = 20`).

## 5. Kernel invariant tests (must exist — @verifier re-writes them independently)

1. `decomposeRevenue` on revenue ₹50,000→₹40,000, orders 1,000→900: orders −10%, AOV −11.11%, revenue −20%, multiplicativeCheck = 0.8 ± 1e-9, log-shares 47.2% / 52.8% (± 0.1).
2. `modifiedZ([120,118,125,122,60])`: flag at index 4 with |score| ≈ 20.23; all other |scores| < 3.5.
3. `evaluateOffer({price:120, unitCost:80, discount:20, baselineUnits:100})` → `BLOCKED_ECONOMICS`, breakevenUpliftPct = 100.
4. `evaluateOffer({..., discount:10})` → `BLOCKED_ECONOMICS` (breakeven ≈ +33.3% > cap 30%), reason mentions the cap.
5. `evaluateOffer({..., discount:5})` → `APPROVED_AS_DRAFT` (UC = 35, breakeven ≈ +14.3% ≤ cap).
6. `citationGate` rejects a report whose causal claim has no `nodeRefs` and no support/refute edge; passes a fully-cited report with `citationCompleteness = 1.0`.
7. Approval hash: same payload → same sha256; one changed key → different hash (canonicalization test).

## 6. File ownership matrix (FROZEN — zero-collision design)

| Agent | Owns (write) | Forbidden | Shared/frozen |
| --- | --- | --- | --- |
| Coordinator | `docs/CONTRACT.md`, `package.json`, `src/app/layout.tsx`, `src/app/globals.css` (Tailwind v4 is CSS-first — no tailwind.config.ts) | feature code during build | assigns each worker its own working copy; merge + wiring owned by the human integrator (verified: the swarm coordinator does not do technical work) |
| `@backend` | `supabase/migrations/**`, `src/lib/**`, `src/app/api/**`, `src/lib/**/*.test.ts`, `src/scripts/` (seed/eval) | `src/components/**`, `src/app/(dashboard)/**`, `tests/contract/**`, `e2e/**` | reads `docs/CONTRACT.md` |
| `@frontend` | `src/app/(dashboard)/**`, `src/components/**`, `src/hooks/**` | `src/lib/**`, `src/app/api/**`, `supabase/**` | reads `docs/CONTRACT.md` |
| `@verifier` | `tests/contract/**`, `e2e/**` | editing `src/**`, `supabase/**` (read-only) | reads `docs/CONTRACT.md` |

## 7. Escalation rule (FROZEN)

- Any worker that needs a schema/API/contract change: **STOP**, tag `@coordinator` on the board. Never silently invent fields.
- Max **2 fix-retry loops per worker per root cause**; then pause the worker and escalate: paid plans → `/boost` on the isolated bug; free plans → fresh conversation, one agent, max 2 retries, then cut the feature.
- Shared entry points (`package.json`, `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/vanik-brain/index.ts` exports) are wired only at merge time — by the human integrator or a fresh single-agent conversation (verified: the swarm coordinator does not do technical work itself).

## 8. Environment contract (names only — values never committed)

`NEXT_PUBLIC_SUPABASE_URL` · `NEXT_PUBLIC_SUPABASE_ANON_KEY` · `SUPABASE_SERVICE_ROLE_KEY` (Action Engine only) · `DATABASE_URL` — verified format `postgresql://analytics_readonly.<PROJECT-REF>:<pw>@<pooler-host-from-Connect-dialog>:6543/postgres`; the shared pooler drops prepared statements → set `prepare: false` on the driver · `GEMINI_API_KEY` (server-only) · `GEMINI_MODEL` (pin at build time; default `gemini-3.8-flash` — model IDs churn and gemini-2.5-* shuts down 2026-12-01; check ai.google.dev/gemini-api/docs/models) · `APP_SESSION_SECRET`

## 9. Acceptance thresholds (targets, not guarantees)

- Eval harness: lean sprint = 3 seeded scenarios (2 fault + 1 clean control) at the 4:00 freeze; the ≥10-scenario suite is the post-sprint target. Print cause recall (target ≥0.8), cause precision, citationCompleteness (target 1.0), economics safety (zero executions of `BLOCKED_ECONOMICS` offers), steps/session ≤ 8.
- RLS negative test passes (merchant B sees 0 rows of merchant A).
- Playwright happy path: seed → ask → evidence panel renders with cited nodes → approve campaign → audit row → reload persists; 0 console errors.

## 10. MVP sprint scope — v1.1 LEAN (verified-feasible cuts; build THIS first, 4:00 hard freeze)

**Deferred tables (7):** `users` (lean auth mapping lives on `merchants.owner_auth_id`), `campaigns`, `campaign_events`, `anomalies`, `missions`, `mission_actions`, `executions`. **In-lean tables (9 = 7 business + 2 trust):** `merchants, products, transactions, inventory_events, agent_sessions, evidence_nodes, evidence_edges, approvals, audit_log` — evidence edges and the audit log are non-negotiable: they ARE the demo story. `approvals.payload` holds the campaign payload directly (missions/mission_actions deferred).

**In-lean tools (5):** `compareSalesPeriods`, `analyzeHourlySales`, `analyzeProductSales`, `checkInventoryEvents`, `draftCampaign` (HITL). **Deferred (6):** `querySalesSummary`, `analyzeWeekdaySales`, `analyzeCampaignPerformance`, `detectAnomalies` (the kernel still runs modified-z to LABEL seeded faults; the radar is a seeded list), `draftRestockOrder`, `calculateOfferEconomics` as a standalone tool (it runs inside `draftCampaign`).

**Also lean:** 1 demo merchant; eval harness = 3 scenarios (2 fault + 1 clean control); the "+7-day result check" = a **Simulate +7d button**; a **replay cache** — record one real Gemini run per demo query and serve cached transcripts on rate-limit/timeout (free-tier Flash caps are not published in the docs and are project-specific — treat the free tier as demo-hostile; cache = the shield). **Build order:** kernel+seed → orchestrator+tools(5) → approval+audit, with the dashboard built on contract fixtures in parallel from minute one. Feature freeze at 4:00; only fixes after.
