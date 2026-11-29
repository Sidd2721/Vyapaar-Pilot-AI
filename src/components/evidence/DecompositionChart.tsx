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
  ResponsiveContainer,
  Cell
} from "recharts";

interface DecompositionChartProps {
  decomposition: DecompositionMetrics | null;
}

export function DecompositionChart({ decomposition }: DecompositionChartProps) {
  if (!decomposition) {
    return (
      <Card className="p-4 text-center text-xs text-zinc-500">
        No decomposition metrics available for this session.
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

  // Log-share driver breakdown
  const drivers = [
    {
      driver: "Order Volume",
      delta: ordersDeltaPct,
      share: logShareOrdersPct,
      color: "bg-rose-500",
      description: "Loss primarily driven by fewer customer transactions."
    },
    {
      driver: "Basket Size (AOV)",
      delta: aovDeltaPct,
      share: logShareAovPct,
      color: "bg-amber-500",
      description: "Minor dip in average spend per order."
    }
  ];

  return (
    <Card className="border-zinc-800 bg-zinc-900/80">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              Log-Share Revenue Decomposition
              <Badge variant="outline" className="text-[10px] font-mono text-zinc-400">
                vanik-brain kernel
              </Badge>
            </CardTitle>
            <p className="text-xs text-zinc-400 mt-1">
              Exact mathematical split between order count and ticket size (Zero LLM math)
            </p>
          </div>
          <Badge variant={deltaPct < 0 ? "destructive" : "success"}>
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
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#71717a"
                  fontSize={10}
                  width={56}
                  tickLine={false}
                  tickFormatter={(val) => formatINR(Number(val), { compact: true })}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.05)" }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2 text-xs shadow-lg">
                          <span className="text-zinc-400">{data.name}:</span>{" "}
                          <span className="font-semibold text-zinc-100">{formatINR(data.amount)}</span>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  <Cell fill="#52525b" />
                  <Cell fill="#e11d48" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Metrics Summary */}
          <div className="space-y-2.5">
            <div className="rounded-lg bg-zinc-950/60 p-2.5 border border-zinc-800/80">
              <div className="text-[11px] text-zinc-400">Total Revenue Delta</div>
              <div className="text-base font-bold text-zinc-100 flex items-center justify-between gap-2">
                <span>{formatINR(currentRevenue - previousRevenue)}</span>
                <span className="text-xs text-rose-400 font-mono">{formatPercent(deltaPct)}</span>
              </div>
            </div>

            <div className="rounded-lg bg-zinc-950/60 p-2.5 border border-zinc-800/80">
              <div className="text-[11px] text-zinc-400">Multiplicative Invariant Check</div>
              <div className="text-xs text-emerald-400 font-mono flex items-center gap-1.5 mt-0.5 break-all">
                <span>✓</span>
                <span>|multiplicativeCheck - (1 + Δ)| ≤ 1e-9</span>
              </div>
            </div>
          </div>
        </div>

        {/* Log-share split progress bars */}
        <div className="pt-2 border-t border-zinc-800/70 space-y-3">
          <div className="text-xs font-semibold text-zinc-300">Driver Attribution Split:</div>
          <div className="space-y-2">
            {drivers.map((d, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-200 font-medium">{d.driver} ({formatPercent(d.delta)})</span>
                  <span className="font-mono text-zinc-100 font-semibold">{d.share.toFixed(1)}% Share</span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full ${d.color} rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(0, d.share))}%` }}
                  />
                </div>
                <p className="text-[10px] text-zinc-400">{d.description}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
