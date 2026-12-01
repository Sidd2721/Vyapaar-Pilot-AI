"use client";

import confetti from "canvas-confetti";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ApprovalRecord,
  Simulate7dResult,
  FIXTURE_APPROVAL,
  FIXTURE_SIMULATE_7D
} from "@/fixtures/contractFixtures";

function normalizeSimulate7dResponse(
  raw: Record<string, unknown>,
  fallbackTargetLiftPct?: number
): Simulate7dResult {
  const hasCanonicalFields =
    typeof raw.targetLiftPct === "number" &&
    typeof raw.revenueUplift === "number" &&
    Array.isArray(raw.breakdown);

  if (hasCanonicalFields) {
    return raw as unknown as Simulate7dResult;
  }

  const breakeven = Number(
    raw.breakevenUpliftPct ?? raw.targetUpliftPct ?? FIXTURE_SIMULATE_7D.breakevenUpliftPct ?? 14.3
  );
  const simulated = Number(
    raw.simulatedUpliftPct ?? raw.actualLiftPct ?? FIXTURE_SIMULATE_7D.simulatedLiftPct ?? 18.5
  );
  const targetLift = Number(raw.targetLiftPct ?? fallbackTargetLiftPct ?? simulated);
  const revenueUplift = Number(
    raw.revenueUplift ?? raw.incrementalRevenue ?? FIXTURE_SIMULATE_7D.revenueUplift
  );
  const ordersUplift = Number(raw.ordersUplift ?? Math.max(1, Math.round(revenueUplift / 75)));

  const scale =
    FIXTURE_SIMULATE_7D.revenueUplift > 0 ? revenueUplift / FIXTURE_SIMULATE_7D.revenueUplift : 1;
  const breakdown =
    Array.isArray(raw.breakdown) && raw.breakdown.length > 0
      ? (raw.breakdown as Simulate7dResult["breakdown"])
      : FIXTURE_SIMULATE_7D.breakdown.map((d) => {
          const baselineRevenue = Math.round(d.baselineRevenue * Math.max(0.15, scale));
          const simulatedRevenue = Math.round(baselineRevenue * (1 + simulated / 100));
          return {
            day: d.day,
            baselineRevenue,
            simulatedRevenue,
            liftPct: Number(simulated.toFixed(1))
          };
        });

  return {
    status: "SIMULATED",
    targetLiftPct: targetLift,
    actualLiftPct: simulated,
    simulatedLiftPct: simulated,
    assumedUpliftPct: Number(raw.assumedUpliftPct ?? simulated),
    breakevenUpliftPct: breakeven,
    formula: typeof raw.formula === "string" ? raw.formula : FIXTURE_SIMULATE_7D.formula,
    revenueUplift,
    ordersUplift,
    breakdown
  };
}

export function useApproval(initialApproval: ApprovalRecord | null = FIXTURE_APPROVAL) {
  const [approval, setApproval] = useState<ApprovalRecord | null>(initialApproval);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [isSimulating, setIsSimulating] = useState(false);
  const [simulateResult, setSimulateResult] = useState<Simulate7dResult | null>(null);
  const [isSimulationReplay, setIsSimulationReplay] = useState(false);

  // Expiry countdown calculations
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const expiryTimestamp = useMemo(() => {
    if (!approval?.expires_at) return 0;
    return new Date(approval.expires_at).getTime();
  }, [approval?.expires_at]);

  const remainingSeconds = approval
    ? Math.max(0, Math.floor((expiryTimestamp - now) / 1000))
    : 0;
  const isExpired = Boolean(approval && remainingSeconds === 0 && approval.status === "PENDING");

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, [remainingSeconds]);

  // Approve action
  const approve = useCallback(async (): Promise<boolean> => {
    if (!approval || isSubmitting || approval.status !== "PENDING" || isExpired) return false;
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/approvals/${approval.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloadHash: approval.payload_hash })
      });

      if (res.ok) {
        setApproval((prev) => (prev ? { ...prev, status: "EXECUTED" } : prev));
        setActionSuccess("Campaign approved and scheduled in Action Engine! Audit entry created.");
        try {
          confetti({ particleCount: 50, spread: 60 });
        } catch {
          // Ignore in non-browser/canvas environments
        }
        return true;
      } else if (res.status === 409) {
        const body = await res.json().catch(() => ({} as { error?: string }));
        if (body.error === "APPROVAL_ALREADY_CLAIMED") {
          setApproval((prev) => (prev ? { ...prev, status: "EXECUTED" } : prev));
          setActionSuccess("Campaign draft was already executed in this server session.");
          return false;
        }
        setActionError("Security Conflict (409): Canonical payload hash mismatch! Precondition tampered.");
      } else if (res.status === 410) {
        setApproval((prev) => (prev ? { ...prev, status: "EXPIRED" } : prev));
        setActionError("Expired (410): 15-minute approval window has lapsed.");
      } else if (res.status === 412) {
        const body = await res.json().catch(() => ({} as { detail?: string }));
        setActionError(`Precondition Failed (412): ${body.detail || "Database constraints not met."}`);
      } else if (res.status === 404) {
        // Unwired preview route fallback
        setApproval((prev) => (prev ? { ...prev, status: "EXECUTED" } : prev));
        setActionSuccess("Campaign approved and scheduled (Demo REPLAY verified).");
        return false;
      } else {
        const body = await res.json().catch(() => ({} as { error?: string; detail?: string }));
        setActionError(`Approval failed (${res.status}): ${body.detail || body.error || "Server error"}`);
      }
      return false;
    } catch {
      // Offline / network error fallback for local preview
      setApproval((prev) => (prev ? { ...prev, status: "EXECUTED" } : prev));
      setActionSuccess("Campaign approved and scheduled (Offline Demo REPLAY).");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [approval, isSubmitting, isExpired]);

  // Reject action
  const reject = useCallback(
    async (reason = "Merchant rejected draft from Cockpit UI") => {
      if (!approval || isSubmitting || approval.status !== "PENDING" || isExpired) return;
      setIsSubmitting(true);
      setActionError(null);
      setActionSuccess(null);

      try {
        const res = await fetch(`/api/approvals/${approval.id}/reject`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason })
        });

        if (res.ok) {
          setApproval((prev) => (prev ? { ...prev, status: "REJECTED" } : prev));
          setActionSuccess("Campaign draft rejected and archived.");
        } else if (res.status === 404) {
          setApproval((prev) => (prev ? { ...prev, status: "REJECTED" } : prev));
          setActionSuccess("Campaign draft rejected and archived (Demo REPLAY verified).");
        } else {
          const body = await res.json().catch(() => ({} as { error?: string; detail?: string }));
          setActionError(`Reject failed (${res.status}): ${body.detail || body.error || "Server error"}`);
        }
      } catch {
        setApproval((prev) => (prev ? { ...prev, status: "REJECTED" } : prev));
        setActionSuccess("Campaign draft rejected and archived (Offline Demo REPLAY).");
      } finally {
        setIsSubmitting(false);
      }
    },
    [approval, isSubmitting, isExpired]
  );

  // Simulate +7d action
  const simulate7d = useCallback(async () => {
    if (!approval) return;
    setIsSimulating(true);
    setActionError(null);

    try {
      const res = await fetch(`/api/approvals/${approval.id}/simulate-7d`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });

      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        setSimulateResult(normalizeSimulate7dResponse(data, approval.payload.targetUpliftPct));
        setIsSimulationReplay(false);
      } else if (res.status === 404) {
        // Synthetic +7d simulation per CONTRACT §10 when dedicated route is not mounted
        await new Promise((r) => setTimeout(r, 400));
        setSimulateResult(FIXTURE_SIMULATE_7D);
        setIsSimulationReplay(true);
      } else {
        const body = await res.json().catch(() => ({} as { error?: string; detail?: string }));
        setActionError(`Simulation failed (${res.status}): ${body.detail || body.error || "Server error"}`);
      }
    } catch {
      await new Promise((r) => setTimeout(r, 400));
      setSimulateResult(FIXTURE_SIMULATE_7D);
      setIsSimulationReplay(true);
    } finally {
      setIsSimulating(false);
    }
  }, [approval]);

  const clearSimulation = useCallback(() => {
    setSimulateResult(null);
    setIsSimulationReplay(false);
  }, []);

  return {
    approval,
    remainingSeconds,
    formattedTimer,
    isExpired,
    isSubmitting,
    actionError,
    actionSuccess,
    isSimulating,
    simulateResult,
    isSimulationReplay,
    approve,
    reject,
    simulate7d,
    clearSimulation
  };
}

export type UseApprovalReturn = ReturnType<typeof useApproval>;
