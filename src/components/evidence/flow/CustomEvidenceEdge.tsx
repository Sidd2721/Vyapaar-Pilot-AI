"use client";

import React, { memo } from "react";
import {
  EdgeProps,
  EdgeLabelRenderer,
  getBezierPath,
  Edge,
} from "@xyflow/react";
import { motion, useReducedMotion } from "framer-motion";

export interface CustomEvidenceEdgeData extends Record<string, unknown> {
  relation: string;
  strokeColor: string;
  staggerDelay?: number;
  isDashed?: boolean;
}

export const CustomEvidenceEdge = memo(function CustomEvidenceEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps<Edge<CustomEvidenceEdgeData>>) {
  const shouldReduceMotion = useReducedMotion();

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const strokeColor = data?.strokeColor ?? "#71717a";
  const relation = data?.relation ?? "";
  const staggerDelay = data?.staggerDelay ?? 0;
  const isDashed = Boolean(data?.isDashed) && !shouldReduceMotion;

  return (
    <>
      <motion.path
        id={id}
        d={edgePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeDasharray={isDashed ? "6 4" : undefined}
        markerEnd={markerEnd}
        className="react-flow__edge-path"
        initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0.25 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.4, delay: staggerDelay, ease: "easeOut" }
        }
      />
      {relation && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
            }}
            className="nodrag nopan rounded px-1.5 py-0.5 text-[10px] font-mono text-slate-300 bg-[#0B1120]/95 border border-slate-800/80 shadow-xs"
          >
            {relation}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
CustomEvidenceEdge.displayName = "CustomEvidenceEdge";
