"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  EvidenceNode,
  EvidenceEdge,
  SessionReportGraph,
  FIXTURE_NODES,
  FIXTURE_EDGES
} from "@/fixtures/contractFixtures";
import { ToolCallItem } from "@/hooks/useChatStream";
import { decomposeRevenue } from "@/lib/vanik-brain/decomposeRevenue";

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
const EMPTY_TOOLS: ToolCallItem[] = [];

type SessionReportWithSource = SessionReportGraph & {
  source?: string;
  report?: SessionReportGraph["report"] & { source?: string };
  session?: SessionReportGraph["session"] & { source?: string };
};

function synthesizeEdgesFromNodes(nodes: EvidenceNode[]): EvidenceEdge[] {
  const edges: EvidenceEdge[] = [];
  const hypotheses = nodes.filter((n) => n.kind === "hypothesis" || n.kind === "assumption");
  const metrics = nodes.filter((n) => n.kind === "metric");
  const observations = nodes.filter((n) => n.kind === "observation" || n.kind === "evidence");
  const recommendations = nodes.filter((n) => n.kind === "recommendation");

  const primaryHyp = hypotheses[0];
  if (primaryHyp) {
    metrics.forEach((m, i) => {
      edges.push({
        id: `synth-decomp-${i}`,
        src: m.id,
        dst: primaryHyp.id,
        relation: "DECOMPOSES",
        strength: 0.9,
        note: "Metric decomposition leads to causal hypothesis."
      });
    });

    observations.forEach((obs, i) => {
      edges.push({
        id: `synth-supp-${i}`,
        src: obs.id,
        dst: primaryHyp.id,
        relation: "SUPPORTS",
        strength: 0.95,
        note: obs.title
      });
    });

    recommendations.forEach((rec, i) => {
      edges.push({
        id: `synth-lead-${i}`,
        src: primaryHyp.id,
        dst: rec.id,
        relation: "LEADS_TO",
        strength: 0.85,
        note: rec.title
      });
    });
  }

  return edges;
}

function parseInrAmount(raw: string): number {
  const num = Number(raw.replace(/,/g, ""));
  return Number.isFinite(num) ? num : 0;
}

function deriveDecompositionFromTools(toolCalls: ToolCallItem[]): DecompositionMetrics | null {
  const compareTool = toolCalls.find((t) => t.name === "compareSalesPeriods");
  if (!compareTool) return null;

  const revMatch = compareTool.summary.match(/₹([\d,]+)\s+vs\s+₹([\d,]+)/i);
  if (!revMatch) return null;

  const currentRevenue = parseInrAmount(revMatch[1]);
  const previousRevenue = parseInrAmount(revMatch[2]);
  if (currentRevenue <= 0 || previousRevenue <= 0) return null;

  const ordersMatch = compareTool.summary.match(/Orders\s+(down|up)\s+([\d.]+)%/i);
  const rawOrdersMag = ordersMatch ? Number(ordersMatch[2]) : 10;
  const ordersSign = ordersMatch && ordersMatch[1].toLowerCase() === "up" ? 1 : -1;
  const ordersDeltaFraction = (ordersSign * rawOrdersMag) / 100;

  const baseOrders = 10000;
  const currOrders = Math.max(1, Math.round(baseOrders * (1 + ordersDeltaFraction)));

  try {
    const res = decomposeRevenue(
      { revenue: previousRevenue, orders: baseOrders },
      { revenue: currentRevenue, orders: currOrders }
    );
    return {
      currentRevenue,
      previousRevenue,
      deltaPct: res.deltaPct,
      ordersDeltaPct: res.ordersDeltaPct,
      aovDeltaPct: res.aovDeltaPct,
      logShareOrdersPct: res.logShareOrdersPct,
      logShareAovPct: res.logShareAovPct
    };
  } catch {
    return null;
  }
}

export function useEvidenceGraph(
  sessionId: string | null,
  streamedNodes: EvidenceNode[] = EMPTY_NODES,
  toolCalls: ToolCallItem[] = EMPTY_TOOLS,
  isReplaySession: boolean = false
) {
  const [fetchedNodes, setFetchedNodes] = useState<EvidenceNode[] | null>(null);
  const [fetchedEdges, setFetchedEdges] = useState<EvidenceEdge[] | null>(null);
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
      setFetchedNodes(null);
      setFetchedEdges(null);
      setError(null);
      setIsReplay(false);
      setIsLoading(false);
      return;
    }

    if (isReplaySession && streamedNodes.length > 0) {
      setFetchedNodes(null);
      setFetchedEdges(null);
      setError(null);
      setIsReplay(true);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setFetchedNodes(null);
    setFetchedEdges(null);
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

        setFetchedNodes(data.graph?.nodes && data.graph.nodes.length > 0 ? data.graph.nodes : null);
        setFetchedEdges(data.graph?.edges && data.graph.edges.length > 0 ? data.graph.edges : null);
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

        // Ephemeral replay session UUID not persisted in DB: use streamed nodes cleanly without error banner
        if (streamedNodes.length > 0) {
          setError(null);
          setIsReplay(true);
          setFetchedNodes(null);
          setFetchedEdges(null);
          return;
        }

        setError(msg);
        setIsReplay(true);
        setFetchedNodes(FIXTURE_NODES);
        setFetchedEdges(FIXTURE_EDGES);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sessionId, reloadNonce, streamedNodes.length, isReplaySession]);

  // Active nodes: DB/API fetched nodes > live streamed nodes > initial pre-session fixture nodes
  const allNodes = useMemo(() => {
    if (fetchedNodes && fetchedNodes.length > 0) {
      const map = new Map<string, EvidenceNode>();
      for (const node of fetchedNodes) {
        map.set(node.id, node);
      }
      for (const sNode of streamedNodes) {
        if (!map.has(sNode.id)) {
          map.set(sNode.id, sNode);
        }
      }
      return Array.from(map.values());
    }

    if (streamedNodes.length > 0) {
      return streamedNodes;
    }

    return FIXTURE_NODES;
  }, [fetchedNodes, streamedNodes]);

  // Active edges: DB/API fetched edges > synthesized edges for streamed session > initial fixture edges
  const activeEdges = useMemo(() => {
    if (fetchedEdges && fetchedEdges.length > 0) {
      return fetchedEdges;
    }
    if (streamedNodes.length > 0) {
      return synthesizeEdgesFromNodes(allNodes);
    }
    return FIXTURE_EDGES;
  }, [fetchedEdges, streamedNodes.length, allNodes]);

  const selectedNode = useMemo(() => {
    return allNodes.find((n) => n.id === selectedNodeId) || null;
  }, [allNodes, selectedNodeId]);

  // Connected edges for the selected node
  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return activeEdges;
    return activeEdges.filter((e) => e.src === selectedNodeId || e.dst === selectedNodeId);
  }, [activeEdges, selectedNodeId]);

  // Extract decomposition metrics from nodes payload or real vanik-brain calculation from tool summary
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

    if (streamedNodes.length > 0 || toolCalls.length > 0) {
      return deriveDecompositionFromTools(toolCalls);
    }

    return null;
  }, [allNodes, streamedNodes.length, toolCalls]);

  return {
    nodes: allNodes,
    edges: activeEdges,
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
