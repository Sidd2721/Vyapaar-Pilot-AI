"use client";

import Link from "next/link";
import { Shield, Sparkles } from "lucide-react";

export function LandingNavbar() {
  return (
    <header className="fixed top-4 inset-x-0 z-50 flex justify-center px-4">
      <nav className="flex items-center justify-between gap-6 px-6 py-2.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl shadow-black/40 max-w-4xl w-full">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[6px] flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#CCFF00]" />
            </div>
          </div>
          <span className="font-bold text-base tracking-tight text-white group-hover:text-[#CCFF00] transition-colors">
            VyaparPilot <span className="text-[#00BAF2]">AI</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm text-slate-300">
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

        <div className="flex items-center gap-3">
          <Link
            href="/demo"
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-md shadow-[#CCFF00]/20 transition-all hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Launch Live Demo
          </Link>
        </div>
      </nav>
    </header>
  );
}
