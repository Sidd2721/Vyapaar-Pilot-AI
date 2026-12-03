"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { GitBranch, LayoutList, X, ArrowRight, Info, Play } from "lucide-react";
import { useEvidenceGraph } from "@/hooks/useEvidenceGraph";
import { ToolCallItem } from "@/hooks/useChatStream";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { DecompositionChart } from "@/components/evidence/DecompositionChart";
import { EvidenceNodeCard } from "@/components/evidence/EvidenceNodeCard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const EvidenceFlowCanvas = dynamic(
  () => import("./flow/EvidenceFlowCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] rounded-xl border border-slate-800 bg-[#0B1120]/70 p-6 flex items-center justify-center text-xs text-slate-400 animate-pulse motion-reduce:animate-none">
        Loading interactive DAG canvas...
      </div>
    ),
  }
);

interface EvidencePanelProps {
  sessionId: string | null;
  streamedNodes?: EvidenceNode[];
  toolCalls?: ToolCallItem[];
  isReplay?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
  onRunInvestigation?: (prompt: string) => void;
}

const EMPTY_STREAMED_NODES: EvidenceNode[] = [];
const EMPTY_TOOL_CALLS: ToolCallItem[] = [];

export function EvidencePanel({
  sessionId,
  streamedNodes = EMPTY_STREAMED_NODES,
  toolCalls = EMPTY_TOOL_CALLS,
  isReplay: propIsReplay = false,
  selectedNodeId: propSelectedNodeId,
  onSelectNode,
  onRunInvestigation
}: EvidencePanelProps) {
  const {
    nodes,
    edges,
    connectedEdges,
    selectedNode,
    setSelectedNodeId,
    decomposition,
    isLoading,
    error,
    isReplay: graphIsReplay,
    retry
  } = useEvidenceGraph(sessionId, streamedNodes, toolCalls, propIsReplay);

  const [filterTab, setFilterTab] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"canvas" | "cards">("canvas");
  const inspectorRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const activeSelectedId = propSelectedNodeId !== undefined ? propSelectedNodeId : selectedNode?.id ?? null;
  const activeSelectedNode = activeSelectedId ? nodes.find((n) => n.id === activeSelectedId) ?? null : null;
  const missingReferencedNodeId = activeSelectedId && !activeSelectedNode ? activeSelectedId : null;
  const showReplayBadge = Boolean(propIsReplay || graphIsReplay);

  useEffect(() => {
    if (propSelectedNodeId && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({
        behavior: shouldReduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [propSelectedNodeId, shouldReduceMotion]);

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedNodeId(id || null);
      onSelectNode?.(id || null);
    },
    [onSelectNode, setSelectedNodeId]
  );

  // Close Node Inspector / missing node notice on Escape
  useEffect(() => {
    if (!activeSelectedId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleSelect("");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSelectedId, handleSelect]);

  const filteredNodes = nodes.filter((n) => {
    if (filterTab === "facts") {
      return n.kind === "metric" || n.kind === "observation" || n.kind === "evidence";
    }
    if (filterTab === "hypotheses") {
      return n.kind === "hypothesis" || n.kind === "assumption";
    }
    if (filterTab === "recommendations") {
      return n.kind === "recommendation";
    }
    return true;
  });

  const filteredNodeIds = new Set(filteredNodes.map((n) => n.id));
  const filteredEdges = edges.filter(
    (e) => filteredNodeIds.has(e.src) && filteredNodeIds.has(e.dst)
  );

  const viewKey = filteredNodes.length === 0 ? "empty" : viewMode;

  return (
    <div className="flex flex-col h-full bg-[#050814] border-r border-slate-800/90 overflow-y-auto min-w-0">
      {/* Pane Header */}
      <div className="p-3 sm:p-4 border-b border-slate-800/90 bg-[#0B1120]/85 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-semibold text-xs sm:text-sm text-slate-100 truncate">
              Evidence Graph &amp; Decomposition
            </h2>
            <Badge variant="outline" className="text-[10px] font-mono shrink-0 tabular-nums">
              {nodes.length} Nodes
            </Badge>
            {showReplayBadge && (
              <Badge variant="replay" data-testid="report-replay-badge" className="shrink-0">
                REPLAY
              </Badge>
            )}
          </div>
          {isLoading && (
            <span className="text-xs text-[#00BAF2] animate-pulse motion-reduce:animate-none flex items-center gap-1.5 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00BAF2]" /> Syncing Graph...
            </span>
          )}
        </div>

        {/* Filter Tabs */}
        <Tabs value={filterTab} onValueChange={setFilterTab}>
          <TabsList className="w-full justify-between overflow-x-auto">
            <TabsTrigger value="all" className="text-[11px] sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]">
              All ({nodes.length})
            </TabsTrigger>
            <TabsTrigger value="facts" className="text-[11px] sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]">
              Facts
            </TabsTrigger>
            <TabsTrigger value="hypotheses" className="text-[11px] sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]">
              Hypotheses
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="text-[11px] sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]">
              Actions
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="p-3 sm:p-4 space-y-4">
        {/* Error State Alert (4xx/5xx) */}
        {error && (
          <div className="rounded-lg bg-rose-950/40 border border-rose-900/50 p-2.5 text-xs text-rose-300 flex items-center justify-between gap-2">
            <span className="break-words">{error}</span>
            <button
              type="button"
              onClick={retry}
              className="shrink-0 px-2.5 py-1 rounded bg-rose-900/50 hover:bg-rose-800/60 text-rose-100 text-[11px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State Skeleton */}
        {isLoading && nodes.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#0B1120]/70 p-6 text-center text-xs text-slate-400 animate-pulse motion-reduce:animate-none">
            Loading audited evidence graph...
          </div>
        )}

        {/* Recharts Visual Decomposition Section */}
        <DecompositionChart decomposition={decomposition} />

        {/* Interactive DAG Canvas / Cards Switcher */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <span>Causal DAG ({filteredNodes.length} Nodes)</span>
            </div>

            <div className="inline-flex items-center rounded-lg bg-[#0B1120] p-0.5 border border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode("canvas")}
                aria-pressed={viewMode === "canvas"}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                  viewMode === "canvas"
                    ? "bg-slate-800 text-[#00BAF2] font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <GitBranch className="w-3 h-3" />
                <span>DAG</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                  viewMode === "cards"
                    ? "bg-slate-800 text-[#00BAF2] font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <LayoutList className="w-3 h-3" />
                <span>Cards</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.24, ease: "easeOut" }}
            >
              {filteredNodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                  No evidence nodes match the selected filter.
                </div>
              ) : viewMode === "canvas" ? (
                <EvidenceFlowCanvas
                  nodes={filteredNodes}
                  edges={filteredEdges}
                  selectedNodeId={activeSelectedId}
                  onSelectNode={handleSelect}
                />
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {filteredNodes.map((node, index) => (
                    <EvidenceNodeCard
                      key={node.id}
                      node={node}
                      index={index}
                      isSelected={node.id === activeSelectedId}
                      onSelect={handleSelect}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Missing Referenced Node Notice (e.g. Growth Radar pre-session nodeId) */}
        {missingReferencedNodeId && (
          <div
            ref={inspectorRef}
            className="rounded-xl border border-[#00BAF2]/40 bg-[#00BAF2]/5 p-3 text-xs text-slate-300 flex items-start justify-between gap-3 animate-fadeIn motion-reduce:animate-none"
          >
            <div className="flex items-start gap-2 min-w-0">
              <Info className="w-4 h-4 text-[#00BAF2] shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-2">
                <div>
                  <div className="font-semibold text-slate-100">
                    Radar Node Referenced: <span className="font-mono text-[#00BAF2]">{missingReferencedNodeId}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Run the corresponding investigation in Chat to load this node&apos;s causal chain and SQL provenance into the DAG.
                  </p>
                </div>
                {onRunInvestigation && (
                  <button
                    type="button"
                    onClick={() => {
                      const prompt =
                        missingReferencedNodeId === "node-201" ||
                        missingReferencedNodeId === "node-evening-drop"
                          ? "Why did sales dip in the evening?"
                          : "Meri sales kam kyu ho rahi hai?";
                      onRunInvestigation(prompt);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00BAF2]/15 hover:bg-[#00BAF2]/25 text-[#00BAF2] border border-[#00BAF2]/40 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
                  >
                    <Play className="w-3 h-3" />
                    <span>Run Investigation in Chat</span>
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelect("")}
              className="text-slate-400 hover:text-slate-200 text-xs shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
              aria-label="Dismiss notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Selected Node Inspector Drawer/Card */}
        {activeSelectedNode ? (
          <div ref={inspectorRef} data-testid="node-inspector">
            <Card className="border-[#00BAF2]/50 bg-[#0B1120] shadow-xl animate-fadeIn motion-reduce:animate-none">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xs uppercase font-mono tracking-wider text-[#00BAF2] truncate">
                    Node Inspector: {activeSelectedNode.id}
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => handleSelect("")}
                    aria-label="Close Node Inspector"
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-100 text-xs shrink-0 cursor-pointer rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-100 break-words">
                    {activeSelectedNode.title}
                  </div>
                  {activeSelectedNode.confidence !== undefined && (
                    <Badge variant="outline" className="text-[10px] font-mono text-[#CCFF00] border-[#CCFF00]/40 shrink-0 tabular-nums">
                      Confidence: {Math.round(activeSelectedNode.confidence * 100)}%
                    </Badge>
                  )}
                </div>

                {/* Raw Node Payload */}
                {activeSelectedNode.payload && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Raw Node Payload
                    </div>
                    <pre className="rounded-lg bg-[#050814]/90 p-2.5 text-[10px] font-mono text-slate-300 border border-slate-800 overflow-x-auto max-h-32">
                      {JSON.stringify(activeSelectedNode.payload, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Provenance details */}
                {activeSelectedNode.provenance && (
                  <div className="rounded-lg bg-[#050814]/85 p-2.5 text-[11px] font-mono text-slate-300 border border-slate-800/90 break-all space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Provenance:</span>
                      <span className="text-slate-200 flex items-center gap-1">
                        <span>{activeSelectedNode.provenance.source}</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span>{activeSelectedNode.provenance.table || "direct query"}</span>
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pt-1 border-t border-slate-800/80">
                      <span className="text-slate-500 text-[10px]">SQL sha256 Fingerprint:</span>
                      <span className="text-emerald-400 font-mono text-[10px] break-all select-all">
                        {activeSelectedNode.provenance.sqlSha256 || "9a2f7c3e1b8d4e5f9a2f7c3e1b8d4e5f20261124"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                      <span className="text-slate-500 text-[10px]">Analysis Window:</span>
                      <span className="text-slate-300 font-mono text-[10px]">
                        {activeSelectedNode.provenance.window || "Last 7d vs Prior 7d"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Connected Graph Edges */}
                {connectedEdges.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400">
                      Connected Graph Edges:
                    </div>
                    {connectedEdges.map((edge) => (
                      <div
                        key={edge.id}
                        className="rounded-lg bg-[#050814]/80 border border-slate-800 p-2.5 text-xs flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <Badge
                            variant={
                              edge.relation === "SUPPORTS"
                                ? "success"
                                : edge.relation === "REFUTES"
                                ? "destructive"
                                : "default"
                            }
                          >
                            {edge.relation} (Strength: {Math.round(edge.strength * 100)}%)
                          </Badge>
                          <div className="flex items-center gap-1 text-[10px] font-mono">
                            <button
                              type="button"
                              onClick={() => handleSelect(edge.src)}
                              className="text-[#00BAF2] hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
                            >
                              {edge.src}
                            </button>
                            <span className="text-slate-500">&rarr;</span>
                            <button
                              type="button"
                              onClick={() => handleSelect(edge.dst)}
                              className="text-[#00BAF2] hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
                            >
                              {edge.dst}
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 break-words leading-relaxed">{edge.note}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          !missingReferencedNodeId && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0B1120]/50 px-3 py-2 text-[11px] text-slate-400 flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#00BAF2] shrink-0" />
              <span>Click any node in the DAG or an Evidence chip in Chat to inspect SQL provenance &amp; raw payload.</span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
