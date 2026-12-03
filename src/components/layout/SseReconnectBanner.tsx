"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { WifiOff, RefreshCw } from "lucide-react";

interface SseReconnectBannerProps {
  streamError?: string | null;
  onReconnect?: () => void;
}

const SNAPPY_SPRING = { type: "spring" as const, damping: 26, stiffness: 320 };

export function SseReconnectBanner({
  streamError = null,
  onReconnect,
}: SseReconnectBannerProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [isOffline, setIsOffline] = useState(false);
  const [sseDisconnected, setSseDisconnected] = useState(false);
  const [disconnectReason, setDisconnectReason] = useState<string | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOffline(typeof navigator !== "undefined" && navigator.onLine === false);

    const handleOffline = () => {
      setIsOffline(true);
      setSseDisconnected(true);
      setDisconnectReason("Browser network connection lost.");
    };

    const handleOnline = () => {
      setIsOffline(false);
    };

    const handleCustomDisconnect = (e: Event) => {
      const detail = (e as CustomEvent<{ reason?: string }>).detail?.reason;
      setSseDisconnected(true);
      setDisconnectReason(detail ?? "SSE stream disconnected.");
    };

    const handleCustomConnected = () => {
      setSseDisconnected(false);
      setDisconnectReason(null);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("vanik:sse-disconnect", handleCustomDisconnect);
    window.addEventListener("vanik:sse-connected", handleCustomConnected);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("vanik:sse-disconnect", handleCustomDisconnect);
      window.removeEventListener("vanik:sse-connected", handleCustomConnected);
    };
  }, []);

  const showBanner = isOffline || sseDisconnected || Boolean(streamError);
  const displayReason =
    disconnectReason ||
    streamError ||
    (isOffline ? "You appear to be offline. Check your connection." : "Live SSE stream disconnected.");

  const handleReconnect = useCallback(async () => {
    if (isReconnecting) return;
    setIsReconnecting(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Health check returned HTTP ${res.status}`);
      }
      setIsOffline(false);
      setSseDisconnected(false);
      setDisconnectReason(null);
      onReconnect?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Server unreachable";
      setSseDisconnected(true);
      setDisconnectReason(`Reconnect failed: ${msg}`);
    } finally {
      setIsReconnecting(false);
    }
  }, [isReconnecting, onReconnect]);

  return (
    <AnimatePresence initial={false}>
      {showBanner && (
        <motion.div
          role="alert"
          data-testid="sse-reconnect-banner"
          initial={prefersReduced ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
          transition={prefersReduced ? { duration: 0 } : SNAPPY_SPRING}
          className="border-b border-amber-500/40 bg-amber-950/50 px-3 sm:px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-amber-100">
                Stream Connection Interrupted
              </span>
              <span className="text-[11px] text-amber-200/90 truncate">
                {displayReason}
              </span>
            </div>
          </div>
          <button
            type="button"
            data-testid="sse-reconnect-btn"
            onClick={() => void handleReconnect()}
            disabled={isReconnecting}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 px-2.5 py-1 text-[11px] font-semibold text-amber-100 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
          >
            <RefreshCw
              className={`w-3 h-3 ${
                isReconnecting ? "animate-spin motion-reduce:animate-none" : ""
              }`}
            />
            <span>{isReconnecting ? "Reconnecting..." : "Reconnect"}</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
