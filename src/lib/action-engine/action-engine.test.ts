import { describe, it, expect } from "vitest";
import {
  executeApproval,
  rejectApproval,
  simulate7dCampaign,
  registerMemoryApproval,
  getMemoryApproval,
  sweepStuckExecutingApprovals,
} from "./executor";
import { getRecentAuditLogs } from "./audit";
import { canonicalPayloadHash } from "../vanik-brain/hash";

describe("Action Engine & Approval Suite", () => {
  it("rejects approval with mismatched hash (409)", async () => {
    const payload = {
      discountPct: 5,
      horizonDays: 7,
      objective: "Restore Tata Tea Gold volume",
      productIds: ["10000000-0000-0000-0000-000000000001"],
      scheduledStart: "2026-11-25T00:00:00Z",
    };
    const realHash = canonicalPayloadHash(payload);
    const testId = "30000000-0000-0000-0000-000000000099";

    registerMemoryApproval({
      id: testId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: realHash,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });

    const res = await executeApproval(testId, "invalidhash1234567890abcdef1234567890abcdef1234567890abcdef12345678");
    expect("code" in res && res.code).toBe(409);
    expect("error" in res && res.error).toBe("PAYLOAD_HASH_MISMATCH");
  });

  it("rejects expired approval (410)", async () => {
    const payload = { discountPct: 5, horizonDays: 7 };
    const hash = canonicalPayloadHash(payload);
    const testId = "30000000-0000-0000-0000-000000000098";

    registerMemoryApproval({
      id: testId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: hash,
      status: "PENDING",
      expiresAt: new Date(Date.now() - 60 * 1000).toISOString(), // 1 min ago
    });

    const res = await executeApproval(testId, hash);
    expect("code" in res && res.code).toBe(410);
    expect("error" in res && res.error).toBe("APPROVAL_EXPIRED");
  });

  it("fails precondition if policy constraint violated (412)", async () => {
    const payload = { discountPct: 35, horizonDays: 7 }; // discount exceeds 25% cap
    const hash = canonicalPayloadHash(payload);
    const testId = "30000000-0000-0000-0000-000000000097";

    registerMemoryApproval({
      id: testId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: hash,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });

    const res = await executeApproval(testId, hash);
    expect("code" in res && res.code).toBe(412);
    expect("error" in res && res.error).toBe("PRECONDITION_FAILED");
  });

  it("blocks BLOCKED_ECONOMICS offer (120/80/20) on approval precondition check (412)", async () => {
    const payload = {
      price: 120,
      unitCost: 80,
      discount: 20,
      discountPct: 16.67,
      horizonDays: 7,
    };
    const hash = canonicalPayloadHash(payload);
    const testId = "30000000-0000-0000-0000-000000000094";

    registerMemoryApproval({
      id: testId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: hash,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });

    const res = await executeApproval(testId, hash);
    expect("code" in res && res.code).toBe(412);
    expect("error" in res && res.error).toBe("PRECONDITION_FAILED");
    expect(getMemoryApproval(testId)?.status).toBe("FAILED");
  });

  it("executes valid approval once and rejects concurrent/double approve (409)", async () => {
    const payload = {
      discountPct: 5,
      horizonDays: 7,
      objective: "Restore Tata Tea Gold volume",
      productIds: ["10000000-0000-0000-0000-000000000001"],
      scheduledStart: "2026-11-25T00:00:00Z",
    };
    const realHash = canonicalPayloadHash(payload);
    const testId = "30000000-0000-0000-0000-000000000096";

    registerMemoryApproval({
      id: testId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: realHash,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });

    const [res1, res2] = await Promise.all([
      executeApproval(testId, realHash),
      executeApproval(testId, realHash),
    ]);

    expect("status" in res1 && res1.status).toBe("EXECUTED");
    expect("code" in res2 && res2.code).toBe(409);
    expect("error" in res2 && res2.error).toBe("APPROVAL_ALREADY_CLAIMED");
  });

  it("sweeps approvals stuck in EXECUTING state to FAILED", async () => {
    const payload = { discountPct: 5, horizonDays: 7 };
    const hash = canonicalPayloadHash(payload);
    const stuckId = "30000000-0000-0000-0000-000000000093";

    registerMemoryApproval({
      id: stuckId,
      merchantId: "00000000-0000-0000-0000-000000000001",
      payload,
      payloadHash: hash,
      status: "EXECUTING",
      claimedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });

    const sweepRes = await sweepStuckExecutingApprovals(5);
    expect(sweepRes.sweptIds).toContain(stuckId);
    expect(getMemoryApproval(stuckId)?.status).toBe("FAILED");
    expect(getMemoryApproval(stuckId)?.failureReason).toBe("EXECUTION_TIMEOUT_SWEPT");
  });

  it("handles rejection correctly", async () => {
    const testId = "30000000-0000-0000-0000-000000000095";
    const res = await rejectApproval(testId, "Economics not favorable");
    expect("status" in res && res.status).toBe("REJECTED");
  });

  it("simulates +7d campaign results", async () => {
    const testId = "30000000-0000-0000-0000-000000000001";
    const res = await simulate7dCampaign(testId);
    expect(res.verdict).toBe("TARGET_ACHIEVED");
    expect(res.simulatedUpliftPct).toBeGreaterThan(res.targetUpliftPct);
  }, 10000);

  it("retrieves recent audit logs", async () => {
    const logs = await getRecentAuditLogs("00000000-0000-0000-0000-000000000001", 10);
    expect(logs.length).toBeGreaterThan(0);
  });
});
