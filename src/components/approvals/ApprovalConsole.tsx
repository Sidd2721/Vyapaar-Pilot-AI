"use client";

import React, { useState, useMemo } from "react";
import {
  ShieldCheck,
  Clock,
  HelpCircle,
  Copy,
  Check,
  Zap,
  Volume2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useApproval, UseApprovalReturn } from "@/hooks/useApproval";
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

interface ApprovalConsoleProps {
  approvalState?: UseApprovalReturn;
}

export function ApprovalConsole({ approvalState }: ApprovalConsoleProps) {
  const fallbackState = useApproval();
  const {
    approval,
    remainingSeconds,
    formattedTimer,
    isExpired,
    isSubmitting,
    actionError,
    actionSuccess,
    canRetry,
    isSimulating,
    simulateResult,
    isSimulationReplay,
    approve,
    reject,
    retry,
    simulate7d,
    clearSimulation
  } = approvalState ?? fallbackState;

  const { playSoundboxChime } = useSoundboxAudio();

  const [copiedHash, setCopiedHash] = useState(false);
  const [showShaTooltip, setShowShaTooltip] = useState(false);
  const [showCanonicalJson, setShowCanonicalJson] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [activePreviewState, setActivePreviewState] = useState<
    "tampered409" | "expired410" | "precondition412" | null
  >(null);

  const canonicalPayloadJson = useMemo(() => {
    if (!approval) return "";
    return JSON.stringify(sortKeysDeep(approval.payload));
  }, [approval]);

  if (!approval) {
    return (
      <Card className="border-slate-800/90 bg-[#0B1120]/90 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2 border-b border-slate-800/80">
          <CardTitle className="text-sm font-semibold text-slate-100">
            Human-in-the-Loop Approval Console
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-slate-500">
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
    const approved = await approve();
    if (approved) {
      playSoundboxChime(approval.payload);
    }
  };

  const handleRetry = async () => {
    const approved = await retry();
    if (approved) {
      playSoundboxChime(approval.payload);
    }
  };

  const handleConfirmReject = () => {
    void reject(rejectReason || "Merchant rejected draft from Cockpit UI");
    setShowRejectInput(false);
  };

  const displayStatus = isExpired ? "EXPIRED" : approval.status;
  const isPending = displayStatus === "PENDING" && !isExpired;

  return (
    <div className="space-y-4">
      <Card className="border-slate-800/90 bg-[#0B1120]/90 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2.5 border-b border-slate-800/80">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#00BAF2] shrink-0" />
              <CardTitle className="text-sm font-semibold text-slate-100 truncate">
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
          <p className="text-[11px] text-slate-400">
            Zero unapproved writes: Action Engine executes only with hash-verified authorization
          </p>
        </CardHeader>

        <CardContent className="p-3 sm:p-4 space-y-3.5">
          {/* Countdown Timer Row */}
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#050814]/90 p-2.5 border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-xs">Approval Window:</span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums ${
                  remainingSeconds < 180 ? "text-rose-400 animate-pulse motion-reduce:animate-none" : "text-amber-400"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span suppressHydrationWarning>{formattedTimer}</span>
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">15m TTL policy</span>
          </div>

          {/* SHA-256 Canonical Hash Box + Explainer Tooltip */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-300">Canonical Payload SHA-256</span>
                <button
                  type="button"
                  onClick={() => setShowShaTooltip((prev) => !prev)}
                  className="text-slate-400 hover:text-[#00BAF2] transition-colors cursor-pointer"
                  title="What is this hash?"
                  aria-label="Explain SHA-256 hash"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyHash}
                className="inline-flex items-center gap-1 text-[#00BAF2] hover:text-[#CCFF00] text-[10px] font-mono cursor-pointer transition-colors"
              >
                {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedHash ? "Copied" : "Copy Hash"}</span>
              </button>
            </div>

            {showShaTooltip && (
              <div className="rounded-lg bg-[#002970]/40 border border-[#00BAF2]/30 p-2.5 text-[11px] text-slate-200 space-y-1 animate-fadeIn motion-reduce:animate-none leading-relaxed">
                <p className="font-medium">
                  Ye hash campaign ko lock karta hai — AI baad mein price ya discount badal nahi sakta.
                </p>
                <p className="text-[#00BAF2]/90 text-[10px]">
                  This hash locks the campaign terms; the AI cannot alter them behind your back.
                </p>
              </div>
            )}

            <div className="rounded-lg bg-[#050814] p-2 border border-slate-800 font-mono text-[10px] text-slate-400 break-all select-all">
              {approval.payload_hash}
            </div>
          </div>

          {/* Canonical Payload Summary + Collapsible Full Canonical JSON */}
          <div className="rounded-xl bg-[#050814]/80 p-3 border border-slate-800/90 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-slate-200">Objective</span>
              <Badge variant="outline" className="text-[10px] text-slate-400 font-mono">
                Horizon: {approval.payload.horizonDays} Days
              </Badge>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed break-words">
              {approval.payload.objective}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/70 text-[11px] tabular-nums">
              <div>
                <span className="text-slate-500">Discount Depth:</span>{" "}
                <span className="font-bold text-slate-100">{formatPercent(approval.payload.discountPct, false)}</span>
              </div>
              <div>
                <span className="text-slate-500">Target Lift:</span>{" "}
                <span className="font-bold text-emerald-400">
                  {formatPercent(approval.payload.targetUpliftPct ?? 18.5)}
                </span>
              </div>
              <div className="col-span-2 break-all">
                <span className="text-slate-500">Product SKUs:</span>{" "}
                <span className="font-mono text-slate-300">
                  {approval.payload.productIds.join(", ")}
                </span>
              </div>
              <div className="col-span-2 break-all">
                <span className="text-slate-500">Scheduled Start:</span>{" "}
                <span className="font-mono text-slate-300">{approval.payload.scheduledStart}</span>
              </div>
            </div>

            {/* Unit Contribution Economics if present */}
            {approval.payload.economics && (
              <div className="mt-2 rounded-lg bg-[#0B1120] p-2.5 border border-slate-800 text-[11px] space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-slate-400">Offer Economics Gate:</span>
                  <Badge variant={approval.payload.economics.verdict === "APPROVED_AS_DRAFT" ? "success" : "destructive"}>
                    {approval.payload.economics.verdict}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap text-slate-300 text-[10px] tabular-nums">
                  <span>Unit Contribution: {formatINR(approval.payload.economics.unitContribution)}</span>
                  <span>Breakeven Uplift: {formatPercent(approval.payload.economics.breakevenUpliftPct)}</span>
                </div>
              </div>
            )}

            {/* Collapsible Full Canonical Sorted JSON Payload */}
            <div className="pt-2 border-t border-slate-800/70 space-y-1.5">
              <button
                type="button"
                onClick={() => setShowCanonicalJson((prev) => !prev)}
                className="w-full flex items-center justify-between text-[10px] font-semibold text-slate-400 hover:text-slate-200 uppercase tracking-wider cursor-pointer transition-colors"
              >
                <span>Full Canonical Payload (Sorted JSON)</span>
                {showCanonicalJson ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              {showCanonicalJson && (
                <pre className="rounded-lg bg-[#050814] p-2 border border-slate-800 font-mono text-[10px] text-slate-400 whitespace-pre-wrap break-all max-h-36 overflow-y-auto select-all animate-fadeIn motion-reduce:animate-none">
                  {canonicalPayloadJson}
                </pre>
              )}
            </div>
          </div>

          {/* Security Gates & Error States (409 / 410 / 412) */}
          <div className="rounded-xl bg-[#050814]/85 p-2.5 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-semibold text-slate-300">Audited Security Scenarios</span>
              <span className="font-mono text-[10px] text-slate-500">Dual-Gate</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActivePreviewState((prev) => (prev === "tampered409" ? null : "tampered409"))
                }
                className={`flex-1 min-w-[92px] px-2 py-1.5 rounded-md text-[10px] font-mono border cursor-pointer transition-colors motion-reduce:transition-none text-center ${
                  activePreviewState === "tampered409"
                    ? "bg-rose-950/80 border-rose-500 text-rose-200"
                    : "bg-[#0B1120] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                {FIXTURE_APPROVAL_STATES.tampered409.label}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActivePreviewState((prev) => (prev === "expired410" ? null : "expired410"))
                }
                className={`flex-1 min-w-[92px] px-2 py-1.5 rounded-md text-[10px] font-mono border cursor-pointer transition-colors motion-reduce:transition-none text-center ${
                  activePreviewState === "expired410"
                    ? "bg-amber-950/80 border-amber-500 text-amber-200"
                    : "bg-[#0B1120] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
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
                className={`w-full px-2 py-1.5 rounded-md text-[10px] font-mono border cursor-pointer transition-colors motion-reduce:transition-none text-center ${
                  activePreviewState === "precondition412"
                    ? "bg-purple-950/80 border-purple-500 text-purple-200"
                    : "bg-[#0B1120] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                {FIXTURE_APPROVAL_STATES.precondition412.label}
              </button>
            </div>

            {activePreviewState && (
              <div className="rounded-lg bg-[#0B1120] p-2.5 text-[11px] border border-slate-700/70 animate-fadeIn motion-reduce:animate-none space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-slate-200">
                    {FIXTURE_APPROVAL_STATES[activePreviewState].label}
                  </span>
                  <span className="font-mono text-slate-400">
                    HTTP {FIXTURE_APPROVAL_STATES[activePreviewState].code}
                  </span>
                </div>
                <p className="text-slate-300 text-[10px] leading-relaxed">
                  {FIXTURE_APPROVAL_STATES[activePreviewState].message}
                </p>
              </div>
            )}
          </div>

          {/* Action Error / Success Alert */}
          {actionError && (
            <div
              role="alert"
              className="rounded-lg bg-rose-950/40 border border-rose-900/50 p-2.5 text-xs text-rose-300 space-y-2 break-words"
            >
              <div>{actionError}</div>
              {canRetry && isPending && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  disabled={isSubmitting}
                  className="h-7 px-2.5 text-[11px] border-rose-700/60 text-rose-200 hover:bg-rose-900/40"
                >
                  Retry
                </Button>
              )}
            </div>
          )}
          {actionSuccess && (
            <div className="rounded-lg bg-emerald-950/40 border border-emerald-900/50 p-2.5 text-xs text-emerald-300 space-y-2 break-words">
              <div>{actionSuccess}</div>
              {displayStatus === "EXECUTED" && (
                <button
                  type="button"
                  onClick={() => playSoundboxChime(approval.payload)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#CCFF00] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Replay Soundbox Confirmation</span>
                </button>
              )}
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
                <div className="rounded-lg bg-[#050814] p-2.5 border border-slate-800 space-y-2 animate-fadeIn motion-reduce:animate-none">
                  <input
                    type="text"
                    placeholder="Rejection reason (e.g. Budget constraint)..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500"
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
            <div className="text-center py-1 text-xs text-slate-400 font-medium">
              Draft has reached terminal state: <span className="font-semibold text-slate-100">{displayStatus}</span>
            </div>
          )}

          {/* Simulate +7d Button & Result Card */}
          <div className="pt-2 border-t border-slate-800/80">
            <Button
              variant="outline"
              size="sm"
              onClick={simulate7d}
              loading={isSimulating}
              className="w-full text-xs text-[#CCFF00] hover:text-[#CCFF00] border-[#CCFF00]/30 hover:bg-[#CCFF00]/10"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Simulate +7d Impact</span>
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
