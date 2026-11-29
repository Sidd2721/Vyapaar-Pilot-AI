import { NextRequest, NextResponse } from "next/server";
import { simulate7dCampaign } from "@/lib/action-engine/executor";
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

  const result = await simulate7dCampaign(id, session.merchantId, session.userId);

  return NextResponse.json(result, { status: 200 });
}
