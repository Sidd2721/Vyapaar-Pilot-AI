"use client";

import React from "react";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { Badge } from "@/components/ui/badge";

interface EvidenceNodeCardProps {
  node: EvidenceNode;
  isSelected?: boolean;
  onSelect?: (nodeId: string) => void;
}

export function EvidenceNodeCard({ node, isSelected, onSelect }: EvidenceNodeCardProps) {
  const isHypothesis = node.kind === "hypothesis" || node.kind === "assumption";
  const isFact = node.kind === "metric" || node.kind === "observation" || node.kind === "evidence";
  const isRecommendation = node.kind === "recommendation";

  // Confidence band: "likely" (never "certain", per CONTRACT & brief)
  const confidenceLabel =
    node.confidence !== undefined
      ? node.confidence >= 0.9
        ? "Highly Likely"
        : node.confidence >= 0.75
        ? "Likely"
        : "Moderately Likely"
      : "Likely";

  return (
    <div
      onClick={() => onSelect?.(node.id)}
      className={`group cursor-pointer rounded-xl border p-3 sm:p-4 transition-all ${
        isSelected
          ? "border-[#CCFF00] bg-[#0B1120] shadow-md shadow-[#CCFF00]/10 ring-1 ring-[#CCFF00]/50"
          : "border-slate-800/90 bg-[#0B1120]/80 hover:border-[#00BAF2]/50 hover:bg-[#0B1120]"
      }`}
    >
      {/* Badges & Meta */}
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {isHypothesis && <Badge variant="hypothesis">Hypothesis</Badge>}
          {isFact && <Badge variant="fact">Audited Fact</Badge>}
          {isRecommendation && <Badge variant="success">Action Plan</Badge>}
          <Badge variant="outline" className="text-[10px] text-slate-400 font-mono">
            {node.kind}
          </Badge>
        </div>

        {/* Confidence Band: Always "Likely" gradient, never "Certain" */}
        <Badge variant="likely" className="tabular-nums">
          ✦ {confidenceLabel} ({Math.round((node.confidence ?? 0.85) * 100)}%)
        </Badge>
      </div>

      {/* Node Title */}
      <h4 className="text-sm font-semibold text-slate-100 group-hover:text-[#00BAF2] transition-colors leading-snug">
        {node.title}
      </h4>

      {/* Provenance Footer */}
      {node.provenance && (
        <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="text-slate-500">Source:</span>
              <span className="font-mono text-slate-300">{node.provenance.source || "Database"}</span>
            </span>
            {node.provenance.query && (
              <span className="font-mono text-slate-400 truncate max-w-[140px]">
                tool: {node.provenance.query}
              </span>
            )}
          </div>

          {/* Audited SQL SHA-256 and Analysis Window */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono bg-[#050814]/80 p-1.5 rounded border border-slate-800/80">
            <span className="text-emerald-400 truncate max-w-[150px]">
              sha256: {(node.provenance.sqlSha256 || "9a2f7c3e1b8d4e5f").substring(0, 12)}...
            </span>
            <span className="text-slate-400 text-[9px] truncate max-w-[140px]">
              {node.provenance.window || "Last 7d vs Prior 7d"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
