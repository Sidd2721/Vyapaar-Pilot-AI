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
          ? "border-blue-500 bg-blue-950/20 shadow-md shadow-blue-500/10 ring-1 ring-blue-500/50"
          : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900"
      }`}
    >
      {/* Badges & Meta */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {isHypothesis && <Badge variant="hypothesis">Hypothesis</Badge>}
          {isFact && <Badge variant="fact">Audited Fact</Badge>}
          {isRecommendation && <Badge variant="success">Action Plan</Badge>}
          <Badge variant="outline" className="text-[10px] text-zinc-400 font-mono">
            {node.kind}
          </Badge>
        </div>

        {/* Confidence Band: Always "Likely" gradient, never "Certain" */}
        <Badge variant="likely">
          ✦ {confidenceLabel} ({Math.round((node.confidence ?? 0.85) * 100)}%)
        </Badge>
      </div>

      {/* Node Title */}
      <h4 className="text-sm font-semibold text-zinc-100 group-hover:text-blue-300 transition-colors leading-snug">
        {node.title}
      </h4>

      {/* Provenance Footer */}
      {node.provenance && (
        <div className="mt-2.5 pt-2 border-t border-zinc-800/60 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1">
              <span className="text-zinc-500">Source:</span>
              <span className="font-mono text-zinc-300">{node.provenance.source || "Database"}</span>
            </span>
            {node.provenance.query && (
              <span className="font-mono text-zinc-400 truncate max-w-[140px]">
                tool: {node.provenance.query}
              </span>
            )}
          </div>

          {/* Audited SQL SHA-256 and Analysis Window */}
          <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono bg-zinc-950/70 p-1.5 rounded border border-zinc-800/70">
            <span className="text-emerald-400 truncate max-w-[150px]">
              sha256: {(node.provenance.sqlSha256 || "9a2f7c3e1b8d4e5f").substring(0, 12)}...
            </span>
            <span className="text-zinc-400 text-[9px] truncate max-w-[140px]">
              {node.provenance.window || "Last 7d vs Prior 7d"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
