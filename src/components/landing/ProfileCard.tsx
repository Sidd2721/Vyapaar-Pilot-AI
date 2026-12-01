"use client";

import { Store, ShieldCheck, MapPin, Zap } from "lucide-react";
import { SHOWCASE_MERCHANT } from "@/fixtures/showcaseFixtures";

export function ProfileCard() {
  return (
    <div className="relative p-6 rounded-2xl bg-gradient-to-b from-[#0B1120] to-[#070B18] border border-slate-800/90 shadow-2xl backdrop-blur-xl overflow-hidden group w-full h-full flex flex-col justify-between">
      {/* Holographic light sweep */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#00BAF2]/8 to-[#CCFF00]/8 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none duration-700" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#002970] to-[#00BAF2] p-0.5 flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
              <Store className="w-5 h-5 text-[#CCFF00]" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-bold text-white text-sm sm:text-base truncate">
              <span className="truncate">{SHOWCASE_MERCHANT.name}</span>
              <ShieldCheck className="w-4 h-4 text-[#00BAF2] shrink-0" />
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{SHOWCASE_MERCHANT.location}</span>
            </div>
          </div>
        </div>

        <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          Sample Store
        </span>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2.5">
        <div className="flex justify-between items-center text-xs gap-2">
          <span className="text-slate-400">Merchant Tier</span>
          <span className="font-medium text-slate-200">{SHOWCASE_MERCHANT.tier}</span>
        </div>
        <div className="flex justify-between items-center text-xs gap-2">
          <span className="text-slate-400">Security Gate</span>
          <span className="font-medium text-[#CCFF00] flex items-center gap-1">
            <Zap className="w-3 h-3" /> Hash-Verified HITL
          </span>
        </div>
        <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
          <span>Verification Engine</span>
          <span className="text-[#00BAF2] font-mono">vanik-brain kernel</span>
        </div>
      </div>
    </div>
  );
}
