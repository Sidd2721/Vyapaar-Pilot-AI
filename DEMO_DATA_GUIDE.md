# VANIK (वणिक्) / VyaparPilot AI — Demo Data & Verification Guide

> **Data Honesty Notice:** All preloaded store records, transaction ledgers, inventory events, and approval drafts described in this guide are **seeded demo data** (synthetic, DPDP-safe, zero real merchant or customer PII). Campaign projections produced by **Simulate +7d** are explicitly **Simulated** (`status: "SIMULATED"`).

This guide provides three walkthroughs for evaluating and extending VANIK's deterministic data pipeline:

1. [60-Second Canonical Judge Demo](#1-60-second-canonical-judge-demo)
2. [Your Own Data in 5 Minutes (CSV Importer)](#2-your-own-data-in-5-minutes)
3. [Richness Tour (Non-Canonical Scenarios S4–S7)](#3-richness-tour-non-canonical-scenarios-s4s7)

---

## 1. 60-Second Canonical Judge Demo

Running `npm run seed` (`npx tsx src/scripts/seed.ts`) generates a deterministic **90-day** synthetic dataset for **Sharma Kirana Store** (`merchant_id`: `00000000-0000-0000-0000-000000000001`, Jaipur, *Grocery & Retail*) anchored at `2026-11-24T00:00:00.000Z` using `mulberry32(20261124)` (`0` `Math.random()` calls):

- **Seeded dataset totals:** `1` merchant · `7` SKUs · `13,716` raw transactions · `18` `inventory_events` · `3` approval drafts
- **Canonical dataset SHA-256:** `45e4773738a6f602e1b30beafc6a764bd8df163f77e40d1d37fb40350c3f4a09`

### Exact Canonical Numbers & Where They Appear

| Signal / Window | Exact Numbers (Seeded Demo Data) | Where It Appears in the App |
| --- | --- | --- |
| **Previous 7d** (`2026-11-10`–`2026-11-16`) | `1,000` orders · `₹50,000` revenue · `₹50.00` AOV | `compareSalesPeriods` tool output, Evidence Graph metric node, Decomposition chart |
| **Current 7d** (`2026-11-17`–`2026-11-23`) | `900` orders (`142` + `4 × 126` + `2 × 127`) · `₹40,000` revenue · `₹44.44` AOV | `compareSalesPeriods` tool output, Evidence Graph metric node, Decomposition chart |
| **WoW Revenue Decomposition** | Revenue `−20.0%` · Orders `−10.0%` · AOV `−11.11%` · `multiplicativeCheck = 0.8` · **Log-share:** `47.2%` Orders / `52.8%` AOV | `decomposeRevenue()` kernel output, Evidence Graph & `DecompositionChart` |
| **Evening Window** (`18:00–21:59`) | Baseline `₹5,200/day` (`104 × ₹50`, Nov 10–17) vs Observed `₹3,978/day` (`79 × ₹50 + 1 × ₹28`, Nov 18–24) = `−23.5%` | `analyzeHourlySales` (`weekdayBaseline`), `GET /api/radar` anomaly item |
| **Hero SKU Stockout** (`Tata Tea Gold 500g`) | Stockout **Nov 18–22** (4 days): `−45` `stockout` (`2026-11-18T10:00:00.000Z`) → `+100` `restock` (`2026-11-22T14:30:00.000Z`); canonical **ROP `33`** units | `checkInventoryEvents`, `GET /api/radar` stockout item, Evidence Graph observation/evidence nodes |
| **Valid Approval Draft** (`30000000-0000-0000-0000-000000000001`) | `5%` discount on Tata Tea Gold 500g → `evaluateOffer()` verdict `APPROVED_AS_DRAFT`, breakeven uplift **`+14.29%`** (`≤ 30%` cap) | Approval Console (Approve + **Simulate +7d** `Simulated` preview) |
| **Blocked Approval Draft** (`30000000-0000-0000-0000-000000000002`) | `120 / 80 / 20` on Cadbury Bournvita 200g (`₹20` / `16.67%` discount, UC `₹20`) → `BLOCKED_ECONOMICS`, breakeven uplift **`+100%`** (`> 30%` cap) | Approval Console (`412 PRECONDITION_FAILED` if execution is attempted) |
| **Expired Approval Draft** (`30000000-0000-0000-0000-000000000098`) | `status = 'PENDING'`, `expires_at = '2026-11-23T00:00:00.000Z'` (anchor `− 1 day`), `payloadHash = 5179d885...407c` | Tamper Sandbox (`Let it expire → 410`) & Action Engine (`410 APPROVAL_EXPIRED`) |

### Why Every Figure Is Kernel-Computed (Zero LLM Math)

1. **`vanik-brain` Pure TypeScript Kernel (`src/lib/vanik-brain/`):** Zero LLM calls and zero network calls. Every metric, percentage, anomaly score, and economic verdict is computed deterministically:
   - `decomposeRevenue()` enforces `(1 + ordersDelta) * (1 + aovDelta) === 1 + revenueDelta` within `1e-9` and computes exact log-shares (`ln(O1/O0) / ln(R1/R0)` and `ln(A1/A0) / ln(R1/R0)`).
   - `modifiedZ()` computes MAD-based robust Z-scores (`0.6745 * (x - median) / MAD`, flagging `|M_i| > 3.5`), with a `1.253314 * meanAD` fallback when `MAD = 0`.
   - `evaluateOffer()` computes unit contribution and breakeven uplift `(baselineUC / promoUC - 1) * 100` against `upliftCap = 0.30` (`30%`) and `discountDepthCap = 0.25` (`25%`).
2. **Hard Citation Gate (`citationGate()`):** Every report claim must reference at least one existing Evidence Graph node ID, and every `causal` claim must connect to a `SUPPORTS` or `REFUTES` edge (`citationCompleteness === 1.0` required; ungrounded claims are rejected with `CITATION_GATE_REJECTED`).
3. **`k >= 5` Bucket Suppression (`bucketSuppressionK = 5`):** Small buckets (`k < 5`) are suppressed by policy (`src/lib/vanik-brain/config.ts`), and prompts carry aggregates only — never customer PII.
4. **Read-Only Tool Boundary & Hash-Locked HITL:** Tool queries run via `analytics_readonly` scoped by Postgres RLS (`merchant_id = current_setting('app.merchant_id', true)::uuid`). Write tools only create drafts; `executeApproval()` verifies `canonicalPayloadHash(payload)`, the `15`-minute expiry window (`410`), and economic preconditions (`412`) before writing to `audit_log`.

---

## 2. Your Own Data in 5 Minutes

### Frozen 8-Column CSV Schema

Your CSV must use the exact 8-column header:

```csv
date,sku,qty,unit_price,unit_cost,discount,payment_method,reference_id
```

| Column | Format & Rules |
| --- | --- |
| `date` | ISO-8601 calendar date (`YYYY-MM-DD`) or ISO-8601 timestamp |
| `sku` | Non-empty product name / SKU (`1–200` chars) |
| `qty` | Positive integer (`>= 1`) |
| `unit_price` | Positive INR decimal (`> 0`) |
| `unit_cost` | Non-negative INR decimal (`>= 0`). **Required for any new SKU** (never invented by the importer); may be blank only if that SKU already exists in `products` for the merchant |
| `discount` | Non-negative INR decimal (`>= 0`, `<= qty * unit_price`; blank treated as `0`) |
| `payment_method` | One of `UPI`, `CASH`, `CARD`, `CREDIT` (case-insensitive, normalized to uppercase) |
| `reference_id` | Unique transaction reference (`1–200` chars); idempotent on `(merchant_id, reference_id)` |

### DPDP / PII Stripping & Validation Guarantees

- **Zero external CSV dependencies:** Uses a hand-rolled RFC4180-lite parser (`src/scripts/importMerchantData.ts`) supporting quoted fields, embedded commas, and escaped quotes.
- **Automatic PII stripping (DPDP-safe):** Any unexpected PII columns (`phone`, `mobile`, `email`, `customer_email`, `customer_name`, `address`, `pan`, `aadhaar`, `gstin`, etc.) are stripped before Zod `.strict()` row validation and never stored.
- **Row-level error reporting:** Invalid rows are rejected with 1-based row numbers and explicit reasons (for example, missing `unit_cost` on a new SKU, invalid `payment_method`, or invalid ISO date).
- **Idempotent re-imports & audit trail:** Re-running on the same CSV skips duplicate `(merchant_id, reference_id)` rows without altering DB counts, appends one `audit_log` row (`actor_role='data_import'`, `action='DATA_IMPORT'`), and writes `src/fixtures/userDemoProfile.json` (`{ storeName, ownerName, city, category, source: "user-import", updatedAt }`; removing this file restores the canonical Sharma Kirana Store profile).

### Exact Import Command

```bash
npm run import-data -- demo-data/sample_week.csv --store-name "Ramesh Kirana" --city "Pune" --category "Grocery"
```

> **DB Mode Note:** When `DATABASE_URL` / `SUPABASE_DB_ADMIN_URL` is configured (or Postgres is reachable on `localhost:5432`), rows persist to Postgres. If no Postgres server is reachable, the CLI automatically runs in ephemeral in-memory `PGlite` mode and warns that writes are not persisted to Postgres.

### Exact Printed Kernel Outputs (Observed)

#### Run A: `demo-data/sample_week.csv` (60 rows, 2 SKUs, visible dip week)

```text
[IMPORT] Summary: total=60, inserted=60, duplicates=0, rejected=0, products_upserted=2

[IMPORT] 7-Day Window Aggregates (vanik-brain kernel):
  Prev 7d (2026-11-25..2026-12-01): 35 orders, ₹10,000 revenue, ₹285.71 AOV
  Curr 7d (2026-12-02..2026-12-08): 25 orders, ₹5,000 revenue, ₹200 AOV
[IMPORT] decomposeRevenue() output:
  Revenue Delta: -50.0%
  Orders Delta:  -28.6% (log-share: 48.5%)
  AOV Delta:     -30.0% (log-share: 51.5%)
  Multiplicative Check: 0.500000

[IMPORT] Audit log recorded: action=DATA_IMPORT, actor=data_import
[IMPORT] Demo profile written: src\fixtures\userDemoProfile.json

Next steps: restart the dev server, open /demo, ask 'meri sales kam kyu ho rahi hai?'
```

- **Re-running the same file** produces `inserted=0, duplicates=60, rejected=0`.

#### Run B: `demo-data/sample_udhaar.csv` (40 rows, 3 SKUs, 12/40 = `30.0%` `CREDIT`)

```text
[IMPORT] Summary: total=40, inserted=40, duplicates=0, rejected=0, products_upserted=3

[IMPORT] 7-Day Window Aggregates (vanik-brain kernel):
  Prev 7d (2026-08-10..2026-08-16): 20 orders, ₹4,285 revenue, ₹214.25 AOV
  Curr 7d (2026-08-17..2026-08-23): 20 orders, ₹4,035 revenue, ₹201.75 AOV
[IMPORT] decomposeRevenue() output:
  Revenue Delta: -5.8%
  Orders Delta:  +0.0% (log-share: 0.0%)
  AOV Delta:     -5.8% (log-share: 100.0%)
  Multiplicative Check: 0.941657
```

- **Re-running the same file** produces `inserted=0, duplicates=40, rejected=0`.

### Ask → Evidence → Approve Flow

1. **Ask:** Restart the dev server (`npm run dev`), open `/demo`, and ask `"meri sales kam kyu ho rahi hai?"`.
2. **Evidence:** Inspect the streamed tool calls (`compareSalesPeriods`, `analyzeHourlySales`, `analyzeProductSales`, `checkInventoryEvents`), verify the kernel-computed order vs. AOV log-shares in the Evidence Panel, and confirm `citationCompleteness = 1.0`.
3. **Approve:** Open the Approval Console to review any drafted action's canonical payload and SHA-256 hash, optionally click **Simulate +7d** (**Simulated** projection), and explicitly **Approve** or **Reject** within the 15-minute expiry window.

---

## 3. Richness Tour (Non-Canonical Scenarios S4–S7)

All enriched scenarios (`S4`–`S7`) are seeded strictly in **non-canonical windows** (`dayOffset >= 15`, i.e., `2026-08-27`–`2026-11-09`) or non-canonical `inventory_events` (`<= 2026-11-09`) so the canonical `Nov 10–24` demo numbers never drift. Ground-truth scenario metadata is recorded in `audit_log` under `action = 'SEED_SCENARIO_LABELS'`.

| Scenario | Seeded Scope & Exact Counts (Seeded Demo Data) | What It Proves About VyaparPilot AI |
| --- | --- | --- |
| **S4 — Festival Spike Week** | `2026-10-07`–`2026-10-13` (`dayOffset 48..42`): `1,982` transactions totalling `₹1,64,494` (`+155.9%` to `+288.2%` daily vs `₹7,143` baseline; bounded within `+150%–300%`), metadata-flagged (`scenario: "S4_FESTIVAL_SPIKE"`, `festivalWeek: true`) | **Two-sided anomaly detection:** `modifiedZ()` (`\|M_i\| > 3.5`) flags all `7` upside spike days (`+53.7` to `+99.2`) **and** all `7` canonical dip days `Nov 18–24` (`-8.0`) with `0` false positives |
| **S5 — Udhaar / Credit Ledger** | `3,463 / 11,689` non-canonical rows (`29.63%`, ~30%) carry `payment_method = 'CREDIT'`; `0` `CREDIT` rows on canonical `Nov 10–24` | **Khata / credit lane isolation:** Separates credit/udhaar sales from immediate `UPI`/`CASH` cashflow while keeping canonical `Nov 10–24` totals untouched |
| **S6 — Restock & Expiry Cycles** | `18` `inventory_events` total (`12` `restock`, `2` `stockout`, `4` `expiry`), with `16` non-canonical events (`<= 2026-11-09`) covering perishable write-offs (Amul Butter `−8` & `−6`, Parle-G `−18`, Bournvita `−5`), an earlier Fortune Oil stockout/restock (`−20` / `+60`), and pre-S4 restocks | **Lifecycle inventory reasoning:** Distinguishes recurring replenishment and perishable spoilage/expiry from acute hero-SKU stockouts |
| **S7 — Per-SKU Velocity Profiles** | 90-day unit mix across 7 SKUs — **Fast:** Maggi (`10,841`), Parle-G (`1,979`); **Medium:** Tata Tea Gold (`239`), Fortune Oil (`238`), Aashirvaad Atta (`199`); **Slow:** Cadbury Bournvita (`115`), Amul Butter (`105`) | **SKU velocity segmentation:** Prevents high-count low-ticket fast movers from masking medium-velocity staple stockouts or slow-mover promo economics traps |
