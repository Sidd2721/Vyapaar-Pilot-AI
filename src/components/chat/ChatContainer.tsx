"use client";

import React, { useState, useRef, useEffect } from "react";
import { useChatStream } from "@/hooks/useChatStream";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { InvestigationSteps } from "@/components/chat/InvestigationSteps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EvidenceNode } from "@/fixtures/contractFixtures";

interface ChatContainerProps {
  onSelectNode?: (nodeId: string) => void;
  onSessionChange?: (sessionId: string | null) => void;
  onNodesChange?: (nodes: EvidenceNode[]) => void;
  onReplayChange?: (isReplay: boolean) => void;
}

export function ChatContainer({
  onSelectNode,
  onSessionChange,
  onNodesChange,
  onReplayChange
}: ChatContainerProps) {
  const {
    messages,
    isStreaming,
    currentStep,
    toolCalls,
    streamedNodes,
    streamError,
    sessionId,
    isReplay,
    replayNotice,
    sendMessage,
    triggerReplayFallback,
    resetChat
  } = useChatStream();

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onSessionChange?.(sessionId);
  }, [sessionId, onSessionChange]);

  useEffect(() => {
    onNodesChange?.(streamedNodes);
  }, [streamedNodes, onNodesChange]);

  useEffect(() => {
    onReplayChange?.(isReplay);
  }, [isReplay, onReplayChange]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentStep, toolCalls]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    const msg = input.trim();
    setInput("");
    sendMessage(msg);
  };

  const samplePrompts = [
    "Meri sales kam kyu ho rahi hai?",
    "Evening sales drop ka root cause kya hai?",
    "Masala Chai stockout ka kya impact hua?"
  ];

  return (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800 min-w-0">
      {/* Pane Header */}
      <div className="flex items-center justify-between gap-2 p-3 sm:p-4 border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-sm">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
          <h2 className="font-semibold text-xs sm:text-sm text-zinc-100 truncate">
            VyaparPilot AI
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isReplay && (
            <Badge variant="replay" data-testid="chat-replay-badge">
              REPLAY
            </Badge>
          )}
          {sessionId && (
            <span className="hidden sm:inline text-[10px] font-mono text-zinc-500 bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-700/60">
              {sessionId.substring(0, 8)}...
            </span>
          )}
          <Button variant="ghost" size="sm" onClick={resetChat} className="text-zinc-400 hover:text-zinc-200">
            Reset
          </Button>
        </div>
      </div>

      {/* Message Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            Apna business sawaal neeche likhein ya quick prompt select karein.
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} onSelectNode={onSelectNode} />
          ))
        )}

        {/* Live ReAct Steps Indicator */}
        <InvestigationSteps
          currentStep={currentStep}
          toolCalls={toolCalls}
          streamError={streamError}
          isReplay={isReplay}
          replayNotice={replayNotice}
          onTriggerReplay={triggerReplayFallback}
        />

        {/* Streaming Shimmer Skeleton & Pulsing Cursor */}
        {isStreaming && (
          <div className="flex w-full justify-start mb-3">
            <div className="max-w-[85%] rounded-2xl rounded-bl-xs px-4 py-3 bg-zinc-900/90 border border-zinc-800 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="font-semibold text-zinc-300">VyaparPilot AI</span>
                <span className="text-[10px] text-zinc-500 font-mono">streaming analysis...</span>
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-2.5 w-48 bg-zinc-800/80 rounded animate-pulse" />
                <div className="h-2.5 w-64 bg-zinc-800/60 rounded animate-pulse" />
                <div className="h-2.5 w-36 bg-zinc-800/40 rounded animate-pulse" />
              </div>
              <div className="flex items-center gap-1.5 pt-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce" />
                <span className="inline-block w-1.5 h-3.5 bg-[#CCFF00] animate-pulse ml-1" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="px-3 sm:px-4 py-2 border-t border-zinc-800/60 bg-zinc-900/30 flex gap-1.5 overflow-x-auto no-scrollbar">
        {samplePrompts.map((prompt, i) => (
          <button
            key={i}
            type="button"
            disabled={isStreaming}
            onClick={() => sendMessage(prompt)}
            className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-300 border border-zinc-700/50 transition-colors disabled:opacity-50"
          >
            💬 {prompt}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-zinc-800 bg-zinc-900/60 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Apna sawaal poochiye (e.g. Sales kyu gir gayi?)..."
          disabled={isStreaming}
          className="flex-1 min-w-0 rounded-lg bg-zinc-900 border border-zinc-700/80 px-3 sm:px-3.5 py-2 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
        />
        <Button type="submit" disabled={!input.trim() || isStreaming} size="md" className="shrink-0">
          {isStreaming ? (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              Soch raha hai...
            </span>
          ) : (
            "Bhejo"
          )}
        </Button>
      </form>
    </div>
  );
}
