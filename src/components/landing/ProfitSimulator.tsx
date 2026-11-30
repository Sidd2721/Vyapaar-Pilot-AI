"use client";

import { useState, useMemo } from "react";
import { evaluateOffer } from "@/lib/vanik-brain/evaluateOffer";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { ProfitCurveChart } from "./ProfitCurveChart";

export function ProfitSimulator() {
  const [price] = useState<number>(120);
  const [unitCost] = useState<number>(80);
  const [discount, setDiscount] = useState<number>(10);
  const baselineUnits = 100;

  // Real client-side evaluation using pure TS kernel from @/lib/vanik-brain
  const result = useMemo(() => {
    return evaluateOffer({
      price,
      unitCost,
      discount,
      baselineUnits,
      upliftCap: 0.3,
    });
  }, [price, unitCost, discount]);

  return (
    <section id="simulator" className="py-8 px-4 max-w-4xl mx-auto">
      <div className="text-center space-y-2 mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30">
          <span>Deterministic Economics</span>
          <span>•</span>
          <span>Zero LLM Math</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          Interactive Profit & Elasticity Simulator
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
          Test any promotion discount depth. Evaluated in real-time by the pure TypeScript{" "}
          <span className="text-[#00BAF2] font-semibold">vanik-brain kernel</span> against unit margin and elasticity limits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 backdrop-blur-xl shadow-2xl">
        {/* Controls */}
        <div className="md:col-span-6 space-y-4">
          <div>
            <div className="flex justify-between text-sm font-medium mb-2">
              <span className="text-zinc-300">Discount per Unit</span>
              <span className="text-[#CCFF00] font-bold text-base" id="discount-display">₹{discount}</span>
            </div>
            <input
              type="range"
              min="0"
              max="35"
              step="1"
              value={discount}
              id="discount-slider"
              data-testid="discount-slider"
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-full h-2.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#CCFF00]"
            />
            <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
              <span>₹0 (0%)</span>
              <span>₹10 (8.3%)</span>
              <span>₹20 (16.7%)</span>
              <span>₹35 (29.2%)</span>
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <button
                type="button"
                id="preset-discount-5"
                data-testid="preset-discount-5"
                onClick={() => setDiscount(5)}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${
                  discount === 5
                    ? "bg-emerald-950 border-emerald-500 text-emerald-300"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                ₹5 (Approved)
              </button>
              <button
                type="button"
                id="preset-discount-10"
                data-testid="preset-discount-10"
                onClick={() => setDiscount(10)}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${
                  discount === 10
                    ? "bg-amber-950 border-amber-500 text-amber-300"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                ₹10 (Boundary)
              </button>
              <button
                type="button"
                id="preset-discount-20"
                data-testid="preset-discount-20"
                onClick={() => setDiscount(20)}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${
                  discount === 20
                    ? "bg-rose-950 border-rose-500 text-rose-300 ring-2 ring-rose-500/30"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                ₹20 (Blocked +100%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800">
              <span className="text-xs text-zinc-400">Base Retail Price</span>
              <div className="text-base font-bold text-white mt-0.5">₹{price}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800">
              <span className="text-xs text-zinc-400">Unit COGS (Cost)</span>
              <div className="text-base font-bold text-white mt-0.5">₹{unitCost}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-950/40 border border-zinc-800/80 text-xs text-zinc-400 space-y-1">
            <div className="font-semibold text-zinc-300">Policy Rules Enforced:</div>
            <div>• Discount depth cap: ≤ 25% of retail price (₹30 max)</div>
            <div>• Elasticity boundary: Capacity max uplift ≤ 30% (+₹9.23 cap)</div>
            <div className="text-[#00BAF2] pt-0.5 font-mono text-[11px]">
              capacity boundary: ₹9.23 at 30% cap
            </div>
          </div>
        </div>

        {/* Live Mathematical Proof Output */}
        <div className="md:col-span-6 flex flex-col justify-between p-5 rounded-xl bg-zinc-950/80 border border-zinc-800/90">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Kernel Evaluation
              </span>
              {result.verdict === "APPROVED_AS_DRAFT" ? (
                <span
                  id="verdict-badge"
                  data-testid="verdict-badge"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> APPROVED_AS_DRAFT
                </span>
              ) : (
                <span
                  id="verdict-badge"
                  data-testid="verdict-badge"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> BLOCKED_ECONOMICS
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 my-5">
              <div>
                <span className="text-xs text-zinc-400">Unit Contribution</span>
                <div
                  id="unit-contribution"
                  data-testid="unit-contribution"
                  className={`text-2xl font-bold mt-1 ${
                    result.unitContribution > 0 ? "text-white" : "text-rose-400"
                  }`}
                >
                  ₹{result.unitContribution}
                </div>
                <span className="text-[10px] text-zinc-500">
                  Price (₹{price}) − Disc (₹{discount}) − Cost (₹{unitCost})
                </span>
              </div>

              <div>
                <span className="text-xs text-zinc-400">Breakeven Volume Uplift</span>
                <div
                  id="breakeven-uplift"
                  data-testid="breakeven-uplift"
                  className={`text-2xl font-bold mt-1 ${
                    result.breakevenUpliftPct <= 30 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {result.breakevenUpliftPct === Infinity
                    ? "∞"
                    : `+${result.breakevenUpliftPct.toFixed(1)}%`}
                </div>
                <span className="text-[10px] text-zinc-500">
                  Required volume gain to protect gross profit
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-800/80">
            <span className="text-xs font-medium text-zinc-400">Economic Reasons:</span>
            <ul className="mt-1 space-y-1 text-xs text-zinc-300">
              {result.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-zinc-500 mt-0.5">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Recharts Profit Frontier & Elasticity Curve */}
      <ProfitCurveChart
        price={price}
        unitCost={unitCost}
        currentDiscount={discount}
        baselineUnits={baselineUnits}
      />
    </section>
  );
}
