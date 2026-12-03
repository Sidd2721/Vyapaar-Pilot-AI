"use client";

import React, { useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Activity, GitBranch, BellRing, ShieldCheck } from "lucide-react";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { UseApprovalReturn } from "@/hooks/useApproval";
import { RadarStatusInfo } from "@/components/radar/GrowthRadar";
import { formatINR, formatPercent, formatIndianNumber } from "@/components/ui/formatters";
import { Badge } from "@/components/ui/badge";

interface CockpitKpiStripProps {
  streamedNodes: EvidenceNode[];
  toolCallsCount: number;
  isReplay: boolean;
  radarStatus: RadarStatusInfo;
  approvalState: UseApprovalReturn;
}

const SNAPPY_SPRING = { type: "spring" as const, damping: 26, stiffness: 320 };

interface MorphingValueProps {
  valueKey: string;
  children: React.ReactNode;
  prefersReduced: boolean;
  className?: string;
}

function MorphingKpiValue({
  valueKey,
  children,
  prefersReduced,
  className = "",
}: MorphingValueProps) {
  return (
    <div className="relative overflow-hidden min-h-[22px] flex items-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={valueKey}
          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
          transition={prefersReduced ? { duration: 0 } : SNAPPY_SPRING}
          className={className}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function CockpitKpiStrip({
  streamedNodes,
  toolCallsCount,
  isReplay,
  radarStatus,
  approvalState,
}: CockpitKpiStripProps) {
  const prefersReduced = useReducedMotion() ?? false;

  const metricSummary = useMemo(() => {
    for (const node of streamedNodes) {
      const p = node.payload as Record<string, unknown> | undefined;
      if (p && typeof p.currentRevenue === "number") {
        return {
          currentRevenue: Number(p.currentRevenue),
          deltaPct: typeof p.deltaPct === "number" ? Number(p.deltaPct) : null,
          logShareOrdersPct:
            typeof p.logShareOrdersPct === "number" ? Number(p.logShareOrdersPct) : null,
          logShareAovPct:
            typeof p.logShareAovPct === "number" ? Number(p.logShareAovPct) : null,
        };
      }
    }
    return null;
  }, [streamedNodes]);

  const approvalDisplayStatus = approvalState.isExpired
    ? "EXPIRED"
    : approvalState.approval?.status ?? "IDLE";

  const simResult = approvalState.simulateResult;
  const simulatedLift =
    simResult !== null
      ? (simResult.simulatedLiftPct ?? simResult.actualLiftPct)
      : null;

  const revenueKey = metricSummary
    ? `rev-${metricSummary.currentRevenue}-${metricSummary.deltaPct ?? "none"}`
    : "rev-awaiting";

  const evidenceKey = `evid-${streamedNodes.length}-${toolCallsCount}`;
  const radarKey = radarStatus.isLoading
    ? "radar-loading"
    : `radar-${radarStatus.count}-${radarStatus.isDemoData ? "demo" : "live"}`;
  const actionKey = simResult
    ? `sim-${simulatedLift}-${simResult.revenueUplift}`
    : `appr-${approvalDisplayStatus}-${approvalState.approval?.payload.discountPct ?? 0}`;

  return (
    <section
      aria-label="Cockpit Live KPI Summary"
      data-testid="cockpit-kpi-strip"
      className="border-b border-slate-800/90 bg-[#0B1120]/70 px-3 sm:px-4 py-2 shrink-0"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {/* KPI 1: Revenue Snapshot from active stream */}
        <div className="min-h-[60px] rounded-xl border border-slate-800/90 bg-[#050814]/85 px-3 py-2 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <Activity className="w-3 h-3 text-[#00BAF2] shrink-0" />
              <span className="truncate">Period Revenue</span>
            </span>
            {isReplay && (
              <Badge variant="replay" className="text-[9px] px-1.5 py-0">
                REPLAY
              </Badge>
            )}
          </div>
          <MorphingKpiValue
            valueKey={revenueKey}
            prefersReduced={prefersReduced}
            className="flex items-baseline gap-2 tabular-nums"
          >
            {metricSummary ? (
              <>
                <span className="text-sm font-bold text-slate-100">
                  {formatINR(metricSummary.currentRevenue)}
                </span>
                {metricSummary.deltaPct !== null && (
                  <span
                    className={`text-[11px] font-mono font-semibold ${
                      metricSummary.deltaPct < 0 ? "text-rose-400" : "text-emerald-400"
                    }`}
                  >
                    {formatPercent(metricSummary.deltaPct)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs font-medium text-slate-500">Awaiting query</span>
            )}
          </MorphingKpiValue>
        </div>

        {/* KPI 2: Evidence Graph & Tool Calls */}
        <div className="min-h-[60px] rounded-xl border border-slate-800/90 bg-[#050814]/85 px-3 py-2 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <GitBranch className="w-3 h-3 text-[#00BAF2] shrink-0" />
              <span className="truncate">Evidence DAG</span>
            </span>
            <span className="font-mono text-[9px] text-slate-500 shrink-0">citationGate</span>
          </div>
          <MorphingKpiValue
            valueKey={evidenceKey}
            prefersReduced={prefersReduced}
            className="flex items-baseline gap-2 tabular-nums"
          >
            <span className="text-sm font-bold text-slate-100">
              {formatIndianNumber(streamedNodes.length)} Nodes
            </span>
            <span className="text-[11px] font-mono text-[#00BAF2]">
              {formatIndianNumber(toolCallsCount)} tools
            </span>
          </MorphingKpiValue>
        </div>

        {/* KPI 3: Growth Radar Anomalies */}
        <div className="min-h-[60px] rounded-xl border border-slate-800/90 bg-[#050814]/85 px-3 py-2 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <BellRing className="w-3 h-3 text-rose-400 shrink-0" />
              <span className="truncate">Growth Radar</span>
            </span>
            {radarStatus.isDemoData && (
              <span className="text-[9px] font-mono text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-full px-1.5 py-0 shrink-0">
                demo data
              </span>
            )}
          </div>
          <MorphingKpiValue
            valueKey={radarKey}
            prefersReduced={prefersReduced}
            className="flex items-baseline gap-2 tabular-nums"
          >
            {radarStatus.isLoading && radarStatus.count === 0 ? (
              <span className="inline-block h-4 w-20 rounded bg-slate-800/80 animate-pulse motion-reduce:animate-none" />
            ) : (
              <>
                <span className="text-sm font-bold text-slate-100">
                  {formatIndianNumber(radarStatus.count)} Flagged
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {radarStatus.isDemoData ? "fallback" : "robust-z"}
                </span>
              </>
            )}
          </MorphingKpiValue>
        </div>

        {/* KPI 4: Approval Status / Simulated +7d Uplift */}
        <div className="min-h-[60px] rounded-xl border border-slate-800/90 bg-[#050814]/85 px-3 py-2 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <ShieldCheck className="w-3 h-3 text-[#CCFF00] shrink-0" />
              <span className="truncate">
                {simResult ? "Simulated +7d" : "Action Gate"}
              </span>
            </span>
            {simResult ? (
              <Badge variant="success" className="text-[9px] px-1.5 py-0">
                Simulated
              </Badge>
            ) : (
              <span
                suppressHydrationWarning
                className="font-mono text-[9px] text-slate-400 tabular-nums shrink-0"
              >
                {approvalDisplayStatus === "PENDING" ? approvalState.formattedTimer : approvalDisplayStatus}
              </span>
            )}
          </div>
          <MorphingKpiValue
            valueKey={actionKey}
            prefersReduced={prefersReduced}
            className="flex items-baseline gap-2 tabular-nums"
          >
            {simResult && simulatedLift !== null ? (
              <>
                <span className="text-sm font-bold text-emerald-400">
                  {formatPercent(simulatedLift)}
                </span>
                <span className="text-[11px] font-mono text-slate-300">
                  +{formatINR(simResult.revenueUplift)}
                </span>
              </>
            ) : approvalState.approval ? (
              <>
                <span
                  suppressHydrationWarning
                  className={`text-sm font-bold ${
                    approvalDisplayStatus === "EXECUTED"
                      ? "text-emerald-400"
                      : approvalDisplayStatus === "EXPIRED" || approvalDisplayStatus === "REJECTED"
                      ? "text-rose-400"
                      : "text-amber-300"
                  }`}
                >
                  {approvalDisplayStatus}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {formatPercent(approvalState.approval.payload.discountPct, false)} off
                </span>
              </>
            ) : (
              <span className="text-xs font-medium text-slate-500">No active draft</span>
            )}
          </MorphingKpiValue>
        </div>
      </div>
    </section>
  );
}
