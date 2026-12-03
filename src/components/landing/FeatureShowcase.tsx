"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Radar,
  RefreshCw,
  PackageX,
  AlertTriangle,
  TrendingDown,
  ArrowRight,
} from "lucide-react";
import {
  CANONICAL_RADAR_FALLBACK_ITEMS,
  type ShowcaseRadarItem,
} from "@/fixtures/showcaseFixtures";

interface ApiRadarItem {
  id: string;
  kind: "anomaly" | "gap" | "stockout" | "campaign_decay";
  metric: string;
  gapPct: number;
  window: string;
  nodeId: string;
  note: string;
}

type RadarSourceState = "demo" | "live" | "fallback";

export function FeatureShowcase() {
  // prefers-reduced-motion safe via Framer Motion useReducedMotion()
  const prefersReducedMotion = useReducedMotion();

  const [items, setItems] = useState<ShowcaseRadarItem[]>(
    CANONICAL_RADAR_FALLBACK_ITEMS
  );
  const [sourceState, setSourceState] = useState<RadarSourceState>("demo");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Showing canonical seeded demo data for Sharma Kirana Store."
  );

  const loadRadar = useCallback(async () => {
    setIsLoading(true);
    setStatusMessage("Checking /api/radar for merchant signals...");

    try {
      const res = await fetch("/api/radar", { cache: "no-store" });
      if (!res.ok) {
        setItems(CANONICAL_RADAR_FALLBACK_ITEMS);
        setSourceState("fallback");
        setStatusMessage(
          `Radar API returned ${res.status}; showing canonical demo data.`
        );
        return;
      }

      const data = (await res.json()) as { items?: ApiRadarItem[] };
      if (!Array.isArray(data.items) || data.items.length === 0) {
        setItems(CANONICAL_RADAR_FALLBACK_ITEMS);
        setSourceState("fallback");
        setStatusMessage(
          "No live radar items returned; showing canonical demo data."
        );
        return;
      }

      const mapped: ShowcaseRadarItem[] = data.items.map((item) => ({
        ...item,
        sampleTag: "live /api/radar",
      }));
      setItems(mapped);
      setSourceState("live");
      setStatusMessage(
        `Loaded ${mapped.length} live signals from GET /api/radar.`
      );
    } catch {
      setItems(CANONICAL_RADAR_FALLBACK_ITEMS);
      setSourceState("fallback");
      setStatusMessage(
        "Unable to reach /api/radar; showing canonical demo data."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only auto-fetch on mount when a merchant session cookie exists so
    // unauthenticated landing visits never trigger a 401 browser console error.
    if (
      typeof document !== "undefined" &&
      (document.cookie.includes("vanik_auth=") ||
        document.cookie.includes("sb-"))
    ) {
      void loadRadar();
    }
  }, [loadRadar]);

  const isDemoMode = sourceState !== "live";

  return (
    <section id="radar" className="py-16 px-4 max-w-5xl mx-auto">
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
        className="space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/30 flex-wrap">
              <Radar className="w-3.5 h-3.5" />
              <span>Proactive Growth Radar</span>
              {isDemoMode && (
                <>
                  <span>•</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-900/90 text-slate-300 border border-slate-700/80 font-mono">
                    seeded demo data
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Automated Anomaly &amp; Stockout Radar
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Continuous robust-z &amp; baseline gap monitoring from{" "}
              <span className="font-mono text-[#00BAF2]">GET /api/radar</span>{" "}
              flags SKU stockouts and peak-hour revenue dips before margins erode.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-mono border border-slate-700/80 bg-[#0B1120] text-slate-300">
              {isDemoMode ? "demo data" : "live /api/radar"}
            </span>
            <button
              type="button"
              onClick={() => void loadRadar()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B1120] hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#00BAF2] ${
                  isLoading && !prefersReducedMotion ? "animate-spin" : ""
                }`}
              />
              <span>{isLoading ? "Syncing..." : "Sync Live Radar"}</span>
            </button>
          </div>
        </div>

        <div
          aria-live="polite"
          className="flex items-center justify-between gap-2 flex-wrap px-4 py-2.5 rounded-xl bg-[#0B1120]/80 border border-slate-800/90 text-xs text-slate-300"
        >
          <span>{statusMessage}</span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {items.length} signals •{" "}
            {isDemoMode ? "seeded demo data" : "authenticated feed"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((item, idx) => {
            const isStockout = item.kind === "stockout";
            const isAnomaly = item.kind === "anomaly";
            const KindIcon = isStockout
              ? PackageX
              : isAnomaly
              ? AlertTriangle
              : TrendingDown;

            return (
              <motion.article
                key={item.id}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.35,
                        delay: idx * 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
                className="p-5 rounded-2xl bg-[#0B1120]/90 border border-slate-800/90 hover:border-[#00BAF2]/45 transition-colors shadow-lg shadow-black/20 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-semibold border ${
                        isStockout
                          ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                          : isAnomaly
                          ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                          : "bg-[#00BAF2]/15 text-[#00BAF2] border-[#00BAF2]/30"
                      }`}
                    >
                      <KindIcon className="w-3 h-3" />
                      <span>{item.kind}</span>
                    </span>

                    <span className="font-mono font-bold text-xs text-rose-400 tabular-nums">
                      −{Math.abs(item.gapPct).toFixed(1)}%
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {item.metric}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {item.window}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.note}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 text-slate-400 border border-slate-700/80">
                    {isDemoMode ? "seeded demo data" : item.sampleTag}
                  </span>
                  <Link
                    href="/demo"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00BAF2] hover:text-[#CCFF00] transition-colors rounded-md px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
                  >
                    <span>Investigate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
