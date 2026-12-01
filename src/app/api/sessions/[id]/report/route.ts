import { NextRequest, NextResponse } from "next/server";
import { findReplayMatch } from "@/lib/orchestrator/replay";
import { getCachedSessionReport } from "@/lib/orchestrator/sessionCache";
import { requireMerchantSession } from "@/lib/auth";
import { withMerchantContext } from "@/lib/db";

const DEMO_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireMerchantSession(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let dbReachable = false;

  try {
    const dbResult = await withMerchantContext(session.merchantId, async (tx) => {
      dbReachable = true;
      const sessions = await tx`
        SELECT id, status, memory, created_at
        FROM agent_sessions
        WHERE id = ${id}
        LIMIT 1
      `;
      if (!sessions[0]) {
        return null;
      }

      const nodes = await tx`
        SELECT id, kind, title, payload, confidence, provenance, created_at
        FROM evidence_nodes
        WHERE session_id = ${id}
        ORDER BY created_at ASC
      `;

      const nodeIds = nodes.map((n) => n.id as string);
      const edges =
        nodeIds.length > 0
          ? await tx`
              SELECT id, src, dst, relation, strength, note
              FROM evidence_edges
              WHERE src = ANY(${nodeIds}::uuid[]) OR dst = ANY(${nodeIds}::uuid[])
            `
          : [];

      const memory = (sessions[0].memory ?? {}) as { report?: unknown };
      return {
        session: {
          id: sessions[0].id,
          status: sessions[0].status,
          created_at: new Date(sessions[0].created_at).toISOString(),
        },
        report: memory.report ?? {
          sessionId: id,
          summary: "Weekly sales diagnostic report",
          claims: [],
          citationCompleteness: 1.0,
        },
        graph: {
          nodes,
          edges,
        },
      };
    });

    if (dbResult) {
      return NextResponse.json(dbResult, { status: 200 });
    }
  } catch (err) {
    if (dbReachable) {
      throw err;
    }
  }

  // Replay fixture fallback only for matching replay session ID belonging to demo merchant
  if (session.merchantId === DEMO_MERCHANT_ID) {
    const replay = findReplayMatch("sales");
    if (replay && replay.sessionId === id) {
      const finalEvent = replay.events.find((e) => e.type === "final");
      return NextResponse.json({
        session: {
          id,
          status: "COMPLETED",
          created_at: new Date().toISOString(),
        },
        report: finalEvent?.report || {
          sessionId: id,
          summary: "Weekly sales diagnostic report",
          claims: [],
          citationCompleteness: 1.0,
        },
        graph: replay.graph || {
          nodes: [],
          edges: [],
        },
      });
    }
  }

  // In-memory session fallback for offline/non-DB agent runs (strictly merchant-scoped)
  const cachedReport = getCachedSessionReport(id, session.merchantId);
  if (cachedReport) {
    return NextResponse.json(cachedReport, { status: 200 });
  }

  return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
}
