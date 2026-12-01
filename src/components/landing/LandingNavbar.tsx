"use client";

import Link from "next/link";
import { Shield, Sparkles } from "lucide-react";

export function LandingNavbar() {
  return (
    <header className="fixed top-4 inset-x-0 z-50 flex justify-center px-4">
      <nav className="flex items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 py-2.5 rounded-full bg-[#0B1120]/85 backdrop-blur-xl border border-slate-800/90 shadow-2xl shadow-black/50 max-w-5xl w-full">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center shadow-sm shadow-[#00BAF2]/20">
            <div className="w-full h-full bg-[#050814] rounded-[6px] flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#CCFF00]" />
            </div>
          </div>
          <span className="font-bold text-sm sm:text-base tracking-tight text-white group-hover:text-[#CCFF00] transition-colors">
            VyaparPilot <span className="text-[#00BAF2]">AI</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          <a href="#simulator" className="hover:text-white transition-colors">
            Profit Simulator
          </a>
          <a href="#investigation" className="hover:text-white transition-colors">
            Investigation DAG
          </a>
          <a href="#trust" className="hover:text-white transition-colors">
            Trust Engine
          </a>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/demo"
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-md shadow-[#CCFF00]/20 transition-all hover:scale-[1.03]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch Live Demo</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
