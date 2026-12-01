"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { SHOWCASE_METRICS } from "@/fixtures/showcaseFixtures";

export function HeroSection() {
  return (
    <section className="relative pt-32 pb-16 px-4 overflow-hidden text-center bg-grid-subtle">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] bg-gradient-to-tr from-[#002970]/45 via-[#00BAF2]/25 to-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-3.5 py-1.5 rounded-2xl sm:rounded-full border border-slate-700/80 bg-[#0B1120]/80 backdrop-blur-md text-xs font-medium text-slate-300 shadow-inner">
          <span className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#CCFF00] animate-pulse shrink-0" />
            <span>Explainable Merchant Copilot for Indian Retail</span>
          </span>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span className="text-[#00BAF2] font-mono text-[11px]">vanik-brain kernel</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
          Stop Guessing Margins. <br />
          <span className="bg-gradient-to-r from-[#CCFF00] via-[#00BAF2] to-white bg-clip-text text-transparent">
            Agentic Decisions with Mathematical Proof.
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300/90 font-normal leading-relaxed">
          Merchants ask questions in English, Hindi, or Hinglish. Our deterministic trust engine validates
          economic viability, enforces citation DAGs, and guarantees zero LLM arithmetic hallucinations.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <Link
            href="/demo"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-lg shadow-[#CCFF00]/20 transition-all hover:scale-[1.03]"
          >
            Launch Interactive Demo
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#simulator"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-[#0B1120]/90 hover:bg-slate-800/90 text-slate-200 border border-slate-700/80 transition-colors"
          >
            Explore Profit Simulator
          </a>
        </div>

        {/* Floating KPI Cards (Fed from showcase fixtures with 'sample data' chip) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 max-w-4xl mx-auto">
          {SHOWCASE_METRICS.map((metric) => (
            <div
              key={metric.id}
              className="relative p-5 rounded-2xl bg-[#0B1120]/85 backdrop-blur-md border border-slate-800/90 hover:border-slate-700 text-left transition-all shadow-lg shadow-black/25 overflow-hidden"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00BAF2]/40 to-transparent" />
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span className="truncate">{metric.label}</span>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] bg-slate-800/90 text-slate-400 border border-slate-700/80 font-mono">
                  sample data
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight tabular-nums">
                {metric.value}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 mt-2 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{metric.change}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
