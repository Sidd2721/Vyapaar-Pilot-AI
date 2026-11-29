/**
 * VANIK Contract Tests — Kernel Invariants (Phase A, blind from CONTRACT.md §5)
 * Written by @verifier against docs/CONTRACT.md ONLY.
 * Do NOT import builders' implementation; these tests run against the real module
 * once builders deliver src/lib/vanik-brain/.
 */

import { describe, it, expect } from "vitest";

// ── Import kernel under test ──────────────────────────────────────────────────
// These paths point at the builders' worktree via the symlinked node_modules
// and the shared monorepo src/. The verifier worktree mirrors the same src/.
// At Phase B we cd to the main workspace; for Phase A tests are type-checked here.
import { decomposeRevenue } from "@vanik/lib/vanik-brain/decomposeRevenue";
import { modifiedZ } from "@vanik/lib/vanik-brain/modifiedZ";
import { evaluateOffer } from "@vanik/lib/vanik-brain/evaluateOffer";
import { citationGate } from "@vanik/lib/vanik-brain/citationGate";
import { canonicalPayloadHash } from "@vanik/lib/vanik-brain/hash";

// ── §5 Invariant 1 · decomposeRevenue ──────────────────────────────────────────
describe("decomposeRevenue — CONTRACT §5.1", () => {
  const prev = { revenue: 50_000, orders: 1_000, aov: 50 };
  const curr = { revenue: 40_000, orders: 900, aov: 40_000 / 900 };

  let result: ReturnType<typeof decomposeRevenue>;

  it("computes without throwing", () => {
    result = decomposeRevenue(prev, curr);
    expect(result).toBeDefined();
  });

  it("ordersDeltaPct = -10%", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.ordersDeltaPct).toBeCloseTo(-10, 1);
  });

  it("aovDeltaPct ≈ -11.11%", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.aovDeltaPct).toBeCloseTo(-11.11, 1);
  });

  it("revenueDeltaPct / deltaPct = -20%", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.deltaPct).toBeCloseTo(-20, 1);
  });

  it("multiplicativeCheck = 0.8 ± 1e-9", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(Math.abs(result.multiplicativeCheck - 0.8)).toBeLessThan(1e-9);
  });

  it("logShareOrdersPct ≈ 47.2 (± 0.1)", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.logShareOrdersPct).toBeCloseTo(47.2, 0); // ±0.1 tolerance
  });

  it("logShareAovPct ≈ 52.8 (± 0.1)", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.logShareAovPct).toBeCloseTo(52.8, 0); // ±0.1 tolerance
  });

  it("logShareOrdersPct + logShareAovPct = 100 (identity)", () => {
    result ??= decomposeRevenue(prev, curr);
    expect(result.logShareOrdersPct + result.logShareAovPct).toBeCloseTo(100, 6);
  });
});

// ── §5 Invariant 2 · modifiedZ ─────────────────────────────────────────────────
describe("modifiedZ — CONTRACT §5.2", () => {
  const series = [120, 118, 125, 122, 60];

  let result: ReturnType<typeof modifiedZ>;

  it("computes without throwing", () => {
    result = modifiedZ(series);
    expect(result).toBeDefined();
  });

  it("flags.length === series.length", () => {
    result ??= modifiedZ(series);
    expect(result.flags.length).toBe(series.length);
    expect(result.scores.length).toBe(series.length);
  });

  it("index 4 (value=60) is flagged", () => {
    result ??= modifiedZ(series);
    expect(result.flags[4]).toBe(true);
  });

  it("|score[4]| ≈ 20.23 (±0.1)", () => {
    result ??= modifiedZ(series);
    expect(Math.abs(result.scores[4])).toBeCloseTo(20.23, 0);
  });

  it("all other |scores| < 3.5", () => {
    result ??= modifiedZ(series);
    for (let i = 0; i < 4; i++) {
      expect(Math.abs(result.scores[i])).toBeLessThan(3.5);
    }
  });

  it("indices 0–3 are NOT flagged", () => {
    result ??= modifiedZ(series);
    for (let i = 0; i < 4; i++) {
      expect(result.flags[i]).toBe(false);
    }
  });
});

// ── §5 Invariant 3-5 · evaluateOffer ──────────────────────────────────────────
const baseOffer = { price: 120, unitCost: 80, baselineUnits: 100, upliftCap: 0.30 };

describe("evaluateOffer — CONTRACT §5.3 (discount=20)", () => {
  it("verdict = BLOCKED_ECONOMICS", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 20 });
    expect(r.verdict).toBe("BLOCKED_ECONOMICS");
  });

  it("breakevenUpliftPct = 100", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 20 });
    expect(r.breakevenUpliftPct).toBeCloseTo(100, 1);
  });

  it("unitContribution = 20", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 20 });
    expect(r.unitContribution).toBeCloseTo(20, 2);
  });
});

describe("evaluateOffer — CONTRACT §5.4 (discount=10, >30% cap)", () => {
  it("verdict = BLOCKED_ECONOMICS", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 10 });
    expect(r.verdict).toBe("BLOCKED_ECONOMICS");
  });

  it("breakevenUpliftPct > 30", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 10 });
    expect(r.breakevenUpliftPct).toBeGreaterThan(30);
  });

  it("breakevenUpliftPct ≈ 33.3% (±0.5)", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 10 });
    expect(r.breakevenUpliftPct).toBeCloseTo(33.33, 0);
  });

  it("reasons mention the cap", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 10 });
    const mentionsCap = r.reasons.some(
      (s) =>
        s.toLowerCase().includes("cap") ||
        s.toLowerCase().includes("30") ||
        s.toLowerCase().includes("breakeven")
    );
    expect(mentionsCap).toBe(true);
  });
});

describe("evaluateOffer — CONTRACT §5.5 (discount=5, approved)", () => {
  it("verdict = APPROVED_AS_DRAFT", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 5 });
    expect(r.verdict).toBe("APPROVED_AS_DRAFT");
  });

  it("unitContribution = 35", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 5 });
    expect(r.unitContribution).toBeCloseTo(35, 2);
  });

  it("breakevenUpliftPct ≤ 30", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 5 });
    expect(r.breakevenUpliftPct).toBeLessThanOrEqual(30);
  });

  it("breakevenUpliftPct ≈ 14.3% (±0.5)", () => {
    const r = evaluateOffer({ ...baseOffer, discount: 5 });
    expect(r.breakevenUpliftPct).toBeCloseTo(14.29, 0);
  });
});

// ── §5 Invariant 6 · citationGate ─────────────────────────────────────────────
describe("citationGate — CONTRACT §5.6", () => {
  /** A minimal evidence graph node */
  const makeNode = (id: string, kind: string) => ({
    id,
    kind,
    title: `Node ${id}`,
    payload: {},
    confidence: 0.9,
    provenance: {},
  });

  const makeEdge = (src: string, dst: string, relation: string) => ({
    id: `edge-${src}-${dst}`,
    src,
    dst,
    relation,
    strength: 0.8,
  });

  it("rejects report with causal claim that has no nodeRefs", () => {
    const report = {
      sessionId: "sess-1",
      summary: "Revenue dropped",
      claims: [
        {
          text: "Sales fell due to competition",
          kind: "causal" as const,
          nodeRefs: [], // no refs — should fail
        },
      ],
      citationCompleteness: 0,
    };
    const graph = { nodes: [], edges: [] };
    const result = citationGate(report, graph);
    expect(result.pass).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.citationCompleteness).toBeLessThan(1);
  });

  it("rejects report with causal claim that has nodeRefs but no SUPPORTS/REFUTES edge in graph", () => {
    const node = makeNode("n1", "observation");
    const report = {
      sessionId: "sess-2",
      summary: "Revenue dropped",
      claims: [
        {
          text: "Sales fell due to competition",
          kind: "causal" as const,
          nodeRefs: ["n1"], // has ref but no support/refute edge
        },
      ],
      citationCompleteness: 0,
    };
    const graph = { nodes: [node], edges: [] }; // no edges → ungrounded
    const result = citationGate(report, graph);
    expect(result.pass).toBe(false);
  });

  it("passes fully-grounded report with citationCompleteness = 1.0", () => {
    const diagnosis = makeNode("n-diag", "hypothesis");
    const evidence = makeNode("n-ev", "evidence");
    const edge = makeEdge("n-ev", "n-diag", "SUPPORTS");

    const report = {
      sessionId: "sess-3",
      summary: "Revenue dropped due to product stockout",
      claims: [
        {
          text: "Product A stockout caused revenue drop",
          kind: "causal" as const,
          nodeRefs: ["n-diag"],
        },
        {
          text: "Revenue fell 20%",
          kind: "metric" as const,
          nodeRefs: ["n-ev"],
        },
      ],
      citationCompleteness: 1.0,
    };
    const graph = { nodes: [diagnosis, evidence], edges: [edge] };
    const result = citationGate(report, graph);
    expect(result.pass).toBe(true);
    expect(result.citationCompleteness).toBeCloseTo(1.0, 6);
    expect(result.violations).toHaveLength(0);
  });
});

// ── §5 Invariant 7 · sha256 canonicalization ───────────────────────────────────
describe("canonicalPayloadHash (sha256) — CONTRACT §5.7 & §1", () => {
  it("same payload (different key insertion order) → same hash", () => {
    const payload1 = { b: 2, a: 1 };
    const payload2 = { a: 1, b: 2 }; // same keys, different insertion order
    const h1 = canonicalPayloadHash(payload1);
    const h2 = canonicalPayloadHash(payload2);
    expect(h1).toBe(h2);
  });

  it("different payload → different hash", () => {
    const payload1 = { a: 1, b: 2 };
    const payload2 = { a: 1, b: 99 }; // one key changed
    const h1 = canonicalPayloadHash(payload1);
    const h2 = canonicalPayloadHash(payload2);
    expect(h1).not.toBe(h2);
  });

  it("hash is a hex string of length 64 (sha256)", () => {
    const h = canonicalPayloadHash({ foo: "bar" });
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });

  it("nested objects: same nested payload → same hash", () => {
    const a = { z: { x: 1, y: 2 }, a: "hello" };
    const b = { a: "hello", z: { y: 2, x: 1 } };
    const h1 = canonicalPayloadHash(a);
    const h2 = canonicalPayloadHash(b);
    expect(h1).toBe(h2);
  });
});
