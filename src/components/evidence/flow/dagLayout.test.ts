import { describe, it, expect } from "vitest";
import { assignLevels } from "./dagLayout";
import { FIXTURE_NODES, FIXTURE_EDGES } from "@/fixtures/contractFixtures";

describe("assignLevels (B2 DAG top-to-bottom hierarchy)", () => {
  it("orders metric(0) -> observation/evidence(1) -> hypothesis(2) -> recommendation(3)", () => {
    const nodes = [
      { id: "m1", kind: "metric" as const },
      { id: "o1", kind: "observation" as const },
      { id: "e1", kind: "evidence" as const },
      { id: "h1", kind: "hypothesis" as const },
      { id: "r1", kind: "recommendation" as const },
    ];
    const edges = [
      { src: "m1", dst: "h1" },
      { src: "o1", dst: "h1" },
      { src: "e1", dst: "h1" },
      { src: "h1", dst: "r1" },
    ];

    const levels = assignLevels(nodes, edges);

    expect(levels.get("m1")).toBe(0);
    expect(levels.get("o1")).toBe(1);
    expect(levels.get("e1")).toBe(1);
    expect(levels.get("h1")).toBe(2);
    expect(levels.get("r1")).toBe(3);

    for (const edge of edges) {
      expect(levels.get(edge.src)!).toBeLessThan(levels.get(edge.dst)!);
    }
  });

  it("ensures SUPPORTS edges in FIXTURE_EDGES never point upward", () => {
    const levels = assignLevels(FIXTURE_NODES, FIXTURE_EDGES);

    for (const edge of FIXTURE_EDGES) {
      const srcLevel = levels.get(edge.src);
      const dstLevel = levels.get(edge.dst);
      expect(srcLevel).toBeDefined();
      expect(dstLevel).toBeDefined();
      expect(srcLevel!).toBeLessThan(dstLevel!);
    }
  });

  it("terminates safely on cyclic edges without throwing or hanging", () => {
    const nodes = [
      { id: "a", kind: "observation" as const },
      { id: "b", kind: "hypothesis" as const },
    ];
    const edges = [
      { src: "a", dst: "b" },
      { src: "b", dst: "a" },
    ];

    const levels = assignLevels(nodes, edges);
    expect(levels.size).toBe(2);
  });
});
