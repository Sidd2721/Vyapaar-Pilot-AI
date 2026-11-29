import { NextRequest, NextResponse } from "next/server";
import { runAgent, AgentEvent } from "@/lib/orchestrator/agent";
import { requireMerchantSession } from "@/lib/auth";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: { message?: string; sessionId?: string | null };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", detail: "Malformed JSON body" },
      { status: 400 }
    );
  }

  if (!body.message || typeof body.message !== "string" || body.message.length > 2000) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", detail: "Message must be a string between 1 and 2000 characters." },
      { status: 400 }
    );
  }

  const message = body.message;
  const sessionId = body.sessionId || null;
  const merchantId = session.merchantId;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        await runAgent({
          message,
          sessionId,
          merchantId,
          onEvent: (event: AgentEvent) => {
            const data = `data: ${JSON.stringify(event)}\n\n`;
            controller.enqueue(encoder.encode(data));
          },
        });
      } catch (err) {
        const errorData = `data: ${JSON.stringify({
          type: "error",
          code: "INTERNAL",
          detail: (err as Error).message,
        })}\n\n`;
        controller.enqueue(encoder.encode(errorData));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
