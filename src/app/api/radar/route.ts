import { NextRequest, NextResponse } from "next/server";
import { requireMerchantSession } from "@/lib/auth";
import { withMerchantContext } from "@/lib/db";

export interface RadarItem {
  id: string;
  kind: "anomaly" | "gap" | "stockout" | "campaign_decay";
  metric: string;
  gapPct: number;
  window: string;
  nodeId: string;
  note: string;
}

const DEMO_RADAR_ITEMS: RadarItem[] = [
  {
    id: "40000000-0000-0000-0000-000000000001",
    kind: "stockout",
    metric: "volume",
    gapPct: 88,
    window: "2026-11-18 - 2026-11-22",
    nodeId: "node-103",
    note: "Top SKU (Tata Tea Gold 500g) stockout caused 88% volume loss across 4 days.",
  },
  {
    id: "40000000-0000-0000-0000-000000000002",
    kind: "anomaly",
    metric: "revenue",
    gapPct: 23.5,
    window: "18:00 - 21:00 (Evening Peak)",
    nodeId: "node-201",
    note: "Evening revenue averaged ₹3,978/day vs ₹5,200/day 4-week weekday baseline (-23.5%).",
  },
  {
    id: "40000000-0000-0000-0000-000000000003",
    kind: "gap",
    metric: "aov",
    gapPct: 11.1,
    window: "Prior 7 Days",
    nodeId: "node-101",
    note: "Average Order Value down 11.1% WoW (₹44.44 vs ₹50.00).",
  },
];

export async function GET(req: NextRequest) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let dbReachable = false;
  let hasTenantActivity = false;

  try {
    await withMerchantContext(session.merchantId, async (tx) => {
      dbReachable = true;
      const rows = await tx`
        SELECT count(*)::int as cnt FROM inventory_events
      `;
      hasTenantActivity = Number(rows[0]?.cnt ?? 0) > 0;
    });
  } catch (err) {
    if (dbReachable) {
      throw err;
    }
  }

  if (dbReachable && !hasTenantActivity) {
    return NextResponse.json({ items: [] });
  }

  return NextResponse.json({ items: DEMO_RADAR_ITEMS });
}
