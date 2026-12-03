"use client";

import React from "react";
import { TrendingUp, X } from "lucide-react";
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
  CartesianGrid,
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
  const breakevenPct = result.breakevenUpliftPct ?? 14.3;
  const assumedPct = result.assumedUpliftPct ?? targetLiftPct ?? 18.5;
  const marginSafetyPct = simulatedLiftPct - breakevenPct;

  return (
    <Card className="border-emerald-500/40 bg-emerald-950/20 backdrop-blur-sm mt-3 animate-fadeIn motion-reduce:animate-none">
      <CardHeader className="p-3 sm:p-4 pb-2 border-b border-emerald-900/40">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            <CardTitle className="text-sm font-semibold text-slate-100">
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
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Synthetic 7-day simulated checkout projection using target uplift parameters (not live figures)
        </p>
      </CardHeader>

      <CardContent className="p-3 sm:p-4 space-y-3">
        {/* KPI Row — 2x2 grid so numbers remain legible inside narrow sidebars */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-[#050814]/85 p-2.5 border border-slate-800">
            <div className="text-[10px] text-slate-400">
              Target Simulated Lift <span className="sr-only">Target Lift</span>
            </div>
            <div className="text-sm font-bold text-slate-100 tabular-nums mt-0.5">
              {formatPercent(targetLiftPct)}
            </div>
          </div>
          <div className="rounded-lg bg-[#050814]/85 p-2.5 border border-slate-800">
            <div className="text-[10px] text-slate-400">Simulated lift</div>
            <div className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
              {formatPercent(simulatedLiftPct)}
            </div>
          </div>
          <div className="rounded-lg bg-[#050814]/85 p-2.5 border border-slate-800">
            <div className="text-[10px] text-slate-400">Simulated Revenue Uplift</div>
            <div className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
              +{formatINR(revenueUplift)}
            </div>
          </div>
          <div className="rounded-lg bg-[#050814]/85 p-2.5 border border-slate-800">
            <div className="text-[10px] text-slate-400">Simulated Order Uplift</div>
            <div className="text-sm font-bold text-[#00BAF2] tabular-nums mt-0.5">
              +{formatIndianNumber(ordersUplift)}
            </div>
          </div>
        </div>

        {/* Economics Methodology & Formula Banner */}
        <div className="rounded-lg bg-[#050814]/90 p-2.5 border border-emerald-900/40 text-[11px] space-y-1.5">
          <div className="flex flex-col gap-1 text-slate-300">
            <span className="font-semibold text-slate-200">Formula:</span>
            <span className="font-mono text-[10px] text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded border border-emerald-800/40 break-all">
              {result.formula || "Breakeven = (baselineUC / promotionalUC - 1) × 100"}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between text-slate-400 text-[10px] pt-1.5 border-t border-slate-800/70 gap-2 tabular-nums">
            <span>
              Assumed Uplift: <strong className="text-slate-200 font-mono">{formatPercent(assumedPct)}</strong>
            </span>
            <span>
              Break-even: <strong className="text-amber-400 font-mono">{formatPercent(breakevenPct)}</strong>
            </span>
            <span className={marginSafetyPct >= 0 ? "text-emerald-400 font-medium" : "text-rose-400 font-medium"}>
              Simulated lift {marginSafetyPct >= 0 ? ">" : "<"} Break-even ({formatPercent(marginSafetyPct)} margin safety)
            </span>
          </div>
        </div>

        {/* 7-Day Day-by-Day Area Chart */}
        {breakdown && breakdown.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold text-slate-300">
              Daily Run Rate: Baseline vs Simulated Revenue
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={breakdown} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="simColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="baseColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#64748b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#64748b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    width={52}
                    tickLine={false}
                    tickFormatter={(val) => formatINR(Number(val), { compact: true })}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length >= 2) {
                        return (
                          <div className="rounded-lg bg-[#050814] border border-slate-800 p-2 text-xs shadow-lg space-y-1 tabular-nums">
                            <div className="text-slate-400 font-medium">{payload[0].payload.day}</div>
                            <div className="text-emerald-400 font-semibold">
                              Simulated: {formatINR(payload[0].value as number)}
                            </div>
                            <div className="text-slate-400">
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
                    stroke="#64748b"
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
