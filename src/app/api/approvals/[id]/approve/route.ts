import { NextRequest, NextResponse } from "next/server";
import { executeApproval } from "@/lib/action-engine/executor";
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

  let body: { payloadHash?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", detail: "Malformed JSON body" },
      { status: 400 }
    );
  }

  if (!body.payloadHash || typeof body.payloadHash !== "string") {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", detail: "Field 'payloadHash' is required" },
      { status: 400 }
    );
  }

  const result = await executeApproval(id, body.payloadHash, session.merchantId, session.userId);

  if ("code" in result) {
    if (result.code === 409) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }
    if (result.code === 410) {
      return NextResponse.json({ error: "APPROVAL_EXPIRED" }, { status: 410 });
    }
    if (result.code === 412) {
      return NextResponse.json(
        { error: "PRECONDITION_FAILED", detail: result.detail },
        { status: 412 }
      );
    }
    return NextResponse.json({ error: result.error }, { status: result.code as 404 });
  }

  return NextResponse.json({ status: "EXECUTED" }, { status: 200 });
}
