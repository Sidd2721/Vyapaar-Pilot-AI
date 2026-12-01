"use client";

import { useState, useCallback, useRef } from "react";
import {
  EvidenceNode,
  FinalReport,
  SseEvent,
  FIXTURE_NODES,
  FIXTURE_FINAL_REPORT
} from "@/fixtures/contractFixtures";

export interface ChatMessageItem {
  id: string;
  sender: "user" | "vanik";
  text: string;
  timestamp: string;
  isStreaming?: boolean;
  claims?: FinalReport["claims"];
  citationCompleteness?: number;
  source?: "live" | "replay";
  isReplay?: boolean;
}

export interface ToolCallItem {
  id: string;
  name: string;
  summary: string;
  status: "running" | "completed";
}

type SseFinalWithSource = SseEvent & {
  type: "final";
  source?: string;
  report: FinalReport & { source?: string };
};

const WELCOME_TEXT =
  "Namaste! Main VyaparPilot AI hoon, aapka explainable AI business copilot. Aap apni sales, inventory ya product performance ke baare me pooch sakte hain.";

function isExplicitReplayQuery(messageText: string): boolean {
  const normalized = messageText.trim().toLowerCase();
  if (normalized.startsWith("/replay") || normalized.includes("[replay]")) {
    return true;
  }
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("replay") === "1" || params.get("mode") === "replay") {
      return true;
    }
  }
  return false;
}

export function useChatStream(initialSessionId: string | null = null) {
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: "welcome-msg",
      sender: "vanik",
      text: WELCOME_TEXT,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStep, setCurrentStep] = useState<string | null>(null);
  const [toolCalls, setToolCalls] = useState<ToolCallItem[]>([]);
  const [streamedNodes, setStreamedNodes] = useState<EvidenceNode[]>([]);
  const [finalReport, setFinalReport] = useState<FinalReport | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [source, setSource] = useState<"live" | "replay" | null>(null);
  const [isReplay, setIsReplay] = useState(false);
  const [replayNotice, setReplayNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Fallback demo simulation for offline/resilience shield (always badged REPLAY)
  const runFallbackSimulation = useCallback(async (reason?: string) => {
    setIsStreaming(true);
    setSessionId(null);
    setStreamedNodes([]);
    setFinalReport(null);
    setStreamError(null);
    setSource("replay");
    setIsReplay(true);
    setReplayNotice(reason ?? "Serving cached REPLAY transcript via vanik-brain replay shield.");
    setCurrentStep("Analyzing query intent and context (REPLAY)...");

    await new Promise((r) => setTimeout(r, 400));
    setToolCalls([
      {
        id: "tool-1",
        name: "compareSalesPeriods",
        summary: "Weekly revenue ₹3,12,000 vs ₹3,97,000 (-21.4% WoW). Log-share: Orders 82.5%, AOV 17.5%",
        status: "completed"
      }
    ]);
    setStreamedNodes([FIXTURE_NODES[0]]);

    await new Promise((r) => setTimeout(r, 450));
    setCurrentStep("Checking hourly distribution & peak trade hours...");
    setToolCalls((prev) => [
      ...prev,
      {
        id: "tool-2",
        name: "analyzeHourlySales",
        summary: "18:00 - 22:00 evening window down -38.4% vs 4w weekday baseline",
        status: "completed"
      }
    ]);

    await new Promise((r) => setTimeout(r, 450));
    setCurrentStep("Investigating inventory anomalies for top SKUs...");
    setToolCalls((prev) => [
      ...prev,
      {
        id: "tool-3",
        name: "checkInventoryEvents",
        summary: "Stockout detected: Masala Chai Premix 1kg (0 units for 5 consecutive shifts)",
        status: "completed"
      }
    ]);
    setStreamedNodes(FIXTURE_NODES);

    await new Promise((r) => setTimeout(r, 450));
    setCurrentStep("Running offer economics & draft campaign evaluation...");
    setToolCalls((prev) => [
      ...prev,
      {
        id: "tool-4",
        name: "draftCampaign",
        summary: "Weekend recovery bundle draft created (breakeven uplift +14.3% <= cap 30%)",
        status: "completed"
      }
    ]);

    await new Promise((r) => setTimeout(r, 350));
    setCurrentStep("Validating claims via citationGate (100% cited)...");

    await new Promise((r) => setTimeout(r, 300));
    setFinalReport(FIXTURE_FINAL_REPORT);
    setSessionId(FIXTURE_FINAL_REPORT.sessionId);

    const vanikMessage: ChatMessageItem = {
      id: `vanik-${Date.now()}`,
      sender: "vanik",
      text: FIXTURE_FINAL_REPORT.summary,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      claims: FIXTURE_FINAL_REPORT.claims,
      citationCompleteness: FIXTURE_FINAL_REPORT.citationCompleteness,
      source: "replay",
      isReplay: true
    };

    setMessages((prev) => [...prev, vanikMessage]);
    setIsStreaming(false);
    setCurrentStep(null);
  }, []);

  const sendMessage = useCallback(
    async (messageText: string) => {
      if (!messageText.trim() || isStreaming) return;

      const explicitReplay = isExplicitReplayQuery(messageText);

      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}`,
        sender: "user",
        text: messageText,
        timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsStreaming(true);
      setSessionId(null);
      setStreamedNodes([]);
      setFinalReport(null);
      setCurrentStep("Connecting to VyaparPilot AI (vanik-brain)...");
      setToolCalls([]);
      setStreamError(null);
      setReplayNotice(null);
      setSource(explicitReplay ? "replay" : null);
      setIsReplay(explicitReplay);

      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: messageText,
            sessionId: null
          }),
          signal: abortController.signal
        });

        const headerSource =
          response.headers.get("x-vanik-source") ||
          response.headers.get("x-vyaparpilot-source") ||
          (response.headers.get("x-replay") === "true" ? "replay" : null);
        const headerIsReplay = headerSource === "replay" || explicitReplay;
        if (headerIsReplay) {
          setSource("replay");
          setIsReplay(true);
        }

        if (!response.ok) {
          const errPayload = await response.json().catch(() => ({} as { error?: string; detail?: string }));
          const detailMsg = errPayload.detail || errPayload.error || `HTTP ${response.status}`;

          if (response.status === 400 || response.status === 401 || response.status === 403) {
            setStreamError(`Request rejected (${response.status}): ${detailMsg}`);
            return;
          }

          console.warn(
            `[useChatStream] /api/chat returned status ${response.status}. Activating badged replay fallback.`
          );
          await runFallbackSimulation(
            `Live stream unavailable (HTTP ${response.status}: ${detailMsg}) — showing badged REPLAY.`
          );
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No response body stream");
        }

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const jsonStr = trimmed.replace(/^data:\s*/, "");
            if (!jsonStr) continue;

            try {
              const event: SseEvent = JSON.parse(jsonStr);

              if (event.type === "status") {
                setCurrentStep(event.step);
              } else if (event.type === "tool") {
                setToolCalls((prev) => [
                  ...prev,
                  {
                    id: `tool-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    name: event.name,
                    summary: event.summary,
                    status: "completed"
                  }
                ]);
              } else if (event.type === "evidence") {
                setStreamedNodes((prev) => {
                  const exists = prev.some((n) => n.id === event.node.id);
                  if (exists) return prev;
                  return [...prev, event.node];
                });
              } else if (event.type === "final") {
                const finalEvt = event as SseFinalWithSource;
                const eventReplay =
                  finalEvt.source === "replay" ||
                  finalEvt.report?.source === "replay" ||
                  headerIsReplay;

                const resolvedSource: "live" | "replay" = eventReplay ? "replay" : "live";
                setSource(resolvedSource);
                setIsReplay(eventReplay);
                if (eventReplay) {
                  setReplayNotice("Cached REPLAY transcript served (citationGate verified).");
                }

                setFinalReport(event.report);
                setSessionId(event.report.sessionId);

                const botMsg: ChatMessageItem = {
                  id: `vanik-${Date.now()}`,
                  sender: "vanik",
                  text: event.report.summary,
                  timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
                  claims: event.report.claims,
                  citationCompleteness: event.report.citationCompleteness,
                  source: resolvedSource,
                  isReplay: eventReplay
                };
                setMessages((prev) => [...prev, botMsg]);
              } else if (event.type === "error") {
                setStreamError(event.code + (event.detail ? `: ${event.detail}` : ""));
              }
            } catch (err) {
              console.error("[useChatStream] Failed to parse SSE event chunk", err);
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        console.warn("[useChatStream] Stream fetch error, engaging badged replay shield:", err);
        await runFallbackSimulation("Live stream unreachable — showing badged REPLAY.");
      } finally {
        setIsStreaming(false);
        setCurrentStep(null);
      }
    },
    [isStreaming, runFallbackSimulation]
  );

  const resetChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setSessionId(null);
    setMessages([
      {
        id: "welcome-msg",
        sender: "vanik",
        text: WELCOME_TEXT,
        timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      }
    ]);
    setIsStreaming(false);
    setCurrentStep(null);
    setToolCalls([]);
    setStreamedNodes([]);
    setFinalReport(null);
    setStreamError(null);
    setSource(null);
    setIsReplay(false);
    setReplayNotice(null);
  }, []);

  return {
    messages,
    isStreaming,
    currentStep,
    toolCalls,
    streamedNodes,
    finalReport,
    streamError,
    sessionId,
    source,
    isReplay,
    replayNotice,
    sendMessage,
    triggerReplayFallback: () => runFallbackSimulation("Manual REPLAY demo transcript triggered."),
    resetChat
  };
}
