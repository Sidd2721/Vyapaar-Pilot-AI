"use client";

import { QrCode, Volume2 } from "lucide-react";

export function FintechArtifacts() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto py-12 px-4">
      {/* Soundbox Artifact */}
      <div className="relative p-6 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md flex items-center gap-5 hover:border-slate-700 transition-all">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-1 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-slate-950 rounded-xl flex items-center justify-center">
            <Volume2 className="w-7 h-7 text-[#CCFF00] animate-pulse" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white text-base">Instant Audio Settlement</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time Hindi & English voice confirm for UPI Soundbox transactions with zero drift.
          </p>
        </div>
      </div>

      {/* QR & UPI Artifact */}
      <div className="relative p-6 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md flex items-center gap-5 hover:border-slate-700 transition-all">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#CCFF00] via-[#00BAF2] to-[#002970] p-1 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-slate-950 rounded-xl flex items-center justify-center">
            <QrCode className="w-7 h-7 text-[#00BAF2]" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white text-base">All-in-One Dynamic QR</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/20">
              Verified
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Sub-second settlement confirmation with automated merchant session association.
          </p>
        </div>
      </div>
    </div>
  );
}
