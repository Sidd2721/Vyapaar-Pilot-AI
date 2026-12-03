"use client";

import { useState, useCallback, useRef } from "react";
import {
  EvidenceNode,
  FinalReport,
  SseEvent,
  FIXTURE_NODES,
  FIXTURE_FINAL_REPORT
} from "@/fixtures/contractFixtures";

export interface ToolCallItem {
  id: string;
  name: string;
  summary: string;
  status: "running" | "completed";
}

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
  sessionId?: string | null;
  toolCalls?: ToolCallItem[];
  nodes?: EvidenceNode[];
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

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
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
  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);

  // Fallback demo simulation for offline/resilience shield (always badged REPLAY)
  const runFallbackSimulation = useCallback(
    async (reason?: string, existingSignal?: AbortSignal) => {
      let signal = existingSignal;
      if (!signal) {
        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;
        signal = controller.signal;
      }

      if (signal.aborted) return;

      const turnTools: ToolCallItem[] = [];
      const turnNodes: EvidenceNode[] = [];

      setIsStreaming(true);
      setSessionId(null);
      setStreamedNodes([]);
      setFinalReport(null);
      setStreamError(null);
      setSource("replay");
      setIsReplay(true);
      setReplayNotice(reason ?? "Serving cached REPLAY transcript via vanik-brain replay shield.");
      setCurrentStep("Analyzing query intent and context (REPLAY)...");

      if (!(await sleepWithAbort(400, signal))) return;
      const tool1: ToolCallItem = {
        id: "tool-1",
        name: "compareSalesPeriods",
        summary: "Weekly revenue ₹40,000 vs ₹50,000 (-20.0% WoW). Orders down 10.0%, AOV down 11.1%",
        status: "completed"
      };
      turnTools.push(tool1);
      setToolCalls([...turnTools]);
      if (FIXTURE_NODES[0]) {
        turnNodes.push(FIXTURE_NODES[0]);
        setStreamedNodes([...turnNodes]);
      }

      if (!(await sleepWithAbort(450, signal))) return;
      setCurrentStep("Checking hourly distribution & peak trade hours...");
      const tool2: ToolCallItem = {
        id: "tool-2",
        name: "analyzeHourlySales",
        summary: "18:00 - 21:00 evening window down -23.5% vs 4w weekday baseline",
        status: "completed"
      };
      turnTools.push(tool2);
      setToolCalls([...turnTools]);

      if (!(await sleepWithAbort(450, signal))) return;
      setCurrentStep("Investigating inventory anomalies for top SKUs...");
      const tool3: ToolCallItem = {
        id: "tool-3",
        name: "checkInventoryEvents",
        summary: "Stockout detected: Tata Tea Gold 500g (0 units for 4 consecutive days)",
        status: "completed"
      };
      turnTools.push(tool3);
      setToolCalls([...turnTools]);
      turnNodes.splice(0, turnNodes.length, ...FIXTURE_NODES);
      setStreamedNodes([...turnNodes]);

      if (!(await sleepWithAbort(450, signal))) return;
      setCurrentStep("Running offer economics & draft campaign evaluation...");
      const tool4: ToolCallItem = {
        id: "tool-4",
        name: "draftCampaign",
        summary: "Restorative offer draft created for Tata Tea Gold 500g (breakeven uplift +14.3% <= cap 30%)",
        status: "completed"
      };
      turnTools.push(tool4);
      setToolCalls([...turnTools]);

      if (!(await sleepWithAbort(350, signal))) return;
      setCurrentStep("Validating claims via citationGate (100% cited)...");

      if (!(await sleepWithAbort(300, signal))) return;
      setFinalReport(FIXTURE_FINAL_REPORT);
      setSessionId(FIXTURE_FINAL_REPORT.sessionId);

      const messageId = `vanik-${Date.now()}`;
      const vanikMessage: ChatMessageItem = {
        id: messageId,
        sender: "vanik",
        text: FIXTURE_FINAL_REPORT.summary,
        timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        claims: FIXTURE_FINAL_REPORT.claims,
        citationCompleteness: FIXTURE_FINAL_REPORT.citationCompleteness,
        source: "replay",
        isReplay: true,
        sessionId: FIXTURE_FINAL_REPORT.sessionId,
        toolCalls: [...turnTools],
        nodes: [...turnNodes]
      };

      setMessages((prev) => [...prev, vanikMessage]);
      setActiveTurnId(messageId);
      setIsStreaming(false);
      setCurrentStep(null);
    },
    []
  );

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (readerRef.current) {
      readerRef.current.cancel().catch(() => {});
      readerRef.current = null;
    }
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

      const turnTools: ToolCallItem[] = [];
      const turnNodes: EvidenceNode[] = [];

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

        if (abortController.signal.aborted) return;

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
            `Live stream unavailable (HTTP ${response.status}: ${detailMsg}) — showing badged REPLAY.`,
            abortController.signal
          );
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No response body stream");
        }
        readerRef.current = reader;

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          if (abortController.signal.aborted) break;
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
                const toolItem: ToolCallItem = {
                  id: `tool-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                  name: event.name,
                  summary: event.summary,
                  status: "completed"
                };
                turnTools.push(toolItem);
                setToolCalls([...turnTools]);
              } else if (event.type === "evidence") {
                const exists = turnNodes.some((n) => n.id === event.node.id);
                if (!exists) {
                  turnNodes.push(event.node);
                  setStreamedNodes([...turnNodes]);
                }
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

                const messageId = `vanik-${Date.now()}`;
                const botMsg: ChatMessageItem = {
                  id: messageId,
                  sender: "vanik",
                  text: event.report.summary,
                  timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
                  claims: event.report.claims,
                  citationCompleteness: event.report.citationCompleteness,
                  source: resolvedSource,
                  isReplay: eventReplay,
                  sessionId: event.report.sessionId,
                  toolCalls: [...turnTools],
                  nodes: [...turnNodes]
                };
                setMessages((prev) => [...prev, botMsg]);
                setActiveTurnId(messageId);
              } else if (event.type === "error") {
                setStreamError(event.code + (event.detail ? `: ${event.detail}` : ""));
              }
            } catch (err) {
              console.error("[useChatStream] Failed to parse SSE event chunk", err);
            }
          }
        }
      } catch (err: unknown) {
        if ((err instanceof Error && err.name === "AbortError") || abortController.signal.aborted) {
          return;
        }
        console.warn("[useChatStream] Stream fetch error, engaging badged replay shield:", err);
        await runFallbackSimulation(
          "Live stream unreachable — showing badged REPLAY.",
          abortController.signal
        );
      } finally {
        if (readerRef.current) {
          readerRef.current = null;
        }
        if (abortControllerRef.current === abortController || abortControllerRef.current === null) {
          setIsStreaming(false);
          setCurrentStep(null);
        }
      }
    },
    [isStreaming, runFallbackSimulation]
  );

  const selectTurn = useCallback(
    (turnId: string) => {
      if (isStreaming) return;
      const target = messages.find((m) => m.id === turnId);
      if (!target || target.sender !== "vanik") return;
      const hasSnapshot =
        Boolean(target.nodes && target.nodes.length > 0) ||
        Boolean(target.toolCalls && target.toolCalls.length > 0) ||
        Boolean(target.sessionId);
      if (!hasSnapshot) return;

      const resolvedReplay = Boolean(target.isReplay || target.source === "replay");
      setActiveTurnId(target.id);
      setSessionId(target.sessionId ?? null);
      setStreamedNodes(target.nodes ? [...target.nodes] : []);
      setToolCalls(target.toolCalls ? [...target.toolCalls] : []);
      setIsReplay(resolvedReplay);
      setSource(target.source ?? (resolvedReplay ? "replay" : "live"));
      setStreamError(null);
      setReplayNotice(resolvedReplay ? "Viewing historical turn snapshot (REPLAY)." : null);
    },
    [isStreaming, messages]
  );

  const resetChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (readerRef.current) {
      readerRef.current.cancel().catch(() => {});
      readerRef.current = null;
    }
    setSessionId(null);
    setMessages([
      {
        id: "welcome-msg",
        sender: "vanik",
        text: WELCOME_TEXT,
        timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      }
    ]);
    setActiveTurnId(null);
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
    activeTurnId,
    sendMessage,
    stopStreaming,
    selectTurn,
    triggerReplayFallback: () => runFallbackSimulation("Manual REPLAY demo transcript triggered."),
    resetChat
  };
}
