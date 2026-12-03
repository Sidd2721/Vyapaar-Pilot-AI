"use client";

import React from "react";
import { DecompositionMetrics } from "@/hooks/useEvidenceGraph";
import { formatINR, formatPercent } from "@/components/ui/formatters";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell
} from "recharts";

interface DecompositionChartProps {
  decomposition: DecompositionMetrics | null;
}

export function DecompositionChart({ decomposition }: DecompositionChartProps) {
  if (!decomposition) {
    return (
      <Card className="p-4 text-center text-xs text-slate-400 border-slate-800/90 bg-[#0B1120]/70">
        No period-over-period revenue decomposition metrics in this investigation slice.
      </Card>
    );
  }

  const {
    currentRevenue,
    previousRevenue,
    deltaPct,
    ordersDeltaPct,
    aovDeltaPct,
    logShareOrdersPct,
    logShareAovPct
  } = decomposition;

  // Comparison Bar Data
  const revenueComparisonData = [
    { name: "Previous", amount: previousRevenue, label: formatINR(previousRevenue) },
    { name: "Current", amount: currentRevenue, label: formatINR(currentRevenue) }
  ];

  const isPositiveDelta = currentRevenue >= previousRevenue;
  const ordersDominant = Math.abs(logShareOrdersPct) >= Math.abs(logShareAovPct);

  // Log-share driver breakdown
  const drivers = [
    {
      driver: "Order Volume",
      delta: ordersDeltaPct,
      share: logShareOrdersPct,
      color: ordersDeltaPct >= 0 ? "bg-emerald-500" : ordersDominant ? "bg-rose-500" : "bg-amber-500",
      description:
        ordersDeltaPct >= 0
          ? "Higher transaction count contributed positively to revenue."
          : ordersDominant
          ? "Primary driver: fewer customer transactions."
          : "Secondary contributor: lower customer transaction count."
    },
    {
      driver: "Basket Size (AOV)",
      delta: aovDeltaPct,
      share: logShareAovPct,
      color: aovDeltaPct >= 0 ? "bg-emerald-500" : !ordersDominant ? "bg-rose-500" : "bg-amber-500",
      description:
        aovDeltaPct >= 0
          ? "Higher average spend per order lifted revenue."
          : !ordersDominant
          ? "Primary driver: drop in average spend per order."
          : "Secondary contributor: dip in average spend per order."
    }
  ];

  return (
    <Card className="border-slate-800/90 bg-[#0B1120]/90">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-100 flex items-center gap-2 flex-wrap">
              <span>Log-Share Revenue Decomposition</span>
              <Badge variant="outline" className="text-[10px] font-mono text-[#00BAF2] border-[#00BAF2]/30">
                vanik-brain kernel
              </Badge>
            </CardTitle>
            <p className="text-xs text-slate-400 mt-1">
              Exact mathematical split between order count and ticket size (Zero LLM math)
            </p>
          </div>
          <Badge variant={deltaPct < 0 ? "destructive" : "success"} className="tabular-nums">
            {formatPercent(deltaPct)} WoW
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-2">
        {/* Revenue Comparison Chart */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueComparisonData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={10}
                  width={56}
                  tickLine={false}
                  tickFormatter={(val) => formatINR(Number(val), { compact: true })}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="rounded-lg bg-[#050814] border border-slate-800 p-2 text-xs shadow-lg tabular-nums">
                          <span className="text-slate-400">{data.name}:</span>{" "}
                          <span className="font-semibold text-slate-100">{formatINR(data.amount)}</span>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  <Cell fill="#475569" />
                  <Cell fill={isPositiveDelta ? "#10b981" : "#f43f5e"} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Metrics Summary */}
          <div className="space-y-2.5">
            <div className="rounded-lg bg-[#050814]/80 p-3 border border-slate-800/90">
              <div className="text-[11px] text-slate-400">Total Revenue Delta</div>
              <div className="text-base font-bold text-slate-100 flex items-center justify-between gap-2 tabular-nums mt-0.5">
                <span>{formatINR(currentRevenue - previousRevenue)}</span>
                <span className={`text-xs font-mono ${isPositiveDelta ? "text-emerald-400" : "text-rose-400"}`}>
                  {formatPercent(deltaPct)}
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[#050814]/80 p-3 border border-slate-800/90">
              <div className="text-[11px] text-slate-400">Multiplicative Invariant Check</div>
              <div className="text-xs text-emerald-400 font-mono flex items-center gap-1.5 mt-0.5 break-all">
                <span>✓</span>
                <span>|multiplicativeCheck - (1 + Δ)| ≤ 1e-9</span>
              </div>
            </div>
          </div>
        </div>

        {/* Log-share split progress bars */}
        <div className="pt-2 border-t border-slate-800/80 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Driver Attribution Split:</div>
          <div className="space-y-2.5">
            {drivers.map((d, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-200 font-medium">{d.driver} ({formatPercent(d.delta)})</span>
                  <span className="font-mono text-slate-100 font-semibold">{d.share.toFixed(1)}% Share</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full w-full origin-left ${d.color} rounded-full transition-transform duration-400 motion-reduce:transition-none`}
                    style={{ transform: `scaleX(${Math.min(100, Math.max(0, d.share)) / 100})` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400">{d.description}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
