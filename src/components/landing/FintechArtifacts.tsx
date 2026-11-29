"use client";

import { QrCode, Volume2, Shield, Smartphone } from "lucide-react";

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
            <span className="font-bold text-white text-base">Vyapar Voice Gateway</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/20">
              Hindi • Hinglish
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Accepts speech questions directly from the counter. Transcribed and audited with zero audio storage.
          </p>
        </div>
      </div>

      {/* QR Artifact */}
      <div className="relative p-6 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md flex items-center gap-5 hover:border-slate-700 transition-all">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#002970] to-[#00BAF2] p-1 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-slate-950 rounded-xl flex items-center justify-center">
            <QrCode className="w-7 h-7 text-[#00BAF2]" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-base">UPI Dynamic Offer Desk</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/20">
              Instant Push
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Approved campaign discounts immediately publish to dynamic storefront QR displays without app reload.
          </p>
        </div>
      </div>
    </div>
  );
}
