"use client";

import React from "react";
import { ChatMessageItem } from "@/hooks/useChatStream";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  message: ChatMessageItem;
  onSelectNode?: (nodeId: string) => void;
}

export function ChatMessage({ message, onSelectNode }: ChatMessageProps) {
  const isUser = message.sender === "user";
  const showReplayBadge = Boolean(message.isReplay || message.source === "replay");

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div
        className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-3.5 sm:px-4 py-3 text-sm shadow-sm transition-all ${
          isUser
            ? "bg-blue-600 text-white rounded-br-xs"
            : "bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-xs"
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
          <span suppressHydrationWarning className="opacity-75">{message.timestamp}</span>
        </div>

        {/* Main Content */}
        <p className="leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>

        {/* Claims & Provenance if final report */}
        {message.claims && message.claims.length > 0 && (
          <div className="mt-3 pt-3 border-t border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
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
                    className="rounded-lg bg-zinc-950/60 p-2 border border-zinc-800 text-xs text-zinc-300"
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
                      <span className="text-[10px] text-zinc-400">Claim #{idx + 1}</span>
                    </div>
                    <p className="text-zinc-200 break-words">{claim.text}</p>

                    {claim.nodeRefs.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] text-zinc-400">Evidence Nodes:</span>
                        {claim.nodeRefs.map((refId) => (
                          <button
                            key={refId}
                            type="button"
                            onClick={() => onSelectNode?.(refId)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-950/60 hover:bg-blue-900/80 text-blue-300 border border-blue-800/50 transition-colors max-w-full break-all"
                          >
                            <span>⚓</span> {refId}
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
      </div>
    </div>
  );
}
