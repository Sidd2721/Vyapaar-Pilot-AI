/**
 * Synthetic Merchant Data Seeder for VANIK (वणिक्)
 * Reference: docs/CONTRACT.md §10 & .agents/skills/seed-demo/SKILL.md
 *
 * Deterministic & Idempotent:
 * - Zero Math.random() — re-running produces identical rows and identical SHA-256 hashes
 * - 1 Demo Merchant (Sharma Kirana Store) x 90 Days
 * - Targets (B5):
 *   - Previous 7d (2026-11-10..2026-11-16): ₹50,000 revenue, 1,000 orders, ₹50.00 AOV
 *   - Current 7d (2026-11-17..2026-11-23): ₹40,000 revenue, 900 orders, ₹44.44 AOV
 *   - Evening window (18:00-21:59): ₹5,200/day baseline vs ₹3,978/day observed (-23.5%)
 *   - Stockout fault: Tata Tea Gold 500g 4-day stockout (2026-11-18..2026-11-22)
 *   - Blocked campaign draft: 120 / 80 / 20 (BLOCKED_ECONOMICS, breakeven +100%)
 *   - Clean control: Days 15..89 baseline stability
 */

import { canonicalPayloadHash } from "../lib/vanik-brain/hash";
import { getAdminDb } from "../lib/db";

export const DEMO_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
export const DEMO_OWNER_AUTH_ID = "auth-demo-owner-sharma";
export const DEMO_ACTOR_ID = "00000000-0000-0000-0000-000000000099";

export const VALID_APPROVAL_ID = "30000000-0000-0000-0000-000000000001";
export const BLOCKED_APPROVAL_ID = "30000000-0000-0000-0000-000000000002";

export interface SeedOptions {
  merchants?: number;
  days?: number;
  faults?: string;
  reset?: boolean;
}

export interface SeedProduct {
  id: string;
  name: string;
  category: string;
  unit_cost: number;
  sell_price: number;
}

export interface SeedTransaction {
  id: string;
  merchant_id: string;
  product_id: string;
  qty: number;
  gross: number;
  discount: number;
  net: number;
  payment_method: string;
  occurred_at: string;
}

function deterministicTxId(dayOffset: number, txIndex: number): string {
  const dayHex = dayOffset.toString(16).padStart(4, "0");
  const idxHex = txIndex.toString(16).padStart(12, "0");
  return `40000000-0000-4000-${dayHex}-${idxHex}`;
}

const SEED_PRODUCTS: SeedProduct[] = [
  { id: "10000000-0000-0000-0000-000000000001", name: "Tata Tea Gold 500g", category: "Beverages", unit_cost: 180, sell_price: 240 },
  { id: "10000000-0000-0000-0000-000000000002", name: "Fortune Sunlite Oil 1L", category: "Edible Oils", unit_cost: 110, sell_price: 140 },
  { id: "10000000-0000-0000-0000-000000000003", name: "Aashirvaad Atta 5kg", category: "Staples", unit_cost: 210, sell_price: 260 },
  { id: "10000000-0000-0000-0000-000000000004", name: "Maggi 2-Minute Noodles 280g", category: "Instant Food", unit_cost: 40, sell_price: 50 },
  { id: "10000000-0000-0000-0000-000000000005", name: "Amul Butter 500g", category: "Dairy", unit_cost: 220, sell_price: 275 },
  { id: "10000000-0000-0000-0000-000000000006", name: "Cadbury Bournvita 200g", category: "Beverages", unit_cost: 80, sell_price: 120 },
  { id: "10000000-0000-0000-0000-000000000007", name: "Parle-G Gold 100g", category: "Snacks", unit_cost: 7, sell_price: 10 },
];

export function buildSeedDataset(days: number = 90) {
  // Anchor at 2026-11-24T00:00:00Z so:
  // - dayOffset 0 = 2026-11-24 (observed post-window day)
  // - dayOffset 1..7 = 2026-11-23..2026-11-17 (Current 7d: ₹40,000, 900 orders)
  // - dayOffset 8..14 = 2026-11-16..2026-11-10 (Previous 7d: ₹50,000, 1,000 orders)
  // - dayOffset 15..89 = 2026-11-09..2026-08-27 (Clean control baseline)
  const anchorMidnightUtc = Date.UTC(2026, 10, 24, 0, 0, 0, 0);
  const transactions: SeedTransaction[] = [];

  const inventoryEvents = [
    {
      id: "20000000-0000-0000-0000-000000000001",
      merchant_id: DEMO_MERCHANT_ID,
      product_id: SEED_PRODUCTS[0]!.id,
      delta_qty: -45,
      reason: "stockout" as const,
      occurred_at: "2026-11-18T10:00:00.000Z",
    },
    {
      id: "20000000-0000-0000-0000-000000000002",
      merchant_id: DEMO_MERCHANT_ID,
      product_id: SEED_PRODUCTS[0]!.id,
      delta_qty: 100,
      reason: "restock" as const,
      occurred_at: "2026-11-22T14:30:00.000Z",
    },
  ];

  const pushTx = (
    dayOffset: number,
    dayStartMs: number,
    txIndex: number,
    hour: number,
    minute: number,
    productIdx: number,
    net: number,
    paymentMethod: "upi" | "cash"
  ) => {
    const product = SEED_PRODUCTS[productIdx]!;
    const gross = product.sell_price;
    const discount = Math.max(0, gross - net);
    const occurredAt = new Date(dayStartMs + (hour * 60 + minute) * 60 * 1000).toISOString();
    transactions.push({
      id: deterministicTxId(dayOffset, txIndex),
      merchant_id: DEMO_MERCHANT_ID,
      product_id: product.id,
      qty: 1,
      gross,
      discount,
      net,
      payment_method: paymentMethod,
      occurred_at: occurredAt,
    });
  };

  for (let dayOffset = days - 1; dayOffset >= 0; dayOffset--) {
    const dayStartMs = anchorMidnightUtc - dayOffset * 86400 * 1000;
    let txIndex = 0;

    // Evening window (hours 18, 19, 20, 21):
    // - Baseline (dayOffset >= 7): 104 orders x ₹50 = ₹5,200/day
    // - Evening collapse (dayOffset 6..0, Nov 18..24): 79 x ₹50 + 1 x ₹28 = ₹3,978/day (-23.5%)
    const isEveningCollapse = dayOffset <= 6;
    if (!isEveningCollapse) {
      for (let i = 0; i < 104; i++) {
        const hour = 18 + (i % 4);
        const minute = Math.floor(i / 4) * 2;
        pushTx(dayOffset, dayStartMs, txIndex++, hour, minute, 3, 50, i % 3 === 0 ? "cash" : "upi");
      }
    } else {
      for (let i = 0; i < 79; i++) {
        const hour = 18 + (i % 4);
        const minute = Math.floor(i / 4) * 2;
        pushTx(dayOffset, dayStartMs, txIndex++, hour, minute, 3, 50, i % 2 === 0 ? "cash" : "upi");
      }
      pushTx(dayOffset, dayStartMs, txIndex++, 21, 50, 3, 28, "cash");
    }

    // Daytime orders (hours 9..17):
    // Previous 7d (dayOffset 14..8): 6 days of (39 orders, ₹1,943) + 1 day (dayOffset 14) of (38 orders, ₹1,942)
    //   -> total across 7d: 1,000 orders, ₹50,000 revenue
    // Current 7d (dayOffset 7..1):
    //   - dayOffset 7 (Nov 17): 38 daytime (₹1,942) + 104 evening (₹5,200) = 142 orders, ₹7,142
    //   - dayOffset 6..3 (Nov 18..21, stockout): 46 daytime (₹1,498) + 80 evening (₹3,978) = 126 orders, ₹5,476
    //   - dayOffset 2..1 (Nov 22..23, restocked): 47 daytime (₹1,499) + 80 evening (₹3,978) = 127 orders, ₹5,477
    //   -> total across Current 7d: 142 + 4*126 + 2*127 = 900 orders; 7,142 + 4*5,476 + 2*5,477 = ₹40,000
    if (dayOffset >= 8) {
      // Baseline day (dayOffset 89..8)
      const is142Day = dayOffset === 14;
      pushTx(dayOffset, dayStartMs, txIndex++, 9, 10, 0, 240, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 10, 15, 1, 140, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 11, 20, 2, 260, "cash");
      pushTx(dayOffset, dayStartMs, txIndex++, 12, 25, 4, 275, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 13, 30, 5, 120, "upi");

      if (is142Day) {
        // 33 orders summing to 907 -> total daytime 38 orders, ₹1,942
        for (let i = 0; i < 14; i++) {
          pushTx(dayOffset, dayStartMs, txIndex++, 14, i * 3, 3, 50, "upi");
        }
        for (let i = 0; i < 18; i++) {
          pushTx(dayOffset, dayStartMs, txIndex++, 15, i * 3, 6, 10, "cash");
        }
        pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, 3, 27, "upi");
      } else {
        // 34 orders summing to 908 -> total daytime 39 orders, ₹1,943
        for (let i = 0; i < 14; i++) {
          pushTx(dayOffset, dayStartMs, txIndex++, 14, i * 3, 3, 50, "upi");
        }
        for (let i = 0; i < 19; i++) {
          pushTx(dayOffset, dayStartMs, txIndex++, 15, i * 2, 6, 10, "cash");
        }
        pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, 3, 18, "upi");
      }
    } else if (dayOffset === 7) {
      // Nov 17 (Tuesday baseline before collapse): 38 orders, ₹1,942 daytime
      pushTx(dayOffset, dayStartMs, txIndex++, 9, 10, 0, 240, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 10, 15, 1, 140, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 11, 20, 2, 260, "cash");
      pushTx(dayOffset, dayStartMs, txIndex++, 12, 25, 4, 275, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 13, 30, 5, 120, "upi");
      for (let i = 0; i < 14; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 14, i * 3, 3, 50, "upi");
      }
      for (let i = 0; i < 18; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 15, i * 3, 6, 10, "cash");
      }
      pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, 3, 27, "upi");
    } else if (dayOffset >= 3) {
      // Nov 18..21 (Stockout days: NO Tata Tea Gold 500g sales): 46 orders, ₹1,498 daytime
      pushTx(dayOffset, dayStartMs, txIndex++, 10, 15, 1, 140, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 11, 20, 2, 260, "cash");
      pushTx(dayOffset, dayStartMs, txIndex++, 12, 25, 4, 275, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 13, 30, 5, 120, "upi");
      for (let i = 0; i < 7; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 14, i * 5, 3, 50, "upi");
      }
      for (let i = 0; i < 34; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 15, i, 6, 10, "cash");
      }
      pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, 3, 13, "upi");
    } else {
      // Nov 22..24 (dayOffset 2, 1, 0 — restocked): 47 orders, ₹1,499 daytime
      pushTx(dayOffset, dayStartMs, txIndex++, 9, 10, 0, 240, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 10, 15, 1, 140, "upi");
      pushTx(dayOffset, dayStartMs, txIndex++, 11, 20, 2, 260, "cash");
      pushTx(dayOffset, dayStartMs, txIndex++, 12, 25, 4, 275, "upi");
      for (let i = 0; i < 3; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 14, i * 10, 3, 50, "upi");
      }
      for (let i = 0; i < 39; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, 15, i, 6, 10, "cash");
      }
      pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, 3, 44, "upi");
    }
  }

  const validCampaignPayload = {
    objective: "Tata Tea Gold 500g volume restoration campaign",
    discountPct: 5,
    productIds: [SEED_PRODUCTS[0]!.id],
    horizonDays: 7,
    scheduledStart: "2026-11-25T00:00:00Z",
  };
  const validPayloadHash = canonicalPayloadHash(validCampaignPayload);

  // Blocked campaign: price 120, unitCost 80, discount 20 -> UC = 20, breakeven = +100% > 30% cap (BLOCKED_ECONOMICS)
  const blockedCampaignPayload = {
    discount: 20,
    discountPct: 16.67,
    horizonDays: 7,
    objective: "Cadbury Bournvita 200g aggressive promo (120/80/20 - BLOCKED_ECONOMICS)",
    price: 120,
    productIds: [SEED_PRODUCTS[5]!.id],
    scheduledStart: "2026-11-25T00:00:00Z",
    unitCost: 80,
  };
  const blockedPayloadHash = canonicalPayloadHash(blockedCampaignPayload);

  const datasetSha256 = canonicalPayloadHash({
    merchantId: DEMO_MERCHANT_ID,
    products: SEED_PRODUCTS,
    transactions,
    inventoryEvents,
    approvals: [
      { id: VALID_APPROVAL_ID, payload: validCampaignPayload, payloadHash: validPayloadHash },
      { id: BLOCKED_APPROVAL_ID, payload: blockedCampaignPayload, payloadHash: blockedPayloadHash },
    ],
  });

  return {
    products: SEED_PRODUCTS,
    transactions,
    inventoryEvents,
    validCampaignPayload,
    validPayloadHash,
    blockedCampaignPayload,
    blockedPayloadHash,
    datasetSha256,
  };
}

export async function seedDatabase(options: SeedOptions = {}) {
  const days = options.days ?? 90;
  console.log(`[SEED] Initializing deterministic synthetic seed: 1 merchant, ${days} days, 3 labelled scenarios...`);

  const dataset = buildSeedDataset(days);
  const sql = getAdminDb();

  try {
    await sql.begin(async (tx) => {
      await tx`SELECT set_config('app.merchant_id', ${DEMO_MERCHANT_ID}, true)`;

      // 1. Demo Merchant
      await tx`
        INSERT INTO merchants (id, name, category, city, tz, owner_auth_id)
        VALUES (
          ${DEMO_MERCHANT_ID},
          'Sharma Kirana Store',
          'Grocery & Retail',
          'Jaipur',
          'Asia/Kolkata',
          ${DEMO_OWNER_AUTH_ID}
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          city = EXCLUDED.city,
          owner_auth_id = EXCLUDED.owner_auth_id
      `;

      // 2. Products
      for (const p of dataset.products) {
        await tx`
          INSERT INTO products (id, merchant_id, name, category, unit_cost, sell_price, is_active)
          VALUES (${p.id}, ${DEMO_MERCHANT_ID}, ${p.name}, ${p.category}, ${p.unit_cost}, ${p.sell_price}, true)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            category = EXCLUDED.category,
            unit_cost = EXCLUDED.unit_cost,
            sell_price = EXCLUDED.sell_price
        `;
      }

      // 3. Deterministic Transactions (idempotent upsert by deterministic id)
      for (let i = 0; i < dataset.transactions.length; i += 250) {
        const chunk = dataset.transactions.slice(i, i + 250);
        await tx`
          INSERT INTO transactions ${tx(chunk, "id", "merchant_id", "product_id", "qty", "gross", "discount", "net", "payment_method", "occurred_at")}
          ON CONFLICT (id) DO UPDATE SET
            product_id = EXCLUDED.product_id,
            qty = EXCLUDED.qty,
            gross = EXCLUDED.gross,
            discount = EXCLUDED.discount,
            net = EXCLUDED.net,
            payment_method = EXCLUDED.payment_method,
            occurred_at = EXCLUDED.occurred_at
        `;
      }

      // 4. Inventory Events
      for (const ie of dataset.inventoryEvents) {
        await tx`
          INSERT INTO inventory_events (id, merchant_id, product_id, delta_qty, reason, occurred_at)
          VALUES (${ie.id}, ${ie.merchant_id}, ${ie.product_id}, ${ie.delta_qty}, ${ie.reason}, ${ie.occurred_at})
          ON CONFLICT (id) DO UPDATE SET
            delta_qty = EXCLUDED.delta_qty,
            reason = EXCLUDED.reason,
            occurred_at = EXCLUDED.occurred_at
        `;
      }

      // 5. Approvals (1 valid PENDING draft + 1 blocked 120/80/20 PENDING draft)
      await tx`
        INSERT INTO approvals (id, merchant_id, payload, payload_hash, status, requested_by, claimed_at, failure_reason, expires_at)
        VALUES
          (
            ${VALID_APPROVAL_ID},
            ${DEMO_MERCHANT_ID},
            ${tx.json(dataset.validCampaignPayload)},
            ${dataset.validPayloadHash},
            'PENDING',
            ${DEMO_ACTOR_ID},
            NULL,
            NULL,
            now() + interval '15 minutes'
          ),
          (
            ${BLOCKED_APPROVAL_ID},
            ${DEMO_MERCHANT_ID},
            ${tx.json(dataset.blockedCampaignPayload)},
            ${dataset.blockedPayloadHash},
            'PENDING',
            ${DEMO_ACTOR_ID},
            NULL,
            NULL,
            now() + interval '15 minutes'
          )
        ON CONFLICT (id) DO UPDATE SET
          payload = EXCLUDED.payload,
          payload_hash = EXCLUDED.payload_hash,
          status = 'PENDING',
          claimed_at = NULL,
          failure_reason = NULL,
          expires_at = now() + interval '15 minutes'
      `;

      // 6. Append-only Audit Log (insert ONLY if not already present; never UPDATE/DELETE)
      const existingSeedAudit = await tx`
        SELECT 1 FROM audit_log
        WHERE merchant_id = ${DEMO_MERCHANT_ID} AND action = 'SEED_INITIALIZE'
        LIMIT 1
      `;
      if (existingSeedAudit.length === 0) {
        await tx`
          INSERT INTO audit_log (merchant_id, actor, actor_role, action, object_type, object_id, meta, at)
          VALUES
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'system', 'SEED_INITIALIZE', 'merchants', ${DEMO_MERCHANT_ID}, ${tx.json({ version: "v1.1", scenarios: 3, datasetSha256: dataset.datasetSha256 })}, now() - interval '1 hour'),
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'agent', 'DRAFT_CAMPAIGN', 'approvals', ${VALID_APPROVAL_ID}, ${tx.json({ payloadHash: dataset.validPayloadHash })}, now() - interval '5 minutes'),
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'agent', 'DRAFT_CAMPAIGN_BLOCKED', 'approvals', ${BLOCKED_APPROVAL_ID}, ${tx.json({ payloadHash: dataset.blockedPayloadHash, verdict: "BLOCKED_ECONOMICS" })}, now() - interval '4 minutes')
        `;
      }
    });

    console.log(`[SEED] Completed successfully. 1 merchant, ${dataset.products.length} products, ${dataset.transactions.length} txs.`);
    return {
      merchants: 1,
      days,
      scenarios: 3,
      transactions: dataset.transactions.length,
      payloadHashes: {
        validCampaign: dataset.validPayloadHash,
        blockedCampaign: dataset.blockedPayloadHash,
      },
      datasetSha256: dataset.datasetSha256,
    };
  } catch (err) {
    console.warn(`[SEED] Database not reachable or seed skipped: ${(err as Error).message}`);
    return {
      merchants: 1,
      days,
      scenarios: 3,
      transactions: dataset.transactions.length,
      payloadHashes: {
        validCampaign: dataset.validPayloadHash,
        blockedCampaign: dataset.blockedPayloadHash,
      },
      datasetSha256: dataset.datasetSha256,
      note: "Offline/mock seed ready",
    };
  }
}

// Direct execution guard
if (typeof process !== "undefined" && process.argv[1]?.includes("seed.ts")) {
  seedDatabase().then((res) => {
    console.log("[SEED] Result:", res);
    process.exit(0);
  }).catch((err) => {
    console.error("[SEED] Error:", err);
    process.exit(1);
  });
}
