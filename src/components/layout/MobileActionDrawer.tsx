"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, ShieldCheck, ChevronUp, ChevronDown } from "lucide-react";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { UseApprovalReturn } from "@/hooks/useApproval";

interface MobileActionDrawerProps {
  approvalState?: UseApprovalReturn;
}

export function MobileActionDrawer({ approvalState }: MobileActionDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs pointer-events-auto"
          />
        )}
      </AnimatePresence>

      {/* Drawer Container */}
      <motion.div
        animate={{ y: isOpen ? 0 : "calc(100% - 52px)" }}
        transition={{ type: "spring", damping: 25, stiffness: 220 }}
        className="relative bg-[#0B1120] border-t border-slate-700/80 rounded-t-2xl shadow-2xl pointer-events-auto max-h-[85vh] flex flex-col"
      >
        {/* Grab Handle Header */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="w-full h-[52px] shrink-0 flex items-center justify-between px-4 py-3 bg-[#0B1120] hover:bg-slate-800/80 rounded-t-2xl transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isPending
                  ? "bg-amber-400 animate-pulse"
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
          <div className="overflow-y-auto p-3 sm:p-4 space-y-4">
            <ApprovalConsole approvalState={approvalState} />
          </div>
        )}
      </motion.div>
    </div>
  );
}
