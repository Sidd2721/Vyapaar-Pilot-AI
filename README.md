# VyaparPilot AI — Explainable Agentic Business Assistant

**VyaparPilot AI** (powered by the VANIK trust engine) — explainable agentic AI business assistant for merchants. This kit makes Google Antigravity build the real, deployed MVP in **≈5 hours (hard feature-freeze at 4:00)** using the contract-first 3-agent + dual-gate pipeline — **v1.1, verified twice against official docs on 2026-11-23** (see "v1.1 verified corrections" below). Full design rationale: `VANIK_AI_Business_Assistant_Research_and_System_Design_Report.md` (companion, 27 sections).

## What's in the kit

```text
├── AGENTS.md                  # always-on root rules (~40 lines) + Definition of Done
├── .antigravityignore         # blocks deps/builds/lockfiles/media from context indexing
├── docs/
│   ├── CONTRACT.md            # FROZEN: DDL, enums, API shapes, tools, kernel signatures,
│   │                          #   invariant tests, ownership matrix, escalation rule, env names
│   └── PROMPTS_PLAYBOOK.md    # P0–P5 copy-paste prompts + daily low-token routine
└── .agents/
    ├── agents/                # backend-worker (flash) · frontend-worker (flash) · gate1-verifier (pro)
    ├── rules/db-migrations.md # glob-triggered rule (supabase/**, vanik-brain/**)
    └── skills/                # /deploy-mvp · /seed-demo
```

## 6-step usage (start to deployed MVP)

**Step 0 — Place the kit (5 min).** Create your Git repo, copy this kit to the repo root (`AGENTS.md`, `.antigravityignore`, `docs/`, `.agents/` at top level). Commit an empty `main` — worktree mode needs a repo.

**Step 1 — MCP setup (5 min).** Keep the stack minimal (every connected MCP burns tokens each turn). Global config `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "context7": { "serverUrl": "https://mcp.context7.com/mcp" }
  }
}
```

- Remote servers use **`serverUrl`** — verified: legacy `url` also works, but **`httpUrl` is NOT supported**. Config lives globally (`~/.gemini/config/mcp_config.json`) or per-workspace (`.agents/mcp_config.json`).
- Install the **Supabase MCP from Antigravity's built-in MCP Store** (OAuth PKCE + credential redaction handled; pass `--only` flags to expose only needed tools). Keep it ON during DB phases, OFF during pure UI work.
- Playwright MCP: optional, for repeated automated E2E (accessibility snapshots save vision tokens). Built-in `/browser` is enough for walkthroughs.
- GitHub MCP: **OFF** for a solo MVP. Use `disabledTools` to hide anything unused.

**Step 2 — Lock the plan (20–30 min, plan mode).** Run **P0** (`/plan /grill-me`) from `docs/PROMPTS_PLAYBOOK.md`. Interview answers where only the contract leaves ambiguity; approve the Implementation Plan artifact before any code. Fix wrong assumptions here — it's the cheapest place.

**Step 3 — Parallel build (≈3 h, auto mode + Terminal Sandbox).** Run **P1** (the `/swarm` master prompt) once. Verified mechanics: `/swarm` is on **ALL plans** but is a **preview that burns quota much faster** than a single conversation; workers share your workspace by default — have the coordinator give each builder its **own working copy** (isolated Git worktrees); the coordinator does **not** do technical work, so YOU (or a fresh integrator conversation) merge and wire shared entry points. `@verifier` writes blind contract tests from minute one (it reads only `docs/CONTRACT.md`). Monitor via the Board/Members/Graph tabs (App) or Alt+S (CLI); Alt+J on approval pauses; `/agents` and `/tasks` to inspect live. If quota gets tight: drop to one agent per lean block in a fresh conversation.

**Step 4 — Double verification.** Gate 1 (`@verifier` adversarial audit + real-DB tests) → you merge → Gate 2 (full suite on the integrated stack + `/browser` live walkthrough, zero console errors). Bounce-backs capped at 2 per root cause → paid plans: `/boost`; free plans: fresh-conversation isolate → 2 retries → cut scope (P5).

**Step 5 — Deploy (30 min).** Run **P3** (`/goal`) with hard exit criteria: typecheck → vitest → build → Playwright → eval scorecard → `/deploy-mvp` skill → production `/browser` smoke. The goal stop hook won't let the agent declare "done" early.

**Step 6 — Demo prep.** Run `/seed-demo` (v1.1 lean: deterministic synthetic data, 1 merchant × 3 labelled scenarios + replay cache recording, 90-second checklist).

## 5-hour schedule (wall-clock, v1.1 lean — hard freeze at 4:00)

| Time | Activity | Done when |
| --- | --- | --- |
| 0:00–0:30 | **Infra smoke**: accounts, scaffold, kit copied in (overwrite the generated AGENTS.md), commit, `/usage`, pooler role, hello-world Vercel deploy | `/api/health` on the prod URL returns `db:ok` via `analytics_readonly` |
| 0:30–1:00 | **P0** `/plan` + `/grill-me` (capped at 5 questions); freeze the v1.1 lean scope (CONTRACT.md §10) | plan approved, contract frozen |
| 1:00–2:15 | **Kernel + seed** (pure TS, vitest) ∥ **dashboard on contract fixtures** | `vitest` green, `citationCompleteness = 1.0` on fixtures |
| 2:15–3:30 | **Orchestrator** (≤8 steps, 5 lean tools, replay cache) | "Meri sales kam kyu ho rahi hai?" runs end-to-end — live AND from cache |
| 3:30–4:00 | **Approval + audit** (hash, 15-min expiry, Simulate +7d) + RLS negative test | approve → audit row → reload persists |
| **4:00** | **FEATURE FREEZE** — only fixes from here | |
| 4:00–4:45 | **Gates + deploy**: typecheck → lint → vitest → build → Playwright → `/browser` prod smoke | prod URL passes smoke |
| 4:45–5:00 | **Rehearse** the 90-second demo twice (backup merchant + replay cache ready) | runs twice, no errors |

## Conditions-coverage matrix (every stated condition → where it's honored)

| # | Condition | Honored in |
| --- | --- | --- |
| 1 | Lean `AGENTS.md` (~50–100 lines, 20,000-token always-on budget) | `AGENTS.md` ≈ 40 lines; specifics pushed to rules/skills |
| 2 | Folder rules with glob triggers (not always-on) | `.agents/rules/db-migrations.md` (`supabase/**`, `src/lib/vanik-brain/**`) |
| 3 | Skills, not retired workflows (progressive disclosure) | `.agents/skills/deploy-mvp`, `.agents/skills/seed-demo` |
| 4 | `.antigravityignore` blocks wasted indexing | `.antigravityignore` (deps, builds, lockfiles, `.env*`, media) |
| 5 | Contracts & interfaces first | `docs/CONTRACT.md` FROZEN (DDL/API/tools/kernel/ownership) |
| 6 | Scope every prompt to exact paths | P2 slice template + ownership matrix |
| 7 | Route models deliberately (flash builders / pro verifier) | subagent frontmatter `model:` fields |
| 8 | Quiet terminal flags (token discipline) | AGENTS.md DoD + all prompts (`--reporter=dot`, `--silent \| tail -5`) |
| 9 | Minimal MCP stack, `serverUrl`, disabledTools | Step 1 config + notes |
| 10 | Verification stack (types → tests → build → live UI) | AGENTS.md DoD, P3 exit criteria 1–4 |
| 11 | `/goal` hard machine-verifiable exit criteria | P3 (deploy + eval scorecard included) |
| 12 | `/browser` visual proof + Walkthrough artifacts | Gate 2, P3 steps 7–8, DoD item 4 |
| 13 | 3-agent zero-collision ownership matrix | CONTRACT.md §6 |
| 14 | `@verifier` works blind from minute one (no self-grading) | gate1-verifier.md rule 2; P1 Phase A |
| 15 | Dual gates: adversarial audit + live integration | P1 Gate 1/Gate 2 blocks |
| 16 | Cap bounce-backs at 2 → escalate | CONTRACT.md §7; P1 Coordinator rules; P5 |
| 17 | Never mock Gate 2 (real stack + real browser) | P1 Gate 2; deploy skill step 5 |
| 18 | Worktree isolation (branch mode) for parallel builders | P1 Coordinator rules |
| 19 | Re-awaken idle agents, never respawn | P1 Coordinator rules |
| 20 | Asymmetric model allocation (quota discipline) | subagents: flash/flash/pro |
| 21 | Freeze shared entry points (package.json, layout, configs) | CONTRACT.md §7; P1 merge-time wiring |
| 22 | Stuck-problem escalation: paid `/boost`; free-plan isolate → 2 retries → cut | P5 |
| 23 | Fix logic on artifacts (plan comments) before codegen | Step 2 note; daily routine item 2 |
| 24 | `/usage` + `/mcp` checks each session | daily routine item 1 |
| 25 | CLI ergonomics (Shift+Tab modes, Alt+S board, Alt+J) | Step 3 + daily routine |
| 26 | Repeating procedures → skills | deploy-mvp, seed-demo + routine item 5 |
| 27 | Deployment is part of "done" | P3 steps 6–8; deploy skill |

## v1.1 verified corrections (second pass, official docs, 2026-11-23)

1. `/swarm` is on **all plans** (preview; burns quota much faster) — the earlier "Pro/Ultra" note came from the `/teamwork` comparison table; Option B remains the fallback if an account gates it.
2. `/boost` and `/teamwork` are **paid-only** — free-plan escalation added (isolate → fresh conversation → max 2 retries → cut scope).
3. The swarm **coordinator does not do technical work** and workers **share the workspace by default** — merge/wiring is now owned by the human integrator; builders get their own working copies.
4. A misspelled `tools:` entry **can hang a subagent** (docs) — kit tool names match the official examples (`view_file`, `run_command`, …).
5. Tailwind v4 is CSS-first — **no tailwind.config.ts**; shared entry points now list `src/app/globals.css`. `create-next-app` also generates its own AGENTS.md — the kit **overwrites it after scaffolding** (Next.js re-adds its managed agent-rules block alongside kit content; keep it).
6. Next.js 16 **no longer lints during `next build`** — `npm run lint` added to every gate.
7. Shared-pooler username is `analytics_readonly.<PROJECT-REF>` with `prepare: false` on the driver; and RLS needs **both** `enable row level security` **and** a `tenant_read` SELECT policy per table — grants alone return zero rows.
8. Vercel Hobby Fluid = **300 s default/max** — an 8-step run fits; `/api/chat` still pins `maxDuration = 60` and streams.
9. Gemini model IDs churn and **gemini-2.5-\* shuts down 2026-12-01** — the model is pinned via `GEMINI_MODEL` (default `gemini-3.8-flash`); free-tier Flash caps are not published in the docs → **replay cache** is the demo shield, paid key as backup.
10. Lean sprint scope frozen (CONTRACT.md §10): 9 tables, 5 tools, 1 merchant, 3-scenario eval, 4:00 feature freeze.

## Verification status (this kit was verified twice)

- **Pass 1 — Antigravity** (slash commands, MCP config, subagent frontmatter, plan gating, swarm mechanics) and **Pass 2 — stack** (Tailwind v4, Next.js 16 lint removal, Supabase pooler, Vercel maxDuration, Gemini models): all corrections applied — see the v1.1 section above.
- File presence + frontmatter fields + required content: `scripts/verify_kit.py` — all green (updated for v1.1).
- Economics invariants recomputed in Python (not by hand): discount ₹20 → BLOCKED (+100% breakeven), ₹10 → BLOCKED (+33.3% > 30% cap), ₹5 → APPROVED (+14.3%); modified-z flag ≈ 20.23; decomposition shares 47.2/52.8 — all match CONTRACT.md §5.
- The companion design report was assembled and checked: 27 sections, zero placeholders, balanced fences, all verified citations present.
