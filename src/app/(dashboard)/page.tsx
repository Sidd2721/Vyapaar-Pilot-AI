"use client";

import React, { useState } from "react";
import { MessageSquare, GitBranch, ShieldCheck } from "lucide-react";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { EvidencePanel } from "@/components/evidence/EvidencePanel";
import { GrowthRadar } from "@/components/radar/GrowthRadar";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { MobileActionDrawer } from "@/components/layout/MobileActionDrawer";
import { EvidenceNode } from "@/fixtures/contractFixtures";
import { ToolCallItem } from "@/hooks/useChatStream";
import { useApproval } from "@/hooks/useApproval";

export default function DashboardPage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [streamedNodes, setStreamedNodes] = useState<EvidenceNode[]>([]);
  const [toolCalls, setToolCalls] = useState<ToolCallItem[]>([]);
  const [isReplay, setIsReplay] = useState<boolean>(false);
  const [externalPrompt, setExternalPrompt] = useState<{ id: number; text: string } | null>(null);

  // Single shared approval state between Desktop Console & MobileActionDrawer
  const approvalState = useApproval();

  // Mobile View Tab: 'chat' | 'evidence' | 'radar'
  const [mobileTab, setMobileTab] = useState<"chat" | "evidence" | "radar">("chat");

  const handleSelectNode = (nodeId: string | null) => {
    setSelectedNodeId(nodeId || null);
    // On mobile, automatically switch to evidence tab when a node is selected from chat/radar
    if (nodeId && typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("evidence");
    }
  };

  const handleRunInvestigation = (prompt: string) => {
    setExternalPrompt({ id: Date.now(), text: prompt });
    setSelectedNodeId(null);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("chat");
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#050814] min-w-0">
      {/* Mobile Tab Switcher (Visible only on screens < 1024px) */}
      <div className="lg:hidden flex items-center justify-around gap-1 border-b border-slate-800/90 bg-[#0B1120]/95 p-1.5 sm:p-2 text-[11px] sm:text-xs shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer ${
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
          onClick={() => setMobileTab("evidence")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer ${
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
          onClick={() => setMobileTab("radar")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 font-medium rounded-lg transition-colors truncate cursor-pointer ${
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
          <GrowthRadar onInvestigateNode={handleSelectNode} />
          <ApprovalConsole approvalState={approvalState} />
        </div>
      </div>

      {/* Floating Action Drawer for Mobile/Tablet */}
      <MobileActionDrawer approvalState={approvalState} />
    </div>
  );
}
