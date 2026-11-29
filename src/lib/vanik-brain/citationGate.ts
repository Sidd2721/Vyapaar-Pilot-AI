/**
 * Hard Citation Gate for agent report validation.
 * Every report claim must reference existing Evidence Graph nodes.
 * Causal claims must be backed by SUPPORTS or REFUTES edges.
 * Reference: docs/CONTRACT.md §4 & §5 (Invariant 6)
 */

export interface ReportClaim {
  text: string;
  kind: "metric" | "causal" | "recommendation";
  nodeRefs: string[];
}

export interface Report {
  sessionId?: string;
  summary?: string;
  claims: ReportClaim[];
  citationCompleteness?: number;
}

export interface EvidenceNode {
  id: string;
  kind: string;
  title?: string;
  payload?: unknown;
  confidence?: number;
  session_id?: string;
  sessionId?: string;
  provenance?: unknown;
}

export interface EvidenceEdge {
  src: string;
  dst: string;
  relation: "SUPPORTS" | "REFUTES" | "INCONCLUSIVE" | "DECOMPOSES" | "LEADS_TO" | string;
  strength?: number;
}

export interface EvidenceGraph {
  nodes: EvidenceNode[];
  edges: EvidenceEdge[];
}

export interface CitationGateResult {
  pass: boolean;
  citationCompleteness: number;
  violations: string[];
}

export function citationGate(report: Report, graph: EvidenceGraph): CitationGateResult {
  const violations: string[] = [];

  if (!report || !Array.isArray(report.claims)) {
    return {
      pass: false,
      citationCompleteness: 0,
      violations: ["Report missing valid claims list."],
    };
  }

  if (report.claims.length === 0) {
    return {
      pass: true,
      citationCompleteness: 1.0,
      violations: [],
    };
  }

  const nodeMap = new Map<string, EvidenceNode>();
  for (const node of graph?.nodes ?? []) {
    nodeMap.set(node.id, node);
  }

  const supportRefuteNodeIds = new Set<string>();
  for (const edge of graph?.edges ?? []) {
    if (edge.relation === "SUPPORTS" || edge.relation === "REFUTES") {
      supportRefuteNodeIds.add(edge.src);
      supportRefuteNodeIds.add(edge.dst);
    }
  }

  let validClaimsCount = 0;

  for (const claim of report.claims) {
    let claimValid = true;

    if (!claim.nodeRefs || claim.nodeRefs.length === 0) {
      violations.push(`Claim "${claim.text}" has no node references.`);
      claimValid = false;
      continue;
    }

    // Check all referenced nodes exist
    for (const refId of claim.nodeRefs) {
      if (!nodeMap.has(refId)) {
        violations.push(`Claim "${claim.text}" references non-existent node "${refId}".`);
        claimValid = false;
      }
    }

    // For causal claims: require at least one referenced node to connect to SUPPORTS or REFUTES edge
    if (claim.kind === "causal") {
      const hasSupportOrRefute = claim.nodeRefs.some((id) => supportRefuteNodeIds.has(id));
      if (!hasSupportOrRefute) {
        violations.push(
          `Causal claim "${claim.text}" lacks SUPPORTS or REFUTES evidence edge in the evidence graph.`
        );
        claimValid = false;
      }
    }

    if (claimValid) {
      validClaimsCount++;
    }
  }

  const citationCompleteness = validClaimsCount / report.claims.length;
  const pass = violations.length === 0 && citationCompleteness === 1.0;

  return {
    pass,
    citationCompleteness,
    violations,
  };
}
