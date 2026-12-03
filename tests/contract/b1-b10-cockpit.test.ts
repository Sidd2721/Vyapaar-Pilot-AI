/**
 * VANIK v1.4 Cockpit Contract Tests (B1-B10)
 * Owned by @verifier.
 *
 * Covers:
 * - B2: DAG level ordering (metric -> observation/evidence -> hypothesis -> recommendation)
 * - B4: /api/radar auth boundary, Zod strict schema, modifiedZ/weekdayBaseline / demo fallback badge
 * - B5: simulate7dCampaign payload derivation via evaluateOffer() (no hardcoded 18.5/8450)
 * - B10: Canonical persona coherence (no legacy Chai Point / Masala Chai / General Store strings)
 */

import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getRadar } from "../../src/app/api/radar/route";
import {
  simulate7dCampaign,
  registerMemoryApproval,
} from "../../src/lib/action-engine/executor";
import { canonicalPayloadHash } from "../../src/lib/vanik-brain/hash";
import { assignLevels } from "../../src/components/evidence/flow/dagLayout";
import {
  FIXTURE_APPROVAL,
  FIXTURE_NODES,
  FIXTURE_EDGES,
  FIXTURE_FINAL_REPORT,
  FIXTURE_RADAR_ITEMS,
} from "../../src/fixtures/contractFixtures";

describe("B2: Evidence DAG level ordering (assignLevels)", () => {
  it("orders metric(0) -> observation/evidence(1) -> hypothesis(2) -> recommendation(3)", () => {
    const nodes = [
      { id: "m", kind: "metric" as const },
      { id: "o", kind: "observation" as const },
      { id: "e", kind: "evidence" as const },
      { id: "h", kind: "hypothesis" as const },
      { id: "r", kind: "recommendation" as const },
    ];
    const edges = [
      { src: "m", dst: "o" },
      { src: "o", dst: "h" },
      { src: "e", dst: "h" },
      { src: "h", dst: "r" },
    ];

    const levels = assignLevels(nodes, edges);
    expect(levels.get("m")).toBe(0);
    expect(levels.get("o")).toBe(1);
    expect(levels.get("e")).toBe(1);
    expect(levels.get("h")).toBe(2);
    expect(levels.get("r")).toBe(3);

    for (const edge of edges) {
      expect(levels.get(edge.src)!).toBeLessThan(levels.get(edge.dst)!);
    }
  });

  it("ensures all SUPPORTS edges in FIXTURE_EDGES render downward", () => {
    const levels = assignLevels(FIXTURE_NODES, FIXTURE_EDGES);
    for (const edge of FIXTURE_EDGES) {
      if (edge.relation === "SUPPORTS") {
        expect(levels.get(edge.src)!).toBeLessThan(levels.get(edge.dst)!);
      }
    }
  });
});

describe("B4: GET /api/radar real/fallback contract", () => {
  it("returns 401 UNAUTHENTICATED without auth", async () => {
    const req = new NextRequest("http://localhost:3000/api/radar");
    const res = await getRadar(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toEqual({ error: "UNAUTHENTICATED" });
  });

  it("returns 200 with strict RadarItem shape and demo-data badge on fallback", async () => {
    const req = new NextRequest("http://localhost:3000/api/radar", {
      headers: {
        Cookie: "vanik_auth=demo_token",
        "x-merchant-id": "00000000-0000-0000-0000-000000000001",
      },
    });
    const res = await getRadar(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items.length).toBeGreaterThan(0);

    for (const item of body.items) {
      expect(typeof item.id).toBe("string");
      expect(["anomaly", "gap", "stockout", "campaign_decay"]).toContain(item.kind);
      expect(typeof item.metric).toBe("string");
      expect(typeof item.gapPct).toBe("number");
      expect(typeof item.window).toBe("string");
      expect(typeof item.nodeId).toBe("string");
      expect(typeof item.note).toBe("string");
    }

    if (body.source === "demo data") {
      expect(body.badge).toBe("demo data");
      expect(body.items.every((i: { badge?: string }) => i.badge === "demo data")).toBe(true);
    } else {
      expect(body.source).toBe("db");
    }
  });
});

describe("B5: simulate7dCampaign payload derivation via evaluateOffer()", () => {
  it("derives distinct projections from payload parameters and tags Simulated", async () => {
    const lowDiscountId = "appr-sim-derive-low";
    const highDiscountId = "appr-sim-derive-high";
    const blockedId = "appr-sim-derive-blocked";

    const lowPayload = {
      price: 240,
      unitCost: 180,
      discountPct: 5,
      horizonDays: 7,
      objective: "Low discount test",
      productIds: ["10000000-0000-0000-0000-000000000001"],
      scheduledStart: "2026-11-25T00:00:00Z",
    };
    const highDiscountPayload = {
      price: 240,
      unitCost: 180,
      discountPct: 10,
      horizonDays: 7,
      objective: "Higher discount test",
      productIds: ["10000000-0000-0000-0000-000000000001"],
      scheduledStart: "2026-11-25T00:00:00Z",
    };
    const blockedPayload = {
      price: 120,
      unitCost: 80,
      discount: 20,
      discountPct: 16.67,
      horizonDays: 7,
      objective: "Blocked economics test",
      productIds: ["10000000-0000-0000-0000-000000000001"],
      scheduledStart: "2026-11-25T00:00:00Z",
    };

    for (const [id, payload] of [
      [lowDiscountId, lowPayload],
      [highDiscountId, highDiscountPayload],
      [blockedId, blockedPayload],
    ] as const) {
      registerMemoryApproval({
        id,
        merchantId: "00000000-0000-0000-0000-000000000001",
        payload,
        payloadHash: canonicalPayloadHash(payload),
        status: "EXECUTED",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      });
    }

    const lowRes = await simulate7dCampaign(lowDiscountId);
    const highRes = await simulate7dCampaign(highDiscountId);
    const blockedRes = await simulate7dCampaign(blockedId);

    expect(lowRes.label).toBe("Simulated");
    expect(lowRes.status).toBe("SIMULATED");
    expect(lowRes.targetUpliftPct).not.toBe(highRes.targetUpliftPct);
    expect(lowRes.targetUpliftPct).toBeCloseTo(25.0, 1); // UC 60 -> 48 => 60/48 - 1 = 25%
    expect(highRes.verdict).toBe("BLOCKED_ECONOMICS"); // UC 60 -> 36 => 66.7% > 30% cap
    expect(blockedRes.verdict).toBe("BLOCKED_ECONOMICS");
    expect(blockedRes.targetUpliftPct).toBeCloseTo(100.0, 1);
  });
});

describe("B10: Canonical persona & fixture integrity", () => {
  it("uses Tata Tea Gold 500g / canonical numbers without legacy copy", () => {
    const serialized = JSON.stringify({
      radar: FIXTURE_RADAR_ITEMS,
      approval: FIXTURE_APPROVAL,
      nodes: FIXTURE_NODES,
      report: FIXTURE_FINAL_REPORT,
    });
    expect(serialized).toContain("Tata Tea Gold");
    expect(serialized).not.toMatch(/Chai Point|Masala Chai|General Store/);
    expect(FIXTURE_APPROVAL.payload_hash).toBe(
      canonicalPayloadHash(FIXTURE_APPROVAL.payload as unknown as Record<string, unknown>)
    );
  });
});
