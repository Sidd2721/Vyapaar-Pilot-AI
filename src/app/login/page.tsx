"use client";

import React, { useState } from "react";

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
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-zinc-950 text-zinc-100">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-zinc-800 bg-zinc-900/90 p-8 shadow-2xl backdrop-blur-sm">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-base font-bold text-white shadow-lg shadow-blue-500/20">
            VP
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">VyaparPilot AI</h1>
          <p className="text-xs text-zinc-400">
            Explainable AI Assistant for Paytm Merchants · powered by the VANIK trust engine
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Merchant Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus:outline-none disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-zinc-900 px-2 text-zinc-500">Fast Path</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleLogin()}
          disabled={loading}
          id="quick-demo-login"
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-sm font-semibold text-emerald-400 hover:bg-emerald-900/40 hover:border-emerald-500 transition-colors shadow-sm"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          ⚡ Quick Demo Login (Indiranagar Merchant)
        </button>

        <p className="text-center text-[11px] text-zinc-500">
          Synthetic DPDP-safe demo environment · Zero LLM math
        </p>
      </div>
    </div>
  );
}
