"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Menu, Shield, Sparkles, X } from "lucide-react";

const NAV_LINKS = [
  { href: "#simulator", label: "Profit Simulator" },
  { href: "#investigation", label: "Investigation DAG" },
  { href: "#trust", label: "Trust Engine" },
] as const;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]";

export function LandingNavbar() {
  const prefersReducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <motion.header
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
      }
      className="fixed top-4 inset-x-0 z-50 flex flex-col items-center px-4"
    >
      <nav
        aria-label="Primary navigation"
        className="flex items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 py-2.5 rounded-full bg-[#0B1120]/85 backdrop-blur-xl border border-slate-800/90 shadow-2xl shadow-black/50 max-w-5xl w-full"
      >
        <Link
          href="/"
          className={`flex items-center gap-2.5 group shrink-0 rounded-full pr-1 ${FOCUS_RING}`}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#002970] via-[#00BAF2] to-[#CCFF00] p-0.5 flex items-center justify-center shadow-sm shadow-[#00BAF2]/20 transition-transform duration-150 group-hover:scale-105">
            <div className="w-full h-full bg-[#050814] rounded-[6px] flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#CCFF00]" />
            </div>
          </div>
          <span className="font-bold text-sm sm:text-base tracking-tight text-white group-hover:text-[#CCFF00] transition-colors duration-150">
            VyaparPilot <span className="text-[#00BAF2]">AI</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`px-2 py-1 rounded-full hover:text-white transition-colors duration-150 ${FOCUS_RING}`}
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/login"
            className={`hidden sm:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors duration-150 ${FOCUS_RING}`}
          >
            Sign In
          </Link>
          <Link
            href="/demo"
            className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-md shadow-[#CCFF00]/20 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch Live Demo</span>
          </Link>
          <button
            ref={toggleButtonRef}
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`md:hidden inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:text-white hover:border-slate-600 transition-colors duration-150 ${FOCUS_RING}`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            id="landing-mobile-menu"
            role="dialog"
            aria-label="Mobile navigation"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            className="md:hidden mt-2 w-full max-w-5xl rounded-2xl bg-[#0B1120]/95 backdrop-blur-xl border border-slate-800/90 p-3 shadow-2xl shadow-black/60"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:text-white hover:bg-slate-800/70 transition-colors duration-150 ${FOCUS_RING}`}
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className={`sm:hidden px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:text-white hover:bg-slate-800/70 transition-colors duration-150 ${FOCUS_RING}`}
              >
                Sign In
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
