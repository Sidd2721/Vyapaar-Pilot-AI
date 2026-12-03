"use client";

import React, { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { motion, useReducedMotion } from "framer-motion";

export interface CustomEvidenceNodeData {
  id: string;
  title: string;
  kind: "metric" | "observation" | "hypothesis" | "evidence" | "assumption" | "recommendation";
  confidence?: number;
  metricValue?: string;
  isRootCause?: boolean;
  staggerIndex?: number;
}

export const CustomEvidenceNode = memo(function CustomEvidenceNode({
  data,
  selected,
}: NodeProps & { data: CustomEvidenceNodeData }) {
  const { title, kind, confidence, metricValue, isRootCause, id, staggerIndex = 0 } = data;
  const shouldReduceMotion = useReducedMotion();

  const kindBadgeClass = (() => {
    switch (kind) {
      case "metric":
        return "bg-cyan-500/15 text-[#00BAF2] border-cyan-500/30";
      case "hypothesis":
      case "assumption":
        return "bg-amber-500/15 text-amber-400 border-amber-500/30";
      case "recommendation":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      default:
        return "bg-zinc-800 text-zinc-400 border-zinc-700";
    }
  })();

  const confidencePct = confidence !== undefined ? Math.round(confidence * 100) : 85;
  const confidenceScale = Math.min(1, Math.max(0, confidencePct / 100));

  return (
    <motion.div
      data-testid="evidence-flow-node"
      data-node-id={id}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              type: "spring",
              damping: 26,
              stiffness: 320,
              delay: Math.min(staggerIndex * 0.06, 0.36),
            }
      }
      className={`relative w-56 rounded-xl bg-[#0B1120]/95 border p-3 shadow-xl backdrop-blur-sm transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
        selected
          ? "border-[#CCFF00] ring-2 ring-[#CCFF00]/75 shadow-[#CCFF00]/15"
          : isRootCause
          ? "border-rose-500/60 ring-2 ring-rose-500/35"
          : "border-slate-800 hover:border-[#00BAF2]/60"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-2.5 h-2.5 !bg-slate-600 border border-[#050814]"
      />

      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span
          className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider border ${kindBadgeClass}`}
        >
          {kind}
        </span>
        {isRootCause && (
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse motion-reduce:animate-none">
            ROOT CAUSE
          </span>
        )}
        {metricValue && !isRootCause && (
          <span className="text-[10px] font-mono text-slate-300 font-semibold truncate tabular-nums">
            {metricValue}
          </span>
        )}
      </div>

      <div className="text-xs font-medium text-slate-100 line-clamp-2 leading-snug mb-2">
        {title}
      </div>

      <div className="space-y-1 pt-1.5 border-t border-slate-800/80">
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>Confidence</span>
          <span className="text-slate-200 font-semibold tabular-nums">{confidencePct}%</span>
        </div>
        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#00BAF2] to-[#CCFF00] rounded-full transition-transform duration-400 motion-reduce:transition-none"
            style={{ transform: `scaleX(${confidenceScale})` }}
          />
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-2.5 h-2.5 !bg-slate-600 border border-[#050814]"
      />
    </motion.div>
  );
});
CustomEvidenceNode.displayName = "CustomEvidenceNode";
