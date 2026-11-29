import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  FIXTURE_SIMULATE_7D,
  FIXTURE_NODES,
  FIXTURE_APPROVAL,
  FIXTURE_APPROVAL_STATES
} from "@/fixtures/contractFixtures";
import { ChatMessageItem } from "@/hooks/useChatStream";
import { SimulateResultCard } from "@/components/approvals/SimulateResultCard";
import { ApprovalConsole } from "@/components/approvals/ApprovalConsole";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { EvidenceNodeCard } from "@/components/evidence/EvidenceNodeCard";

describe("Frontend S2: Honest Labels, REPLAY, Naming & Provenance", () => {
  describe("F1: G8 label fix — Simulated lift & formula", () => {
    it("renders 'Simulated lift' and never 'Actual lift'", () => {
      const html = renderToString(<SimulateResultCard result={FIXTURE_SIMULATE_7D} />);

      expect(html).toContain("Simulated lift");
      expect(html).not.toContain("Actual lift");
      expect(html).not.toContain("Achieved Lift");
    });

    it("displays the formula, assumed uplift, and break-even uplift", () => {
      const html = renderToString(<SimulateResultCard result={FIXTURE_SIMULATE_7D} />);

      // Formula display
      expect(html).toContain("Formula:");
      expect(html).toContain("baselineUC");

      // Assumed uplift and breakeven
      expect(html).toContain("Assumed Uplift:");
      expect(html).toContain("+18.5%");
      expect(html).toContain("Break-even:");
      expect(html).toContain("+14.3%");
    });
  });

  describe("F2: REPLAY honesty in ChatMessage", () => {
    it("renders REPLAY badge when message.source is 'replay'", () => {
      const replayMsg: ChatMessageItem = {
        id: "msg-1",
        sender: "vanik",
        text: "Sales dropped by 20% WoW due to 4-day stockout.",
        timestamp: "12:00 PM",
        source: "replay"
      };
      const html = renderToString(<ChatMessage message={replayMsg} />);

      expect(html).toContain("REPLAY");
    });

    it("omits REPLAY badge when message.source is 'live'", () => {
      const liveMsg: ChatMessageItem = {
        id: "msg-2",
        sender: "vanik",
        text: "Live response from Gemini orchestrator.",
        timestamp: "12:05 PM",
        source: "live"
      };
      const html = renderToString(<ChatMessage message={liveMsg} />);

      expect(html).not.toContain("REPLAY");
    });

    it("omits REPLAY badge when message.source is undefined", () => {
      const standardMsg: ChatMessageItem = {
        id: "msg-3",
        sender: "vanik",
        text: "Standard message without replay flag.",
        timestamp: "12:10 PM"
      };
      const html = renderToString(<ChatMessage message={standardMsg} />);

      expect(html).not.toContain("REPLAY");
    });
  });

  describe("F3: Naming pass — VyaparPilot AI in user-visible sender", () => {
    it("renders 'VyaparPilot AI' for assistant messages", () => {
      const msg: ChatMessageItem = {
        id: "msg-4",
        sender: "vanik",
        text: "Namaste! Main VyaparPilot AI hoon.",
        timestamp: "12:15 PM"
      };
      const html = renderToString(<ChatMessage message={msg} />);

      expect(html).toContain("VyaparPilot AI");
      // Check that sender is not "VANIK (वणिक्)"
      expect(html).not.toContain("VANIK (वणिक्)");
    });
  });

  describe("F4: Provenance on Evidence Nodes & Approval States", () => {
    it("renders SQL sha256 and window on metric nodes", () => {
      const metricNode = FIXTURE_NODES[0]; // node-rev-drop
      const html = renderToString(<EvidenceNodeCard node={metricNode} />);

      expect(html).toContain("sha256:");
      expect(html).toContain("Prior 7d");
    });

    it("provides contract fixture definitions for 409, 410, and 412 states", () => {
      expect(FIXTURE_APPROVAL_STATES.tampered409.code).toBe(409);
      expect(FIXTURE_APPROVAL_STATES.tampered409.label).toContain("409 TAMPERED");
      expect(FIXTURE_APPROVAL_STATES.tampered409.message).toContain("Canonical payload hash mismatch");

      expect(FIXTURE_APPROVAL_STATES.expired410.code).toBe(410);
      expect(FIXTURE_APPROVAL_STATES.expired410.label).toContain("410 EXPIRED");
      expect(FIXTURE_APPROVAL_STATES.expired410.message).toContain("15-minute approval window has lapsed");

      expect(FIXTURE_APPROVAL_STATES.precondition412.code).toBe(412);
      expect(FIXTURE_APPROVAL_STATES.precondition412.label).toContain("412 PRECONDITION FAILED");
      expect(FIXTURE_APPROVAL_STATES.precondition412.message).toContain("Economic safety guard triggered");
    });

    it("renders 409 tampered, 410 expired, and 412 precondition state controls in ApprovalConsole", () => {
      const html = renderToString(<ApprovalConsole />);
      expect(html).toContain("409 TAMPERED");
      expect(html).toContain("410 EXPIRED");
      expect(html).toContain("412 PRECONDITION FAILED");
    });
  });

  describe("F5: Golden fixtures single source of truth", () => {
    it("ensures fixtures carry valid shapes and numbers", () => {
      expect(FIXTURE_SIMULATE_7D.targetLiftPct).toBe(18.5);
      expect(FIXTURE_SIMULATE_7D.simulatedLiftPct).toBe(19.8);
      expect(FIXTURE_APPROVAL.payload.economics?.breakevenUpliftPct).toBe(14.3);
      expect(FIXTURE_APPROVAL.payload_hash).toHaveLength(64);
    });
  });
});
