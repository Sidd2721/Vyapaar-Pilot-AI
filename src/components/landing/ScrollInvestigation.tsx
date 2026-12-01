"use client";

import Link from "next/link";
import { GitCommit, Search, ShieldCheck, FileCheck, ArrowRight } from "lucide-react";

export function ScrollInvestigation() {
  const stages = [
    {
      step: "01",
      icon: Search,
      title: "Bounded Investigation",
      desc: "Merchant questions trigger bounded ReAct loops (max 8 steps, <=2 parallel tools) using read-only analytics roles.",
      badge: "Strict Zod Tools",
    },
    {
      step: "02",
      icon: GitCommit,
      title: "Real Recorded Session Proof",
      desc: "Session #s-demo-992: Decomposed Week-over-Week revenue drop (-20.0%) into Orders (-10.0%) and AOV (-11.1%) with exact log-shares.",
      badge: "Real Recorded Session",
    },
    {
      step: "03",
      icon: FileCheck,
      title: "Citation DAG Validation",
      desc: "Every claim must reference an Evidence Node. Causal claims require verified SUPPORTS or REFUTES edges before passing.",
      badge: "Hard Citation Gate",
    },
    {
      step: "04",
      icon: ShieldCheck,
      title: "Human-in-the-Loop Execution",
      desc: "Approved drafts execute via atomic status updates and canonical SHA-256 payload re-computation within a 15-minute window.",
      badge: "Tamper-Evident Hash",
    },
  ];

  return (
    <section id="investigation" className="py-16 px-4 max-w-5xl mx-auto">
      <div className="text-center space-y-3 mb-12">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          The 4-Stage Explainability Pipeline
        </h2>
        <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
          From conversational natural language to auditable cryptographic action execution.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {stages.map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.step}
              className="p-6 rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-md hover:border-slate-700 transition-all space-y-3 shadow-lg shadow-black/20"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[#CCFF00]">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-700/80 font-mono">
                  {stage.badge}
                </span>
              </div>
              <div className="text-xs font-mono font-semibold text-[#00BAF2] uppercase tracking-wider">
                Stage {stage.step}
              </div>
              <h3 className="text-lg font-bold text-white">{stage.title}</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{stage.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="text-center pt-10">
        <Link
          href="/demo"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1120] hover:bg-slate-800 text-[#CCFF00] border border-slate-700/80 transition-all hover:scale-[1.02]"
        >
          Try the full investigation pipeline live
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
