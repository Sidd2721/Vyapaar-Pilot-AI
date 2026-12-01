import { describe, it, expect, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POOL_MAX, assertValidMerchantId, getMigrationDb, withMerchantContext } from "./db";
import { requireMerchantSession, signSessionToken, verifySessionToken } from "./auth";
import { buildSeedDataset, DEMO_MERCHANT_ID } from "../scripts/seed";
import { decomposeRevenue } from "./vanik-brain/decomposeRevenue";
import { evaluateOffer } from "./vanik-brain/evaluateOffer";
import { setCachedSessionReport, getCachedSessionReport } from "./orchestrator/sessionCache";

const origMigrationUrl = process.env.MIGRATION_DATABASE_URL;
const origSessionSecret = process.env.APP_SESSION_SECRET;

afterEach(() => {
  if (origMigrationUrl === undefined) {
    delete process.env.MIGRATION_DATABASE_URL;
  } else {
    process.env.MIGRATION_DATABASE_URL = origMigrationUrl;
  }
  if (origSessionSecret === undefined) {
    delete process.env.APP_SESSION_SECRET;
  } else {
    process.env.APP_SESSION_SECRET = origSessionSecret;
  }
});

describe("Security, DB Hygiene & Seed Determinism (B1, B4, B5)", () => {
  it("B4: enforces pool max 3-5 and rejects pooler port 6543 on MIGRATION_DATABASE_URL", () => {
    expect(POOL_MAX).toBeGreaterThanOrEqual(3);
    expect(POOL_MAX).toBeLessThanOrEqual(5);

    delete process.env.MIGRATION_DATABASE_URL;
    expect(() => getMigrationDb()).toThrow(/MIGRATION_DATABASE_URL/);

    process.env.MIGRATION_DATABASE_URL = "postgresql://postgres:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres";
    expect(() => getMigrationDb()).toThrow(/6543/);
  });

  it("B1: fails closed when merchantId is missing or invalid", async () => {
    expect(() => assertValidMerchantId("")).toThrow();
    expect(() => assertValidMerchantId("not-a-uuid")).toThrow();
    await expect(withMerchantContext("", async () => true)).rejects.toThrow(/Invalid or missing merchantId/);
  });

  it("B1: rejects unauthenticated requests and ignores x-merchant-id header spoofing", async () => {
    const req = new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      headers: {
        "x-merchant-id": DEMO_MERCHANT_ID,
      },
    });
    const session = await requireMerchantSession(req);
    expect(session.ok).toBe(false);
    if (!session.ok) {
      expect(session.status).toBe(401);
      expect(session.error).toBe("UNAUTHENTICATED");
    }
  });

  it("B1: verifies HMAC session tokens and rejects expired or tampered tokens", async () => {
    const secret = "test-secret-vanik-32chars-minimum";
    process.env.APP_SESSION_SECRET = secret;

    const validToken = signSessionToken(
      { userId: "00000000-0000-0000-0000-000000000099", merchantId: DEMO_MERCHANT_ID, exp: Date.now() + 60_000 },
      secret
    );
    expect(verifySessionToken(validToken, secret)).toEqual({
      userId: "00000000-0000-0000-0000-000000000099",
      merchantId: DEMO_MERCHANT_ID,
    });

    const tampered = validToken.slice(0, -1) + (validToken.endsWith("a") ? "b" : "a");
    expect(verifySessionToken(tampered, secret)).toBeNull();

    const expiredToken = signSessionToken(
      { userId: "00000000-0000-0000-0000-000000000099", merchantId: DEMO_MERCHANT_ID, exp: Date.now() - 1_000 },
      secret
    );
    expect(verifySessionToken(expiredToken, secret)).toBeNull();

    const req = new NextRequest("http://localhost:3000/api/radar", {
      headers: {
        cookie: `vanik_session=${validToken}`,
        "x-merchant-id": "99999999-9999-9999-9999-999999999999",
      },
    });
    const session = await requireMerchantSession(req);
    expect(session).toEqual({
      ok: true,
      userId: "00000000-0000-0000-0000-000000000099",
      merchantId: DEMO_MERCHANT_ID,
    });
  });

  it("B5: seed dataset is idempotent with identical sha256 hashes and hits all numeric targets", () => {
    const run1 = buildSeedDataset(90);
    const run2 = buildSeedDataset(90);

    expect(run1.datasetSha256).toBe(run2.datasetSha256);
    expect(run1.validPayloadHash).toBe(run2.validPayloadHash);
    expect(run1.blockedPayloadHash).toBe(run2.blockedPayloadHash);

    const prevFrom = Date.parse("2026-11-10T00:00:00Z");
    const prevTo = Date.parse("2026-11-17T00:00:00Z");
    const currTo = Date.parse("2026-11-24T00:00:00Z");

    const prevTxs = run1.transactions.filter((t) => {
      const ts = Date.parse(t.occurred_at);
      return ts >= prevFrom && ts < prevTo;
    });
    const currTxs = run1.transactions.filter((t) => {
      const ts = Date.parse(t.occurred_at);
      return ts >= prevTo && ts < currTo;
    });

    const prevRev = prevTxs.reduce((s, t) => s + t.net, 0);
    const currRev = currTxs.reduce((s, t) => s + t.net, 0);

    expect(prevRev).toBe(50000);
    expect(prevTxs.length).toBe(1000);
    expect(currRev).toBe(40000);
    expect(currTxs.length).toBe(900);
    expect(currRev / currTxs.length).toBeCloseTo(44.44, 2);

    const decomp = decomposeRevenue(
      { revenue: prevRev, orders: prevTxs.length },
      { revenue: currRev, orders: currTxs.length }
    );
    expect(decomp.logShareOrdersPct).toBeCloseTo(47.2, 1);
    expect(decomp.logShareAovPct).toBeCloseTo(52.8, 1);

    // Evening window (18:00-21:59 UTC): baseline days vs observed collapse days
    const eveningByDay = new Map<string, number>();
    for (const t of run1.transactions) {
      const d = new Date(t.occurred_at);
      const h = d.getUTCHours();
      if (h >= 18 && h <= 21) {
        const dayKey = t.occurred_at.slice(0, 10);
        eveningByDay.set(dayKey, (eveningByDay.get(dayKey) ?? 0) + t.net);
      }
    }

    expect(eveningByDay.get("2026-11-10")).toBe(5200);
    expect(eveningByDay.get("2026-11-17")).toBe(5200);
    expect(eveningByDay.get("2026-11-18")).toBe(3978);
    expect(eveningByDay.get("2026-11-24")).toBe(3978);
    expect((3978 - 5200) / 5200).toBeCloseTo(-0.235, 6);

    // Blocked campaign 120/80/20
    const blockedEval = evaluateOffer({
      price: run1.blockedCampaignPayload.price,
      unitCost: run1.blockedCampaignPayload.unitCost,
      discount: run1.blockedCampaignPayload.discount,
      baselineUnits: 100,
    });
    expect(blockedEval.verdict).toBe("BLOCKED_ECONOMICS");
    expect(blockedEval.breakevenUpliftPct).toBe(100);
  });

  it("B1: enforces merchant-scoped isolation on in-memory sessionCache", () => {
    const sid = "11111111-1111-4111-8111-111111111111";
    const merchantA = DEMO_MERCHANT_ID;
    const merchantB = "00000000-0000-0000-0000-000000000002";

    setCachedSessionReport(sid, {
      merchantId: merchantA,
      session: { id: sid, status: "COMPLETED", created_at: "2026-12-01T00:00:00Z" },
      report: { sessionId: sid, summary: "Merchant A report", claims: [], citationCompleteness: 1 },
      graph: { nodes: [], edges: [] },
    });

    expect(getCachedSessionReport(sid, merchantA)?.report.summary).toBe("Merchant A report");
    expect(getCachedSessionReport(sid, merchantB)).toBeNull();
  });
});