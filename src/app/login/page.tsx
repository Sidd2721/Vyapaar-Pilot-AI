"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Shield, ArrowLeft, Zap, Lock, Loader2, Check } from "lucide-react";

type SubmitPhase = "idle" | "loading" | "success";

const SNAPPY_SPRING = { type: "spring" as const, damping: 26, stiffness: 320 };
const GENTLE_SPRING = { type: "spring" as const, damping: 25, stiffness: 200 };

export default function LoginPage() {
  const prefersReduced = useReducedMotion() ?? false;
  const [email, setEmail] = useState("demo@vyaparpilot.local");
  const [password, setPassword] = useState("vyapar-demo-2026");
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>("idle");
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const navigateToDemo = () => {
    if (typeof window === "undefined") return;
    const doc =
      typeof document !== "undefined"
        ? (document as Document & { startViewTransition?: (cb: () => void) => unknown })
        : null;
    if (doc && "startViewTransition" in doc && typeof doc.startViewTransition === "function" && !prefersReduced) {
      doc.startViewTransition(() => {
        window.location.href = "/demo";
      });
    } else {
      window.location.href = "/demo";
    }
  };

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitPhase !== "idle") return;

    if (typeof document !== "undefined") {
      document.cookie = "vanik_auth=demo_token; path=/; max-age=86400";
    }

    if (prefersReduced) {
      setSubmitPhase("success");
      navigateToDemo();
      return;
    }

    setSubmitPhase("loading");
    const t1 = window.setTimeout(() => {
      setSubmitPhase("success");
      const t2 = window.setTimeout(() => {
        navigateToDemo();
      }, 120);
      timersRef.current.push(t2);
    }, 240);
    timersRef.current.push(t1);
  };

  const staggerContainer = {
    hidden: prefersReduced ? { opacity: 1 } : { opacity: 0 },
    visible: {
      opacity: 1,
      transition: prefersReduced
        ? { duration: 0 }
        : { staggerChildren: 0.06, delayChildren: 0.04 },
    },
  };

  const staggerItem = {
    hidden: prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReduced ? { duration: 0 } : GENTLE_SPRING,
    },
  };

  const loading = submitPhase !== "idle";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center p-6 bg-[#050814] bg-grid-subtle text-slate-100 overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[26rem] h-[26rem] bg-gradient-to-tr from-[#002970]/40 via-[#00BAF2]/20 to-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.24 }}
        className="w-full max-w-md mb-4 flex items-center justify-between text-xs text-slate-400 relative z-10"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] rounded-md px-1 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Overview</span>
        </Link>
        <span className="font-mono text-[10px] text-[#00BAF2] bg-[#0B1120] border border-slate-800 px-2 py-0.5 rounded-full">
          RLS Tenant Boundary
        </span>
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="relative z-10 w-full max-w-md space-y-6 rounded-2xl border border-slate-800/90 bg-[#0B1120]/90 p-7 sm:p-8 shadow-2xl shadow-black/50 backdrop-blur-xl"
      >
        <motion.div variants={staggerItem} className="text-center space-y-2.5">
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
        </motion.div>

        <motion.form variants={staggerItem} onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="merchant-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Merchant Email
            </label>
            <input
              id="merchant-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#050814]/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#00BAF2] focus:ring-2 focus:ring-[#00BAF2]/40 focus:shadow-[0_0_16px_rgba(0,186,242,0.28)] focus:outline-none transition-colors"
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
              className="w-full rounded-lg border border-slate-700/80 bg-[#050814]/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#00BAF2] focus:ring-2 focus:ring-[#00BAF2]/40 focus:shadow-[0_0_16px_rgba(0,186,242,0.28)] focus:outline-none transition-colors"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            data-testid="login-submit-btn"
            className="w-full min-h-[42px] rounded-lg bg-[#00BAF2] px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm shadow-[#00BAF2]/20 hover:bg-[#00a6d9] focus:outline-none focus:ring-2 focus:ring-[#00BAF2] focus:shadow-[0_0_18px_rgba(0,186,242,0.35)] disabled:opacity-90 cursor-pointer transition-colors flex items-center justify-center overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              {submitPhase === "idle" && (
                <motion.span
                  key="idle"
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                  transition={prefersReduced ? { duration: 0 } : SNAPPY_SPRING}
                  className="inline-flex items-center gap-2"
                >
                  <span>Sign In to Cockpit</span>
                </motion.span>
              )}
              {submitPhase === "loading" && (
                <motion.span
                  key="loading"
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0, scale: 0.9 }}
                  transition={prefersReduced ? { duration: 0 } : SNAPPY_SPRING}
                  className="inline-flex items-center gap-2"
                >
                  <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />
                  <span>Signing in...</span>
                </motion.span>
              )}
              {submitPhase === "success" && (
                <motion.span
                  key="success"
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={prefersReduced ? { duration: 0 } : SNAPPY_SPRING}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Verified</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </motion.form>

        <motion.div variants={staggerItem} className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-mono">
            <span className="bg-[#0B1120] px-2.5 text-slate-500">Fast Path Demo</span>
          </div>
        </motion.div>

        <motion.div variants={staggerItem}>
          <button
            type="button"
            onClick={() => handleLogin()}
            disabled={loading}
            id="quick-demo-login"
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-4 py-3 text-sm font-semibold text-[#CCFF00] hover:bg-[#CCFF00]/20 hover:border-[#CCFF00]/70 focus:outline-none focus:ring-2 focus:ring-[#00BAF2] transition-colors cursor-pointer shadow-sm disabled:opacity-70"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>Quick Demo Login (Sharma Kirana Store · Jaipur)</span>
          </button>
        </motion.div>

        <motion.div variants={staggerItem} className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
          <Lock className="w-3 h-3 text-emerald-400" />
          <span>Synthetic DPDP-safe demo environment · Zero LLM math</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
