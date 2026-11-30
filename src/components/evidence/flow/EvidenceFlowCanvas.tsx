"use client";

import React, { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  Node,
  Edge,
  MarkerType,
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

export default function EvidenceFlowCanvas({
  nodes,
  edges = [],
  selectedNodeId,
  onSelectNode,
}: EvidenceFlowCanvasProps) {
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
        const xOffset = (colIndex - (count - 1) / 2) * 260 + 260;
        const yOffset = level * 160 + 40;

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
        labelStyle: { fill: "#a1a1aa", fontSize: 10, fontFamily: "monospace" },
        labelBgStyle: { fill: "#18181b", fillOpacity: 0.9 },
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
      className="w-full h-[420px] rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden relative shadow-inner"
    >
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.2}
        maxZoom={1.5}
        onNodeClick={(_event, node) => onSelectNode?.(node.id)}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#27272a" />
        <Controls className="!bg-zinc-900 !border-zinc-800 !text-zinc-300 [&>button]:!border-zinc-800 [&>button]:!bg-zinc-900 [&>button:hover]:!bg-zinc-800" />
      </ReactFlow>
    </div>
  );
}
