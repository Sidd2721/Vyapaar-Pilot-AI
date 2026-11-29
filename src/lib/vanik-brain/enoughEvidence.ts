/**
 * Evaluates whether sufficient evidence has been gathered by the orchestrator.
 * Coverage rule:
 *   1. Decomposition present
 *   2. >= 3 of 4 dimensions examined (hour | category | inventory | campaign)
 *   3. Every open hypothesis has >= 1 SUPPORTS or REFUTES edge
 * Reference: docs/CONTRACT.md §4 line 104-106
 */

export interface EvidenceState {
  hasDecomposition?: boolean;
  toolsCalled?: string[];
  dimensionsExamined?: string[];
  nodes?: {
    id: string;
    kind: string;
    title?: string;
    status?: string;
  }[];
  edges?: {
    src: string;
    dst: string;
    relation: string;
  }[];
}

const REQUIRED_DIMENSIONS = ["hour", "category", "inventory", "campaign"] as const;

export function enoughEvidence(state: EvidenceState): boolean {
  if (!state) return false;

  // 1. Check decomposition
  const decompositionPresent =
    state.hasDecomposition === true ||
    (state.toolsCalled && state.toolsCalled.includes("compareSalesPeriods")) ||
    (state.edges && state.edges.some((e) => e.relation === "DECOMPOSES")) ||
    (state.nodes &&
      state.nodes.some(
        (n) => n.kind === "metric" && n.title?.toLowerCase().includes("decomposition")
      ));

  if (!decompositionPresent) {
    return false;
  }

  // 2. Check dimensions examined (>= 3 of 4)
  const examined = new Set<string>();
  if (state.dimensionsExamined) {
    for (const d of state.dimensionsExamined) {
      examined.add(d.toLowerCase());
    }
  }
  if (state.toolsCalled) {
    for (const tool of state.toolsCalled) {
      if (tool === "analyzeHourlySales") examined.add("hour");
      if (tool === "analyzeProductSales") examined.add("category");
      if (tool === "checkInventoryEvents") examined.add("inventory");
      if (tool === "analyzeCampaignPerformance" || tool === "draftCampaign") {
        examined.add("campaign");
      }
    }
  }

  let dimensionCount = 0;
  for (const dim of REQUIRED_DIMENSIONS) {
    if (examined.has(dim)) {
      dimensionCount++;
    }
  }

  if (dimensionCount < 3) {
    return false;
  }

  // 3. Every hypothesis node must have >= 1 SUPPORTS or REFUTES edge
  const hypothesisNodes = (state.nodes ?? []).filter(
    (n) => n.kind === "hypothesis" && (!n.status || n.status === "open")
  );

  if (hypothesisNodes.length > 0) {
    const supportedOrRefutedNodeIds = new Set<string>();
    for (const edge of state.edges ?? []) {
      if (edge.relation === "SUPPORTS" || edge.relation === "REFUTES") {
        supportedOrRefutedNodeIds.add(edge.src);
        supportedOrRefutedNodeIds.add(edge.dst);
      }
    }

    for (const hyp of hypothesisNodes) {
      if (!supportedOrRefutedNodeIds.has(hyp.id)) {
        return false;
      }
    }
  }

  return true;
}
