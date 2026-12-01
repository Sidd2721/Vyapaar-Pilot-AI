"use client";

import React, { useMemo, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  Node,
  Edge,
  MarkerType,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { EvidenceNode, EvidenceEdge } from "@/fixtures/contractFixtures";
import { CustomEvidenceNode } from "./CustomEvidenceNode";

interface EvidenceFlowCanvasProps {
  nodes: EvidenceNode[];
  edges?: EvidenceEdge[];
  selectedNodeId?: string | null;
  onSelectNode?: (id: string) => void;
}

const nodeTypes = {
  custom: CustomEvidenceNode,
};

function assignLevels(nodes: EvidenceNode[], edges: EvidenceEdge[]): Map<string, number> {
  const levels = new Map<string, number>();

  nodes.forEach((n) => {
    if (n.kind === "metric") {
      levels.set(n.id, 0);
    } else if (n.kind === "hypothesis") {
      levels.set(n.id, 1);
    } else if (n.kind === "observation" || n.kind === "evidence" || n.kind === "assumption") {
      levels.set(n.id, 2);
    } else if (n.kind === "recommendation") {
      levels.set(n.id, 3);
    } else {
      levels.set(n.id, 1);
    }
  });

  // Refine using edge directions if possible
  edges.forEach((e) => {
    const srcLevel = levels.get(e.src) ?? 0;
    const dstLevel = levels.get(e.dst) ?? 1;
    if (dstLevel <= srcLevel) {
      levels.set(e.dst, srcLevel + 1);
    }
  });

  return levels;
}

function FlowAutoFit({ nodeSignature }: { nodeSignature: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void fitView({ padding: 0.22, duration: 250 });
    });
    return () => cancelAnimationFrame(id);
  }, [nodeSignature, fitView]);
  return null;
}

export default function EvidenceFlowCanvas({
  nodes,
  edges = [],
  selectedNodeId,
  onSelectNode,
}: EvidenceFlowCanvasProps) {
  const nodeSignature = useMemo(() => nodes.map((n) => n.id).join("|"), [nodes]);

  const { flowNodes, flowEdges } = useMemo(() => {
    const levels = assignLevels(nodes, edges);

    // Group nodes by level to assign horizontal offsets
    const levelGroups = new Map<number, EvidenceNode[]>();
    nodes.forEach((n) => {
      const lvl = levels.get(n.id) ?? 1;
      if (!levelGroups.has(lvl)) {
        levelGroups.set(lvl, []);
      }
      levelGroups.get(lvl)!.push(n);
    });

    const flowNodes: Node[] = [];
    levelGroups.forEach((groupNodes, level) => {
      const count = groupNodes.length;
      groupNodes.forEach((node, colIndex) => {
        const xOffset = (colIndex - (count - 1) / 2) * 290 + 280;
        const yOffset = level * 170 + 36;

        const isRootCause =
          Boolean(node.payload?.isRootCause) ||
          node.title.toLowerCase().includes("stockout") ||
          node.title.toLowerCase().includes("root cause");

        const metricValue =
          typeof node.payload?.metricValue === "string"
            ? (node.payload.metricValue as string)
            : typeof node.payload?.value === "number" || typeof node.payload?.value === "string"
            ? String(node.payload.value)
            : undefined;

        flowNodes.push({
          id: node.id,
          type: "custom",
          position: { x: xOffset, y: yOffset },
          selected: node.id === selectedNodeId,
          data: {
            id: node.id,
            title: node.title,
            kind: node.kind,
            confidence: node.confidence,
            metricValue,
            isRootCause,
          },
        });
      });
    });

    const flowEdges: Edge[] = edges.map((e) => {
      let strokeColor = "#71717a";
      if (e.relation === "SUPPORTS") strokeColor = "#10b981";
      if (e.relation === "DECOMPOSES") strokeColor = "#00BAF2";
      if (e.relation === "LEADS_TO") strokeColor = "#CCFF00";
      if (e.relation === "REFUTES") strokeColor = "#f43f5e";

      return {
        id: e.id || `${e.src}-${e.dst}`,
        source: e.src,
        target: e.dst,
        animated: e.relation === "LEADS_TO" || e.relation === "DECOMPOSES",
        label: e.relation,
        labelStyle: { fill: "#cbd5e1", fontSize: 10, fontFamily: "monospace" },
        labelBgStyle: { fill: "#0B1120", fillOpacity: 0.92 },
        style: { stroke: strokeColor, strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
          width: 16,
          height: 16,
        },
      };
    });

    return { flowNodes, flowEdges };
  }, [nodes, edges, selectedNodeId]);

  return (
    <div
      data-testid="evidence-flow-canvas"
      className="w-full rounded-xl border border-slate-800/90 bg-[#070B18] overflow-hidden shadow-inner flex flex-col"
    >
      <div className="w-full h-[390px] relative">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          minZoom={0.2}
          maxZoom={1.5}
          onNodeClick={(_event, node) => onSelectNode?.(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <FlowAutoFit nodeSignature={nodeSignature} />
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#1e293b" />
          <Controls className="!bg-[#0B1120] !border-slate-800 !text-slate-300 [&>button]:!border-slate-800 [&>button]:!bg-[#0B1120] [&>button:hover]:!bg-slate-800" />
        </ReactFlow>
      </div>

      {/* Non-overlapping Edge Relation Legend Strip */}
      <div className="flex items-center justify-between flex-wrap gap-2 px-3 py-1.5 border-t border-slate-800/80 bg-[#0B1120]/90 text-[10px] font-mono text-slate-400">
        <span className="text-slate-500">Edge Legend:</span>
        <div className="flex items-center flex-wrap gap-3">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-1.5 w-3 rounded-full bg-[#00BAF2]" /> DECOMPOSES
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-1.5 w-3 rounded-full bg-emerald-500" /> SUPPORTS
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-1.5 w-3 rounded-full bg-[#CCFF00]" /> LEADS_TO
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-1.5 w-3 rounded-full bg-rose-500" /> REFUTES
          </span>
        </div>
      </div>
    </div>
  );
}
