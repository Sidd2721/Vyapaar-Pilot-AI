import React from "react";

export const metadata = {
  title: "VyaparPilot AI — Explainable Merchant Copilot",
  description:
    "VyaparPilot AI explainable merchant copilot, powered by the VANIK trust engine. Zero LLM math, audited evidence graph, human-in-the-loop approvals."
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen w-full bg-zinc-950 text-zinc-100 overflow-hidden font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Top Cockpit Navbar */}
      <header className="h-14 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20 text-xs sm:text-sm">
              VP
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-xs sm:text-sm tracking-tight flex items-center gap-1.5 truncate">
                <span className="truncate">VyaparPilot AI</span>
                <span className="hidden sm:inline text-xs font-normal text-zinc-400 shrink-0">
                  | Cockpit
                </span>
              </h1>
              <p className="text-[10px] text-zinc-400 font-mono truncate">
                powered by the VANIK trust engine
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 pl-4 border-l border-zinc-800 text-xs shrink-0">
            <span className="text-zinc-500">Merchant:</span>
            <span className="font-semibold text-zinc-200 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
              Chai Point (Indiranagar)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-900/50 text-[11px] text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>vanik-brain kernel active</span>
          </div>

          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] sm:text-[11px] text-zinc-400 font-mono">
            <span className="hidden sm:inline text-zinc-500">RLS:</span>
            <span className="text-zinc-300">analytics_readonly</span>
          </div>
        </div>
      </header>

      {/* Main Cockpit Area */}
      <main className="flex-1 min-h-0 overflow-hidden">{children}</main>
    </div>
  );
}
