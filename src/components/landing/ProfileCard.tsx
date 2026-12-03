"use client";

import type { PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin, PackageCheck, ShieldCheck, Store, Zap } from "lucide-react";
import { CANONICAL_STORY, SHOWCASE_MERCHANT } from "@/fixtures/showcaseFixtures";

function updateSpotlightVars(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export function ProfileCard() {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants = {
    hidden: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1] as const,
            staggerChildren: 0.06,
          },
    },
  };

  const rowVariants = {
    hidden: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  const detailRows = [
    {
      label: "Merchant Tier",
      value: SHOWCASE_MERCHANT.tier,
      valueClass: "font-medium text-slate-200",
    },
    {
      label: "Primary SKU",
      value: `${CANONICAL_STORY.inventory.sku} (₹${CANONICAL_STORY.inventory.sellPrice}/₹${CANONICAL_STORY.inventory.unitCost})`,
      valueClass: "font-medium text-white tabular-nums",
      icon: PackageCheck,
    },
    {
      label: "7d Snapshot",
      value: `${CANONICAL_STORY.periods.prev7d.revenueFormatted} → ${CANONICAL_STORY.periods.curr7d.revenueFormatted} (${CANONICAL_STORY.periods.revenueDeltaFormatted})`,
      valueClass: "font-mono text-amber-300 tabular-nums",
    },
    {
      label: "Security Gate",
      value: "Hash-Verified HITL",
      valueClass: "font-medium text-[#CCFF00]",
      icon: Zap,
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      onPointerMove={prefersReducedMotion ? undefined : updateSpotlightVars}
      className="spotlight-hover relative p-6 rounded-2xl bg-gradient-to-b from-[#0B1120] to-[#070B18] border border-slate-800/90 shadow-2xl backdrop-blur-xl overflow-hidden group w-full h-full flex flex-col justify-between"
    >
      {/* Subtle hover shimmer */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#00BAF2]/8 to-[#CCFF00]/8 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none duration-700" />

      <motion.div variants={rowVariants} className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#002970] to-[#00BAF2] p-0.5 flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
              <Store className="w-5 h-5 text-[#CCFF00]" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-bold text-white text-sm sm:text-base">
              <span className="truncate">{SHOWCASE_MERCHANT.fullLabel}</span>
              <ShieldCheck className="w-4 h-4 text-[#00BAF2] shrink-0" />
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
              <span>
                {SHOWCASE_MERCHANT.location} · ROP {CANONICAL_STORY.inventory.rop}
              </span>
            </div>
          </div>
        </div>

        <span
          title="seeded demo data"
          className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800/90 text-slate-300 border border-slate-700/80"
        >
          {SHOWCASE_MERCHANT.sampleTag}
        </span>
      </motion.div>

      <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2.5">
        {detailRows.map((row) => {
          const Icon = row.icon;
          return (
            <motion.div
              key={row.label}
              variants={rowVariants}
              className="flex justify-between items-center text-xs gap-2"
            >
              <span className="text-slate-400 shrink-0">{row.label}</span>
              <span className={`${row.valueClass} flex items-center gap-1 text-right`}>
                {Icon ? <Icon className="w-3 h-3 shrink-0" /> : null}
                <span>{row.value}</span>
              </span>
            </motion.div>
          );
        })}

        <motion.div
          variants={rowVariants}
          className="flex justify-between items-center text-[11px] text-slate-500 pt-1"
        >
          <span>Verification Engine</span>
          <span className="text-[#00BAF2] font-mono">vanik-brain kernel</span>
        </motion.div>
      </div>
    </motion.div>
  );
}
