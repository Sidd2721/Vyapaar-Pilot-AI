import { describe, it, expect } from 'vitest';
import {
  citationGate,
  Report,
  EvidenceGraph,
} from './citationGate';

describe('citationGate', () => {
  it('rejects a causal claim lacking nodeRefs', () => {
    const report: Report = {
      summary: 'Sales dropped due to checkout friction',
      claims: [
        {
          text: 'Payment gateway latency caused drop in conversion',
          kind: 'causal',
          nodeRefs: [],
        },
      ],
    };

    const graph: EvidenceGraph = {
      nodes: [
        {
          id: 'node-1',
          kind: 'observation',
          title: 'Gateway timeout rate +14%',
        },
      ],
      edges: [],
    };

    const result = citationGate(report, graph);

    expect(result.pass).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.violations[0]).toContain('has no node references');
    expect(result.citationCompleteness).toBe(0);
  });

  it('rejects a causal claim without SUPPORTS or REFUTES edge', () => {
    const report: Report = {
      summary: 'Sales dropped',
      claims: [
        {
          text: 'Stockout caused revenue dip',
          kind: 'causal',
          nodeRefs: ['node-1'],
        },
      ],
    };

    const graph: EvidenceGraph = {
      nodes: [
        {
          id: 'node-1',
          kind: 'observation',
          title: 'Zero inventory for top SKU',
        },
      ],
      edges: [
        {
          src: 'node-1',
          dst: 'node-2',
          relation: 'INCONCLUSIVE',
        },
      ],
    };

    const result = citationGate(report, graph);

    expect(result.pass).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.violations[0]).toContain('lacks SUPPORTS or REFUTES evidence edge');
  });

  it('passes a fully-cited report with citationCompleteness = 1.0 (Invariant 6)', () => {
    const report: Report = {
      summary: 'Sales drop explained by top SKU stockout',
      claims: [
        {
          text: 'Revenue dropped 20% WoW',
          kind: 'metric',
          nodeRefs: ['node-1'],
        },
        {
          text: 'Stockout of SKU-A directly caused revenue drop',
          kind: 'causal',
          nodeRefs: ['node-2'],
        },
      ],
    };

    const graph: EvidenceGraph = {
      nodes: [
        {
          id: 'node-1',
          kind: 'metric',
          title: 'Revenue WoW -20%',
        },
        {
          id: 'node-2',
          kind: 'hypothesis',
          title: 'Stockout impact hypothesis',
        },
      ],
      edges: [
        {
          src: 'node-1',
          dst: 'node-2',
          relation: 'SUPPORTS',
        },
      ],
    };

    const result = citationGate(report, graph);

    expect(result.pass).toBe(true);
    expect(result.violations.length).toBe(0);
    expect(result.citationCompleteness).toBe(1.0);
  });
});
