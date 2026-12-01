"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Shield, ArrowLeft, Zap, Lock } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("demo@vyaparpilot.local");
  const [password, setPassword] = useState("vyapar-demo-2026");
  const [loading, setLoading] = useState(false);

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    // Simulate setting session / cookie
    if (typeof document !== "undefined") {
      document.cookie = "vanik_auth=demo_token; path=/; max-age=86400";
    }
    if (typeof window !== "undefined") {
      window.location.href = "/demo";
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center p-6 bg-[#050814] bg-grid-subtle text-slate-100 overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[26rem] h-[26rem] bg-gradient-to-tr from-[#002970]/40 via-[#00BAF2]/20 to-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md mb-4 flex items-center justify-between text-xs text-slate-400 relative z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Overview</span>
        </Link>
        <span className="font-mono text-[10px] text-[#00BAF2] bg-[#0B1120] border border-slate-800 px-2 py-0.5 rounded-full">
          RLS Tenant Boundary
        </span>
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 rounded-2xl border border-slate-800/90 bg-[#0B1120]/90 p-7 sm:p-8 shadow-2xl shadow-black/50 backdrop-blur-xl">
        <div className="text-center space-y-2.5">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 shadow-lg shadow-[#00BAF2]/20">
            <div className="w-full h-full bg-[#050814] rounded-[10px] flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#CCFF00]" />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            VyaparPilot <span className="text-[#00BAF2]">AI</span>
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Explainable AI Assistant for Paytm Merchants ·{" "}
            <span className="font-mono text-slate-300">powered by the VANIK trust engine</span>
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="merchant-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Merchant Email
            </label>
            <input
              id="merchant-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#050814]/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#00BAF2] focus:ring-1 focus:ring-[#00BAF2]/40 focus:outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="merchant-password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <input
              id="merchant-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#050814]/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#00BAF2] focus:ring-1 focus:ring-[#00BAF2]/40 focus:outline-none transition-colors"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#00BAF2] px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm shadow-[#00BAF2]/20 hover:bg-[#00a6d9] focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/50 disabled:opacity-50 cursor-pointer transition-colors"
          >
            {loading ? "Signing in..." : "Sign In to Cockpit"}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-mono">
            <span className="bg-[#0B1120] px-2.5 text-slate-500">Fast Path Demo</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleLogin()}
          disabled={loading}
          id="quick-demo-login"
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-4 py-3 text-sm font-semibold text-[#CCFF00] hover:bg-[#CCFF00]/20 hover:border-[#CCFF00]/70 transition-all cursor-pointer shadow-sm"
        >
          <Zap className="w-4 h-4 shrink-0" />
          <span>Quick Demo Login (Indiranagar Merchant)</span>
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
          <Lock className="w-3 h-3 text-emerald-400" />
          <span>Synthetic DPDP-safe demo environment · Zero LLM math</span>
        </div>
      </div>
    </div>
  );
}
