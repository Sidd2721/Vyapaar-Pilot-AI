"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  Calendar,
  Check,
  Copy,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
  TrendingDown,
  X,
} from "lucide-react";
import {
  SHOWCASE_EVIDENCE_GRAPH,
  ShowcaseEvidenceNode,
} from "@/fixtures/showcaseFixtures";

interface NodeCoords {
  xPct: number;
  yPct: number;
  svgX: number;
  svgY: number;
}

const DESKTOP_COORDS: Record<string, NodeCoords> = {
  "ev-rev-drop": { xPct: 12, yPct: 50, svgX: 120, svgY: 200 },
  "ev-log-decomp": { xPct: 37.5, yPct: 26, svgX: 375, svgY: 104 },
  "ev-evening-shift": { xPct: 37.5, yPct: 74, svgX: 375, svgY: 296 },
  "ev-sku-stockout": { xPct: 63.5, yPct: 50, svgX: 635, svgY: 200 },
  "ev-approval-gate": { xPct: 88.5, yPct: 50, svgX: 885, svgY: 200 },
};

function getKindVisuals(kind: ShowcaseEvidenceNode["kind"]) {
  switch (kind) {
    case "metric":
      return {
        label: "Audited Metric",
        badgeClass: "bg-rose-950/70 text-rose-300 border-rose-500/40",
        accentText: "text-rose-400",
        icon: TrendingDown,
      };
    case "observation":
      return {
        label: "Decomposition Slice",
        badgeClass: "bg-[#00BAF2]/10 text-[#00BAF2] border-[#00BAF2]/40",
        accentText: "text-[#00BAF2]",
        icon: Layers,
      };
    case "evidence":
      return {
        label: "Inventory Evidence",
        badgeClass: "bg-amber-950/70 text-amber-300 border-amber-500/40",
        accentText: "text-amber-400",
        icon: Database,
      };
    case "recommendation":
      return {
        label: "Approval Gate",
        badgeClass: "bg-emerald-950/70 text-emerald-300 border-emerald-500/40",
        accentText: "text-[#CCFF00]",
        icon: ShieldCheck,
      };
  }
}

export function EvidenceGraphSection() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);
  const nodeButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const { nodes, edges } = SHOWCASE_EVIDENCE_GRAPH;

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return [];
    return edges.filter(
      (e) => e.src === selectedNodeId || e.dst === selectedNodeId
    );
  }, [edges, selectedNodeId]);

  useEffect(() => {
    if (!selectedNodeId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const prevId = selectedNodeId;
        setSelectedNodeId(null);
        nodeButtonRefs.current[prevId]?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodeId]);

  const handleCloseInspector = () => {
    const prevId = selectedNodeId;
    setSelectedNodeId(null);
    if (prevId) {
      nodeButtonRefs.current[prevId]?.focus();
    }
  };

  const handleCopyHash = async (hash: string) => {
    try {
      await navigator.clipboard?.writeText(hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser contexts
    }
  };

  return (
    <section
      id="evidence-graph"
      data-testid="evidence-graph-section"
      className="py-20 px-4 max-w-5xl mx-auto"
    >
      {/* Header */}
      <div className="text-center space-y-3 mb-10">
        <div className="inline-flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/30">
            <GitBranch className="w-3.5 h-3.5" />
            Citation Lineage DAG
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-900 text-slate-400 border border-slate-700/80 font-mono">
            seeded demo data
          </span>
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Auditable Evidence Graph
        </h2>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
          Every claim traces back to a SHA-256 hashed SQL query and date window. Click any node
          to inspect its deterministic provenance.
        </p>
      </div>

      {/* Interactive DAG Surface */}
      <div className="relative rounded-2xl bg-[#0B1120]/85 border border-slate-800/90 backdrop-blur-xl p-4 sm:p-6 shadow-2xl">
        {/* Desktop Interactive SVG + Node Canvas */}
        <div className="hidden lg:block relative h-[400px] w-full">
          <svg
            viewBox="0 0 1000 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
          >
            <defs>
              <marker
                id="ev-arrow-default"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#38BDF8" fillOpacity="0.55" />
              </marker>
              <marker
                id="ev-arrow-active"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#CCFF00" />
              </marker>
            </defs>

            {edges.map((edge, idx) => {
              const src = DESKTOP_COORDS[edge.src];
              const dst = DESKTOP_COORDS[edge.dst];
              if (!src || !dst) return null;

              const midX = (src.svgX + dst.svgX) / 2;
              const pathD = `M ${src.svgX} ${src.svgY} C ${midX} ${src.svgY}, ${midX} ${dst.svgY}, ${dst.svgX} ${dst.svgY}`;
              const isHighlighted =
                selectedNodeId === edge.src || selectedNodeId === edge.dst;

              return (
                <motion.path
                  key={edge.id}
                  d={pathD}
                  fill="none"
                  stroke={isHighlighted ? "#CCFF00" : "#00BAF2"}
                  strokeOpacity={isHighlighted ? 0.95 : 0.4}
                  strokeWidth={isHighlighted ? 2.5 : 1.75}
                  strokeLinecap="round"
                  markerEnd={
                    isHighlighted
                      ? "url(#ev-arrow-active)"
                      : "url(#ev-arrow-default)"
                  }
                  initial={
                    prefersReducedMotion
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0.25 }
                  }
                  whileInView={{ pathLength: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.7,
                    delay: prefersReducedMotion ? 0 : idx * 0.08,
                    ease: "easeOut",
                  }}
                />
              );
            })}
          </svg>

          {/* Edge relation labels positioned cleanly in gaps */}
          {edges.map((edge) => {
            const src = DESKTOP_COORDS[edge.src];
            const dst = DESKTOP_COORDS[edge.dst];
            if (!src || !dst) return null;

            const leftPct = (src.xPct + dst.xPct) / 2;
            const topPct = (src.yPct + dst.yPct) / 2;
            const isHighlighted =
              selectedNodeId === edge.src || selectedNodeId === edge.dst;

            return (
              <span
                key={`lbl-${edge.id}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wider border transition-colors ${
                  isHighlighted
                    ? "bg-[#050814] text-[#CCFF00] border-[#CCFF00]/60"
                    : "bg-[#050814]/95 text-slate-400 border-slate-800"
                }`}
              >
                {edge.relation}
              </span>
            );
          })}

          {/* Interactive Node Cards */}
          {nodes.map((node, idx) => {
            const coords = DESKTOP_COORDS[node.id];
            if (!coords) return null;
            const visuals = getKindVisuals(node.kind);
            const Icon = visuals.icon;
            const isSelected = selectedNodeId === node.id;

            return (
              <motion.div
                key={node.id}
                style={{ left: `${coords.xPct}%`, top: `${coords.yPct}%` }}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.94 }
                }
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.35,
                  delay: prefersReducedMotion ? 0 : idx * 0.06,
                  ease: "easeOut",
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-[198px]"
              >
                <button
                  ref={(el) => {
                    nodeButtonRefs.current[node.id] = el;
                  }}
                  type="button"
                  data-testid={`evidence-node-${node.id}`}
                  onClick={() =>
                    setSelectedNodeId((curr) =>
                      curr === node.id ? null : node.id
                    )
                  }
                  aria-pressed={isSelected}
                  aria-expanded={isSelected}
                  className={`w-full text-left p-3.5 rounded-xl border transition-transform hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814] ${
                    isSelected
                      ? "bg-[#050814] border-[#CCFF00] shadow-lg shadow-[#CCFF00]/15"
                      : "bg-[#050814]/95 border-slate-800/90 hover:border-[#00BAF2]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border ${visuals.badgeClass}`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      {node.kind}
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-white tabular-nums">
                      {node.valueBadge}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-slate-100 leading-snug mb-1">
                    {node.title}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    {node.subtitle}
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-emerald-400">
                    <span>sha256: {node.sqlSha256.slice(0, 8)}...</span>
                    <span className="text-slate-400">
                      {Math.round(node.confidence * 100)}%
                    </span>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Mobile / Tablet Topological Flow (< lg) */}
        <div className="lg:hidden space-y-3">
          {nodes.map((node, idx) => {
            const visuals = getKindVisuals(node.kind);
            const Icon = visuals.icon;
            const isSelected = selectedNodeId === node.id;

            return (
              <div key={node.id} className="space-y-3">
                <motion.button
                  type="button"
                  data-testid={`evidence-node-mobile-${node.id}`}
                  onClick={() =>
                    setSelectedNodeId((curr) =>
                      curr === node.id ? null : node.id
                    )
                  }
                  aria-pressed={isSelected}
                  aria-expanded={isSelected}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 12 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.35,
                    delay: prefersReducedMotion ? 0 : idx * 0.06,
                    ease: "easeOut",
                  }}
                  className={`w-full text-left p-4 rounded-xl border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814] ${
                    isSelected
                      ? "bg-[#050814] border-[#CCFF00] shadow-lg shadow-[#CCFF00]/15"
                      : "bg-[#050814]/95 border-slate-800/90 hover:border-[#00BAF2]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border ${visuals.badgeClass}`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      {visuals.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#CCFF00] tabular-nums">
                      {node.valueBadge}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">{node.title}</div>
                  <div className="text-xs text-slate-400 mt-1">{node.subtitle}</div>
                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-emerald-400">
                    <span>sha256: {node.sqlSha256.slice(0, 12)}...</span>
                    <span className="text-slate-400">{node.dateWindow}</span>
                  </div>
                </motion.button>

                {idx < nodes.length - 1 && (
                  <div className="flex justify-center" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <motion.path
                        d="M 12 2 L 12 22"
                        stroke="#00BAF2"
                        strokeOpacity="0.6"
                        strokeWidth="2"
                        strokeLinecap="round"
                        initial={
                          prefersReducedMotion
                            ? { pathLength: 1 }
                            : { pathLength: 0 }
                        }
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.4,
                          delay: prefersReducedMotion ? 0 : idx * 0.06,
                        }}
                      />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Accessible Status Bar */}
        <div
          aria-live="polite"
          className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"
        >
          <span>
            {selectedNode
              ? `Inspecting "${selectedNode.title}" · SQL sha256 ${selectedNode.sqlSha256.slice(0, 12)}... · Press Esc to close.`
              : "Click any Evidence Graph node above to inspect its SQL SHA-256 hash and date window."}
          </span>
          <span className="font-mono text-[11px] text-slate-400 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800">
            seeded demo data
          </span>
        </div>

        {/* Inspector Drawer / Panel */}
        <AnimatePresence>
          {selectedNode && (
            <motion.aside
              key={selectedNode.id}
              role="region"
              aria-label={`Inspector for ${selectedNode.title}`}
              data-testid="evidence-inspector-drawer"
              initial={
                prefersReducedMotion
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 14 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 10 }
              }
              transition={{
                duration: prefersReducedMotion ? 0 : 0.24,
                ease: "easeOut",
              }}
              className="mt-4 p-5 rounded-xl bg-[#050814] border border-[#00BAF2]/60 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#00BAF2] font-semibold">
                      Provenance Inspector
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 text-slate-300 border border-slate-700">
                      {selectedNode.sampleTag}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 tabular-nums">
                      Likely ({Math.round(selectedNode.confidence * 100)}%)
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {selectedNode.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">
                    {selectedNode.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseInspector}
                  data-testid="evidence-inspector-close"
                  aria-label="Close evidence inspector (Esc)"
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* SQL SHA-256 Hash */}
                <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Audited SQL sha256</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyHash(selectedNode.sqlSha256)}
                      className="inline-flex items-center gap-1 text-[#00BAF2] hover:text-[#CCFF00] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] rounded px-1"
                    >
                      {copiedHash ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div
                    data-testid="evidence-inspector-sha256"
                    className="text-xs font-mono text-emerald-400 break-all"
                  >
                    sha256:{selectedNode.sqlSha256}
                  </div>
                </div>

                {/* Date Window */}
                <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-[#00BAF2]" />
                    <span>Analysis Date Window</span>
                  </div>
                  <div
                    data-testid="evidence-inspector-window"
                    className="text-xs font-mono text-slate-200"
                  >
                    {selectedNode.dateWindow}
                  </div>
                </div>
              </div>

              {/* SQL Query Preview */}
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 space-y-1">
                <div className="text-[11px] font-mono text-slate-400">
                  Read-Only SQL Query (SELECT-only role)
                </div>
                <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                  {selectedNode.sqlPreview}
                </pre>
              </div>

              {/* Connected Lineage Jump Chips */}
              {connectedEdges.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-mono text-slate-400">
                    Connected lineage:
                  </span>
                  {connectedEdges.map((edge) => {
                    const isOutgoing = edge.src === selectedNode.id;
                    const peerId = isOutgoing ? edge.dst : edge.src;
                    const peer = nodes.find((n) => n.id === peerId);
                    if (!peer) return null;

                    return (
                      <button
                        key={edge.id}
                        type="button"
                        onClick={() => setSelectedNodeId(peer.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
                      >
                        {isOutgoing
                          ? `${edge.relation} → ${peer.title}`
                          : `${peer.title} → ${edge.relation}`}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
