"use client";

import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { evaluateOffer } from "@/lib/vanik-brain/evaluateOffer";
import { SKU_PRESETS, type SkuPreset } from "@/fixtures/showcaseFixtures";
import { ShieldAlert, ShieldCheck, AlertCircle } from "lucide-react";
import { ProfitCurveChart } from "./ProfitCurveChart";

const DEFAULT_SKU: SkuPreset =
  SKU_PRESETS.find((sku) => sku.isDefaultSimulator) ?? SKU_PRESETS[0]!;

export function ProfitSimulator() {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion()
  const prefersReducedMotion = useReducedMotion();

  const [price, setPrice] = useState<number>(DEFAULT_SKU.sellPrice);
  const [unitCost, setUnitCost] = useState<number>(DEFAULT_SKU.unitCost);
  const [discount, setDiscount] = useState<number>(10);
  const baselineUnits = 100;

  const activePreset = useMemo(
    () =>
      SKU_PRESETS.find(
        (sku) => sku.sellPrice === price && sku.unitCost === unitCost
      ) ?? null,
    [price, unitCost]
  );

  // Real client-side evaluation using pure TS kernel submodule (@/lib/vanik-brain/evaluateOffer)
  const result = useMemo(() => {
    return evaluateOffer({
      price,
      unitCost,
      discount,
      baselineUnits,
      upliftCap: 0.3,
    });
  }, [price, unitCost, discount]);

  const upliftRatio =
    result.verdict === "NEEDS_PARAMS"
      ? 0
      : result.breakevenUpliftPct === Infinity
      ? 1
      : Math.min(1, Math.max(0, result.breakevenUpliftPct / 30));

  const handlePresetSelect = (sku: SkuPreset) => {
    setPrice(sku.sellPrice);
    setUnitCost(sku.unitCost);
  };

  const handleNumericChange = (
    raw: string,
    setter: (value: number) => void
  ) => {
    const parsed = Number(raw);
    setter(raw === "" || Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
  };

  const verdictBadgeClasses =
    result.verdict === "APPROVED_AS_DRAFT"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : result.verdict === "BLOCKED_ECONOMICS"
      ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
      : "bg-amber-500/15 text-amber-300 border-amber-500/30";

  return (
    <section id="simulator" className="py-12 px-4 max-w-5xl mx-auto">
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
      >
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30 flex-wrap justify-center">
            <span>Deterministic Economics</span>
            <span>•</span>
            <span>Zero LLM Math</span>
            <span>•</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-900/90 text-slate-300 border border-slate-700/80 font-mono">
              seeded demo data
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Interactive Profit &amp; Elasticity Simulator
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
            Test any SKU pricing and promotion discount depth. Evaluated in real-time by the pure TypeScript{" "}
            <span className="text-[#00BAF2] font-semibold font-mono">vanik-brain kernel</span> against unit margin and elasticity limits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5 sm:p-6 rounded-2xl bg-[#0B1120]/90 border border-slate-800/90 backdrop-blur-xl shadow-2xl">
          {/* Controls */}
          <div className="md:col-span-6 space-y-4">
            {/* SKU Preset Chips */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2">
                <span>SKU Preset</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {activePreset ? activePreset.sampleTag : "custom SKU inputs"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SKU_PRESETS.map((sku) => {
                  const isActive = activePreset?.id === sku.id;
                  return (
                    <button
                      key={sku.id}
                      type="button"
                      onClick={() => handlePresetSelect(sku)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
                        isActive
                          ? "bg-[#00BAF2]/15 border-[#00BAF2] text-white shadow-sm shadow-[#00BAF2]/20"
                          : "bg-[#050814]/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                      }`}
                    >
                      {sku.name} (₹{sku.sellPrice}/₹{sku.unitCost})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Discount Slider & Presets */}
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-slate-300">Discount per Unit</span>
                <span
                  className="text-[#CCFF00] font-bold text-base tabular-nums"
                  id="discount-display"
                >
                  ₹{discount}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="35"
                step="1"
                value={discount}
                id="discount-slider"
                data-testid="discount-slider"
                aria-label="Discount per unit in rupees"
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-full vanik-slider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] rounded-full"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1.5 font-mono tabular-nums">
                <span>₹0</span>
                <span>₹10</span>
                <span>₹20</span>
                <span>₹35</span>
              </div>
              <div className="flex gap-2 mt-3 flex-wrap">
                <button
                  type="button"
                  id="preset-discount-5"
                  data-testid="preset-discount-5"
                  onClick={() => setDiscount(5)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                    discount === 5
                      ? "bg-emerald-950/80 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-500/20"
                      : "bg-[#050814]/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  ₹5 (Approved)
                </button>
                <button
                  type="button"
                  id="preset-discount-10"
                  data-testid="preset-discount-10"
                  onClick={() => setDiscount(10)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                    discount === 10
                      ? "bg-amber-950/80 border-amber-500 text-amber-300 shadow-sm shadow-amber-500/20"
                      : "bg-[#050814]/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  ₹10 (Boundary)
                </button>
                <button
                  type="button"
                  id="preset-discount-20"
                  data-testid="preset-discount-20"
                  onClick={() => setDiscount(20)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                    discount === 20
                      ? "bg-rose-950/80 border-rose-500 text-rose-300 ring-2 ring-rose-500/30"
                      : "bg-[#050814]/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  ₹20 (Blocked)
                </button>
              </div>
            </div>

            {/* Editable Price & Cost Inputs */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-[#050814]/80 border border-slate-800/90">
                <label
                  htmlFor="sim-price-input"
                  className="block text-xs text-slate-400 mb-1"
                >
                  Base Retail Price (₹)
                </label>
                <input
                  id="sim-price-input"
                  type="number"
                  min={1}
                  step={1}
                  value={price}
                  onChange={(e) => handleNumericChange(e.target.value, setPrice)}
                  className="w-full rounded-lg bg-[#0B1120] border border-slate-700/80 px-2.5 py-1.5 text-base font-bold text-white tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-[#050814]/80 border border-slate-800/90">
                <label
                  htmlFor="sim-cost-input"
                  className="block text-xs text-slate-400 mb-1"
                >
                  Unit COGS / Cost (₹)
                </label>
                <input
                  id="sim-cost-input"
                  type="number"
                  min={0}
                  step={1}
                  value={unitCost}
                  onChange={(e) =>
                    handleNumericChange(e.target.value, setUnitCost)
                  }
                  className="w-full rounded-lg bg-[#0B1120] border border-slate-700/80 px-2.5 py-1.5 text-base font-bold text-white tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#050814]/60 border border-slate-800/80 text-xs text-slate-400 space-y-1.5">
              <div className="font-semibold text-slate-300">
                Policy Rules Enforced:
              </div>
              <div>• Discount depth cap: ≤ 25% of retail price</div>
              <div>• Elasticity boundary: Capacity max uplift ≤ 30%</div>
              <div className="text-[#00BAF2] pt-0.5 font-mono text-[11px] tabular-nums">
                {activePreset
                  ? `capacity boundary: ₹${activePreset.capacityBoundaryDMax.toFixed(2)} at 30% cap`
                  : "Live kernel boundary check active (30% cap)"}
              </div>
            </div>
          </div>

          {/* Live Mathematical Proof Output */}
          <div className="md:col-span-6 flex flex-col justify-between p-5 rounded-xl bg-[#050814]/85 border border-slate-800/90">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Kernel Evaluation
                </span>
                <motion.span
                  key={result.verdict}
                  id="verdict-badge"
                  data-testid="verdict-badge"
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0.65, scale: 0.94 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.24, ease: "easeOut" }
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono border transition-colors duration-200 ${verdictBadgeClasses}`}
                >
                  {result.verdict === "APPROVED_AS_DRAFT" ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : result.verdict === "BLOCKED_ECONOMICS" ? (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  {result.verdict}
                </motion.span>
              </div>

              <div className="grid grid-cols-2 gap-4 my-5">
                <div>
                  <span className="text-xs text-slate-400">
                    Unit Contribution
                  </span>
                  <div
                    id="unit-contribution"
                    data-testid="unit-contribution"
                    className={`text-2xl font-bold mt-1 tabular-nums ${
                      result.unitContribution > 0
                        ? "text-white"
                        : "text-rose-400"
                    }`}
                  >
                    ₹{result.unitContribution}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                    ₹{price} − ₹{discount} − ₹{unitCost}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-slate-400">
                    Breakeven Volume Uplift
                  </span>
                  <div
                    id="breakeven-uplift"
                    data-testid="breakeven-uplift"
                    className={`text-2xl font-bold mt-1 tabular-nums ${
                      result.verdict === "APPROVED_AS_DRAFT"
                        ? "text-emerald-400"
                        : result.verdict === "NEEDS_PARAMS"
                        ? "text-amber-300"
                        : "text-rose-400"
                    }`}
                  >
                    {result.verdict === "NEEDS_PARAMS"
                      ? "N/A"
                      : result.breakevenUpliftPct === Infinity
                      ? "∞"
                      : `+${result.breakevenUpliftPct.toFixed(1)}%`}
                  </div>
                  <span className="text-[10px] text-slate-500">
                    Required volume gain to protect gross profit
                  </span>
                </div>
              </div>

              {/* Elasticity Cap Gauge (transform scaleX only) */}
              <div className="mb-4 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                  <span>Elasticity Cap Utilization</span>
                  <span
                    className={
                      result.verdict === "APPROVED_AS_DRAFT"
                        ? "text-emerald-400"
                        : result.verdict === "NEEDS_PARAMS"
                        ? "text-amber-300"
                        : "text-rose-400"
                    }
                  >
                    {result.verdict === "NEEDS_PARAMS"
                      ? "N/A"
                      : result.breakevenUpliftPct === Infinity
                      ? "∞"
                      : `${result.breakevenUpliftPct.toFixed(1)}%`}{" "}
                    / 30.0% max
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full w-full origin-left rounded-full transition-transform duration-300 motion-reduce:transition-none ${
                      result.verdict === "NEEDS_PARAMS"
                        ? "bg-amber-400"
                        : result.breakevenUpliftPct <= 24
                        ? "bg-emerald-500"
                        : result.breakevenUpliftPct <= 30
                        ? "bg-amber-400"
                        : "bg-rose-500"
                    }`}
                    style={{ transform: `scaleX(${upliftRatio})` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80">
              <span className="text-xs font-medium text-slate-400">
                Economic Reasons:
              </span>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
                {result.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[#00BAF2] mt-0.5">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Interactive Profit Frontier & Elasticity Curve */}
        <ProfitCurveChart
          price={price}
          unitCost={unitCost}
          currentDiscount={discount}
          baselineUnits={baselineUnits}
          capacityBoundaryDMax={activePreset?.capacityBoundaryDMax ?? null}
        />
      </motion.div>
    </section>
  );
}
