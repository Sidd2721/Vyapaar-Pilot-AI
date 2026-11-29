"use client";

import Link from "next/link";
import { Shield, Sparkles, Check, Lock, Cpu, Database } from "lucide-react";

export function TrustStrip() {
  const points = [
    { label: "Deterministic Kernel", desc: "Pure TypeScript (0 LLM math)", icon: Cpu },
    { label: "Row-Level Security", desc: "Hard tenant boundary on merchant_id", icon: Database },
    { label: "Citation Gate", desc: "No unbacked causal claims allowed", icon: Shield },
    { label: "HITL Approvals", desc: "SHA-256 canonical hash & 15-min TTL", icon: Lock },
  ];

  return (
    <section id="trust" className="py-16 border-y border-slate-800/80 bg-slate-950/40">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {points.map((pt, i) => {
            const Icon = pt.icon;
            return (
              <div key={i} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#00BAF2]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">{pt.label}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{pt.desc}</p>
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
    <section className="py-24 px-4 text-center">
      <div className="max-w-3xl mx-auto p-10 rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
          Ready to Experience Explainable Commerce?
        </h2>
        <p className="text-slate-400 text-sm sm:text-base mt-3 max-w-lg mx-auto">
          Explore real tool calls, live streaming investigation DAGs, and interactive action approvals in the sandbox demo.
        </p>
        <div className="pt-6">
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-xl shadow-[#CCFF00]/20 transition-all hover:scale-105"
          >
            <Sparkles className="w-4 h-4" />
            Enter Interactive Demo Console
          </Link>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800/60 text-xs text-slate-500">
          VyaparPilot AI • powered by the VANIK trust engine
        </div>
      </div>
    </section>
  );
}
