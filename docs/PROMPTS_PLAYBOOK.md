# VANIK — Antigravity Prompts Playbook (copy-paste ready)

> Run each prompt in a FRESH conversation, scoped exactly as written. Models/modes: **plan mode** for P0, **auto + Terminal Sandbox** for P1/P2, `/goal` for P3. Check `/usage` at session start; toggle MCPs in `/mcp` (Context7 ON while coding, Supabase MCP during DB phases, GitHub MCP OFF).
>
> **v1.1 verified corrections (2026-11-23, official docs):** `/swarm` = ALL plans (in preview; burns quota much faster than a single conversation — one docs comparison table still says Pro/Ultra, so if your account gates it, use Option B in the setup guide). `/boost` & `/teamwork` = PAID plans only. Workers share your workspace by default — give each builder its own working copy; the coordinator does NOT do technical work, so YOU merge and wire shared entry points. A misspelled name in a subagent's `tools:` list can hang that subagent — the kit's four tool names match the official examples.

---

## P0 — Lock the spec & contracts first (`/plan /grill-me`, planning mode)

```text
/plan /grill-me

I am building VANIK (वणिक्) — an explainable agentic AI business assistant for merchants:
they ask in English/Hindi/Hinglish, an agent investigates via typed SQL tools, a deterministic
kernel computes every figure, every claim is evidence-backed, and consequential actions
(campaigns, restocks) execute only after a hash-verified merchant approval.

Core user flow: login -> ask "Meri sales kam kyu ho rahi hai?" -> streamed investigation ->
evidence-backed report -> Approval Console (full payload + hash) -> approve -> audit row +
scheduled 7-day result check.

Tech stack: Next.js 16 App Router + TypeScript strict, Tailwind + shadcn/ui + Recharts,
Supabase (Postgres + Auth + RLS), Gemini via @google/genai, Vercel AI SDK (SSE + tools),
Zod strict contracts, Vitest + Playwright, deploy to Vercel + Supabase free tiers.

Reference documents (FROZEN, do not alter):
- docs/CONTRACT.md  (DB DDL, enums, API shapes, tool registry, kernel signatures, invariant tests)
- AGENTS.md         (project rules + Definition of Done)

Before writing any application code:
1. Interview me ONE question at a time (list your recommended answer first) ONLY where
   docs/CONTRACT.md leaves genuine ambiguity — do not re-ask what the contract already freezes.
   Cap the interview at 5 questions (sprint mode).
2. Produce an Implementation Plan artifact containing:
   - exact folder structure
   - vertical slices S0..S6 exactly as tabled in docs/CONTRACT.md §6 + the report §27.2,
     each slice independently buildable and testable
   - the file-ownership matrix restated per slice
Do NOT edit code until I approve the plan.
3. Freeze the v1.1 LEAN scope (docs/CONTRACT.md §10): 9 tables, 5 tools, 1 merchant, 3-scenario eval.
```

---

## P1 — Master multi-agent build prompt (`/swarm`)

```text
/swarm Read @docs/CONTRACT.md (FROZEN v1.1 — build the LEAN scope in §10; do not edit it).

Coordinator rules (verified against official docs):
- Hand out tasks and judge results only — do NOT write feature code yourself.
- Give each builder its OWN working copy (isolated Git worktrees — workers share the workspace
  by default). When a worker finishes, have it land its changes; I (the human integrator)
  merge worktrees and wire shared entry points at the end.
- Enforce max 2 fix-retry loops per worker per root cause; then pause that worker and report
  to me. Re-awaken idle agents with context intact — never respawn.
- Quiet flags only (--reporter=dot, --silent | tail -5); no open-ended repo searches.

Workers:
1) @backend (flash model) — owns supabase/migrations/**, src/lib/**, src/app/api/**, src/scripts/**.
   Never touch src/components/**, src/app/(dashboard)/**, tests/contract/**, e2e/**.
   Build order (CONTRACT.md §10): kernel+seed -> orchestrator+tools -> approval+audit.
   - Kernel: pure TS, zero LLM/network, signatures from §4, invariant tests from §5
     (decomposition identity, modified-z 20.23 flag, offer gate 20/10/5 gradient,
     citation gate reject/pass, sha256 canonicalization).
   - DB: 9 lean tables + tenant_read RLS policy per table (RLS with grants but NO policy
     returns ZERO rows — verified); SELECT-only analytics_readonly role; seeder: 1 merchant
     x 90 days x 3 labelled scenarios + replay cache for the 2 demo queries.
   - Orchestrator+API: bounded ReAct (maxSteps 8, <=2 parallel, loop detection), Gemini
     structured outputs via GEMINI_MODEL, POST /api/chat SSE with `export const maxDuration = 60`
     + streaming, GET /api/radar (seeded list), GET /api/health.
   - Approval+audit: sha256 canonical payload hash, 15-min expiry, precondition re-checks,
     append-only audit_log, Simulate +7d backend.
   Done: `npm run typecheck` -> 0, `npm run lint` -> 0, `npx vitest run --reporter=dot` -> green.

2) @frontend (flash model) — owns src/app/(dashboard)/**, src/components/**, src/hooks/**.
   Build FIRST from contract fixtures (the §2 shapes), wire real endpoints when @backend lands.
   Chat UI (SSE), evidence panel (nodes + edges, fact-vs-hypothesis badges, confidence bands),
   seeded radar, Approval Console (full payload + hash + expiry countdown + Simulate +7d),
   ₹1,00,000 formatting, loading/empty/error states.
   Done: `npm run typecheck` -> 0, `npm run lint` -> 0, `npm run build --silent | tail -5` -> 0.

3) @verifier (pro model) — owns tests/contract/** and e2e/**; READ-ONLY on src/** and supabase/**.
   Phase A now: blind contract tests from CONTRACT.md only — route shapes + error codes,
   kernel invariants §5, approval hash/expiry/precondition (409/410/412), tenant_read RLS
   negative test (merchant B sees 0 rows of A). Real local Supabase; NO mocked DB/API passes.
   Phase B (GATE 1): audit diffs vs CONTRACT.md, run all suites, then post exactly
   "GATE 1 PASSED" (with exit codes) or "GATE 1 FAILED" (file/line + short tracebacks),
   tagging the responsible worker.

When the verifier posts GATE 1 PASSED, STOP and report — I will merge, then run the P3 /goal
prompt (final gates + deploy + /browser prod smoke + Walkthrough artifact).
```

---

## P2 — Build one vertical slice with minimal token spend (fresh thread per slice, fast mode)

**v1.1 lean order:** ① kernel+seed → ② tools (lean 5) → ③ orchestrator → ④ approval+audit — each in a fresh conversation; the dashboard block builds on contract fixtures first and wires real endpoints last.

```text
Implement ONLY Slice [S1|S2|S3|S4|S5] from docs/CONTRACT.md: [slice name].

Scope boundaries:
- Only read and edit files inside: [exact paths from the ownership matrix, e.g. src/lib/vanik-brain/** and src/lib/vanik-brain/*.test.ts]
- Check the context7 MCP once if unsure about exact Next.js 16 / AI SDK / Gemini SDK syntax.
- Include tests covering 1 happy path + 2 failure/edge cases (kernel slices: the §5 invariants).
- Do not modify files outside this slice; never touch shared entry points.

After editing, run the Definition of Done checks from AGENTS.md with quiet flags and summarize
only changed files + test exit codes (no logs).
```

| Slice | Exact scope to paste into the template |
| --- | --- |
| S1 | `src/lib/vanik-brain/**` (+ tests beside) — kernel per §4, invariants per §5 |
| S2 | `src/lib/tools/**` (+ tests) — registry, Zod strict, `analytics_readonly`, evidence ingest |
| S3 | `src/lib/orchestrator/**`, `src/app/api/chat/**`, `src/app/api/radar/**`, `src/app/api/sessions/**` |
| S4 | `src/app/(dashboard)/**`, `src/components/**`, `src/hooks/**` — chat, evidence panel, radar, approval console |
| S5 | `src/app/api/approvals/**`, `src/app/api/audit/**`, `src/lib/action-engine/**`, `src/app/api/dev/seed/**` |

---

## P3 — Full verification & live deployment proof (`/goal`)

```text
/goal Finish VANIK v1.1-lean to VERIFIED + DEPLOYED. Pass in order, quiet flags:
1. `npm run typecheck` -> 0
2. `npm run lint` -> 0 (verified: Next.js 16 no longer lints during next build)
3. `npx vitest run --reporter=dot` -> green (kernel invariants included)
4. `npm run build --silent | tail -5` -> 0
5. `npx playwright test --reporter=line` -> happy path + approval flow + tenant_read RLS negative test
6. 3-scenario eval scorecard (2 fault + 1 control): cause recall >= 0.8 target,
   citationCompleteness = 1.0, zero BLOCKED_ECONOMICS executions, <= 8 steps/session
7. Deploy via /deploy-mvp: preview -> GET /api/health returns db:ok via analytics_readonly
   and GET /api/radar answers 401 (not 500); then production deploy.
8. /browser PROD smoke -> screenshots into the Walkthrough artifact: login -> ask
   "Meri sales kam kyu ho rahi hai?" -> evidence panel (cited nodes) -> approve draft ->
   audit row -> Simulate +7d -> reload persists; 0 console errors, 0 unexpected 4xx/5xx.
Report only pass/fail + the failing trace tail. If a check fails: minimal root-cause fix in
the owned file + a regression test, re-run ONLY the failed check, then one final full pass.
```

---

## P4 — Surgical bug-fix prompt (stops expensive retry loops)

```text
Fix this specific bug without refactoring unrelated code:

- File(s) suspected: @[src/lib/vanik-brain/citationGate.ts]
- Exact error / failed test output:
  [paste 5-15 lines of the exact vitest traceback, e.g.
   "citationGate: causal claim without nodeRefs passed — expected violations.length > 0"]
- Expected behavior: [1 sentence, e.g. "any causal claim lacking nodeRefs must be rejected"]

Steps:
1. State the root cause in 2 sentences before editing.
2. Apply the minimal fix.
3. Add or update 1 targeted test that fails before the fix and passes after.
4. Run ONLY that test first (`npx vitest run src/lib/vanik-brain -q`), then confirm
   `npm run typecheck` passes.
```

---

## P5 — Escalation for stuck problems (instead of repetitive retries)

```text
PAID plans — run /boost on the isolated bug:
Failing evidence: [exact test name + 10-line traceback]. Constraint: fix inside [owned paths
only]; do not relax CONTRACT.md invariants (citation gate, offer gate, hash canonicalization,
RLS). Re-verify with: [the exact failing command] until exit 0.

FREE plans (verified: /boost and /teamwork are paid-only) — isolate it manually:
1. Copy the exact failing test + 10-line traceback into a FRESH conversation, one agent.
2. Scope to the single owned file; forbid touching CONTRACT.md invariants.
3. Max 2 retries. Still failing? CUT the feature — lean scope beats a stuck loop — and log it
   as a known limitation in the Walkthrough. Same rule mid-demo: rate-limit/timeout ->
   serve the replay cache, never debug live on stage.
```

---

## Daily low-token execution routine

1. **Session start:** `/usage` (quota check) → `/mcp` (Context7 ON, Supabase MCP only during DB phases, GitHub MCP OFF) → `/agents` to see available subagents.
2. **Plan once:** P0 in plan mode; leave inline comments on the Implementation Plan artifact until interfaces are clean — cheaper than debugging generated code.
3. **Build in isolated slices:** P2 in a fresh chat per slice, fast mode, exact paths.
4. **Verify before merging:** P1's Gate 1 per milestone; the human integrator merges and wires shared entry points; P3 runs the final gates + deploy; never mock Gate 2.
5. **Save repeating procedures as skills:** deploy (already provided: `/deploy-mvp`), demo prep (`/seed-demo`), plus any sequence you explain twice.
