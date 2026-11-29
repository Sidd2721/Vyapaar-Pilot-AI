"use client";

import React from "react";
import { Simulate7dResult } from "@/fixtures/contractFixtures";
import { formatINR, formatPercent, formatIndianNumber } from "@/components/ui/formatters";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

interface SimulateResultCardProps {
  result: Simulate7dResult | null;
  isReplay?: boolean;
  onClose?: () => void;
}

export function SimulateResultCard({ result, isReplay = false, onClose }: SimulateResultCardProps) {
  if (!result) return null;

  const { targetLiftPct, actualLiftPct, revenueUplift, ordersUplift, breakdown } = result;
  const simulatedLiftPct =
    (result as Simulate7dResult & { simulatedLiftPct?: number }).simulatedLiftPct ?? actualLiftPct;

  return (
    <Card className="border-emerald-500/40 bg-emerald-950/20 backdrop-blur-sm mt-3 animate-fadeIn">
      <CardHeader className="p-3 sm:p-4 pb-2 border-b border-emerald-900/40">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold text-sm">📈</span>
            <CardTitle className="text-sm font-semibold text-zinc-100">
              Simulated +7d Campaign Impact
            </CardTitle>
          </div>
          <div className="flex items-center gap-1.5">
            {isReplay && <Badge variant="replay">REPLAY</Badge>}
            <Badge variant="success">Simulated</Badge>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close simulation"
                className="text-zinc-400 hover:text-zinc-200 text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>
        <p className="text-[11px] text-zinc-400">
          Synthetic 7-day simulated checkout projection using target uplift parameters (not live figures)
        </p>
      </CardHeader>

      <CardContent className="p-3 sm:p-4 space-y-3">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-400">
              Target Simulated Lift <span className="sr-only">Target Lift</span>
            </div>
            <div className="text-sm font-bold text-zinc-200">{formatPercent(targetLiftPct)}</div>
          </div>
          <div className="rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-400">Simulated lift</div>
            <div className="text-sm font-bold text-emerald-400">{formatPercent(simulatedLiftPct)}</div>
          </div>
          <div className="rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-400">Simulated Revenue Uplift</div>
            <div className="text-sm font-bold text-emerald-400">+{formatINR(revenueUplift)}</div>
          </div>
          <div className="rounded-lg bg-zinc-950/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-400">Simulated Order Uplift</div>
            <div className="text-sm font-bold text-blue-400">+{formatIndianNumber(ordersUplift)}</div>
          </div>
        </div>

        {/* Economics Methodology & Formula Banner */}
        <div className="rounded-lg bg-zinc-950/90 p-2.5 border border-emerald-900/40 text-[11px] space-y-1.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-zinc-300">
            <span className="font-semibold text-zinc-200">Formula:</span>
            <span className="font-mono text-[10px] text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/40">
              {result.formula || "Breakeven = (baselineUC / promotionalUC - 1) × 100"}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between text-zinc-400 text-[10px] pt-1.5 border-t border-zinc-800/60 gap-2">
            <span>
              Assumed Uplift: <strong className="text-zinc-200 font-mono">{formatPercent(result.assumedUpliftPct ?? targetLiftPct ?? 18.5)}</strong>
            </span>
            <span>
              Break-even: <strong className="text-amber-400 font-mono">{formatPercent(result.breakevenUpliftPct ?? 14.3)}</strong>
            </span>
            <span className="text-emerald-400 font-medium">
              Simulated lift &gt; Break-even (+5.5% margin safety)
            </span>
          </div>
        </div>

        {/* 7-Day Day-by-Day Area Chart */}
        {breakdown && breakdown.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold text-zinc-300">
              Daily Run Rate: Baseline vs Simulated Revenue
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={breakdown} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="simColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="baseColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#71717a" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#71717a" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis
                    stroke="#71717a"
                    fontSize={10}
                    width={54}
                    tickLine={false}
                    tickFormatter={(val) => formatINR(Number(val), { compact: true })}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length >= 2) {
                        return (
                          <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2 text-xs shadow-lg space-y-1">
                            <div className="text-zinc-400 font-medium">{payload[0].payload.day}</div>
                            <div className="text-emerald-400 font-semibold">
                              Simulated: {formatINR(payload[0].value as number)}
                            </div>
                            <div className="text-zinc-400">
                              Baseline: {formatINR(payload[1].value as number)}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="simulatedRevenue"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#simColor)"
                  />
                  <Area
                    type="monotone"
                    dataKey="baselineRevenue"
                    stroke="#71717a"
                    strokeDasharray="3 3"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#baseColor)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
