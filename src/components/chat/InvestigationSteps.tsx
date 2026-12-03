"use client";

import React from "react";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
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
    <div className="mb-4 rounded-xl border border-slate-800/90 bg-[#0B1120]/90 p-3 sm:p-4 text-xs shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <span className="font-semibold text-slate-200 flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {currentStep ? (
              <>
                <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-[#00BAF2] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00BAF2]" />
              </>
            ) : streamError ? (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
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
        <div className="flex items-center gap-2 rounded-lg bg-[#002970]/40 border border-[#00BAF2]/30 p-2 text-[#00BAF2] font-medium mb-3">
          <Loader2 className="animate-spin motion-reduce:animate-none h-3.5 w-3.5 text-[#00BAF2] shrink-0" />
          <span className="truncate">{currentStep}</span>
        </div>
      )}

      {/* Stream Error Alert */}
      {streamError && (
        <div className="mb-3 rounded-lg bg-rose-950/40 border border-rose-900/50 p-2.5 text-rose-300 flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-semibold">Investigation Error / Gate Blocked</div>
              <div className="text-[11px] opacity-90 mt-0.5 break-words">{streamError}</div>
            </div>
          </div>
          {onTriggerReplay && (
            <button
              type="button"
              onClick={onTriggerReplay}
              className="shrink-0 px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-[10px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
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
              className="flex items-start gap-2 rounded-lg bg-[#050814]/85 border border-slate-800/80 p-2 text-slate-300 font-mono text-[11px]"
            >
              <Badge variant="outline" className="shrink-0 font-mono text-[10px] text-[#00BAF2] border-[#00BAF2]/30">
                {tool.name}
              </Badge>
              <span className="font-sans text-xs text-slate-300 flex-1 leading-tight break-words">
                {tool.summary}
              </span>
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
