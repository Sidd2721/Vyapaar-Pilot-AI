import { describe, it, expect } from "vitest";
import { compareSalesPeriods } from "./compareSalesPeriods";
import { analyzeHourlySales } from "./analyzeHourlySales";
import { analyzeProductSales } from "./analyzeProductSales";
import { checkInventoryEvents } from "./checkInventoryEvents";
import { draftCampaign } from "./draftCampaign";
import { DEMO_MERCHANT_ID } from "../../scripts/seed";

describe("Typed Lean Tools Suite", () => {
  it("compareSalesPeriods validates input strictly and returns decomposition", async () => {
    const validArgs = {
      metric: "revenue",
      current: { from: "2026-11-17T00:00:00Z", to: "2026-11-24T00:00:00Z" },
      previous: { from: "2026-11-10T00:00:00Z", to: "2026-11-17T00:00:00Z" },
      segmentBy: "none",
    };

    const res = await compareSalesPeriods(DEMO_MERCHANT_ID, validArgs);
    expect(res.rows.length).toBeGreaterThan(0);
    expect(res.brainNotes.computedBy).toBe("vanikbrain");
    expect(res.decomposition).toBeDefined();

    // Unknown field must fail parsing (.strict() invariant)
    const invalidArgs = { ...validArgs, unknownField: true };
    await expect(compareSalesPeriods(DEMO_MERCHANT_ID, invalidArgs)).rejects.toThrow();
  });

  it("analyzeHourlySales validates input and returns hourly array", async () => {
    const validArgs = {
      window: { from: "2026-11-24T00:00:00Z", to: "2026-11-24T23:59:59Z" },
      compareWithWeekdayBaseline: true,
    };

    const res = await analyzeHourlySales(DEMO_MERCHANT_ID, validArgs);
    expect(res.hourly.length).toBeGreaterThan(0);
    expect(res.brainNotes.computedBy).toBe("vanikbrain");

    // Unknown key rejection
    await expect(analyzeHourlySales(DEMO_MERCHANT_ID, { ...validArgs, extra: 123 })).rejects.toThrow();
  });

  it("analyzeProductSales validates input and returns products list", async () => {
    const validArgs = {
      window: { from: "2026-11-17T00:00:00Z", to: "2026-11-24T00:00:00Z" },
      limit: 5,
    };

    const res = await analyzeProductSales(DEMO_MERCHANT_ID, validArgs);
    expect(res.products.length).toBeGreaterThan(0);
    expect(res.brainNotes.computedBy).toBe("vanikbrain");

    // Unknown key rejection
    await expect(analyzeProductSales(DEMO_MERCHANT_ID, { ...validArgs, foo: "bar" })).rejects.toThrow();
  });

  it("checkInventoryEvents validates input and returns events", async () => {
    const validArgs = {
      window: { from: "2026-11-17T00:00:00Z", to: "2026-11-24T00:00:00Z" },
    };

    const res = await checkInventoryEvents(DEMO_MERCHANT_ID, validArgs);
    expect(res.events).toBeDefined();
    expect(res.stockoutDays).toBeGreaterThanOrEqual(0);
    expect(res.brainNotes.computedBy).toBe("vanikbrain");

    // Unknown key rejection
    await expect(checkInventoryEvents(DEMO_MERCHANT_ID, { ...validArgs, extraProp: false })).rejects.toThrow();
  });

  it("draftCampaign runs evaluateOffer and generates canonical sha256 hash", async () => {
    const validArgs = {
      objective: "Restore Tata Tea Gold volume",
      discountPct: 5,
      productIds: ["10000000-0000-0000-0000-000000000001"],
      horizonDays: 7,
      scheduledStart: "2026-11-25T00:00:00Z",
    };

    const res = await draftCampaign(DEMO_MERCHANT_ID, validArgs);
    expect(res.approvalId).toBeDefined();
    expect(res.payloadHash).toMatch(/^[a-f0-9]{64}$/);
    expect(res.economics.verdict).toBe("APPROVED_AS_DRAFT");
    expect(res.economics.unitContribution).toBe(34);

    // Unknown key rejection
    await expect(draftCampaign(DEMO_MERCHANT_ID, { ...validArgs, hack: "invalid" })).rejects.toThrow();
  });
});
