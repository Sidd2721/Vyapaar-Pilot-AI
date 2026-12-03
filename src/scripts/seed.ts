/**
 * Synthetic Merchant Data Seeder for VANIK (वणिक्)
 * Reference: docs/CONTRACT.md §10 & .agents/skills/seed-demo/SKILL.md
 *
 * Deterministic & Idempotent:
 * - Deterministic PRNG — uses mulberry32(20261124); re-running produces identical rows & SHA-256 hashes
 * - 1 Demo Merchant (Sharma Kirana Store) x 90 Days (anchor 2026-11-24T00:00:00Z)
 * - Canonical Invariants (byte-stable, Nov 10–24):
 *   - Previous 7d (2026-11-10..2026-11-16): ₹50,000 revenue, 1,000 orders, ₹50.00 AOV
 *   - Current 7d (2026-11-17..2026-11-23): ₹40,000 revenue, 900 orders (142 + 4x126 + 2x127), ₹44.44 AOV
 *   - Evening window (18:00-21:59): ₹5,200/day baseline vs ₹3,978/day observed (-23.5%)
 *   - Stockout fault: Tata Tea Gold 500g 4-day stockout (2026-11-18..2026-11-22)
 *   - Approvals: ...-0001 (5% valid PENDING), ...-0002 (120/80/20 blocked PENDING), ...-0098 (expired PENDING)
 * - Enriched Non-Canonical Scenarios (S4–S7, raw rows only):
 *   - S4: Festival spike week (2026-10-07..2026-10-13, +150%..+300% vs ₹7,143 baseline, metadata-flagged)
 *   - S5: Udhaar/credit ledger (~30% payment_method='CREDIT' on non-canonical windows)
 *   - S6: Restock cycles + expiry inventory_events on non-canonical dates (<= 2026-11-09)
 *   - S7: Per-SKU fast/medium/slow velocity profiles across the 7 SKUs
 */

import { canonicalPayloadHash } from "../lib/vanik-brain/hash";
import { getAdminDb } from "../lib/db";

export const DEMO_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
export const DEMO_OWNER_AUTH_ID = "auth-demo-owner-sharma";
export const DEMO_ACTOR_ID = "00000000-0000-0000-0000-000000000099";

export const VALID_APPROVAL_ID = "30000000-0000-0000-0000-000000000001";
export const BLOCKED_APPROVAL_ID = "30000000-0000-0000-0000-000000000002";
export const EXPIRED_APPROVAL_ID = "30000000-0000-0000-0000-000000000098";

export const SEED_PRNG_KEY = 20261124;
export const SEED_ANCHOR_ISO = "2026-11-24T00:00:00.000Z";
export const EXPIRED_APPROVAL_EXPIRES_AT = "2026-11-23T00:00:00.000Z"; // anchor - 1 day

const BASELINE_DAILY_REVENUE = 7143;
const FESTIVAL_SPIKE_MIN_DAY_OFFSET = 42; // 2026-10-13
const FESTIVAL_SPIKE_MAX_DAY_OFFSET = 48; // 2026-10-07
const TUESDAY_BASELINE_OFFSETS = new Set([21, 28]); // Keep Nov 03 & Oct 27 Tuesdays aligned for 4-week Tuesday baseline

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

export interface SeedTransactionMetadata {
  scenario: "S4_FESTIVAL_SPIKE";
  festivalWeek: boolean;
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
  metadata?: SeedTransactionMetadata;
}

export interface SeedInventoryEvent {
  id: string;
  merchant_id: string;
  product_id: string;
  delta_qty: number;
  reason: "sale" | "restock" | "stockout" | "expiry";
  occurred_at: string;
}

/** Deterministic 32-bit seeded PRNG (Mulberry32). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicTxId(dayOffset: number, txIndex: number): string {
  const dayHex = dayOffset.toString(16).padStart(4, "0");
  const idxHex = txIndex.toString(16).padStart(12, "0");
  return `40000000-0000-4000-${dayHex}-${idxHex}`;
}

function deterministicInventoryEventId(index: number): string {
  const idxHex = index.toString(16).padStart(12, "0");
  return `20000000-0000-0000-0000-${idxHex}`;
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

const SKU_VELOCITY_PROFILES = {
  fast: [SEED_PRODUCTS[3]!.id, SEED_PRODUCTS[6]!.id],
  medium: [SEED_PRODUCTS[0]!.id, SEED_PRODUCTS[1]!.id, SEED_PRODUCTS[2]!.id],
  slow: [SEED_PRODUCTS[4]!.id, SEED_PRODUCTS[5]!.id],
};

function buildAdditiveInventoryEvents(days: number): SeedInventoryEvent[] {
  // Canonical Nov 18..22 Tata Tea Gold stockout & restock (unchanged IDs ...-0001 and ...-0002)
  const events: SeedInventoryEvent[] = [
    {
      id: deterministicInventoryEventId(1),
      merchant_id: DEMO_MERCHANT_ID,
      product_id: SEED_PRODUCTS[0]!.id,
      delta_qty: -45,
      reason: "stockout",
      occurred_at: "2026-11-18T10:00:00.000Z",
    },
    {
      id: deterministicInventoryEventId(2),
      merchant_id: DEMO_MERCHANT_ID,
      product_id: SEED_PRODUCTS[0]!.id,
      delta_qty: 100,
      reason: "restock",
      occurred_at: "2026-11-22T14:30:00.000Z",
    },
  ];

  if (days < 30) {
    return events;
  }

  // S6: Restock cycles & perishable expiry events strictly on non-canonical dates (<= 2026-11-09)
  const extraEvents: Array<Omit<SeedInventoryEvent, "id" | "merchant_id">> = [
    // Opening & regular restock cycles
    { product_id: SEED_PRODUCTS[0]!.id, delta_qty: 80, reason: "restock", occurred_at: "2026-09-01T08:30:00.000Z" },
    { product_id: SEED_PRODUCTS[1]!.id, delta_qty: 90, reason: "restock", occurred_at: "2026-09-01T08:45:00.000Z" },
    { product_id: SEED_PRODUCTS[2]!.id, delta_qty: 75, reason: "restock", occurred_at: "2026-09-01T09:00:00.000Z" },
    { product_id: SEED_PRODUCTS[3]!.id, delta_qty: 400, reason: "restock", occurred_at: "2026-09-05T08:30:00.000Z" },
    { product_id: SEED_PRODUCTS[6]!.id, delta_qty: 300, reason: "restock", occurred_at: "2026-09-05T08:45:00.000Z" },
    // Perishable expiry write-off (Amul Butter 500g)
    { product_id: SEED_PRODUCTS[4]!.id, delta_qty: -8, reason: "expiry", occurred_at: "2026-09-10T19:00:00.000Z" },
    // Historical non-canonical Fortune Sunlite Oil brief stockout + recovery
    { product_id: SEED_PRODUCTS[1]!.id, delta_qty: -20, reason: "stockout", occurred_at: "2026-09-14T11:00:00.000Z" },
    { product_id: SEED_PRODUCTS[1]!.id, delta_qty: 60, reason: "restock", occurred_at: "2026-09-16T09:30:00.000Z" },
    // Snacks expiry write-off (Parle-G Gold 100g)
    { product_id: SEED_PRODUCTS[6]!.id, delta_qty: -18, reason: "expiry", occurred_at: "2026-09-28T20:00:00.000Z" },
    // Pre-festival restock surge ahead of S4 (2026-10-07..2026-10-13)
    { product_id: SEED_PRODUCTS[0]!.id, delta_qty: 120, reason: "restock", occurred_at: "2026-10-05T09:00:00.000Z" },
    { product_id: SEED_PRODUCTS[2]!.id, delta_qty: 110, reason: "restock", occurred_at: "2026-10-05T09:15:00.000Z" },
    { product_id: SEED_PRODUCTS[3]!.id, delta_qty: 500, reason: "restock", occurred_at: "2026-10-06T08:30:00.000Z" },
    // Post-festival dairy expiry & mid-autumn restock
    { product_id: SEED_PRODUCTS[4]!.id, delta_qty: -6, reason: "expiry", occurred_at: "2026-10-18T18:30:00.000Z" },
    { product_id: SEED_PRODUCTS[5]!.id, delta_qty: 40, reason: "restock", occurred_at: "2026-10-25T10:00:00.000Z" },
    { product_id: SEED_PRODUCTS[5]!.id, delta_qty: -5, reason: "expiry", occurred_at: "2026-11-02T19:15:00.000Z" },
    { product_id: SEED_PRODUCTS[3]!.id, delta_qty: 450, reason: "restock", occurred_at: "2026-11-05T08:45:00.000Z" },
  ];

  extraEvents.forEach((ev, i) => {
    events.push({
      id: deterministicInventoryEventId(i + 3),
      merchant_id: DEMO_MERCHANT_ID,
      ...ev,
    });
  });

  return events;
}

export function buildSeedDataset(days: number = 90) {
  // Anchor at 2026-11-24T00:00:00Z so:
  // - dayOffset 0 = 2026-11-24 (observed post-window day)
  // - dayOffset 1..7 = 2026-11-23..2026-11-17 (Current 7d: ₹40,000, 900 orders)
  // - dayOffset 8..14 = 2026-11-16..2026-11-10 (Previous 7d: ₹50,000, 1,000 orders)
  // - dayOffset 15..89 = 2026-11-09..2026-08-27 (Enriched non-canonical S4–S7 windows)
  const anchorMidnightUtc = Date.UTC(2026, 10, 24, 0, 0, 0, 0);
  const rng = mulberry32(SEED_PRNG_KEY);
  const transactions: SeedTransaction[] = [];
  const inventoryEvents = buildAdditiveInventoryEvents(days);

  let s4TxCount = 0;
  let s4Revenue = 0;
  let s5CreditCount = 0;
  let nonCanonicalTxCount = 0;

  const pickPaymentMethod = (dayOffset: number, defaultMethod: "upi" | "cash"): string => {
    // S5: ~30% CREDIT strictly on NON-canonical windows (dayOffset >= 15)
    if (dayOffset >= 15) {
      nonCanonicalTxCount++;
      if (rng() < 0.3) {
        s5CreditCount++;
        return "CREDIT";
      }
    }
    return defaultMethod;
  };

  const pushTx = (
    dayOffset: number,
    dayStartMs: number,
    txIndex: number,
    hour: number,
    minute: number,
    productIdx: number,
    net: number,
    defaultPaymentMethod: "upi" | "cash",
    metadata?: SeedTransactionMetadata
  ) => {
    const product = SEED_PRODUCTS[productIdx]!;
    const gross = product.sell_price;
    const discount = Math.max(0, gross - net);
    const occurredAt = new Date(dayStartMs + (hour * 60 + minute) * 60 * 1000).toISOString();
    const paymentMethod = pickPaymentMethod(dayOffset, defaultPaymentMethod);
    const row: SeedTransaction = {
      id: deterministicTxId(dayOffset, txIndex),
      merchant_id: DEMO_MERCHANT_ID,
      product_id: product.id,
      qty: 1,
      gross,
      discount,
      net,
      payment_method: paymentMethod,
      occurred_at: occurredAt,
    };
    if (metadata) {
      row.metadata = metadata;
      s4TxCount++;
      s4Revenue += net;
    }
    transactions.push(row);
  };

  const buildNonCanonicalFestivalDay = (dayOffset: number, dayStartMs: number) => {
    let txIndex = 0;
    const s4Meta: SeedTransactionMetadata = {
      scenario: "S4_FESTIVAL_SPIKE",
      festivalWeek: true,
    };

    // Bounded +150% to +300% vs ₹7,143 baseline (2.50x..4.00x = ₹17,858..₹28,572)
    const upliftFraction = 1.5 + rng() * 1.5;
    const targetRevenue = Math.round(BASELINE_DAILY_REVENUE * (1 + upliftFraction));
    let runningRevenue = 0;

    const addFestivalTx = (
      hour: number,
      minute: number,
      productIdx: number,
      net: number,
      method: "upi" | "cash"
    ) => {
      pushTx(dayOffset, dayStartMs, txIndex++, hour, minute, productIdx, net, method, s4Meta);
      runningRevenue += net;
    };

    // High-ticket festive staple/dairy/beverage orders across daytime (09:00..17:59)
    const teaQty = 12 + Math.floor(rng() * 8); // 12..19
    const oilQty = 14 + Math.floor(rng() * 8); // 14..21
    const attaQty = 10 + Math.floor(rng() * 7); // 10..16
    const butterQty = 4 + Math.floor(rng() * 5); // 4..8
    const bournvitaQty = 6 + Math.floor(rng() * 6); // 6..11

    for (let i = 0; i < teaQty; i++) {
      addFestivalTx(9 + (i % 8), (i * 7) % 60, 0, 240, i % 3 === 0 ? "cash" : "upi");
    }
    for (let i = 0; i < oilQty; i++) {
      addFestivalTx(10 + (i % 7), (i * 5) % 60, 1, 140, i % 4 === 0 ? "cash" : "upi");
    }
    for (let i = 0; i < attaQty; i++) {
      addFestivalTx(11 + (i % 6), (i * 9) % 60, 2, 260, i % 2 === 0 ? "upi" : "cash");
    }
    for (let i = 0; i < butterQty; i++) {
      addFestivalTx(12 + (i % 5), (i * 11) % 60, 4, 275, "upi");
    }
    for (let i = 0; i < bournvitaQty; i++) {
      addFestivalTx(13 + (i % 5), (i * 8) % 60, 5, 120, i % 3 === 0 ? "cash" : "upi");
    }

    // Elevated festive evening rush (18:00..21:59)
    const eveningTarget = Math.round(targetRevenue * 0.58);
    let eveningIdx = 0;
    while (runningRevenue < eveningTarget) {
      const hour = 18 + (eveningIdx % 4);
      const minute = (eveningIdx * 2) % 60;
      if (eveningIdx % 7 === 0 && eveningTarget - runningRevenue >= 240) {
        addFestivalTx(hour, minute, 0, 240, "upi");
      } else if (eveningTarget - runningRevenue >= 50) {
        addFestivalTx(hour, minute, 3, 50, eveningIdx % 3 === 0 ? "cash" : "upi");
      } else {
        break;
      }
      eveningIdx++;
    }

    // Fill remainder in daytime (14:00..17:59) with fast SKUs (Maggi & Parle-G) to land exactly on targetRevenue
    let fillIdx = 0;
    while (targetRevenue - runningRevenue >= 50) {
      const hour = 14 + (fillIdx % 4);
      const minute = (fillIdx * 3) % 60;
      addFestivalTx(hour, minute, 3, 50, fillIdx % 2 === 0 ? "upi" : "cash");
      fillIdx++;
    }
    while (targetRevenue - runningRevenue >= 10) {
      const hour = 15 + (fillIdx % 3);
      const minute = (fillIdx * 4) % 60;
      addFestivalTx(hour, minute, 6, 10, "cash");
      fillIdx++;
    }
    const remainder = targetRevenue - runningRevenue;
    if (remainder > 0) {
      addFestivalTx(16, 45, 6, remainder, "cash");
    }
  };

  const buildNonCanonicalBaselineDay = (dayOffset: number, dayStartMs: number) => {
    let txIndex = 0;

    // Keep Tuesdays in the 35-day weekdayBaseline lookback aligned around ₹7,143;
    // give other non-canonical baseline days tight ±₹220 PRNG variation so MAD > 0 for two-sided modifiedZ
    const isLockedTuesday = TUESDAY_BASELINE_OFFSETS.has(dayOffset);
    const dayJitter = isLockedTuesday ? 0 : Math.round((rng() - 0.5) * 440);
    const targetDayRevenue = BASELINE_DAILY_REVENUE + dayJitter;

    // Evening window (18:00..21:59): fast Maggi baseline ~100..108 orders (locked Tuesday = 104)
    const eveningOrders = isLockedTuesday ? 104 : 100 + Math.floor(rng() * 9);
    let runningRevenue = 0;
    for (let i = 0; i < eveningOrders; i++) {
      const hour = 18 + (i % 4);
      const minute = Math.floor(i / 4) * 2;
      pushTx(dayOffset, dayStartMs, txIndex++, hour, minute, 3, 50, i % 3 === 0 ? "cash" : "upi");
      runningRevenue += 50;
    }

    // S7: Per-SKU velocity profiles across daytime (09:00..17:59)
    // Medium velocity SKUs: Tata Tea (0), Fortune Oil (1), Aashirvaad Atta (2)
    const teaQty = isLockedTuesday ? 1 : 1 + Math.floor(rng() * 2); // 1..2/day
    const oilQty = isLockedTuesday ? 1 : 1 + Math.floor(rng() * 2); // 1..2/day
    const attaQty = isLockedTuesday ? 1 : 1 + (rng() < 0.35 ? 1 : 0); // 1..2/day

    // Slow velocity SKUs: Amul Butter (4), Cadbury Bournvita (5)
    const butterQty = isLockedTuesday ? 1 : rng() < 0.65 ? 1 : 0; // 0..1/day
    const bournvitaQty = isLockedTuesday ? 1 : rng() < 0.6 ? 1 : 0; // 0..1/day

    const addDaytimeSku = (hour: number, minuteBase: number, productIdx: number, count: number, net: number, method: "upi" | "cash") => {
      for (let i = 0; i < count; i++) {
        pushTx(dayOffset, dayStartMs, txIndex++, hour, (minuteBase + i * 11) % 60, productIdx, net, method);
        runningRevenue += net;
      }
    };

    addDaytimeSku(9, 10, 0, teaQty, 240, "upi");
    addDaytimeSku(10, 15, 1, oilQty, 140, "upi");
    addDaytimeSku(11, 20, 2, attaQty, 260, "cash");
    addDaytimeSku(12, 25, 4, butterQty, 275, "upi");
    addDaytimeSku(13, 30, 5, bournvitaQty, 120, "upi");

    // Fast velocity SKUs: Maggi (3) + Parle-G (6) fill remaining daytime demand
    const remaining = Math.max(0, targetDayRevenue - runningRevenue);
    const parleBaseCount = isLockedTuesday ? 19 : 16 + Math.floor(rng() * 10); // 16..25 fast snack units
    const reservedForParle = Math.min(remaining, parleBaseCount * 10);
    const maggiCapacity = Math.max(0, remaining - reservedForParle);
    const maggiQty = Math.floor(maggiCapacity / 50);
    const afterMaggi = remaining - maggiQty * 50;
    const parleQty = Math.floor(afterMaggi / 10);
    const tail = afterMaggi - parleQty * 10;

    for (let i = 0; i < maggiQty; i++) {
      pushTx(dayOffset, dayStartMs, txIndex++, 14 + Math.floor(i / 20), (i * 3) % 60, 3, 50, "upi");
    }
    for (let i = 0; i < parleQty; i++) {
      pushTx(dayOffset, dayStartMs, txIndex++, 15 + Math.floor(i / 25), (i * 2) % 60, 6, 10, "cash");
    }
    if (tail > 0) {
      // Single discounted fast SKU row so raw SUM(net) matches targetDayRevenue exactly
      pushTx(dayOffset, dayStartMs, txIndex++, 16, 45, tail > 10 ? 3 : 6, tail, "upi");
    }
  };

  for (let dayOffset = days - 1; dayOffset >= 0; dayOffset--) {
    const dayStartMs = anchorMidnightUtc - dayOffset * 86400 * 1000;

    if (dayOffset >= 15) {
      if (dayOffset >= FESTIVAL_SPIKE_MIN_DAY_OFFSET && dayOffset <= FESTIVAL_SPIKE_MAX_DAY_OFFSET) {
        buildNonCanonicalFestivalDay(dayOffset, dayStartMs);
      } else {
        buildNonCanonicalBaselineDay(dayOffset, dayStartMs);
      }
      continue;
    }

    // ── CANONICAL WINDOWS (dayOffset 14..0, 2026-11-10..2026-11-24) — BYTE-STABLE ──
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

  // Canonical valid draft (...-0001) — DO NOT ALTER
  const validCampaignPayload = {
    objective: "Tata Tea Gold 500g volume restoration campaign",
    discountPct: 5,
    productIds: [SEED_PRODUCTS[0]!.id],
    horizonDays: 7,
    scheduledStart: "2026-11-25T00:00:00Z",
  };
  const validPayloadHash = canonicalPayloadHash(validCampaignPayload);

  // Canonical blocked draft (...-0002): price 120, unitCost 80, discount 20 -> UC = 20, breakeven = +100% > 30% cap (BLOCKED_ECONOMICS)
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

  // C2: Expired demo approval draft (...-0098), mirroring -0001 shape, expires_at = anchor - 1 day
  const expiredCampaignPayload = {
    objective: "Tata Tea Gold 500g volume restoration campaign (expired draft)",
    discountPct: 5,
    productIds: [SEED_PRODUCTS[0]!.id],
    horizonDays: 7,
    scheduledStart: "2026-11-24T00:00:00Z",
  };
  const expiredPayloadHash = canonicalPayloadHash(expiredCampaignPayload);

  const scenarioLabels = {
    s4FestivalSpike: {
      windowFrom: "2026-10-07T00:00:00.000Z",
      windowTo: "2026-10-13T23:59:59.999Z",
      dayOffsets: [48, 47, 46, 45, 44, 43, 42],
      baselineDailyRevenue: BASELINE_DAILY_REVENUE,
      txCount: s4TxCount,
      totalRevenue: s4Revenue,
    },
    s5UdhaarCredit: {
      paymentMethod: "CREDIT",
      nonCanonicalOnly: true,
      creditTxCount: s5CreditCount,
      nonCanonicalTxCount,
    },
    s6InventoryCycles: {
      totalEvents: inventoryEvents.length,
      restockEvents: inventoryEvents.filter((e) => e.reason === "restock").length,
      stockoutEvents: inventoryEvents.filter((e) => e.reason === "stockout").length,
      expiryEvents: inventoryEvents.filter((e) => e.reason === "expiry").length,
    },
    s7SkuVelocity: SKU_VELOCITY_PROFILES,
  };

  const datasetSha256 = canonicalPayloadHash({
    merchantId: DEMO_MERCHANT_ID,
    products: SEED_PRODUCTS,
    transactions,
    inventoryEvents,
    approvals: [
      { id: VALID_APPROVAL_ID, payload: validCampaignPayload, payloadHash: validPayloadHash },
      { id: BLOCKED_APPROVAL_ID, payload: blockedCampaignPayload, payloadHash: blockedPayloadHash },
      {
        id: EXPIRED_APPROVAL_ID,
        payload: expiredCampaignPayload,
        payloadHash: expiredPayloadHash,
        expiresAt: EXPIRED_APPROVAL_EXPIRES_AT,
      },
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
    expiredCampaignPayload,
    expiredPayloadHash,
    scenarioLabels,
    datasetSha256,
  };
}

export async function seedDatabase(options: SeedOptions = {}) {
  const days = options.days ?? 90;
  console.log(`[SEED] Initializing deterministic synthetic seed: 1 merchant, ${days} days, canonical + S4-S7 scenarios...`);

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

      // 3. Deterministic Transactions (cleanly replace seeded 40000000-0000-4000-% rows for byte-identical re-seeds)
      if (options.reset) {
        await tx`DELETE FROM transactions WHERE merchant_id = ${DEMO_MERCHANT_ID}`;
      } else {
        await tx`
          DELETE FROM transactions
          WHERE merchant_id = ${DEMO_MERCHANT_ID}
            AND id::text LIKE '40000000-0000-4000-%'
        `;
      }

      for (let i = 0; i < dataset.transactions.length; i += 250) {
        const chunk = dataset.transactions.slice(i, i + 250).map((t) => ({
          id: t.id,
          merchant_id: t.merchant_id,
          product_id: t.product_id,
          qty: t.qty,
          gross: t.gross,
          discount: t.discount,
          net: t.net,
          payment_method: t.payment_method,
          occurred_at: t.occurred_at,
        }));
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

      // 4. Inventory Events (canonical Nov 18..22 + S6 restock & expiry cycles)
      if (options.reset) {
        await tx`DELETE FROM inventory_events WHERE merchant_id = ${DEMO_MERCHANT_ID}`;
      } else {
        await tx`
          DELETE FROM inventory_events
          WHERE merchant_id = ${DEMO_MERCHANT_ID}
            AND id::text LIKE '20000000-0000-0000-%'
        `;
      }

      for (const ie of dataset.inventoryEvents) {
        await tx`
          INSERT INTO inventory_events (id, merchant_id, product_id, delta_qty, reason, occurred_at)
          VALUES (${ie.id}, ${ie.merchant_id}, ${ie.product_id}, ${ie.delta_qty}, ${ie.reason}, ${ie.occurred_at})
          ON CONFLICT (id) DO UPDATE SET
            product_id = EXCLUDED.product_id,
            delta_qty = EXCLUDED.delta_qty,
            reason = EXCLUDED.reason,
            occurred_at = EXCLUDED.occurred_at
        `;
      }

      // 5. Approvals: valid (...-0001), blocked 120/80/20 (...-0002), and expired (...-0098)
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
          ),
          (
            ${EXPIRED_APPROVAL_ID},
            ${DEMO_MERCHANT_ID},
            ${tx.json(dataset.expiredCampaignPayload)},
            ${dataset.expiredPayloadHash},
            'PENDING',
            ${DEMO_ACTOR_ID},
            NULL,
            NULL,
            ${EXPIRED_APPROVAL_EXPIRES_AT}::timestamptz
          )
        ON CONFLICT (id) DO UPDATE SET
          payload = EXCLUDED.payload,
          payload_hash = EXCLUDED.payload_hash,
          status = 'PENDING',
          claimed_at = NULL,
          failure_reason = NULL,
          expires_at = EXCLUDED.expires_at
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
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'system', 'SEED_INITIALIZE', 'merchants', ${DEMO_MERCHANT_ID}, ${tx.json({ version: "v1.4", scenarios: 3, datasetSha256: dataset.datasetSha256 })}, now() - interval '1 hour'),
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'agent', 'DRAFT_CAMPAIGN', 'approvals', ${VALID_APPROVAL_ID}, ${tx.json({ payloadHash: dataset.validPayloadHash })}, now() - interval '5 minutes'),
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'agent', 'DRAFT_CAMPAIGN_BLOCKED', 'approvals', ${BLOCKED_APPROVAL_ID}, ${tx.json({ payloadHash: dataset.blockedPayloadHash, verdict: "BLOCKED_ECONOMICS" })}, now() - interval '4 minutes')
        `;
      }

      const existingScenarioAudit = await tx`
        SELECT 1 FROM audit_log
        WHERE merchant_id = ${DEMO_MERCHANT_ID} AND action = 'SEED_SCENARIO_LABELS'
        LIMIT 1
      `;
      if (existingScenarioAudit.length === 0) {
        await tx`
          INSERT INTO audit_log (merchant_id, actor, actor_role, action, object_type, object_id, meta, at)
          VALUES
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'system', 'SEED_SCENARIO_LABELS', 'transactions', ${DEMO_MERCHANT_ID}, ${tx.json(dataset.scenarioLabels)}, now() - interval '55 minutes'),
            (${DEMO_MERCHANT_ID}, ${DEMO_ACTOR_ID}, 'agent', 'DRAFT_CAMPAIGN_EXPIRED', 'approvals', ${EXPIRED_APPROVAL_ID}, ${tx.json({ payloadHash: dataset.expiredPayloadHash, expiresAt: EXPIRED_APPROVAL_EXPIRES_AT })}, now() - interval '24 hours')
        `;
      }
    });

    console.log(
      `[SEED] Completed successfully. 1 merchant, ${dataset.products.length} products, ${dataset.transactions.length} txs, ${dataset.inventoryEvents.length} inventory events.`
    );
    return {
      merchants: 1,
      days,
      scenarios: 3,
      transactions: dataset.transactions.length,
      inventoryEvents: dataset.inventoryEvents.length,
      scenarioLabels: dataset.scenarioLabels,
      payloadHashes: {
        validCampaign: dataset.validPayloadHash,
        blockedCampaign: dataset.blockedPayloadHash,
        expiredCampaign: dataset.expiredPayloadHash,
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
      inventoryEvents: dataset.inventoryEvents.length,
      scenarioLabels: dataset.scenarioLabels,
      payloadHashes: {
        validCampaign: dataset.validPayloadHash,
        blockedCampaign: dataset.blockedPayloadHash,
        expiredCampaign: dataset.expiredPayloadHash,
      },
      datasetSha256: dataset.datasetSha256,
      note: "Offline/mock seed ready",
    };
  }
}

function parseCliOptions(argv: string[]): SeedOptions {
  const opts: SeedOptions = {};
  if (argv.includes("--reset")) {
    opts.reset = true;
  }
  const daysIdx = argv.indexOf("--days");
  if (daysIdx !== -1 && argv[daysIdx + 1]) {
    const parsed = Number(argv[daysIdx + 1]);
    if (Number.isInteger(parsed) && parsed > 0) {
      opts.days = parsed;
    }
  }
  return opts;
}

// Direct execution guard
if (typeof process !== "undefined" && /[\\/]seed\.[tj]s$/.test(process.argv[1] ?? "")) {
  const cliOptions = parseCliOptions(process.argv.slice(2));
  seedDatabase(cliOptions)
    .then((res) => {
      console.log("[SEED] Result:", res);
      process.exit(0);
    })
    .catch((err) => {
      console.error("[SEED] Error:", err);
      process.exit(1);
    });
}
