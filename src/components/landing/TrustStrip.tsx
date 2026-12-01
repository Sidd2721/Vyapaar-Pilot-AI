"use client";

import Link from "next/link";
import { Shield, Sparkles, Cpu, Database, Lock } from "lucide-react";

export function TrustStrip() {
  const points = [
    { label: "Deterministic Kernel", desc: "Pure TypeScript (0 LLM math)", icon: Cpu },
    { label: "Row-Level Security", desc: "Hard tenant boundary on merchant_id", icon: Database },
    { label: "Citation Gate", desc: "No unbacked causal claims allowed", icon: Shield },
    { label: "HITL Approvals", desc: "SHA-256 canonical hash & 15-min TTL", icon: Lock },
  ];

  return (
    <section id="trust" className="py-14 border-y border-slate-800/80 bg-[#0B1120]/50">
      <div className="max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {points.map((pt, i) => {
            const Icon = pt.icon;
            return (
              <div key={i} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#050814] border border-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#00BAF2]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">{pt.label}</h4>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{pt.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="py-20 px-4 text-center">
      <div className="max-w-4xl mx-auto p-8 sm:p-10 rounded-2xl bg-gradient-to-b from-[#0B1120] via-[#070B18] to-[#050814] border border-slate-800/90 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />
        <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          Ready to Experience Explainable Commerce?
        </h2>
        <p className="text-slate-400 text-sm sm:text-base mt-3 max-w-lg mx-auto">
          Explore real tool calls, live streaming investigation DAGs, and interactive action approvals in the sandbox demo.
        </p>
        <div className="pt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-xl shadow-[#CCFF00]/20 transition-all hover:scale-[1.03]"
          >
            <Sparkles className="w-4 h-4" />
            Enter Interactive Demo Console
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-colors"
          >
            Merchant Sign In
          </Link>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800/60 text-xs text-slate-500 font-mono">
          VyaparPilot AI • powered by the VANIK trust engine
        </div>
      </div>
    </section>
  );
}
