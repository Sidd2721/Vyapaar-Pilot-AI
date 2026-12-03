import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { requireMerchantSession } from "@/lib/auth";
import { withMerchantContext } from "@/lib/db";
import { modifiedZ } from "@/lib/vanik-brain/modifiedZ";
import { weekdayBaseline } from "@/lib/vanik-brain/weekdayBaseline";

export const RadarItemSchema = z
  .object({
    id: z.string(),
    kind: z.enum(["anomaly", "gap", "stockout", "campaign_decay"]),
    metric: z.string(),
    gapPct: z.number(),
    window: z.string(),
    nodeId: z.string(),
    note: z.string(),
    badge: z.string().optional(),
    source: z.string().optional(),
  })
  .strict();

export type RadarItem = z.infer<typeof RadarItemSchema>;

export const RadarResponseSchema = z
  .object({
    items: z.array(RadarItemSchema),
    source: z.string().optional(),
    badge: z.string().optional(),
  })
  .strict();

const DEMO_RADAR_ITEMS: RadarItem[] = [
  {
    id: "40000000-0000-0000-0000-000000000001",
    kind: "stockout",
    metric: "volume",
    gapPct: -100,
    window: "2026-11-18 - 2026-11-22",
    nodeId: "node-103",
    note: "Top SKU (Tata Tea Gold 500g) stockout caused 4-day sales halt (ROP 33).",
  },
  {
    id: "40000000-0000-0000-0000-000000000002",
    kind: "anomaly",
    metric: "revenue",
    gapPct: -23.5,
    window: "18:00 - 21:59 (Evening Peak)",
    nodeId: "node-201",
    note: "Evening revenue averaged ₹3,978/day vs ₹5,200/day 4-week weekday baseline (-23.5%).",
  },
  {
    id: "40000000-0000-0000-0000-000000000003",
    kind: "gap",
    metric: "aov",
    gapPct: -11.1,
    window: "Prior 7 Days",
    nodeId: "node-101",
    note: "Average Order Value down 11.1% WoW (₹44.44 vs ₹50.00).",
  },
];

function buildDemoFallbackResponse() {
  return RadarResponseSchema.parse({
    items: DEMO_RADAR_ITEMS.map((item) => ({
      ...item,
      badge: "demo data",
      source: "demo data",
    })),
    source: "demo data",
    badge: "demo data",
  });
}

function getUtcDayOfWeek(dateStr: string): number {
  const parts = dateStr.split("-").map(Number);
  if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay();
  }
  return new Date(dateStr).getUTCDay();
}

export async function GET(req: NextRequest) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let dbReachable = false;
  const realItems: RadarItem[] = [];

  try {
    await withMerchantContext(session.merchantId, async (tx) => {
      dbReachable = true;

      const dailyRows = await tx`
        SELECT
          to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') as date,
          COALESCE(SUM(net), 0)::numeric as total,
          COUNT(DISTINCT id)::int as orders,
          COALESCE(
            SUM(
              CASE
                WHEN EXTRACT(HOUR FROM occurred_at AT TIME ZONE 'UTC') BETWEEN 18 AND 21
                THEN net
                ELSE 0
              END
            ),
            0
          )::numeric as evening_total
        FROM transactions
        GROUP BY 1
        ORDER BY 1 ASC
        LIMIT 120
      `;

      const invRows = await tx`
        SELECT
          ie.id,
          ie.product_id,
          p.name as product_name,
          ie.reason,
          ie.delta_qty,
          ie.occurred_at
        FROM inventory_events ie
        JOIN products p ON p.id = ie.product_id
        ORDER BY ie.occurred_at DESC
        LIMIT 20
      `;

      if (dailyRows.length === 0 && invRows.length === 0) {
        return;
      }

      // 1. Stockout detection from inventory_events + transactions volume
      const latestStockout = invRows.find((r) => r.reason === "stockout");
      if (latestStockout) {
        const stockoutAt = new Date(latestStockout.occurred_at);
        const matchingRestock = invRows.find(
          (r) =>
            r.reason === "restock" &&
            r.product_id === latestStockout.product_id &&
            new Date(r.occurred_at).getTime() > stockoutAt.getTime()
        );
        const endAt = matchingRestock
          ? new Date(matchingRestock.occurred_at)
          : new Date(stockoutAt.getTime() + 4 * 86400 * 1000);
        const priorStart = new Date(stockoutAt.getTime() - 7 * 86400 * 1000);

        const skuStats = await tx`
          SELECT
            COALESCE(SUM(CASE WHEN occurred_at >= ${stockoutAt.toISOString()}::timestamptz AND occurred_at < ${endAt.toISOString()}::timestamptz THEN qty ELSE 0 END), 0)::int as stockout_qty,
            COALESCE(SUM(CASE WHEN occurred_at >= ${priorStart.toISOString()}::timestamptz AND occurred_at < ${stockoutAt.toISOString()}::timestamptz THEN qty ELSE 0 END), 0)::int as prior_qty
          FROM transactions
          WHERE product_id = ${latestStockout.product_id}
        `;

        const stockoutQty = Number(skuStats[0]?.stockout_qty ?? 0);
        const priorQty = Number(skuStats[0]?.prior_qty ?? 0);
        const windowDays = Math.max(
          1,
          Math.round((endAt.getTime() - stockoutAt.getTime()) / 86400000)
        );
        const expectedInWindow = priorQty > 0 ? (priorQty / 7) * windowDays : windowDays;
        const gapPct =
          expectedInWindow > 0
            ? Number((((stockoutQty - expectedInWindow) / expectedInWindow) * 100).toFixed(1))
            : -100;

        realItems.push({
          id: String(latestStockout.id),
          kind: "stockout",
          metric: "volume",
          gapPct,
          window: `${stockoutAt.toISOString().slice(0, 10)} - ${endAt.toISOString().slice(0, 10)}`,
          nodeId: "node-103",
          note: `Top SKU (${String(latestStockout.product_name)}) stockout across ${windowDays} days (${stockoutQty} units sold vs ${Math.round(expectedInWindow)} expected).`,
          source: "db",
        });
      }

      if (dailyRows.length >= 2) {
        const dailyTotals = dailyRows.map((r) => ({
          date: String(r.date),
          total: Number(r.total),
          orders: Number(r.orders),
          eveningTotal: Number(r.evening_total),
        }));

        // 2. Evening peak anomaly detection via modifiedZ() + weekdayBaseline()
        const eveningSeries = dailyTotals.map((d) => d.eveningTotal);
        const eveningZ = modifiedZ(eveningSeries);
        const lastFlaggedEveningIdx = eveningZ.flags.lastIndexOf(true);
        const targetEveningIdx =
          lastFlaggedEveningIdx >= 0 ? lastFlaggedEveningIdx : dailyTotals.length - 1;
        const targetEveningDay = dailyTotals[targetEveningIdx]!;
        const targetEveningWeekday = getUtcDayOfWeek(targetEveningDay.date);

        const eveningBaselineInput = dailyTotals
          .filter((_, idx) => !eveningZ.flags[idx] && idx < targetEveningIdx)
          .map((d) => ({ date: d.date, total: d.eveningTotal }));
        const fallbackEveningInput = dailyTotals
          .slice(0, Math.max(1, targetEveningIdx))
          .map((d) => ({ date: d.date, total: d.eveningTotal }));

        const eveningBaseline = weekdayBaseline(
          eveningBaselineInput.length > 0 ? eveningBaselineInput : fallbackEveningInput,
          targetEveningWeekday,
          4
        );

        if (eveningBaseline.expected > 0) {
          const eveningGapPct = Number(
            (
              ((targetEveningDay.eveningTotal - eveningBaseline.expected) /
                eveningBaseline.expected) *
              100
            ).toFixed(1)
          );
          const eveningScore = eveningZ.scores[targetEveningIdx] ?? 0;

          if (eveningZ.flags[targetEveningIdx] || Math.abs(eveningGapPct) >= 15) {
            realItems.push({
              id: "40000000-0000-0000-0000-000000000002",
              kind: "anomaly",
              metric: "revenue",
              gapPct: eveningGapPct,
              window: "18:00 - 21:59 (Evening Peak)",
              nodeId: "node-201",
              note: `Evening revenue ₹${Math.round(targetEveningDay.eveningTotal).toLocaleString("en-IN")}/day vs ₹${Math.round(eveningBaseline.expected).toLocaleString("en-IN")}/day 4-week weekday baseline (${eveningGapPct}%, z=${eveningScore.toFixed(1)}).`,
              source: "db",
            });
          }
        }

        // 3. Daily revenue & WoW AOV gap via modifiedZ() + weekdayBaseline()
        const revenueSeries = dailyTotals.map((d) => d.total);
        const revenueZ = modifiedZ(revenueSeries);
        const lastFlaggedRevIdx = revenueZ.flags.lastIndexOf(true);
        const targetRevIdx = lastFlaggedRevIdx >= 0 ? lastFlaggedRevIdx : dailyTotals.length - 1;
        const targetRevDay = dailyTotals[targetRevIdx]!;
        const targetRevWeekday = getUtcDayOfWeek(targetRevDay.date);

        const revBaselineInput = dailyTotals
          .filter((_, idx) => !revenueZ.flags[idx] && idx < targetRevIdx)
          .map((d) => ({ date: d.date, total: d.total }));
        const fallbackRevInput = dailyTotals
          .slice(0, Math.max(1, targetRevIdx))
          .map((d) => ({ date: d.date, total: d.total }));

        const revBaseline = weekdayBaseline(
          revBaselineInput.length > 0 ? revBaselineInput : fallbackRevInput,
          targetRevWeekday,
          4
        );

        if (dailyTotals.length >= 14) {
          const currWindow = dailyTotals.slice(-8, -1);
          const prevWindow = dailyTotals.slice(-15, -8);
          const currSlice = currWindow.length === 7 ? currWindow : dailyTotals.slice(-7);
          const prevSlice = prevWindow.length === 7 ? prevWindow : dailyTotals.slice(-14, -7);

          const currRev = currSlice.reduce((s, d) => s + d.total, 0);
          const currOrders = currSlice.reduce((s, d) => s + d.orders, 0);
          const prevRev = prevSlice.reduce((s, d) => s + d.total, 0);
          const prevOrders = prevSlice.reduce((s, d) => s + d.orders, 0);

          const currAov = currOrders > 0 ? currRev / currOrders : 0;
          const prevAov = prevOrders > 0 ? prevRev / prevOrders : 0;
          const aovGapPct =
            prevAov > 0 ? Number((((currAov - prevAov) / prevAov) * 100).toFixed(1)) : 0;

          if (Math.abs(aovGapPct) >= 5 || revenueZ.flags[targetRevIdx]) {
            realItems.push({
              id: "40000000-0000-0000-0000-000000000003",
              kind: "gap",
              metric: "aov",
              gapPct: aovGapPct,
              window: "Last 7 Days vs Prior 7d",
              nodeId: "node-101",
              note: `Average Order Value ${aovGapPct <= 0 ? "down" : "up"} ${Math.abs(aovGapPct)}% WoW (₹${currAov.toFixed(2)} vs ₹${prevAov.toFixed(2)}); daily revenue ₹${Math.round(targetRevDay.total).toLocaleString("en-IN")} vs ₹${Math.round(revBaseline.expected).toLocaleString("en-IN")} baseline.`,
              source: "db",
            });
          }
        } else if (revBaseline.expected > 0 && revenueZ.flags[targetRevIdx]) {
          const revGapPct = Number(
            (((targetRevDay.total - revBaseline.expected) / revBaseline.expected) * 100).toFixed(1)
          );
          realItems.push({
            id: "40000000-0000-0000-0000-000000000003",
            kind: "gap",
            metric: "revenue",
            gapPct: revGapPct,
            window: targetRevDay.date,
            nodeId: "node-101",
            note: `Daily revenue ₹${Math.round(targetRevDay.total).toLocaleString("en-IN")} vs ₹${Math.round(revBaseline.expected).toLocaleString("en-IN")} weekday baseline (${revGapPct}%).`,
            source: "db",
          });
        }
      }
    });
  } catch (err) {
    if (dbReachable) {
      console.warn(`[GET /api/radar] DB query error, returning demo fallback: ${(err as Error).message}`);
    }
    return NextResponse.json(buildDemoFallbackResponse());
  }

  if (realItems.length === 0) {
    return NextResponse.json(buildDemoFallbackResponse());
  }

  return NextResponse.json(
    RadarResponseSchema.parse({
      items: realItems,
      source: "db",
    })
  );
}
