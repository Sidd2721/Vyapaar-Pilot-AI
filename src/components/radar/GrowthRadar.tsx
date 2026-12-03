"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { RefreshCw, ArrowRight, PackageX, AlertTriangle, TrendingDown } from "lucide-react";
import { RadarItem, FIXTURE_RADAR_ITEMS } from "@/fixtures/contractFixtures";
import { formatPercent } from "@/components/ui/formatters";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export interface RadarStatusInfo {
  count: number;
  isDemoData: boolean;
  isLoading: boolean;
}

interface GrowthRadarProps {
  onInvestigateNode?: (nodeId: string) => void;
  onStatusChange?: (status: RadarStatusInfo) => void;
}

type ApiRadarItem = RadarItem & {
  badge?: string;
  source?: string;
};

interface RadarApiResponse {
  items?: ApiRadarItem[];
  source?: string;
  badge?: string;
  isDemo?: boolean;
}

const SNAPPY_SPRING = { type: "spring" as const, damping: 26, stiffness: 320 };

const METRIC_LABELS: Record<string, string> = {
  volume: "Order Volume",
  revenue: "Evening Revenue",
  aov: "Average Order Value (AOV)",
};

function formatRadarMetricLabel(metric: string): string {
  const key = metric.trim().toLowerCase();
  return METRIC_LABELS[key] || metric;
}

function getSignedRadarGapPct(item: RadarItem): number {
  if (item.gapPct <= 0) return item.gapPct;
  const noteLower = item.note.toLowerCase();
  const isAdverseDrop =
    item.kind === "stockout" ||
    item.kind === "gap" ||
    item.kind === "anomaly" ||
    item.kind === "campaign_decay" ||
    noteLower.includes("loss") ||
    noteLower.includes("down") ||
    noteLower.includes("collapsed") ||
    noteLower.includes("(-");
  return isAdverseDrop ? -item.gapPct : item.gapPct;
}

function isDemoBadgeValue(value?: string): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "demo data" || normalized === "demo" || normalized === "demo-fallback";
}

export function GrowthRadar({ onInvestigateNode, onStatusChange }: GrowthRadarProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [items, setItems] = useState<ApiRadarItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReplay, setIsReplay] = useState(false);
  const [isDemoData, setIsDemoData] = useState(false);

  const loadRadar = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/radar");
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({} as { error?: string; detail?: string }));
        const detail = errBody.detail || errBody.error || `HTTP ${res.status}`;
        const err = new Error(`Radar fetch failed (${res.status}): ${detail}`) as Error & {
          status?: number;
        };
        err.status = res.status;
        throw err;
      }

      const data = (await res.json()) as RadarApiResponse;
      const loadedItems = Array.isArray(data.items) ? data.items : [];
      const fallbackDemo =
        Boolean(data.isDemo) ||
        isDemoBadgeValue(data.badge) ||
        isDemoBadgeValue(data.source) ||
        loadedItems.some((it) => isDemoBadgeValue(it.badge) || isDemoBadgeValue(it.source));

      setItems(loadedItems);
      setIsReplay(data.source === "replay");
      setIsDemoData(fallbackDemo);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : "Failed to fetch radar alerts";
      console.warn("[GrowthRadar] Fetch error:", msg);
      setError(msg);

      if (status === 400 || status === 401 || status === 403) {
        setItems([]);
        setIsReplay(false);
        setIsDemoData(false);
      } else {
        setItems(
          FIXTURE_RADAR_ITEMS.map((item) => ({
            ...item,
            badge: "demo data",
          }))
        );
        setIsReplay(true);
        setIsDemoData(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRadar();
  }, [loadRadar]);

  useEffect(() => {
    onStatusChange?.({
      count: items.length,
      isDemoData,
      isLoading,
    });
  }, [items.length, isDemoData, isLoading, onStatusChange]);

  return (
    <Card className="border-slate-800/90 bg-[#0B1120]/90 backdrop-blur-sm">
      <CardHeader className="p-3 sm:p-4 pb-2.5 border-b border-slate-800/80">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <CardTitle className="text-sm font-semibold text-slate-100">Growth Radar</CardTitle>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {isReplay && <Badge variant="replay">REPLAY</Badge>}
            {isDemoData && (
              <Badge
                variant="outline"
                data-testid="radar-demo-badge"
                className="text-[10px] font-mono text-amber-300 border-amber-400/40 bg-amber-500/10"
              >
                demo data
              </Badge>
            )}
            <Badge variant="outline" className="text-[10px] font-mono tabular-nums">
              {isLoading ? "Scanning..." : `${items.length} Flagged`}
            </Badge>
            <button
              type="button"
              onClick={() => void loadRadar()}
              disabled={isLoading}
              title="Refresh Growth Radar"
              className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isLoading ? "animate-spin motion-reduce:animate-none" : ""
                }`}
              />
            </button>
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Proactive anomaly detection via robust-z &amp; baseline gap monitoring
        </p>
      </CardHeader>

      <CardContent className="p-3 sm:p-4 space-y-2.5">
        {error && (
          <div className="rounded-lg bg-rose-950/40 border border-rose-900/50 p-2 text-[11px] text-rose-300 flex items-center justify-between gap-2">
            <span className="break-words">{error}</span>
            <button
              type="button"
              onClick={() => void loadRadar()}
              className="shrink-0 px-2 py-0.5 rounded bg-rose-900/50 hover:bg-rose-800/60 text-rose-100 text-[10px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && items.length === 0 ? (
          <div className="space-y-2.5" aria-label="Loading radar alerts">
            {[0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="w-full aspect-[16/7] min-h-[104px] rounded-xl border border-slate-800/80 bg-[#050814]/75 p-3 flex flex-col justify-between animate-pulse motion-reduce:animate-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-24 rounded bg-slate-800/80" />
                  <div className="h-4 w-12 rounded bg-slate-800/80" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-3.5 w-3/5 rounded bg-slate-800/80" />
                  <div className="h-3 w-full rounded bg-slate-800/60" />
                </div>
                <div className="flex justify-end">
                  <div className="h-3 w-16 rounded bg-slate-800/70" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="min-h-[104px] flex items-center justify-center rounded-xl border border-dashed border-slate-800/80 py-6 text-center text-xs text-slate-500">
            No active anomalies or gaps detected.
          </div>
        ) : (
          <AnimatePresence initial={!prefersReduced}>
            {items.map((item, idx) => {
              const isStockout = item.kind === "stockout";
              const isAnomaly = item.kind === "anomaly";
              const KindIcon = isStockout ? PackageX : isAnomaly ? AlertTriangle : TrendingDown;
              const itemHasDemoBadge =
                isDemoBadgeValue(item.badge) || isDemoBadgeValue(item.source);

              return (
                <motion.div
                  key={item.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { ...SNAPPY_SPRING, delay: Math.min(idx * 0.05, 0.2) }
                  }
                  className={`group rounded-xl border border-slate-800/90 bg-[#050814]/85 p-3 text-xs hover:border-[#00BAF2]/40 transition-colors ${
                    idx >= 2 ? "[content-visibility:auto] [contain-intrinsic-size:auto_112px]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge
                        variant={
                          isStockout
                            ? "destructive"
                            : isAnomaly
                            ? "warning"
                            : "default"
                        }
                        className="text-[10px] uppercase font-mono gap-1"
                      >
                        <KindIcon className="w-2.5 h-2.5" />
                        <span>{item.kind}</span>
                      </Badge>
                      {itemHasDemoBadge && !isDemoData && (
                        <Badge
                          variant="outline"
                          className="text-[9px] font-mono text-amber-300 border-amber-400/40 bg-amber-500/10"
                        >
                          demo data
                        </Badge>
                      )}
                      <span className="text-[10px] text-slate-400 font-medium">{item.window}</span>
                    </div>

                    <span className="font-mono font-bold text-xs text-rose-400 tabular-nums">
                      {formatPercent(getSignedRadarGapPct(item))}
                    </span>
                  </div>

                  <div className="font-semibold text-slate-100 text-xs mb-1 break-words">
                    {formatRadarMetricLabel(item.metric)}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-2.5 break-words">{item.note}</p>

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onInvestigateNode?.(item.nodeId)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#00BAF2] hover:text-[#CCFF00] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] rounded"
                    >
                      <span>Investigate</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </CardContent>
    </Card>
  );
}
