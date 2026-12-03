"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Shield, Sparkles, Cpu, Database, Lock, GitBranch, EyeOff } from "lucide-react";

const TRUST_POINTS = [
  {
    label: "Deterministic Kernel",
    desc: "Pure TypeScript (0 LLM math)",
    icon: Cpu,
  },
  {
    label: "Row-Level Security",
    desc: "Hard tenant boundary on merchant_id",
    icon: Database,
  },
  {
    label: "Citation Gate",
    desc: "No unbacked causal claims allowed",
    icon: Shield,
  },
  {
    label: "HITL Approvals",
    desc: "SHA-256 canonical hash & 15-min TTL",
    icon: Lock,
  },
  {
    label: "Bounded ReAct Loop",
    desc: "Max 8 steps, ≤2 parallel SELECT tools",
    icon: GitBranch,
  },
  {
    label: "Aggregate-Only Prompts",
    desc: "k<5 bucket suppression & zero PII",
    icon: EyeOff,
  },
];

export function TrustStrip() {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion() & globals.css
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="trust"
      className="py-14 border-y border-slate-800/80 bg-[#0B1120]/50 overflow-hidden"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
        className="max-w-5xl mx-auto px-4"
      >
        {prefersReducedMotion ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TRUST_POINTS.map((pt) => {
              const Icon = pt.icon;
              return (
                <div
                  key={pt.label}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-[#050814]/80 border border-slate-800/90"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#0B1120] border border-slate-800 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#00BAF2]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {pt.label}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      {pt.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="trust-edge-mask overflow-hidden">
            <div className="trust-marquee-track gap-4 py-1">
              {[...TRUST_POINTS, ...TRUST_POINTS].map((pt, i) => {
                const Icon = pt.icon;
                const isDuplicate = i >= TRUST_POINTS.length;
                return (
                  <div
                    key={`${pt.label}-${i}`}
                    aria-hidden={isDuplicate}
                    className="w-64 shrink-0 flex items-start gap-3.5 p-4 rounded-xl bg-[#050814]/80 border border-slate-800/90 hover:border-[#00BAF2]/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#0B1120] border border-slate-800 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#00BAF2]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        {pt.label}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {pt.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
}

export function FinalCTA() {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion() & globals.css
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="py-20 px-4 text-center">
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
        className="max-w-4xl mx-auto p-8 sm:p-10 rounded-2xl bg-gradient-to-b from-[#0B1120] via-[#070B18] to-[#050814] border border-slate-800/90 shadow-2xl relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="animate-cta-glow absolute -top-12 right-0 w-72 h-72 bg-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="animate-cta-glow absolute -bottom-16 left-0 w-64 h-64 bg-[#00BAF2]/10 rounded-full blur-3xl pointer-events-none"
        />

        <h2 className="relative text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          Ready to Experience Explainable Commerce?
        </h2>
        <p className="relative text-slate-400 text-sm sm:text-base mt-3 max-w-lg mx-auto">
          Explore real tool calls, live streaming investigation DAGs, and interactive action approvals in the sandbox demo.
        </p>

        <div className="relative pt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-xl shadow-[#CCFF00]/20 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
          >
            <Sparkles className="w-4 h-4" />
            Enter Interactive Demo Console
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
          >
            Merchant Sign In
          </Link>
        </div>

        <div className="relative mt-8 pt-6 border-t border-slate-800/60 text-xs text-slate-500 font-mono">
          VyaparPilot AI • powered by the VANIK trust engine
        </div>
      </motion.div>
    </section>
  );
}
