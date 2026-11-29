import replayData from "../../fixtures/replay-cache.json";

export interface ReplayQuery {
  trigger: string;
  sessionId: string;
  events: Array<{
    type: "status" | "tool" | "evidence" | "final" | "error";
    step?: string;
    name?: string;
    summary?: string;
    node?: { id: string; kind: string; title: string };
    report?: {
      sessionId: string;
      summary: string;
      claims: Array<{ text: string; kind: "metric" | "causal" | "recommendation"; nodeRefs: string[] }>;
      citationCompleteness: number;
    };
    code?: string;
  }>;
  graph?: {
    nodes: Array<{ id: string; kind: string; title: string; confidence?: number }>;
    edges: Array<{ src: string; dst: string; relation: string; strength?: number }>;
  };
}

export function findReplayMatch(message: string): ReplayQuery | null {
  const normalized = message.toLowerCase().trim();
  const queries = replayData.queries as unknown as ReplayQuery[];

  for (const q of queries) {
    if (normalized.includes(q.trigger) || q.trigger.includes(normalized)) {
      return q;
    }
  }

  // Fallback to query 1 if "sales" or "kam" or "drop" or "dip"
  if (normalized.includes("sales") || normalized.includes("kam") || normalized.includes("drop")) {
    return queries[0] ?? null;
  }

  return null;
}
