"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ShieldAlert, ShieldCheck, ChevronUp, ChevronDown } from "lucide-react";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { UseApprovalReturn } from "@/hooks/useApproval";

interface MobileActionDrawerProps {
  approvalState?: UseApprovalReturn;
}

export function MobileActionDrawer({ approvalState }: MobileActionDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const prefersReduced = useReducedMotion() ?? false;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const status = approvalState?.isExpired
    ? "EXPIRED"
    : approvalState?.approval?.status ?? "PENDING";
  const isPending = status === "PENDING";
  const isExecuted = status === "EXECUTED";

  const label = isPending
    ? "Pending Actions · 1 Action"
    : isExecuted
    ? "Action Executed · Soundbox Ready"
    : `Draft ${status}`;

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 pointer-events-none">
      {/* Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.24 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs pointer-events-auto"
          />
        )}
      </AnimatePresence>

      {/* Drawer Container */}
      <motion.div
        animate={{ y: isOpen ? 0 : "calc(100% - 52px)" }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: "spring", damping: 26, stiffness: 320 }
        }
        className="relative bg-[#0B1120] border-t border-slate-700/80 rounded-t-2xl shadow-2xl pointer-events-auto max-h-[85vh] flex flex-col"
      >
        {/* Grab Handle Header */}
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="w-full h-[52px] shrink-0 flex items-center justify-between px-4 py-3 bg-[#0B1120] hover:bg-slate-800/80 rounded-t-2xl transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isPending
                  ? "bg-amber-400 animate-pulse motion-reduce:animate-none"
                  : isExecuted
                  ? "bg-emerald-400"
                  : "bg-rose-400"
              }`}
            />
            {isExecuted ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[#00BAF2] shrink-0" />
            )}
            <span className="text-xs font-semibold text-slate-100 truncate">
              {label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400 text-xs shrink-0">
            <span suppressHydrationWarning className="text-[10px] font-mono tabular-nums">
              {isPending ? (approvalState?.formattedTimer ?? "15m TTL") : status}
            </span>
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </button>

        {/* Scrollable Content Pane */}
        {isOpen && (
          <div className="overflow-y-auto p-3 sm:p-4 space-y-4 [content-visibility:auto]">
            <ApprovalConsole approvalState={approvalState} />
          </div>
        )}
      </motion.div>
    </div>
  );
}
