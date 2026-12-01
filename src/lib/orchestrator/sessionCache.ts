export interface CachedSessionReport {
  merchantId: string;
  session: {
    id: string;
    status: string;
    created_at: string;
  };
  report: {
    sessionId: string;
    summary: string;
    claims: Array<{
      text: string;
      kind: "metric" | "causal" | "recommendation";
      nodeRefs: string[];
    }>;
    citationCompleteness: number;
  };
  graph: {
    nodes: Array<{
      id: string;
      kind: string;
      title: string;
      confidence?: number;
      payload?: Record<string, unknown>;
      provenance?: Record<string, unknown>;
    }>;
    edges: Array<{
      id: string;
      src: string;
      dst: string;
      relation: string;
      strength: number;
      note?: string;
    }>;
  };
}

const MAX_CACHED_SESSIONS = 50;
const sessionReportCache = new Map<string, CachedSessionReport>();

export function setCachedSessionReport(sessionId: string, entry: CachedSessionReport): void {
  if (sessionReportCache.size >= MAX_CACHED_SESSIONS) {
    const oldestKey = sessionReportCache.keys().next().value;
    if (oldestKey) {
      sessionReportCache.delete(oldestKey);
    }
  }
  sessionReportCache.set(sessionId, entry);
}

export function getCachedSessionReport(
  sessionId: string,
  merchantId: string
): Omit<CachedSessionReport, "merchantId"> | null {
  const entry = sessionReportCache.get(sessionId);
  if (!entry || entry.merchantId !== merchantId) {
    return null;
  }
  return {
    session: entry.session,
    report: entry.report,
    graph: entry.graph,
  };
}
