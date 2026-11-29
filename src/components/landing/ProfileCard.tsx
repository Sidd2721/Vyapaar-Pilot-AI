"use client";

import { Store, ShieldCheck, MapPin, Zap } from "lucide-react";
import { SHOWCASE_MERCHANT } from "@/fixtures/showcaseFixtures";

export function ProfileCard() {
  return (
    <div className="relative p-6 rounded-3xl bg-gradient-to-b from-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-2xl backdrop-blur-xl overflow-hidden group max-w-sm w-full mx-auto">
      {/* Holographic light sweep */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#00BAF2]/10 to-[#CCFF00]/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none duration-700" />

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#002970] to-[#00BAF2] p-0.5 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Store className="w-6 h-6 text-[#CCFF00]" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-white text-base">
              <span>{SHOWCASE_MERCHANT.name}</span>
              <ShieldCheck className="w-4 h-4 text-[#00BAF2]" />
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="w-3 h-3 text-slate-500" />
              <span>{SHOWCASE_MERCHANT.location}</span>
            </div>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          Live Store
        </span>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-800/80 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400">Merchant Tier</span>
          <span className="font-medium text-slate-200">{SHOWCASE_MERCHANT.tier}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400">Security Gate</span>
          <span className="font-medium text-[#CCFF00] flex items-center gap-1">
            <Zap className="w-3 h-3" /> Hash-Verified HITL
          </span>
        </div>
        <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
          <span>Verification Engine</span>
          <span className="text-[#00BAF2]">VyaparBrain</span>
        </div>
      </div>
    </div>
  );
}
