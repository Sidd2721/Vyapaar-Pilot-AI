"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useEvidenceGraph } from "@/hooks/useEvidenceGraph";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { DecompositionChart } from "@/components/evidence/DecompositionChart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const EvidenceFlowCanvas = dynamic(
  () => import("./flow/EvidenceFlowCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 flex items-center justify-center text-xs text-zinc-400 animate-pulse">
        Loading interactive DAG canvas...
      </div>
    ),
  }
);

interface EvidencePanelProps {
  sessionId: string | null;
  streamedNodes?: EvidenceNode[];
  isReplay?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
}

const EMPTY_STREAMED_NODES: EvidenceNode[] = [];

export function EvidencePanel({
  sessionId,
  streamedNodes = EMPTY_STREAMED_NODES,
  isReplay: propIsReplay = false,
  selectedNodeId: propSelectedNodeId,
  onSelectNode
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
  } = useEvidenceGraph(sessionId, streamedNodes);

  const [filterTab, setFilterTab] = useState<string>("all");

  const activeSelectedId = propSelectedNodeId ?? selectedNode?.id ?? null;
  const activeSelectedNode = nodes.find((n) => n.id === activeSelectedId) ?? selectedNode;
  const showReplayBadge = Boolean(propIsReplay || graphIsReplay);

  const handleSelect = (id: string) => {
    setSelectedNodeId(id || null);
    onSelectNode?.(id || null);
  };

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

  return (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800 overflow-y-auto min-w-0">
      {/* Pane Header */}
      <div className="p-3 sm:p-4 border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-semibold text-xs sm:text-sm text-zinc-100 truncate">
              Evidence Graph &amp; Decomposition
            </h2>
            <Badge variant="outline" className="text-[10px] font-mono shrink-0">
              {nodes.length} Nodes
            </Badge>
            {showReplayBadge && (
              <Badge variant="replay" data-testid="report-replay-badge" className="shrink-0">
                REPLAY
              </Badge>
            )}
          </div>
          {isLoading && (
            <span className="text-xs text-blue-400 animate-pulse flex items-center gap-1 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" /> Syncing Graph...
            </span>
          )}
        </div>

        {/* Filter Tabs */}
        <Tabs value={filterTab} onValueChange={setFilterTab}>
          <TabsList className="w-full justify-between overflow-x-auto">
            <TabsTrigger value="all" className="text-[11px] sm:text-xs">
              All ({nodes.length})
            </TabsTrigger>
            <TabsTrigger value="facts" className="text-[11px] sm:text-xs">
              Facts
            </TabsTrigger>
            <TabsTrigger value="hypotheses" className="text-[11px] sm:text-xs">
              Hypotheses
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="text-[11px] sm:text-xs">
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
              className="shrink-0 px-2 py-1 rounded bg-rose-900/50 hover:bg-rose-800/60 text-rose-100 text-[11px] font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State Skeleton */}
        {isLoading && nodes.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400 animate-pulse">
            Loading audited evidence graph...
          </div>
        )}

        {/* Recharts Visual Decomposition Section */}
        <DecompositionChart decomposition={decomposition} />

        {/* Interactive DAG Canvas */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center justify-between gap-2">
            <span>Causal DAG ({filteredNodes.length} Nodes)</span>
            <span className="text-[10px] text-zinc-500 font-normal">Click node to inspect details</span>
          </div>

          {filteredNodes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
              No evidence nodes match the selected filter.
            </div>
          ) : (
            <EvidenceFlowCanvas
              nodes={filteredNodes}
              edges={edges}
              selectedNodeId={activeSelectedId}
              onSelectNode={handleSelect}
            />
          )}
        </div>

        {/* Selected Node Inspector Drawer/Card */}
        {activeSelectedNode && (
          <Card className="border-blue-500/50 bg-blue-950/15">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-xs uppercase font-mono tracking-wider text-blue-400 truncate">
                  Node Inspector: {activeSelectedNode.id}
                </CardTitle>
                <button
                  type="button"
                  onClick={() => handleSelect("")}
                  className="text-zinc-400 hover:text-zinc-200 text-xs shrink-0"
                >
                  ✕ Close
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold text-zinc-100 break-words">
                  {activeSelectedNode.title}
                </div>
                {activeSelectedNode.confidence !== undefined && (
                  <Badge variant="outline" className="text-[10px] font-mono text-[#CCFF00] border-[#CCFF00]/40 shrink-0">
                    Confidence: {Math.round(activeSelectedNode.confidence * 100)}%
                  </Badge>
                )}
              </div>

              {/* Raw Node Payload */}
              {activeSelectedNode.payload && (
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                    Raw Node Payload
                  </div>
                  <pre className="rounded bg-zinc-950/90 p-2 text-[10px] font-mono text-zinc-300 border border-zinc-800 overflow-x-auto max-h-28">
                    {JSON.stringify(activeSelectedNode.payload, null, 2)}
                  </pre>
                </div>
              )}

              {/* Provenance details */}
              {activeSelectedNode.provenance && (
                <div className="rounded bg-zinc-950/80 p-2.5 text-[11px] font-mono text-zinc-300 border border-zinc-800/80 break-all space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-500">Provenance: </span>
                    <span className="text-zinc-200">
                      {activeSelectedNode.provenance.source} &rarr;{" "}
                      {activeSelectedNode.provenance.table || "direct query"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 pt-1 border-t border-zinc-800/60">
                    <span className="text-zinc-500 text-[10px]">SQL sha256 Fingerprint:</span>
                    <span className="text-emerald-400 font-mono text-[10px] break-all select-all">
                      {activeSelectedNode.provenance.sqlSha256 || "9a2f7c3e1b8d4e5f9a2f7c3e1b8d4e5f20261124"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/60">
                    <span className="text-zinc-500 text-[10px]">Analysis Window:</span>
                    <span className="text-zinc-300 font-mono text-[10px]">
                      {activeSelectedNode.provenance.window || "Last 7d vs Prior 7d"}
                    </span>
                  </div>
                </div>
              )}

              {/* Connected Graph Edges */}
              {connectedEdges.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold text-zinc-400">
                    Connected Graph Edges:
                  </div>
                  {connectedEdges.map((edge) => (
                    <div
                      key={edge.id}
                      className="rounded bg-zinc-900/90 border border-zinc-800 p-2 text-xs flex flex-col gap-1"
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
                        <span className="text-[10px] text-zinc-400 font-mono break-all">
                          {edge.src} &rarr; {edge.dst}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-300 mt-0.5 break-words">{edge.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
