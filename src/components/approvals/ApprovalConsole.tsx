"use client";

import React, { useState, useMemo } from "react";
import confetti from "canvas-confetti";
import { useApproval } from "@/hooks/useApproval";
import { useSoundboxAudio } from "@/hooks/useSoundboxAudio";
import { SimulateResultCard } from "@/components/approvals/SimulateResultCard";
import { TamperSandbox } from "@/components/approvals/TamperSandbox";
import { FIXTURE_APPROVAL_STATES } from "@/fixtures/contractFixtures";
import { formatPercent, formatINR } from "@/components/ui/formatters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function ApprovalConsole() {
  const {
    approval,
    remainingSeconds,
    formattedTimer,
    isExpired,
    isSubmitting: isSubmittingHook,
    actionError: hookActionError,
    actionSuccess: hookActionSuccess,
    isSimulating,
    simulateResult,
    isSimulationReplay,
    reject,
    simulate7d,
    clearSimulation
  } = useApproval();

  const { playSoundboxChime } = useSoundboxAudio();

  const [copiedHash, setCopiedHash] = useState(false);
  const [showShaTooltip, setShowShaTooltip] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [activePreviewState, setActivePreviewState] = useState<
    "tampered409" | "expired410" | "precondition412" | null
  >(null);

  const [localStatus, setLocalStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [isSubmittingLocal, setIsSubmittingLocal] = useState(false);

  const canonicalPayloadJson = useMemo(() => {
    if (!approval) return "";
    return JSON.stringify(sortKeysDeep(approval.payload));
  }, [approval]);

  if (!approval) {
    return (
      <Card className="border-zinc-800 bg-zinc-900/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2 border-b border-zinc-800/80">
          <CardTitle className="text-sm font-semibold text-zinc-100">
            Human-in-the-Loop Approval Console
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-zinc-500">
          No pending campaign drafts awaiting merchant approval.
        </CardContent>
      </Card>
    );
  }

  const handleCopyHash = () => {
    navigator.clipboard?.writeText(approval.payload_hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleApprove = async () => {
    if (!approval || isSubmittingLocal || approval.status !== "PENDING" || isExpired) return;
    setIsSubmittingLocal(true);
    setLocalError(null);
    setLocalSuccess(null);

    try {
      const res = await fetch(`/api/approvals/${approval.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloadHash: approval.payload_hash })
      });

      if (res.ok) {
        setLocalStatus("EXECUTED");
        setLocalSuccess("Campaign approved and scheduled in Action Engine! Audit entry created.");
        try {
          confetti({ particleCount: 50, spread: 60 });
        } catch {
          // Ignore in non-browser/canvas environments
        }
        playSoundboxChime(approval.payload);
      } else if (res.status === 409) {
        setLocalError("Security Conflict (409): Canonical payload hash mismatch! Precondition tampered.");
      } else if (res.status === 410) {
        setLocalStatus("EXPIRED");
        setLocalError("Expired (410): 15-minute approval window has lapsed.");
      } else if (res.status === 412) {
        const errData = await res.json().catch(() => ({}));
        setLocalError(`Precondition Failed (412): ${errData.detail || "Economic safety guard triggered"}`);
      } else {
        setLocalError(`Approval failed with status ${res.status}`);
      }
    } catch (err: unknown) {
      setLocalError(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSubmittingLocal(false);
    }
  };

  const handleConfirmReject = () => {
    reject(rejectReason || "Merchant rejected draft from Cockpit UI");
    setShowRejectInput(false);
  };

  const displayStatus = localStatus || (isExpired ? "EXPIRED" : approval.status);
  const isPending = displayStatus === "PENDING" && !isExpired;
  const isSubmitting = isSubmittingLocal || isSubmittingHook;
  const actionError = localError || hookActionError;
  const actionSuccess = localSuccess || hookActionSuccess;

  return (
    <div className="space-y-4">
      <Card className="border-zinc-800 bg-zinc-900/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2 border-b border-zinc-800/80">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-blue-400 font-bold text-sm shrink-0">🛡</span>
              <CardTitle className="text-sm font-semibold text-zinc-100 truncate">
                Human-in-the-Loop Approval Console
              </CardTitle>
            </div>
            <Badge
              suppressHydrationWarning
              variant={
                displayStatus === "EXECUTED"
                  ? "success"
                  : displayStatus === "REJECTED" || displayStatus === "EXPIRED"
                  ? "destructive"
                  : "warning"
              }
            >
              {displayStatus}
            </Badge>
          </div>
          <p className="text-[11px] text-zinc-400">
            Zero unapproved writes: Action Engine executes only with hash-verified authorization
          </p>
        </CardHeader>

        <CardContent className="p-3 sm:p-4 space-y-4">
          {/* Countdown Timer Row */}
          <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 text-xs">Approval Window:</span>
              <span
                className={`font-mono text-sm font-bold ${
                  remainingSeconds < 180 ? "text-rose-400 animate-pulse" : "text-amber-400"
                }`}
              >
                ⏱ <span suppressHydrationWarning>{formattedTimer}</span>
              </span>
            </div>
            <span className="text-[10px] text-zinc-500 font-mono">15m TTL policy</span>
          </div>

          {/* SHA-256 Canonical Hash Box + Explainer Tooltip */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-zinc-300">Canonical Payload SHA-256</span>
                <button
                  type="button"
                  onClick={() => setShowShaTooltip((prev) => !prev)}
                  className="h-4 w-4 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 text-[10px] font-bold flex items-center justify-center transition-colors border border-zinc-700/60"
                  title="What is this hash?"
                >
                  ?
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyHash}
                className="text-blue-400 hover:text-blue-300 text-[10px] font-mono"
              >
                {copiedHash ? "✓ Copied" : "Copy Hash"}
              </button>
            </div>

            {showShaTooltip && (
              <div className="rounded-lg bg-blue-950/40 border border-blue-800/50 p-2.5 text-[11px] text-blue-200 space-y-1 animate-fadeIn leading-relaxed">
                <p className="font-medium">
                  Ye hash campaign ko lock karta hai — AI baad mein price ya discount badal nahi sakta.
                </p>
                <p className="text-blue-300/80 text-[10px]">
                  This hash locks the campaign terms; the AI cannot alter them behind your back.
                </p>
              </div>
            )}

            <div className="rounded-lg bg-zinc-950 p-2 border border-zinc-800 font-mono text-[10px] text-zinc-400 break-all select-all">
              {approval.payload_hash}
            </div>
          </div>

          {/* Canonical Payload Summary + Full Canonical JSON */}
          <div className="rounded-lg bg-zinc-950/70 p-3 border border-zinc-800/80 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-zinc-200">Objective:</span>
              <Badge variant="outline" className="text-[10px] text-zinc-400">
                Horizon: {approval.payload.horizonDays} Days
              </Badge>
            </div>
            <p className="text-zinc-300 text-[11px] leading-relaxed break-words">
              {approval.payload.objective}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-800/60 text-[11px]">
              <div>
                <span className="text-zinc-500">Discount Depth:</span>{" "}
                <span className="font-bold text-zinc-200">{formatPercent(approval.payload.discountPct, false)}</span>
              </div>
              <div>
                <span className="text-zinc-500">Target Simulated Lift:</span>{" "}
                <span className="font-bold text-emerald-400">
                  {formatPercent(approval.payload.targetUpliftPct ?? 18.5)}
                </span>
              </div>
              <div className="col-span-2 break-all">
                <span className="text-zinc-500">Product SKUs:</span>{" "}
                <span className="font-mono text-zinc-300">
                  {approval.payload.productIds.join(", ")}
                </span>
              </div>
              <div className="col-span-2 break-all">
                <span className="text-zinc-500">Scheduled Start:</span>{" "}
                <span className="font-mono text-zinc-300">{approval.payload.scheduledStart}</span>
              </div>
            </div>

            {/* Unit Contribution Economics if present */}
            {approval.payload.economics && (
              <div className="mt-2 rounded bg-zinc-900/90 p-2 border border-zinc-800 text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-zinc-400">Offer Economics Gate:</span>
                  <Badge variant={approval.payload.economics.verdict === "APPROVED_AS_DRAFT" ? "success" : "destructive"}>
                    {approval.payload.economics.verdict}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap text-zinc-300 text-[10px]">
                  <span>Unit Contribution: {formatINR(approval.payload.economics.unitContribution)}</span>
                  <span>Breakeven Uplift: {formatPercent(approval.payload.economics.breakevenUpliftPct)}</span>
                </div>
              </div>
            )}

            {/* Full Canonical Sorted JSON Payload */}
            <div className="pt-2 border-t border-zinc-800/60 space-y-1">
              <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                Full Canonical Payload (Sorted JSON)
              </div>
              <pre className="rounded bg-zinc-950 p-2 border border-zinc-800 font-mono text-[10px] text-zinc-400 whitespace-pre-wrap break-all max-h-32 overflow-y-auto select-all">
                {canonicalPayloadJson}
              </pre>
            </div>
          </div>

          {/* Security Gates & Error States (409 / 410 / 412) */}
          <div className="rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="font-semibold text-zinc-300">Audited Security Scenarios:</span>
              <span className="font-mono text-[10px] text-zinc-500">Dual-Gate Hardening</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActivePreviewState((prev) => (prev === "tampered409" ? null : "tampered409"))
                }
                className={`px-2 py-1.5 rounded text-[10px] font-mono border transition-all text-center ${
                  activePreviewState === "tampered409"
                    ? "bg-rose-950/80 border-rose-600 text-rose-200"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {FIXTURE_APPROVAL_STATES.tampered409.label}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActivePreviewState((prev) => (prev === "expired410" ? null : "expired410"))
                }
                className={`px-2 py-1.5 rounded text-[10px] font-mono border transition-all text-center ${
                  activePreviewState === "expired410"
                    ? "bg-amber-950/80 border-amber-600 text-amber-200"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {FIXTURE_APPROVAL_STATES.expired410.label}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActivePreviewState((prev) =>
                    prev === "precondition412" ? null : "precondition412"
                  )
                }
                className={`px-2 py-1.5 rounded text-[10px] font-mono border transition-all text-center ${
                  activePreviewState === "precondition412"
                    ? "bg-purple-950/80 border-purple-600 text-purple-200"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {FIXTURE_APPROVAL_STATES.precondition412.label}
              </button>
            </div>

            {activePreviewState && (
              <div className="rounded bg-zinc-900 p-2 text-[11px] border border-zinc-700/60 animate-fadeIn space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-zinc-200">
                    {FIXTURE_APPROVAL_STATES[activePreviewState].label}
                  </span>
                  <span className="font-mono text-zinc-400">
                    HTTP {FIXTURE_APPROVAL_STATES[activePreviewState].code}
                  </span>
                </div>
                <p className="text-zinc-300 text-[10px] leading-relaxed">
                  {FIXTURE_APPROVAL_STATES[activePreviewState].message}
                </p>
              </div>
            )}
          </div>

          {/* Action Error / Success Alert */}
          {actionError && (
            <div className="rounded-lg bg-rose-950/40 border border-rose-900/50 p-2.5 text-xs text-rose-300 break-words">
              {actionError}
            </div>
          )}
          {actionSuccess && (
            <div className="rounded-lg bg-emerald-950/40 border border-emerald-900/50 p-2.5 text-xs text-emerald-300 break-words">
              {actionSuccess}
            </div>
          )}

          {/* Action Buttons */}
          {isPending ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="success"
                  onClick={handleApprove}
                  loading={isSubmitting}
                  className="w-full"
                >
                  Approve Draft
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setShowRejectInput(true)}
                  disabled={isSubmitting}
                  className="w-full"
                >
                  Reject Draft
                </Button>
              </div>

              {/* Rejection input toggle */}
              {showRejectInput && (
                <div className="rounded-lg bg-zinc-950 p-2.5 border border-zinc-800 space-y-2">
                  <input
                    type="text"
                    placeholder="Rejection reason (e.g. Budget constraint)..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full rounded bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => setShowRejectInput(false)}>
                      Cancel
                    </Button>
                    <Button variant="destructive" size="sm" onClick={handleConfirmReject}>
                      Confirm Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-1 text-xs text-zinc-400 font-medium">
              Draft has reached terminal state: <span className="font-semibold text-zinc-200">{displayStatus}</span>
            </div>
          )}

          {/* Simulate +7d Button & Result Card */}
          <div className="pt-2 border-t border-zinc-800/80">
            <Button
              variant="outline"
              size="sm"
              onClick={simulate7d}
              loading={isSimulating}
              className="w-full text-xs text-emerald-400 hover:text-emerald-300 border-emerald-800/40 hover:bg-emerald-950/20"
            >
              <span>⚡ Simulate +7d Impact</span>
            </Button>

            <SimulateResultCard
              result={simulateResult}
              isReplay={isSimulationReplay}
              onClose={clearSimulation}
            />
          </div>
        </CardContent>
      </Card>

      {/* Educational Tamper Sandbox */}
      <TamperSandbox />
    </div>
  );
}
