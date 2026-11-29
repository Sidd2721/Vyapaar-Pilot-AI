import { NextRequest, NextResponse } from "next/server";
import { getRecentAuditLogs } from "@/lib/action-engine/audit";
import { requireMerchantSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const url = new URL(req.url);
  const limitParam = url.searchParams.get("limit");
  const limit = limitParam ? Math.min(Math.max(1, parseInt(limitParam, 10) || 50), 100) : 50;

  const rows = await getRecentAuditLogs(session.merchantId, limit);

  return NextResponse.json({ rows }, { status: 200 });
}
