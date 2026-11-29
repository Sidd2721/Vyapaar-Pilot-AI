import { NextRequest, NextResponse } from "next/server";
import { rejectApproval } from "@/lib/action-engine/executor";
import { requireMerchantSession } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { id } = await context.params;

  let body: { reason?: string };
  try {
    body = await req.json();
  } catch {
    body = { reason: "User rejected" };
  }

  const reason = body.reason || "Rejected by merchant";
  const result = await rejectApproval(id, reason, session.merchantId, session.userId);

  if ("code" in result) {
    return NextResponse.json({ error: result.error }, { status: result.code });
  }

  return NextResponse.json(result, { status: 200 });
}
