"use client";

import React, { useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { MessageSquare, GitBranch, ShieldCheck } from "lucide-react";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { EvidencePanel } from "@/components/evidence/EvidencePanel";
import { GrowthRadar, RadarStatusInfo } from "@/components/radar/GrowthRadar";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { MobileActionDrawer } from "@/components/layout/MobileActionDrawer";
import { CockpitKpiStrip } from "@/components/layout/CockpitKpiStrip";
import { SseReconnectBanner } from "@/components/layout/SseReconnectBanner";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { ToolCallItem } from "@/hooks/useChatStream";
import { useApproval } from "@/hooks/useApproval";

export default function DashboardPage() {
  const prefersReduced = useReducedMotion() ?? false;
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [streamedNodes, setStreamedNodes] = useState<EvidenceNode[]>([]);
  const [toolCalls, setToolCalls] = useState<ToolCallItem[]>([]);
  const [isReplay, setIsReplay] = useState<boolean>(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [radarStatus, setRadarStatus] = useState<RadarStatusInfo>({
    count: 0,
    isDemoData: false,
    isLoading: true,
  });
  const [externalPrompt, setExternalPrompt] = useState<{ id: number; text: string } | null>(null);

  // Single shared approval state between Desktop Console & MobileActionDrawer
  const approvalState = useApproval();

  // Mobile View Tab: 'chat' | 'evidence' | 'radar'
  const [mobileTab, setMobileTab] = useState<"chat" | "evidence" | "radar">("chat");

  const switchMobileTab = useCallback(
    (nextTab: "chat" | "evidence" | "radar") => {
      if (nextTab === mobileTab) return;
      const doc =
        typeof document !== "undefined"
          ? (document as Document & { startViewTransition?: (cb: () => void) => unknown })
          : null;
      if (
        doc &&
        "startViewTransition" in doc &&
        typeof doc.startViewTransition === "function" &&
        !prefersReduced
      ) {
        doc.startViewTransition(() => {
          flushSync(() => {
            setMobileTab(nextTab);
          });
        });
      } else {
        setMobileTab(nextTab);
      }
    },
    [mobileTab, prefersReduced]
  );

  const handleSelectNode = (nodeId: string | null) => {
    setSelectedNodeId(nodeId || null);
    // On mobile, automatically switch to evidence tab when a node is selected from chat/radar
    if (nodeId && typeof window !== "undefined" && window.innerWidth < 1024) {
      switchMobileTab("evidence");
    }
  };

  const handleRunInvestigation = (prompt: string) => {
    setExternalPrompt({ id: Date.now(), text: prompt });
    setSelectedNodeId(null);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      switchMobileTab("chat");
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#050814] min-w-0">
      {/* Visible SSE / Network Reconnect Banner (never silent death) */}
      <SseReconnectBanner
        streamError={streamError}
        onReconnect={() => setStreamError(null)}
      />

      {/* Morphing KPI Summary Strip (aspect/height-locked, AnimatePresence) */}
      <CockpitKpiStrip
        streamedNodes={streamedNodes}
        toolCallsCount={toolCalls.length}
        isReplay={isReplay}
        radarStatus={radarStatus}
        approvalState={approvalState}
      />

      {/* Mobile Tab Switcher (Visible only on screens < 1024px) */}
      <div
        role="tablist"
        aria-label="Cockpit Mobile Views"
        className="lg:hidden flex items-center justify-around gap-1 border-b border-slate-800/90 bg-[#0B1120]/95 p-1.5 sm:p-2 text-[11px] sm:text-xs shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "chat"}
          data-testid="mobile-tab-chat"
          onClick={() => switchMobileTab("chat")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
            mobileTab === "chat"
              ? "bg-slate-800 text-[#00BAF2] font-semibold border border-slate-700/80"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Chat</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "evidence"}
          data-testid="mobile-tab-evidence"
          onClick={() => switchMobileTab("evidence")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
            mobileTab === "evidence"
              ? "bg-slate-800 text-[#00BAF2] font-semibold border border-slate-700/80"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <GitBranch className="w-3.5 h-3.5 shrink-0" />
          <span>Evidence</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "radar"}
          data-testid="mobile-tab-radar"
          onClick={() => switchMobileTab("radar")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] ${
            mobileTab === "radar"
              ? "bg-slate-800 text-[#CCFF00] font-semibold border border-slate-700/80"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Approvals</span>
        </button>
      </div>

      {/* Cockpit Panes Grid — reserve bottom 52px on mobile so fixed MobileActionDrawer never covers chat input */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden pb-[52px] lg:pb-0">
        {/* Left Pane: Chat & ReAct Stream (33% width on desktop) */}
        <div
          className={`h-full min-h-0 lg:col-span-4 overflow-hidden ${
            mobileTab === "chat" ? "block" : "hidden lg:block"
          }`}
        >
          <ChatContainer
            onSelectNode={handleSelectNode}
            onSessionChange={setActiveSessionId}
            onNodesChange={setStreamedNodes}
            onToolCallsChange={setToolCalls}
            onReplayChange={setIsReplay}
            onStreamErrorChange={setStreamError}
            externalPrompt={externalPrompt}
          />
        </div>

        {/* Center Pane: Evidence Graph & Recharts Decomposition (42% width on desktop) */}
        <div
          className={`h-full min-h-0 lg:col-span-5 overflow-hidden ${
            mobileTab === "evidence" ? "block" : "hidden lg:block"
          }`}
        >
          <EvidencePanel
            sessionId={activeSessionId}
            streamedNodes={streamedNodes}
            toolCalls={toolCalls}
            isReplay={isReplay}
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
            onRunInvestigation={handleRunInvestigation}
          />
        </div>

        {/* Right Pane: Growth Radar & Approval Console (25% width on desktop) */}
        <div
          className={`h-full min-h-0 lg:col-span-3 overflow-y-auto p-3 sm:p-4 space-y-4 bg-[#050814] ${
            mobileTab === "radar" ? "block" : "hidden lg:block"
          }`}
        >
          <GrowthRadar
            onInvestigateNode={handleSelectNode}
            onStatusChange={setRadarStatus}
          />
          <div className="[content-visibility:auto] [contain-intrinsic-size:auto_560px]">
            <ApprovalConsole approvalState={approvalState} />
          </div>
        </div>
      </div>

      {/* Floating Action Drawer for Mobile/Tablet */}
      <MobileActionDrawer approvalState={approvalState} />
    </div>
  );
}
