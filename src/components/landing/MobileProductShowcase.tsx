"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import {
  Smartphone,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Lock,
} from "lucide-react";
import { MOBILE_SHOWCASE_SCREENS } from "@/fixtures/showcaseFixtures";

export function MobileProductShowcase() {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion()
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Transform-only parallax (zero layout thrash, static when reduced motion requested)
  const yLeft = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [18, -18]
  );
  const yRight = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-14, 14]
  );

  return (
    <section
      id="mobile-showcase"
      ref={sectionRef}
      className="py-16 px-4 max-w-5xl mx-auto overflow-hidden"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
        className="space-y-10"
      >
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30 flex-wrap justify-center">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile Merchant Cockpit</span>
            <span>•</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-900/90 text-slate-300 border border-slate-700/80 font-mono">
              seeded demo data
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Hinglish Diagnosis &amp; HITL Guardrails in Your Pocket
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
            Ramesh Sharma asks why weekly revenue dipped 20% at Sharma Kirana Store, Jaipur —
            every claim cites SQL evidence and every promotion passes SHA-256 approval.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {MOBILE_SHOWCASE_SCREENS.map((screen, idx) => {
            const isApproved = screen.approvalCard.verdict === "APPROVED";
            const yMotion = idx === 0 ? yLeft : yRight;

            return (
              <motion.div
                key={screen.id}
                style={{ y: yMotion }}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.4,
                        delay: idx * 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
                className="mx-auto w-full max-w-sm rounded-[2rem] border border-slate-700/80 bg-[#050814] p-3.5 shadow-2xl shadow-black/50"
              >
                {/* Phone Top Notch & Status */}
                <div className="flex items-center justify-between px-2 pb-2.5 border-b border-slate-800/80">
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    9:41 IST
                  </span>
                  <div className="h-3.5 w-20 rounded-full bg-slate-900 border border-slate-800" />
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-slate-900 text-slate-300 border border-slate-700/80">
                    {screen.sampleTag}
                  </span>
                </div>

                {/* App Bar */}
                <div className="py-2.5 px-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      VyaparPilot AI
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {screen.merchantHeader}
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#00BAF2]/15 text-[#00BAF2] border border-[#00BAF2]/30">
                    {screen.label}
                  </span>
                </div>

                {/* Chat Thread */}
                <div className="space-y-2.5 pt-1">
                  <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-[#002970]/70 border border-[#00BAF2]/30 px-3 py-2 text-xs text-white">
                    {screen.query}
                  </div>

                  <div className="mr-auto max-w-[95%] rounded-2xl rounded-tl-sm bg-[#0B1120] border border-slate-800 px-3 py-2.5 space-y-2">
                    <p className="text-[11px] text-slate-200 leading-relaxed">
                      {screen.answerSummary}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {screen.chips.map((chip) => (
                        <span
                          key={chip}
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#050814] text-[#00BAF2] border border-slate-800 tabular-nums"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Embedded HITL Approval Card */}
                  <div className="rounded-xl bg-[#0B1120]/95 border border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-slate-300 truncate">
                        {screen.approvalCard.sku}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          isApproved
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                        }`}
                      >
                        {isApproved ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {screen.approvalCard.verdict}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                      <div className="rounded-lg bg-[#050814] border border-slate-800/80 px-2 py-1">
                        <div className="text-[9px] text-slate-500">Discount</div>
                        <div className="text-white font-semibold">
                          {screen.approvalCard.discount}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#050814] border border-slate-800/80 px-2 py-1">
                        <div className="text-[9px] text-slate-500">
                          Breakeven
                        </div>
                        <div
                          className={`font-semibold ${
                            isApproved ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {screen.approvalCard.breakeven}
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400">
                      {screen.approvalCard.boundaryNote}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[9px] font-mono text-slate-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Lock className="w-2.5 h-2.5 text-[#CCFF00] shrink-0" />
                        sha256:{screen.approvalCard.canonicalSha256.slice(0, 12)}…
                      </span>
                      <Link
                        href="/demo"
                        className="shrink-0 inline-flex items-center gap-0.5 text-[#CCFF00] hover:underline font-semibold rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
                      >
                        Open
                        <ArrowRight className="w-2.5 h-2.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
