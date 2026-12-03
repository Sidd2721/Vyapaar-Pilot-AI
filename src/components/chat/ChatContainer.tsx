"use client";

import React, { useState, useRef, useEffect } from "react";
import { RotateCcw, Send, Sparkles, Square } from "lucide-react";
import { useChatStream, ToolCallItem } from "@/hooks/useChatStream";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { InvestigationSteps } from "@/components/chat/InvestigationSteps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EvidenceNode } from "@/fixtures/contractFixtures";

interface ChatContainerProps {
  onSelectNode?: (nodeId: string) => void;
  onSessionChange?: (sessionId: string | null) => void;
  onNodesChange?: (nodes: EvidenceNode[]) => void;
  onToolCallsChange?: (toolCalls: ToolCallItem[]) => void;
  onReplayChange?: (isReplay: boolean) => void;
  onStreamErrorChange?: (error: string | null) => void;
  externalPrompt?: { id: number; text: string } | null;
}

export function ChatContainer({
  onSelectNode,
  onSessionChange,
  onNodesChange,
  onToolCallsChange,
  onReplayChange,
  onStreamErrorChange,
  externalPrompt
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
    activeTurnId,
    sendMessage,
    stopStreaming,
    selectTurn,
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
    onToolCallsChange?.(toolCalls);
  }, [toolCalls, onToolCallsChange]);

  useEffect(() => {
    onReplayChange?.(isReplay);
  }, [isReplay, onReplayChange]);

  useEffect(() => {
    onStreamErrorChange?.(streamError);
  }, [streamError, onStreamErrorChange]);

  const lastTriggeredPromptIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (externalPrompt && externalPrompt.id !== lastTriggeredPromptIdRef.current) {
      lastTriggeredPromptIdRef.current = externalPrompt.id;
      void sendMessage(externalPrompt.text);
    }
  }, [externalPrompt, sendMessage]);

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

  const handleSelectTurn = (turnId: string) => {
    selectTurn(turnId);
    onSelectNode?.("");
  };

  const samplePrompts = [
    "Meri sales kam kyu ho rahi hai?",
    "Why did sales dip in the evening?",
    "Tata Tea Gold stockout ka kya impact hua?"
  ];

  return (
    <div className="flex flex-col h-full bg-[#050814] border-r border-slate-800/90 min-w-0">
      {/* Pane Header */}
      <div className="flex items-center justify-between gap-2 p-3 sm:p-4 border-b border-slate-800/90 bg-[#0B1120]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 ring-4 ring-emerald-500/20" />
          <h2 className="font-semibold text-xs sm:text-sm text-slate-100 truncate">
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
            <span className="hidden sm:inline text-[10px] font-mono text-slate-400 bg-[#050814]/80 px-2 py-0.5 rounded border border-slate-800">
              {sessionId.substring(0, 8)}...
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={resetChat}
            className="text-slate-400 hover:text-slate-100 h-7 px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
            title="Reset conversation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>

      {/* Message Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
            Apna business sawaal neeche likhein ya quick prompt select karein.
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              isActiveTurn={msg.id === activeTurnId}
              onSelectNode={onSelectNode}
              onSelectTurn={handleSelectTurn}
            />
          ))
        )}

        {/* Accessible Stream Status Region */}
        <div role="status" aria-live="polite" aria-atomic="false" className="space-y-2">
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
              <div className="max-w-[85%] rounded-2xl rounded-bl-xs px-4 py-3 bg-[#0B1120] border border-slate-800 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="h-2 w-2 rounded-full bg-[#00BAF2] animate-pulse motion-reduce:animate-none" />
                  <span className="font-semibold text-slate-200">VyaparPilot AI</span>
                  <span className="text-[10px] text-slate-500 font-mono">streaming analysis...</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="h-2.5 w-48 bg-slate-800/80 rounded animate-pulse motion-reduce:animate-none" />
                  <div className="h-2.5 w-64 bg-slate-800/60 rounded animate-pulse motion-reduce:animate-none" />
                  <div className="h-2.5 w-36 bg-slate-800/40 rounded animate-pulse motion-reduce:animate-none" />
                </div>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00BAF2] animate-bounce motion-reduce:animate-none [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00BAF2] animate-bounce motion-reduce:animate-none [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00BAF2] animate-bounce motion-reduce:animate-none" />
                  <span className="inline-block w-1.5 h-3.5 bg-[#CCFF00] animate-pulse motion-reduce:animate-none ml-1" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="px-3 sm:px-4 py-2 border-t border-slate-800/70 bg-[#0B1120]/50 flex gap-1.5 overflow-x-auto no-scrollbar">
        {samplePrompts.map((prompt, i) => (
          <button
            key={i}
            type="button"
            disabled={isStreaming}
            onClick={() => sendMessage(prompt)}
            className="shrink-0 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-[#00BAF2]/40 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <Sparkles className="w-3 h-3 text-[#CCFF00] shrink-0" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-slate-800/90 bg-[#0B1120]/80 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Apna sawaal poochiye (e.g. Sales kyu gir gayi?)..."
          disabled={isStreaming}
          className="flex-1 min-w-0 rounded-lg bg-[#050814]/90 border border-slate-700/80 px-3 sm:px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#00BAF2] focus-visible:ring-2 focus-visible:ring-[#00BAF2]/60 disabled:opacity-50 transition-colors"
        />
        {isStreaming ? (
          <Button
            type="button"
            variant="destructive"
            size="md"
            onClick={stopStreaming}
            data-testid="chat-stop-button"
            aria-label="Stop streaming response"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Stop</span>
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={!input.trim()}
            size="md"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Bhejo</span>
          </Button>
        )}
      </form>
    </div>
  );
}
