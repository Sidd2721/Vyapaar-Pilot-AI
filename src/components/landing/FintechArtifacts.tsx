"use client";

import { QrCode, Volume2 } from "lucide-react";

export function FintechArtifacts() {
  return (
    <div className="grid grid-cols-1 gap-4 h-full">
      {/* Soundbox Artifact */}
      <div className="relative p-5 rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-md flex items-center gap-4 hover:border-slate-700 transition-all shadow-lg shadow-black/20">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
            <Volume2 className="w-5 h-5 text-[#CCFF00]" />
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-white text-sm sm:text-base">Instant Audio Settlement</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Hindi · English
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Real-time bilingual voice confirmation on approval with estimated gross margin protection readout.
          </p>
        </div>
      </div>

      {/* QR & UPI Artifact */}
      <div className="relative p-5 rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-md flex items-center gap-4 hover:border-slate-700 transition-all shadow-lg shadow-black/20">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#CCFF00] via-[#00BAF2] to-[#002970] p-0.5 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
            <QrCode className="w-5 h-5 text-[#00BAF2]" />
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-white text-sm sm:text-base">All-in-One Dynamic QR</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/20">
              RLS Scoped
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Sub-second transaction attribution scoped strictly by merchant_id Row-Level Security boundaries.
          </p>
        </div>
      </div>
    </div>
  );
}
