import { describe, it, expect } from "vitest";
import {
  decomposeRevenue,
  modifiedZ,
  evaluateOffer,
  citationGate,
  canonicalPayloadHash,
  weekdayBaseline,
  enoughEvidence,
  Report,
  EvidenceGraph,
} from "./index";

describe("VanikBrain Kernel Invariants (§5)", () => {
  // Invariant 1
  it("Invariant 1: decomposeRevenue on ₹50,000 -> ₹40,000, orders 1,000 -> 900", () => {
    const prev = { revenue: 50000, orders: 1000 };
    const curr = { revenue: 40000, orders: 900 };

    const result = decomposeRevenue(prev, curr);

    expect(result.deltaPct).toBeCloseTo(-20, 2);
    expect(result.ordersDeltaPct).toBeCloseTo(-10, 2);
    expect(result.aovDeltaPct).toBeCloseTo(-11.11, 2);
    expect(Math.abs(result.multiplicativeCheck - 0.8)).toBeLessThanOrEqual(1e-9);
    expect(result.logShareOrdersPct).toBeCloseTo(47.2, 1);
    expect(result.logShareAovPct).toBeCloseTo(52.8, 1);
  });

  // Invariant 2
  it("Invariant 2: modifiedZ([120, 118, 125, 122, 60]) flags index 4 with score ≈ 20.23", () => {
    const series = [120, 118, 125, 122, 60];
    const result = modifiedZ(series);

    // Median of [120, 118, 125, 122, 60] -> sorted: [60, 118, 120, 122, 125], median = 120
    // Deviations: |120-120|=0, |118-120|=2, |125-120|=5, |122-120|=2, |60-120|=60
    // Sorted deviations: [0, 2, 2, 5, 60], MAD = 2
    // Score for 60: 0.6745 * (60 - 120) / 2 = 0.6745 * (-60) / 2 = -20.235 -> |score| ≈ 20.24
    expect(result.flags[4]).toBe(true);
    expect(Math.abs(result.scores[4]!)).toBeCloseTo(20.235, 1);

    // All other indices should not be flagged (|score| < 3.5)
    for (let i = 0; i < 4; i++) {
      expect(result.flags[i]).toBe(false);
      expect(Math.abs(result.scores[i]!)).toBeLessThan(3.5);
    }
  });

  it("modifiedZ guards MAD=0 via 1.253314 * meanAD fallback and handles constant series", () => {
    // [10, 10, 10, 10, 50]: median = 10, deviations = [0, 0, 0, 0, 40], MAD = 0, meanAD = 8
    // Fallback denominator = 1.253314 * 8 = 10.026512
    // Score at index 4 = 0.6745 * 40 / 10.026512 ≈ 2.6909
    const zeroMad = modifiedZ([10, 10, 10, 10, 50]);
    expect(zeroMad.scores[4]).toBeCloseTo((0.6745 * 40) / (1.253314 * 8), 4);
    expect(Number.isFinite(zeroMad.scores[4]!)).toBe(true);

    // Constant series (insufficient variation: MAD=0 and meanAD=0)
    const constant = modifiedZ([100, 100, 100, 100]);
    expect(constant.scores).toEqual([0, 0, 0, 0]);
    expect(constant.flags).toEqual([false, false, false, false]);
  });

  // Invariant 3
  it("Invariant 3: evaluateOffer with discount 20 -> BLOCKED_ECONOMICS, breakevenUpliftPct = 100", () => {
    const result = evaluateOffer({
      price: 120,
      unitCost: 80,
      discount: 20,
      baselineUnits: 100,
    });

    // UC = 120 - 20 - 80 = 20. Baseline UC = 40.
    // Breakeven uplift = (40 / 20 - 1) * 100 = 100%
    expect(result.verdict).toBe("BLOCKED_ECONOMICS");
    expect(result.unitContribution).toBe(20);
    expect(result.breakevenUpliftPct).toBe(100);
  });

  // Invariant 4
  it("Invariant 4: evaluateOffer with discount 10 -> BLOCKED_ECONOMICS (breakeven ≈ +33.3% > cap 30%), reason mentions cap", () => {
    const result = evaluateOffer({
      price: 120,
      unitCost: 80,
      discount: 10,
      baselineUnits: 100,
    });

    // UC = 120 - 10 - 80 = 30. Baseline UC = 40.
    // Breakeven uplift = (40 / 30 - 1) * 100 = 33.333%
    expect(result.verdict).toBe("BLOCKED_ECONOMICS");
    expect(result.unitContribution).toBe(30);
    expect(result.breakevenUpliftPct).toBeCloseTo(33.33, 1);
    expect(result.reasons.some((r) => r.toLowerCase().includes("cap"))).toBe(true);
  });

  // Invariant 5
  it("Invariant 5: evaluateOffer with discount 5 -> APPROVED_AS_DRAFT (UC = 35, breakeven ≈ +14.3% <= cap)", () => {
    const result = evaluateOffer({
      price: 120,
      unitCost: 80,
      discount: 5,
      baselineUnits: 100,
    });

    // UC = 120 - 5 - 80 = 35. Baseline UC = 40.
    // Breakeven uplift = (40 / 35 - 1) * 100 = 14.285%
    expect(result.verdict).toBe("APPROVED_AS_DRAFT");
    expect(result.unitContribution).toBe(35);
    expect(result.breakevenUpliftPct).toBeCloseTo(14.29, 1);
  });

  // Invariant 6
  it("Invariant 6: citationGate rejects unreferenced causal claims, passes fully cited report", () => {
    const badReport: Report = {
      claims: [
        {
          text: "Stockout caused sales drop",
          kind: "causal",
          nodeRefs: [],
        },
      ],
    };

    const emptyGraph: EvidenceGraph = { nodes: [], edges: [] };
    const badResult = citationGate(badReport, emptyGraph);
    expect(badResult.pass).toBe(false);

    const goodReport: Report = {
      claims: [
        {
          text: "Revenue fell 20%",
          kind: "metric",
          nodeRefs: ["node-1"],
        },
        {
          text: "Stockout of top SKU caused revenue drop",
          kind: "causal",
          nodeRefs: ["node-2"],
        },
      ],
    };

    const goodGraph: EvidenceGraph = {
      nodes: [
        { id: "node-1", kind: "metric", title: "Revenue fell 20%" },
        { id: "node-2", kind: "hypothesis", title: "Top SKU Stockout" },
      ],
      edges: [
        { src: "node-1", dst: "node-2", relation: "SUPPORTS" },
      ],
    };

    const goodResult = citationGate(goodReport, goodGraph);
    expect(goodResult.pass).toBe(true);
    expect(goodResult.citationCompleteness).toBe(1.0);
  });

  // Invariant 7
  it("Invariant 7: Approval hash canonicalization (same payload -> same sha256; changed key -> different hash)", () => {
    const payloadA = {
      objective: "Boost sales",
      discountPct: 10,
      productIds: ["p-1", "p-2"],
      scheduledStart: "2026-11-25T10:00:00Z",
    };

    const payloadB = {
      scheduledStart: "2026-11-25T10:00:00Z",
      discountPct: 10,
      objective: "Boost sales",
      productIds: ["p-1", "p-2"],
    };

    const payloadC = {
      ...payloadA,
      discountPct: 15,
    };

    const hashA = canonicalPayloadHash(payloadA);
    const hashB = canonicalPayloadHash(payloadB);
    const hashC = canonicalPayloadHash(payloadC);

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
  });

  // Additional Kernel tests: weekdayBaseline & enoughEvidence
  it("weekdayBaseline calculates expected weekday average", () => {
    const dailyTotals = [
      { date: "2026-11-03", total: 100 }, // Tuesday
      { date: "2026-11-10", total: 120 }, // Tuesday
      { date: "2026-11-17", total: 110 }, // Tuesday
      { date: "2026-11-24", total: 130 }, // Tuesday
    ];
    const res = weekdayBaseline(dailyTotals, 2, 4); // Tuesday is weekday 2
    expect(res.expected).toBe(115);
  });

  it("enoughEvidence enforces coverage rule", () => {
    // Missing decomposition
    expect(enoughEvidence({ dimensionsExamined: ["hour", "category", "inventory"] })).toBe(false);

    // Decomposition present, but only 2 dimensions
    expect(
      enoughEvidence({
        hasDecomposition: true,
        dimensionsExamined: ["hour", "category"],
      })
    ).toBe(false);

    // Decomposition + 3 dimensions, no open hypotheses
    expect(
      enoughEvidence({
        hasDecomposition: true,
        dimensionsExamined: ["hour", "category", "inventory"],
      })
    ).toBe(true);

    // Decomposition + 3 dimensions + open hypothesis WITHOUT SUPPORTS/REFUTES edge
    expect(
      enoughEvidence({
        hasDecomposition: true,
        dimensionsExamined: ["hour", "category", "inventory"],
        nodes: [{ id: "hyp-1", kind: "hypothesis", status: "open" }],
        edges: [{ src: "hyp-1", dst: "node-2", relation: "INCONCLUSIVE" }],
      })
    ).toBe(false);

    // Open hypothesis WITH SUPPORTS edge
    expect(
      enoughEvidence({
        hasDecomposition: true,
        dimensionsExamined: ["hour", "category", "inventory"],
        nodes: [{ id: "hyp-1", kind: "hypothesis", status: "open" }],
        edges: [{ src: "node-1", dst: "hyp-1", relation: "SUPPORTS" }],
      })
    ).toBe(true);
  });
});
