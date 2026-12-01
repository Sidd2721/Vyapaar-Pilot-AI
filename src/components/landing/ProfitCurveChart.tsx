"use client";

import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from "recharts";
import { evaluateOffer } from "@/lib/vanik-brain/evaluateOffer";

interface ProfitCurveChartProps {
  price: number;
  unitCost: number;
  currentDiscount: number;
  baselineUnits: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      discount: number;
      displayUplift: string;
      verdict: string;
      unitContribution: number;
    };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const isApproved = data.verdict === "APPROVED_AS_DRAFT";

  return (
    <div className="rounded-lg bg-[#050814] border border-slate-800 p-2.5 shadow-xl text-xs space-y-1">
      <div className="font-semibold text-slate-200 tabular-nums">Discount: ₹{data.discount}</div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Required Uplift:</span>
        <span
          className={`font-mono font-bold tabular-nums ${
            isApproved ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {data.displayUplift}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Unit Contribution:</span>
        <span className="font-mono text-slate-200 font-bold tabular-nums">₹{data.unitContribution}</span>
      </div>
      <div className="pt-1 border-t border-slate-800 text-[10px]">
        <span
          className={`px-1.5 py-0.5 rounded font-mono font-semibold ${
            isApproved
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-rose-500/15 text-rose-400"
          }`}
        >
          {data.verdict}
        </span>
      </div>
    </div>
  );
}

export function ProfitCurveChart({
  price,
  unitCost,
  currentDiscount,
  baselineUnits,
}: ProfitCurveChartProps) {
  const chartData = useMemo(() => {
    const points = [];
    for (let d = 0; d <= 35; d++) {
      const evalResult = evaluateOffer({
        price,
        unitCost,
        discount: d,
        baselineUnits,
        upliftCap: 0.3,
      });

      const rawUplift = evalResult.breakevenUpliftPct;
      const isClamped = rawUplift === Infinity || rawUplift > 120;
      const plotUplift = isClamped ? 120 : Number(rawUplift.toFixed(1));
      const displayUplift = isClamped ? ">120%" : `+${rawUplift.toFixed(1)}%`;

      points.push({
        discount: d,
        rawUplift,
        uplift: plotUplift,
        displayUplift,
        verdict: evalResult.verdict,
        unitContribution: evalResult.unitContribution,
        isClamped,
      });
    }
    return points;
  }, [price, unitCost, baselineUnits]);

  return (
    <div className="w-full mt-6 p-5 rounded-2xl bg-[#0B1120]/90 border border-slate-800/90 space-y-3 shadow-xl">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Profit Frontier &amp; Elasticity Curve
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Breakeven volume uplift required to prevent profit erosion across discount depths.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Safe Zone (≤30%)
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Loss Zone (&gt;30%)
          </span>
        </div>
      </div>

      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <ReferenceArea y1={0} y2={30} fill="#10b981" fillOpacity={0.07} />
            <ReferenceArea y1={30} y2={120} fill="#f43f5e" fillOpacity={0.07} />
            <XAxis
              dataKey="discount"
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              ticks={[0, 5, 10, 15, 20, 25, 30, 35]}
              tickFormatter={(v) => `₹${v}`}
            />
            <YAxis
              stroke="#64748b"
              fontSize={10}
              domain={[0, 120]}
              tickLine={false}
              tickFormatter={(v) => (v >= 120 ? ">120%" : `+${v}%`)}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={30}
              stroke="#f43f5e"
              strokeDasharray="3 3"
              strokeWidth={1.5}
            />
            <ReferenceLine
              x={currentDiscount}
              stroke="#CCFF00"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="uplift"
              stroke="#00BAF2"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4, fill: "#CCFF00" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80 tabular-nums">
        <span className="text-[#00BAF2]">capacity boundary: ₹9.23 at 30% cap</span>
        <span>Current: ₹{currentDiscount} discount</span>
      </div>
    </div>
  );
}
