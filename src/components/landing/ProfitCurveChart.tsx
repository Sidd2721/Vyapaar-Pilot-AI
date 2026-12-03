"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { evaluateOffer } from "@/lib/vanik-brain/evaluateOffer";

interface ProfitCurveChartProps {
  price: number;
  unitCost: number;
  currentDiscount: number;
  baselineUnits: number;
  capacityBoundaryDMax?: number | null;
}

interface CurvePoint {
  discount: number;
  rawUplift: number;
  uplift: number;
  displayUplift: string;
  verdict: string;
  unitContribution: number;
  isClamped: boolean;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 230;
const PAD = { top: 16, right: 20, bottom: 28, left: 48 };
const PLOT_W = CHART_WIDTH - PAD.left - PAD.right;
const PLOT_H = CHART_HEIGHT - PAD.top - PAD.bottom;

const X_TICKS = [0, 5, 10, 15, 20, 25, 30, 35];
const Y_TICKS = [0, 30, 60, 90, 120];

function xScale(discount: number): number {
  return PAD.left + (discount / 35) * PLOT_W;
}

function yScale(uplift: number): number {
  const clamped = Math.max(0, Math.min(120, uplift));
  return PAD.top + PLOT_H - (clamped / 120) * PLOT_H;
}

export function ProfitCurveChart({
  price,
  unitCost,
  currentDiscount,
  baselineUnits,
  capacityBoundaryDMax,
}: ProfitCurveChartProps) {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion()
  const prefersReducedMotion = useReducedMotion();
  const [hoveredDiscount, setHoveredDiscount] = useState<number | null>(null);

  const chartData = useMemo<CurvePoint[]>(() => {
    const points: CurvePoint[] = [];
    for (let d = 0; d <= 35; d++) {
      const evalResult = evaluateOffer({
        price,
        unitCost,
        discount: d,
        baselineUnits,
        upliftCap: 0.3,
      });

      const rawUplift = evalResult.breakevenUpliftPct;
      const isClamped =
        evalResult.verdict === "NEEDS_PARAMS"
          ? false
          : rawUplift === Infinity || rawUplift > 120;
      const plotUplift =
        evalResult.verdict === "NEEDS_PARAMS"
          ? 0
          : isClamped
          ? 120
          : Number(rawUplift.toFixed(1));
      const displayUplift =
        evalResult.verdict === "NEEDS_PARAMS"
          ? "N/A"
          : isClamped
          ? ">120%"
          : `+${rawUplift.toFixed(1)}%`;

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

  const pathD = useMemo(() => {
    return chartData
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${xScale(pt.discount).toFixed(2)} ${yScale(pt.uplift).toFixed(2)}`)
      .join(" ");
  }, [chartData]);

  const activePoint =
    chartData[hoveredDiscount !== null ? hoveredDiscount : currentDiscount] ?? chartData[0];
  const currentPoint = chartData[currentDiscount] ?? chartData[0];

  const capY = yScale(30);
  const topY = yScale(120);
  const bottomY = yScale(0);
  const currentX = xScale(currentDiscount);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * CHART_WIDTH;
    const rawD = Math.round(((svgX - PAD.left) / PLOT_W) * 35);
    const clampedD = Math.max(0, Math.min(35, rawD));
    setHoveredDiscount(clampedD);
  };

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

      <div className="relative w-full h-56 select-none">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label="Profit frontier and breakeven uplift curve across ₹0 to ₹35 discounts"
          onPointerMove={handleSvgPointerMove}
          onPointerLeave={() => setHoveredDiscount(null)}
        >
          {/* Safe Zone (<= 30%) and Loss Zone (> 30%) */}
          <rect
            x={PAD.left}
            y={capY}
            width={PLOT_W}
            height={bottomY - capY}
            fill="#10b981"
            fillOpacity={0.07}
          />
          <rect
            x={PAD.left}
            y={topY}
            width={PLOT_W}
            height={capY - topY}
            fill="#f43f5e"
            fillOpacity={0.07}
          />

          {/* Horizontal Gridlines & Y-axis Labels */}
          {Y_TICKS.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + PLOT_W}
                  y1={y}
                  y2={y}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />
                <text
                  x={PAD.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {tick >= 120 ? ">120%" : `+${tick}%`}
                </text>
              </g>
            );
          })}

          {/* X-axis Ticks */}
          {X_TICKS.map((tick) => {
            const x = xScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  x2={x}
                  y1={bottomY}
                  y2={bottomY + 4}
                  stroke="#334155"
                />
                <text
                  x={x}
                  y={bottomY + 17}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  ₹{tick}
                </text>
              </g>
            );
          })}

          {/* 30% Elasticity Cap Reference Line */}
          <line
            x1={PAD.left}
            x2={PAD.left + PLOT_W}
            y1={capY}
            y2={capY}
            stroke="#f43f5e"
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />

          {/* Current Discount Reference Line */}
          <line
            x1={currentX}
            x2={currentX}
            y1={topY}
            y2={bottomY}
            stroke="#CCFF00"
            strokeWidth={2}
            strokeOpacity={0.85}
          />

          {/* Hovered Crosshair Line */}
          {hoveredDiscount !== null && hoveredDiscount !== currentDiscount && (
            <line
              x1={xScale(hoveredDiscount)}
              x2={xScale(hoveredDiscount)}
              y1={topY}
              y2={bottomY}
              stroke="#00BAF2"
              strokeWidth={1}
              strokeDasharray="2 2"
              strokeOpacity={0.7}
            />
          )}

          {/* Profit Frontier Curve (pathLength 0 -> 1 on first view) */}
          <motion.path
            d={pathD}
            fill="none"
            stroke="#00BAF2"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={
              prefersReducedMotion
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0.35 }
            }
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
            }
          />

          {/* Active Current Point Marker */}
          {currentPoint && (
            <circle
              cx={xScale(currentPoint.discount)}
              cy={yScale(currentPoint.uplift)}
              r={4.5}
              fill="#CCFF00"
              stroke="#050814"
              strokeWidth={1.5}
            />
          )}

          {/* Hovered Point Marker */}
          {hoveredDiscount !== null && activePoint && (
            <circle
              cx={xScale(activePoint.discount)}
              cy={yScale(activePoint.uplift)}
              r={4}
              fill="#00BAF2"
              stroke="#050814"
              strokeWidth={1.5}
            />
          )}
        </svg>

        {/* Interactive Readout / Hover Tooltip */}
        {hoveredDiscount !== null && activePoint && (
          <div className="pointer-events-none absolute top-2 right-2 rounded-lg bg-[#050814]/95 border border-slate-700/90 p-2.5 shadow-xl text-xs space-y-1 z-10">
            <div className="font-semibold text-slate-200 tabular-nums">
              Discount: ₹{activePoint.discount}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Required Uplift:</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  activePoint.verdict === "APPROVED_AS_DRAFT"
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {activePoint.displayUplift}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Unit Contribution:</span>
              <span className="font-mono text-slate-200 font-bold tabular-nums">
                ₹{activePoint.unitContribution}
              </span>
            </div>
            <div className="pt-1 border-t border-slate-800 text-[10px]">
              <span
                className={`px-1.5 py-0.5 rounded font-mono font-semibold ${
                  activePoint.verdict === "APPROVED_AS_DRAFT"
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-rose-500/15 text-rose-400"
                }`}
              >
                {activePoint.verdict}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80 tabular-nums flex-wrap gap-2">
        <span className="text-[#00BAF2]">
          {capacityBoundaryDMax != null
            ? `capacity boundary: ₹${capacityBoundaryDMax.toFixed(2)} at 30% cap`
            : "30% elasticity cap enforced by vanik-brain kernel"}
        </span>
        <span>
          Current: ₹{currentDiscount} discount ({currentPoint?.displayUplift ?? "—"})
        </span>
      </div>
    </div>
  );
}
