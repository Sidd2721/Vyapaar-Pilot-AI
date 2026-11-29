"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  EvidenceNode,
  EvidenceEdge,
  SessionReportGraph,
  FIXTURE_NODES,
  FIXTURE_EDGES
} from "@/fixtures/contractFixtures";

export interface DecompositionMetrics {
  currentRevenue: number;
  previousRevenue: number;
  deltaPct: number;
  ordersDeltaPct: number;
  aovDeltaPct: number;
  logShareOrdersPct: number;
  logShareAovPct: number;
}

const EMPTY_NODES: EvidenceNode[] = [];

type SessionReportWithSource = SessionReportGraph & {
  source?: string;
  report?: SessionReportGraph["report"] & { source?: string };
  session?: SessionReportGraph["session"] & { source?: string };
};

export function useEvidenceGraph(
  sessionId: string | null,
  streamedNodes: EvidenceNode[] = EMPTY_NODES
) {
  const [nodes, setNodes] = useState<EvidenceNode[]>(FIXTURE_NODES);
  const [edges, setEdges] = useState<EvidenceEdge[]>(FIXTURE_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReplay, setIsReplay] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const retry = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setError(null);
      setIsReplay(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    fetch(`/api/sessions/${sessionId}/report`)
      .then(async (res) => {
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({} as { error?: string; detail?: string }));
          const detail = errBody.detail || errBody.error || `HTTP ${res.status}`;
          const err = new Error(`Report fetch failed (${res.status}): ${detail}`) as Error & {
            status?: number;
          };
          err.status = res.status;
          throw err;
        }
        return res.json() as Promise<SessionReportWithSource>;
      })
      .then((data) => {
        if (!isMounted) return;
        const reportReplay =
          data.source === "replay" ||
          data.report?.source === "replay" ||
          data.session?.source === "replay" ||
          data.session?.status === "replay";
        setIsReplay(Boolean(reportReplay));

        if (data.graph?.nodes) {
          setNodes(data.graph.nodes);
        }
        if (data.graph?.edges) {
          setEdges(data.graph.edges);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const status = (err as { status?: number })?.status;
        const msg = err instanceof Error ? err.message : "Failed to load evidence graph";
        console.warn("[useEvidenceGraph] Fetch error:", msg);

        if (status === 400 || status === 401 || status === 403) {
          setError(msg);
          return;
        }

        // For 404/5xx/offline, surface error notice AND preserve streamed or replay fixture graph
        setError(msg);
        setIsReplay(true);
        if (streamedNodes.length === 0) {
          setNodes(FIXTURE_NODES);
          setEdges(FIXTURE_EDGES);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sessionId, reloadNonce, streamedNodes.length]);

  // Combine streamed nodes with existing nodes without duplicates
  const allNodes = useMemo(() => {
    const map = new Map<string, EvidenceNode>();
    for (const node of nodes) {
      map.set(node.id, node);
    }
    for (const sNode of streamedNodes) {
      map.set(sNode.id, sNode);
    }
    return Array.from(map.values());
  }, [nodes, streamedNodes]);

  const selectedNode = useMemo(() => {
    return allNodes.find((n) => n.id === selectedNodeId) || null;
  }, [allNodes, selectedNodeId]);

  // Connected edges for the selected node
  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return edges;
    return edges.filter((e) => e.src === selectedNodeId || e.dst === selectedNodeId);
  }, [edges, selectedNodeId]);

  // Extract decomposition metrics from nodes payload
  const decomposition: DecompositionMetrics | null = useMemo(() => {
    for (const node of allNodes) {
      const p = node.payload as Record<string, unknown> | undefined;
      if (p && typeof p.logShareOrdersPct === "number" && typeof p.logShareAovPct === "number") {
        return {
          currentRevenue: Number(p.currentRevenue ?? 0),
          previousRevenue: Number(p.previousRevenue ?? 0),
          deltaPct: Number(p.deltaPct ?? 0),
          ordersDeltaPct: Number(p.ordersDeltaPct ?? 0),
          aovDeltaPct: Number(p.aovDeltaPct ?? 0),
          logShareOrdersPct: Number(p.logShareOrdersPct),
          logShareAovPct: Number(p.logShareAovPct)
        };
      }
    }
    return null;
  }, [allNodes]);

  return {
    nodes: allNodes,
    edges,
    connectedEdges,
    selectedNodeId,
    selectedNode,
    setSelectedNodeId,
    decomposition,
    isLoading,
    error,
    isReplay,
    retry
  };
}
