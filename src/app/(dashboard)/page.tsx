"use client";

import React, { useState } from "react";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { EvidencePanel } from "@/components/evidence/EvidencePanel";
import { GrowthRadar } from "@/components/radar/GrowthRadar";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { MobileActionDrawer } from "@/components/layout/MobileActionDrawer";
import { EvidenceNode } from "@/fixtures/contractFixtures";

export default function DashboardPage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [streamedNodes, setStreamedNodes] = useState<EvidenceNode[]>([]);
  const [isReplay, setIsReplay] = useState<boolean>(false);

  // Mobile View Tab: 'chat' | 'evidence' | 'radar'
  const [mobileTab, setMobileTab] = useState<"chat" | "evidence" | "radar">("chat");

  const handleSelectNode = (nodeId: string | null) => {
    setSelectedNodeId(nodeId || null);
    // On mobile, automatically switch to evidence tab when a node is selected from chat/radar
    if (nodeId && typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("evidence");
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-zinc-950 min-w-0">
      {/* Mobile Tab Switcher (Visible only on screens < 1024px) */}
      <div className="lg:hidden flex items-center justify-around gap-1 border-b border-zinc-800 bg-zinc-900/90 p-1.5 sm:p-2 text-[11px] sm:text-xs shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`flex-1 py-1.5 px-1 text-center font-medium rounded-md transition-colors truncate ${
            mobileTab === "chat" ? "bg-zinc-800 text-blue-400 font-semibold" : "text-zinc-400"
          }`}
        >
          💬 Chat
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("evidence")}
          className={`flex-1 py-1.5 px-1 text-center font-medium rounded-md transition-colors truncate ${
            mobileTab === "evidence" ? "bg-zinc-800 text-blue-400 font-semibold" : "text-zinc-400"
          }`}
        >
          📊 Evidence
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("radar")}
          className={`flex-1 py-1.5 px-1 text-center font-medium rounded-md transition-colors truncate ${
            mobileTab === "radar" ? "bg-zinc-800 text-blue-400 font-semibold" : "text-zinc-400"
          }`}
        >
          🛡 Approvals
        </button>
      </div>

      {/* Cockpit Panes Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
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
            onReplayChange={setIsReplay}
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
            isReplay={isReplay}
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
          />
        </div>

        {/* Right Pane: Growth Radar & Approval Console (25% width on desktop) */}
        <div
          className={`h-full min-h-0 lg:col-span-3 overflow-y-auto p-3 sm:p-4 space-y-4 bg-zinc-950/90 ${
            mobileTab === "radar" ? "block" : "hidden lg:block"
          }`}
        >
          <GrowthRadar onInvestigateNode={handleSelectNode} />
          <ApprovalConsole />
        </div>
      </div>

      {/* Floating Action Drawer for Mobile/Tablet */}
      <MobileActionDrawer />
    </div>
  );
}
