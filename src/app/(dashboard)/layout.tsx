import React from "react";
import Link from "next/link";
import { Shield, Store, ArrowLeft, LogIn } from "lucide-react";

export const metadata = {
  title: "VyaparPilot AI — Explainable Merchant Copilot",
  description:
    "VyaparPilot AI explainable merchant copilot, powered by the VANIK trust engine. Zero LLM math, audited evidence graph, human-in-the-loop approvals."
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen w-full bg-[#050814] text-slate-100 overflow-hidden font-sans antialiased selection:bg-[#CCFF00] selection:text-slate-950">
      {/* Top Cockpit Navbar */}
      <header className="h-14 border-b border-slate-800/90 bg-[#0B1120]/90 backdrop-blur-xl px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center shadow-md shadow-[#00BAF2]/15">
              <div className="w-full h-full bg-[#050814] rounded-[6px] flex items-center justify-center">
                <Shield className="w-4 h-4 text-[#CCFF00]" />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-xs sm:text-sm tracking-tight flex items-center gap-1.5 truncate text-white group-hover:text-[#CCFF00] transition-colors">
                <span className="truncate">
                  VyaparPilot <span className="text-[#00BAF2]">AI</span>
                </span>
                <span className="hidden sm:inline text-[11px] font-medium text-slate-400 bg-slate-800/80 border border-slate-700/70 px-1.5 py-0.2 rounded shrink-0">
                  Cockpit
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-mono truncate">
                powered by the VANIK trust engine
              </p>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-800 text-xs shrink-0">
            <Store className="w-3.5 h-3.5 text-[#00BAF2]" />
            <span className="text-slate-500">Merchant:</span>
            <span
              data-testid="merchant-profile-label"
              className="font-semibold text-slate-200 bg-[#050814]/80 px-2.5 py-0.5 rounded-md border border-slate-800"
            >
              Sharma Kirana Store · Jaipur
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/50 text-[11px] text-emerald-400 font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none" />
            <span>vanik-brain kernel active</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#050814]/90 border border-slate-800 text-[10px] sm:text-[11px] text-slate-400 font-mono">
            <span className="text-slate-500">RLS:</span>
            <span className="text-[#00BAF2]">analytics_readonly</span>
          </div>

          <Link
            href="/"
            title="Back to Overview"
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <ArrowLeft className="w-3 h-3" />
            <span className="hidden sm:inline">Overview</span>
          </Link>

          <Link
            href="/login"
            title="Switch Merchant / Sign In"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-[#CCFF00] bg-slate-900/80 hover:bg-slate-800 border border-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <LogIn className="w-3 h-3" />
            <span className="hidden md:inline">Account</span>
          </Link>
        </div>
      </header>

      {/* Main Cockpit Area */}
      <main className="flex-1 min-h-0 overflow-hidden">{children}</main>
    </div>
  );
}
