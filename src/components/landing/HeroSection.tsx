"use client";

import Link from "next/link";
import { ArrowRight, Lock, CheckCircle2, AlertCircle } from "lucide-react";
import { SHOWCASE_METRICS } from "@/fixtures/showcaseFixtures";

export function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 px-4 overflow-hidden text-center">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-tr from-[#002970]/40 via-[#00BAF2]/30 to-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-4xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-700/80 bg-slate-900/60 backdrop-blur-md text-xs font-medium text-slate-300 shadow-inner">
          <span className="flex h-2 w-2 rounded-full bg-[#CCFF00] animate-pulse" />
          <span>Explainable Merchant Copilot for Indian Retail</span>
          <span className="text-slate-500">•</span>
          <span className="text-[#00BAF2]">VyaparBrain Inside</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Stop Guessing Margins. <br />
          <span className="bg-gradient-to-r from-[#CCFF00] via-[#00BAF2] to-white bg-clip-text text-transparent">
            Agentic Decisions with Mathematical Proof.
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 font-normal">
          Merchants ask questions in English, Hindi, or Hinglish. Our deterministic trust engine validates
          economic viability, enforces citation DAGs, and guarantees zero LLM arithmetic hallucinations.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            href="/demo"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-lg shadow-[#CCFF00]/25 transition-all hover:scale-105"
          >
            Launch Interactive Demo
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#simulator"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors"
          >
            Explore Profit Simulator
          </a>
        </div>

        {/* Floating KPI Cards (Fed from showcase fixtures with 'sample data' chip) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-12 max-w-3xl mx-auto">
          {SHOWCASE_METRICS.map((metric) => (
            <div
              key={metric.id}
              className="relative p-5 rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800/80 hover:border-slate-700 text-left transition-all"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>{metric.label}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-400 border border-slate-700">
                  sample data
                </span>
              </div>
              <div className="text-2xl font-bold text-white tracking-tight">{metric.value}</div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 mt-2 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{metric.change}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
