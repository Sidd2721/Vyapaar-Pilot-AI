"use client";

import React from "react";
import { ToolCallItem } from "@/hooks/useChatStream";
import { Badge } from "@/components/ui/badge";

interface InvestigationStepsProps {
  currentStep: string | null;
  toolCalls: ToolCallItem[];
  streamError: string | null;
  isReplay?: boolean;
  replayNotice?: string | null;
  onTriggerReplay?: () => void;
}

export function InvestigationSteps({
  currentStep,
  toolCalls,
  streamError,
  isReplay = false,
  replayNotice,
  onTriggerReplay
}: InvestigationStepsProps) {
  if (!currentStep && toolCalls.length === 0 && !streamError && !replayNotice) {
    return null;
  }

  return (
    <div className="mb-4 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 sm:p-4 text-xs">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <span className="font-semibold text-zinc-300 flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {currentStep ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
              </>
            ) : streamError ? (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            )}
          </span>
          ReAct Investigation Trail
        </span>
        <div className="flex items-center gap-1.5">
          {isReplay && <Badge variant="replay">REPLAY</Badge>}
          <Badge variant={currentStep ? "warning" : streamError ? "destructive" : "success"}>
            {currentStep ? "Investigating" : streamError ? "Error" : "Analysis Complete"}
          </Badge>
        </div>
      </div>

      {/* Replay Notice Banner */}
      {replayNotice && (
        <div className="mb-3 rounded-lg bg-amber-950/40 border border-amber-500/40 p-2 text-amber-200 flex items-center gap-2 text-[11px]">
          <Badge variant="replay" className="shrink-0">REPLAY</Badge>
          <span className="leading-snug">{replayNotice}</span>
        </div>
      )}

      {/* Active Step Indicator */}
      {currentStep && (
        <div className="flex items-center gap-2 rounded-lg bg-blue-950/40 border border-blue-900/40 p-2 text-blue-300 font-medium mb-3 animate-pulse">
          <svg className="animate-spin h-3.5 w-3.5 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span className="truncate">{currentStep}</span>
        </div>
      )}

      {/* Stream Error Alert */}
      {streamError && (
        <div className="mb-3 rounded-lg bg-rose-950/40 border border-rose-900/50 p-2.5 text-rose-300 flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <span className="text-rose-400 font-bold shrink-0">⚠</span>
            <div className="min-w-0">
              <div className="font-semibold">Investigation Error / Gate Blocked</div>
              <div className="text-[11px] opacity-90 mt-0.5 break-words">{streamError}</div>
            </div>
          </div>
          {onTriggerReplay && (
            <button
              type="button"
              onClick={onTriggerReplay}
              className="shrink-0 px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-[10px] font-semibold"
            >
              Load REPLAY
            </button>
          )}
        </div>
      )}

      {/* Tool Call History */}
      {toolCalls.length > 0 && (
        <div className="space-y-1.5 mt-1">
          {toolCalls.map((tool) => (
            <div
              key={tool.id}
              className="flex items-start gap-2 rounded-lg bg-zinc-900/90 border border-zinc-800/80 p-2 text-zinc-300 font-mono text-[11px]"
            >
              <Badge variant="outline" className="shrink-0 font-mono text-[10px] text-zinc-400">
                {tool.name}
              </Badge>
              <span className="font-sans text-xs text-zinc-300 flex-1 leading-tight break-words">
                {tool.summary}
              </span>
              <span className="text-emerald-400 shrink-0 text-xs">✓</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
