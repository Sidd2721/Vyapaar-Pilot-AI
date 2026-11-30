"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, ChevronUp, ChevronDown } from "lucide-react";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";

export function MobileActionDrawer() {
  const [isOpen, setIsOpen] = useState(false);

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
        className="relative bg-zinc-900 border-t border-zinc-700/80 rounded-t-2xl shadow-2xl pointer-events-auto max-h-[85vh] flex flex-col"
      >
        {/* Grab Handle Header */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900 hover:bg-zinc-850 rounded-t-2xl transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <ShieldAlert className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-semibold text-zinc-100">
              Pending Actions · 1 Action
            </span>
          </div>
          <div className="flex items-center gap-1 text-zinc-400 text-xs">
            <span className="text-[10px] font-mono">15m TTL</span>
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </button>

        {/* Scrollable Content Pane */}
        {isOpen && (
          <div className="overflow-y-auto p-3 sm:p-4 space-y-4">
            <ApprovalConsole />
          </div>
        )}
      </motion.div>
    </div>
  );
}
