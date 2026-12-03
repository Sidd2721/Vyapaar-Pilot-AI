"use client";

import React from "react";
import { Anchor, GitBranch } from "lucide-react";
import { ChatMessageItem } from "@/hooks/useChatStream";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  message: ChatMessageItem;
  isActiveTurn?: boolean;
  onSelectNode?: (nodeId: string) => void;
  onSelectTurn?: (messageId: string) => void;
}

export function ChatMessage({
  message,
  isActiveTurn = false,
  onSelectNode,
  onSelectTurn,
}: ChatMessageProps) {
  const isUser = message.sender === "user";
  const showReplayBadge = Boolean(message.isReplay || message.source === "replay");
  const hasSnapshot =
    !isUser &&
    Boolean(
      (message.nodes && message.nodes.length > 0) ||
        (message.toolCalls && message.toolCalls.length > 0) ||
        message.sessionId
    );

  const handleLoadTurn = () => {
    if (hasSnapshot) {
      onSelectTurn?.(message.id);
    }
  };

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div
        onClick={hasSnapshot ? handleLoadTurn : undefined}
        className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-3.5 sm:px-4 py-3 text-sm shadow-sm transition-colors ${
          isUser
            ? "bg-gradient-to-br from-[#002970] to-[#0057b8] border border-[#00BAF2]/30 text-white rounded-br-xs"
            : isActiveTurn
            ? "bg-[#0B1120] border border-[#00BAF2]/60 ring-1 ring-[#00BAF2]/30 text-slate-100 rounded-bl-xs cursor-pointer"
            : hasSnapshot
            ? "bg-[#0B1120] border border-slate-800/90 hover:border-[#00BAF2]/40 text-slate-100 rounded-bl-xs cursor-pointer"
            : "bg-[#0B1120] border border-slate-800/90 text-slate-100 rounded-bl-xs"
        }`}
      >
        {/* Header / Sender */}
        <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] opacity-85 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold tracking-wide">
              {isUser ? "You (Merchant)" : "VyaparPilot AI"}
            </span>
            {!isUser && showReplayBadge && (
              <Badge variant="replay" data-testid="replay-badge">
                REPLAY
              </Badge>
            )}
          </div>
          <span suppressHydrationWarning className="opacity-70 font-mono text-[10px] tabular-nums">
            {message.timestamp}
          </span>
        </div>

        {/* Main Content */}
        <p className="leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>

        {/* Claims & Provenance if final report */}
        {message.claims && message.claims.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Audited Claims &amp; Provenance
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {showReplayBadge && (
                  <Badge variant="replay">REPLAY</Badge>
                )}
                {message.citationCompleteness !== undefined && (
                  <Badge variant={message.citationCompleteness >= 1 ? "success" : "warning"}>
                    {Math.round(message.citationCompleteness * 100)}% Citation Gate Verified
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-1.5 mt-2">
              {message.claims.map((claim, idx) => {
                const claimDisplayLabel =
                  claim.kind === "causal"
                    ? "driver hypothesis"
                    : claim.kind === "recommendation"
                    ? "action plan"
                    : "metric";

                return (
                  <div
                    key={idx}
                    className="rounded-lg bg-[#050814]/80 p-2.5 border border-slate-800/90 text-xs text-slate-300"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge
                        variant={
                          claim.kind === "causal"
                            ? "hypothesis"
                            : claim.kind === "recommendation"
                            ? "success"
                            : "fact"
                        }
                      >
                        {claimDisplayLabel}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-mono">Claim #{idx + 1}</span>
                    </div>
                    <p className="text-slate-200 break-words leading-relaxed">{claim.text}</p>

                    {claim.nodeRefs.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-slate-400">Evidence Nodes:</span>
                        {claim.nodeRefs.map((refId) => (
                          <button
                            key={refId}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (hasSnapshot && !isActiveTurn) {
                                onSelectTurn?.(message.id);
                              }
                              onSelectNode?.(refId);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-[#00BAF2]/10 hover:bg-[#00BAF2]/20 text-[#00BAF2] border border-[#00BAF2]/30 transition-colors cursor-pointer max-w-full break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
                          >
                            <Anchor className="w-2.5 h-2.5 shrink-0" />
                            <span>{refId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Per-turn DAG Snapshot Switcher */}
        {hasSnapshot && (
          <div className="mt-2.5 pt-2 border-t border-slate-800/70 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-mono text-slate-400 tabular-nums">
              {message.nodes?.length ?? 0} nodes · {message.toolCalls?.length ?? 0} tools
            </span>
            <button
              type="button"
              data-testid="chat-turn-snapshot"
              aria-pressed={isActiveTurn}
              onClick={(e) => {
                e.stopPropagation();
                handleLoadTurn();
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
                isActiveTurn
                  ? "bg-[#00BAF2]/20 text-[#00BAF2] border border-[#00BAF2]/40 font-semibold"
                  : "bg-slate-900 text-slate-300 hover:text-[#00BAF2] border border-slate-800 hover:border-[#00BAF2]/40"
              }`}
            >
              <GitBranch className="w-2.5 h-2.5 shrink-0" />
              <span>{isActiveTurn ? "Active in Evidence" : "Load Turn DAG"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
