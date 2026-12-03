import { EvidenceNode, EvidenceEdge } from "@/fixtures/contractFixtures";

/**
 * Assign top-to-bottom hierarchical levels so causal flow reads downward:
 * metric (0) -> observation / evidence (1) -> hypothesis / assumption (2) -> recommendation (3).
 * Runs a bounded topological relaxation pass so directed edges (especially SUPPORTS)
 * never point upward.
 */
export function assignLevels(
  nodes: Pick<EvidenceNode, "id" | "kind">[],
  edges: Pick<EvidenceEdge, "src" | "dst">[]
): Map<string, number> {
  const levels = new Map<string, number>();

  for (const n of nodes) {
    if (n.kind === "metric") {
      levels.set(n.id, 0);
    } else if (n.kind === "observation" || n.kind === "evidence") {
      levels.set(n.id, 1);
    } else if (n.kind === "hypothesis" || n.kind === "assumption") {
      levels.set(n.id, 2);
    } else if (n.kind === "recommendation") {
      levels.set(n.id, 3);
    } else {
      levels.set(n.id, 1);
    }
  }

  // Bounded relaxation to ensure every edge src -> dst flows strictly downward
  // without looping indefinitely if a malformed graph contains a cycle.
  const maxPasses = Math.max(1, nodes.length);
  for (let pass = 0; pass < maxPasses; pass++) {
    let changed = false;
    for (const e of edges) {
      const srcLevel = levels.get(e.src);
      const dstLevel = levels.get(e.dst);
      if (srcLevel === undefined || dstLevel === undefined) continue;
      if (dstLevel <= srcLevel) {
        levels.set(e.dst, srcLevel + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  return levels;
}
