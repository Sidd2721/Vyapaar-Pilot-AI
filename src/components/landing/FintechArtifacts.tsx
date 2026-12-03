"use client";

import type { PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { QrCode, Volume2 } from "lucide-react";
import { CANONICAL_STORY } from "@/fixtures/showcaseFixtures";

function updateSpotlightVars(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export function FintechArtifacts() {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants = {
    hidden: { opacity: prefersReducedMotion ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: prefersReducedMotion ? { duration: 0 } : { staggerChildren: 0.06 },
    },
  };

  const cardVariants = {
    hidden: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      className="grid grid-cols-1 gap-4 h-full"
    >
      {/* Soundbox Artifact */}
      <motion.div
        variants={cardVariants}
        onPointerMove={prefersReducedMotion ? undefined : updateSpotlightVars}
        className="spotlight-hover relative p-5 rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-md flex items-center gap-4 hover:border-slate-700 transition-colors duration-[240ms] shadow-lg shadow-black/20 overflow-hidden"
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
            <Volume2 className="w-5 h-5 text-[#CCFF00]" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-white text-sm sm:text-base">Instant Audio Settlement</h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Hindi · English
              </span>
            </div>
            <span
              title="seeded demo data"
              className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800/90 text-slate-300 border border-slate-700/80"
            >
              {CANONICAL_STORY.sampleTag}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed tabular-nums">
            Bilingual voice confirmation for {CANONICAL_STORY.merchant.ownerName} on{" "}
            {CANONICAL_STORY.inventory.sku} (ROP {CANONICAL_STORY.inventory.rop}) restock and{" "}
            {CANONICAL_STORY.economics.presets[0].badgeText} approval within the 30% elasticity
            cap.
          </p>
        </div>
      </motion.div>

      {/* QR & UPI Artifact */}
      <motion.div
        variants={cardVariants}
        onPointerMove={prefersReducedMotion ? undefined : updateSpotlightVars}
        className="spotlight-hover relative p-5 rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-md flex items-center gap-4 hover:border-slate-700 transition-colors duration-[240ms] shadow-lg shadow-black/20 overflow-hidden"
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#CCFF00] via-[#00BAF2] to-[#002970] p-0.5 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
            <QrCode className="w-5 h-5 text-[#00BAF2]" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-white text-sm sm:text-base">All-in-One Dynamic QR</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/20">
                RLS Scoped
              </span>
            </div>
            <span
              title="seeded demo data"
              className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800/90 text-slate-300 border border-slate-700/80"
            >
              {CANONICAL_STORY.sampleTag}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed tabular-nums">
            Sub-second UPI attribution scoped by merchant_id RLS: tracks{" "}
            {CANONICAL_STORY.periods.curr7d.ordersFormatted} at{" "}
            {CANONICAL_STORY.periods.curr7d.aovFormatted} AOV and flags evening{" "}
            {CANONICAL_STORY.eveningWindow.hours} dip ({CANONICAL_STORY.eveningWindow.baselineFormatted}{" "}
            → {CANONICAL_STORY.eveningWindow.currentFormatted},{" "}
            {CANONICAL_STORY.eveningWindow.deltaFormatted}).
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
