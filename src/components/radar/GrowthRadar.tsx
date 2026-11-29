"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RadarItem, FIXTURE_RADAR_ITEMS } from "@/fixtures/contractFixtures";
import { formatPercent } from "@/components/ui/formatters";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface GrowthRadarProps {
  onInvestigateNode?: (nodeId: string) => void;
}

export function GrowthRadar({ onInvestigateNode }: GrowthRadarProps) {
  const [items, setItems] = useState<RadarItem[]>(FIXTURE_RADAR_ITEMS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReplay, setIsReplay] = useState(false);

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

      const data = (await res.json()) as { items?: RadarItem[]; source?: string };
      setItems(data.items ?? []);
      setIsReplay(data.source === "replay");
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : "Failed to fetch radar alerts";
      console.warn("[GrowthRadar] Fetch error:", msg);
      setError(msg);

      if (status === 400 || status === 401 || status === 403) {
        setItems([]);
        setIsReplay(false);
      } else {
        setItems(FIXTURE_RADAR_ITEMS);
        setIsReplay(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRadar();
  }, [loadRadar]);

  return (
    <Card className="border-zinc-800 bg-zinc-900/60 backdrop-blur-sm">
      <CardHeader className="p-3 sm:p-4 pb-2 border-b border-zinc-800/80">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <CardTitle className="text-sm font-semibold text-zinc-100">Growth Radar</CardTitle>
          </div>
          <div className="flex items-center gap-1.5">
            {isReplay && <Badge variant="replay">REPLAY</Badge>}
            <Badge variant="outline" className="text-[10px] font-mono">
              {isLoading ? "Scanning..." : `${items.length} Flagged`}
            </Badge>
          </div>
        </div>
        <p className="text-[11px] text-zinc-400">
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
              className="shrink-0 px-2 py-0.5 rounded bg-rose-900/50 hover:bg-rose-800/60 text-rose-100 text-[10px] font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && items.length === 0 ? (
          <div className="py-6 text-center text-xs text-zinc-400 animate-pulse">
            Scanning transactions &amp; inventory alerts...
          </div>
        ) : items.length === 0 ? (
          <div className="py-6 text-center text-xs text-zinc-500">
            No active anomalies or gaps detected.
          </div>
        ) : (
          items.map((item) => {
            const isStockout = item.kind === "stockout";
            const isAnomaly = item.kind === "anomaly";

            return (
              <div
                key={item.id}
                className="group rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs hover:border-zinc-700 transition-all"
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
                      className="text-[10px] uppercase font-mono"
                    >
                      {item.kind}
                    </Badge>
                    <span className="text-[10px] text-zinc-400 font-medium">{item.window}</span>
                  </div>

                  <span className="font-mono font-bold text-xs text-rose-400">
                    {formatPercent(item.gapPct)}
                  </span>
                </div>

                <div className="font-semibold text-zinc-200 text-xs mb-1 break-words">{item.metric}</div>
                <p className="text-[11px] text-zinc-400 leading-relaxed mb-2.5 break-words">{item.note}</p>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onInvestigateNode?.(item.nodeId)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <span>Investigate</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
