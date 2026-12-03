/**
 * CONTRACT FIXTURES (FROZEN v1.1 LEAN per docs/CONTRACT.md §2, §3, §10)
 * Single source of truth for frontend contract shapes, fallback simulation, and demo replay.
 */

export interface SseStatusEvent {
  type: "status";
  step: string;
}

export interface SseToolEvent {
  type: "tool";
  name: string;
  summary: string;
}

export interface EvidenceNode {
  id: string;
  session_id?: string;
  merchant_id?: string;
  kind: "metric" | "observation" | "hypothesis" | "evidence" | "assumption" | "recommendation";
  title: string;
  payload?: Record<string, unknown>;
  confidence?: number; // 0..1
  provenance?: {
    source?: string;
    table?: string;
    query?: string;
    timestamp?: string;
    sqlSha256?: string;
    window?: string;
  };
  created_at?: string;
}

export interface SseEvidenceEvent {
  type: "evidence";
  node: EvidenceNode;
}

export interface Claim {
  text: string;
  kind: "metric" | "causal" | "recommendation";
  nodeRefs: string[];
}

export interface FinalReport {
  sessionId: string;
  summary: string;
  claims: Claim[];
  citationCompleteness: number; // 0..1, citationGate requires 1.0
}

export interface SseFinalEvent {
  type: "final";
  source?: "live" | "replay";
  report: FinalReport;
}

export interface SseErrorEvent {
  type: "error";
  code: "BUDGET_EXCEEDED" | "CITATION_GATE_REJECTED" | "INTERNAL";
  detail?: string;
}

export type SseEvent = SseStatusEvent | SseToolEvent | SseEvidenceEvent | SseFinalEvent | SseErrorEvent;

export interface ChatMessageItem {
  id: string;
  sender: "user" | "vanik";
  text: string;
  timestamp: string;
  isStreaming?: boolean;
  claims?: FinalReport["claims"];
  citationCompleteness?: number;
  source?: "live" | "replay";
}

export interface ToolCallItem {
  id: string;
  name: string;
  summary: string;
  status: "running" | "completed";
}

export interface RadarItem {
  id: string;
  kind: "anomaly" | "gap" | "stockout" | "campaign_decay";
  metric: string;
  gapPct: number;
  window: string;
  nodeId: string;
  note: string;
  badge?: string;
  source?: string;
}

export interface EvidenceEdge {
  id: string;
  src: string;
  dst: string;
  relation: "SUPPORTS" | "REFUTES" | "INCONCLUSIVE" | "DECOMPOSES" | "LEADS_TO";
  strength: number; // 0..1
  note: string;
}

export interface SessionReportGraph {
  session: {
    id: string;
    merchant_id: string;
    status: string;
    budget_used: number;
    created_at: string;
  };
  report: FinalReport;
  graph: {
    nodes: EvidenceNode[];
    edges: EvidenceEdge[];
  };
}

export interface CampaignPayload {
  objective: string;
  discountPct: number;
  productIds: string[];
  horizonDays: number;
  scheduledStart: string;
  targetUpliftPct?: number;
  economics?: {
    unitContribution: number;
    breakevenUpliftPct: number;
    verdict: "APPROVED_AS_DRAFT" | "BLOCKED_ECONOMICS" | "NEEDS_PARAMS";
    reasons: string[];
  };
}

export interface ApprovalRecord {
  id: string;
  mission_action_id?: string | null;
  payload: CampaignPayload;
  payload_hash: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "EXECUTED" | "FAILED";
  requested_by?: string;
  decided_by?: string;
  created_at: string;
  expires_at: string;
}

export interface Simulate7dResult {
  status: "SIMULATED";
  targetLiftPct: number;
  actualLiftPct: number;
  simulatedLiftPct?: number;
  assumedUpliftPct?: number;
  breakevenUpliftPct?: number;
  formula?: string;
  revenueUplift: number;
  ordersUplift: number;
  breakdown: Array<{
    day: string;
    baselineRevenue: number;
    simulatedRevenue: number;
    liftPct: number;
  }>;
}

// ==========================================
// FIXTURE DATA FOR 90-SECOND DEMO SCENARIOS
// ==========================================

export const FIXTURE_RADAR_ITEMS: RadarItem[] = [
  {
    id: "rad-001",
    kind: "anomaly",
    metric: "Evening Revenue (18:00 - 21:59)",
    gapPct: -23.5,
    window: "Last 7 Days vs 4w Baseline",
    nodeId: "node-evening-drop",
    note: "Evening revenue dropped from ₹5,200/day baseline to ₹3,978/day (-23.5%) at Sharma Kirana Store, Jaipur."
  },
  {
    id: "rad-002",
    kind: "stockout",
    metric: "Tata Tea Gold 500g",
    gapPct: -100.0,
    window: "2026-11-18 - 2026-11-22 (4 Days)",
    nodeId: "node-sku-stockout",
    note: "Tata Tea Gold 500g (₹240/₹180) reached 0 units on 2026-11-18; reorder point (ROP 33) triggered."
  },
  {
    id: "rad-003",
    kind: "gap",
    metric: "Weekly Revenue & AOV",
    gapPct: -11.1,
    window: "Last 7d vs Prior 7d",
    nodeId: "node-aov-gap",
    note: "AOV slipped from ₹50.00 to ₹44.44 (-11.1%) while orders fell from 1,000 to 900 (-10.0%)."
  }
];

export const FIXTURE_NODES: EvidenceNode[] = [
  {
    id: "node-rev-drop",
    kind: "metric",
    title: "Weekly Revenue: ₹40,000 vs ₹50,000 (-20.0% WoW)",
    confidence: 0.98,
    payload: {
      currentRevenue: 40000,
      previousRevenue: 50000,
      deltaPct: -20.0,
      ordersDeltaPct: -10.0,
      aovDeltaPct: -11.1,
      logShareOrdersPct: 47.2,
      logShareAovPct: 52.8
    },
    provenance: {
      source: "transactions",
      table: "transactions",
      query: "compareSalesPeriods",
      window: "2026-11-17T00:00:00Z to 2026-11-24T00:00:00Z vs Prior 7d",
      sqlSha256: "9a2f7c3e1b8d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f",
      timestamp: "2026-11-24T00:00:00Z"
    }
  },
  {
    id: "node-hyp-stockout",
    kind: "hypothesis",
    title: "Hypothesis: Tata Tea Gold 500g stockout caused evening revenue drop (-23.5%)",
    confidence: 0.85,
    payload: {
      sku: "Tata Tea Gold 500g",
      sellPrice: 240,
      unitCost: 180,
      stockoutDate: "2026-11-18T10:00:00Z",
      eveningBaseline: 5200,
      eveningObserved: 3978,
      impactEstimate: "₹10,000"
    },
    provenance: {
      source: "reasoning",
      table: "hypothesis_engine",
      query: "correlateStockoutToDrop",
      window: "2026-11-18 to 2026-11-22",
      sqlSha256: "7c1d3e5f8a9b0c2d4e6f8a1b3c5d7e9f0a2b4c6d8e0f1a3b5c7d9e1f2a4b6c8d",
      timestamp: "2026-11-24T00:00:00Z"
    }
  },
  {
    id: "node-evid-inventory",
    kind: "evidence",
    title: "Inventory Log: Tata Tea Gold 500g at 0 units for 4 days (ROP 33)",
    confidence: 0.99,
    payload: {
      skuId: "10000000-0000-0000-0000-000000000001",
      restockExpected: "2026-11-22",
      reorderPoint: 33,
      stockoutDays: 4
    },
    provenance: {
      source: "inventory_events",
      table: "inventory_events",
      query: "checkInventoryEvents",
      window: "2026-11-18 to 2026-11-22 (4 days)",
      sqlSha256: "4b8e1f0c2a3d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f",
      timestamp: "2026-11-24T00:00:00Z"
    }
  },
  {
    id: "node-rec-campaign",
    kind: "recommendation",
    title: "Launch Tata Tea Gold 500g Recovery Campaign & Enforce ROP 33",
    confidence: 0.91,
    payload: {
      discountPct: 5,
      sellPrice: 240,
      unitCost: 180,
      projectedLift: 18.5,
      breakevenUplift: 14.3,
      unitContribution: 48,
      reorderPoint: 33
    }
  }
];

export const FIXTURE_EDGES: EvidenceEdge[] = [
  {
    id: "edge-001",
    src: "node-rev-drop",
    dst: "node-hyp-stockout",
    relation: "DECOMPOSES",
    strength: 0.88,
    note: "Revenue drop -20.0% (₹50,000 → ₹40,000): 47.2% orders (1,000 → 900) and 52.8% AOV (₹50.00 → ₹44.44)."
  },
  {
    id: "edge-002",
    src: "node-evid-inventory",
    dst: "node-hyp-stockout",
    relation: "SUPPORTS",
    strength: 0.95,
    note: "Confirmed 0 units of Tata Tea Gold 500g (₹240/₹180) during 18:00-21:59 evening peak (₹5,200 → ₹3,978, -23.5%)."
  },
  {
    id: "edge-003",
    src: "node-hyp-stockout",
    dst: "node-rec-campaign",
    relation: "LEADS_TO",
    strength: 0.82,
    note: "Recover evening footfall at Sharma Kirana Store, Jaipur and enforce ROP 33 restock guard."
  }
];

export const FIXTURE_FINAL_REPORT: FinalReport = {
  sessionId: "sess-demo-001",
  summary: "Sharma Kirana Store, Jaipur (Ramesh Sharma): Pichle 7 din mein sales 20.0% kam hui (₹40,000 vs ₹50,000; orders 900 vs 1,000, AOV ₹44.44 vs ₹50.00). Log-share split 47.2% orders / 52.8% AOV hai. Evening peak revenue ₹5,200 se ₹3,978 (-23.5%) gira kyunki top SKU 'Tata Tea Gold 500g' (₹240/₹180) 4 din stockout raha. Recovery draft aur ROP 33 alert ready hai.",
  claims: [
    {
      text: "Total weekly revenue fell -20.0% WoW from ₹50,000 (1,000 orders, ₹50.00 AOV) to ₹40,000 (900 orders, ₹44.44 AOV); log-share: Orders 47.2%, AOV 52.8%.",
      kind: "metric",
      nodeRefs: ["node-rev-drop"]
    },
    {
      text: "Evening peak revenue dropped -23.5% (₹5,200 → ₹3,978/day) during the 4-day stockout of Tata Tea Gold 500g (₹240/₹180).",
      kind: "causal",
      nodeRefs: ["node-hyp-stockout", "node-evid-inventory"]
    },
    {
      text: "Launch recovery campaign on restocked Tata Tea Gold 500g and enforce ROP 33 replenishment guard for Sharma Kirana Store, Jaipur.",
      kind: "recommendation",
      nodeRefs: ["node-rec-campaign"]
    }
  ],
  citationCompleteness: 1.0
};

export const FIXTURE_APPROVAL: ApprovalRecord = {
  id: "appr-demo-777",
  mission_action_id: "act-demo-101",
  payload: {
    objective: "Recapture evening footfall at Sharma Kirana Store after Tata Tea Gold 500g restock (ROP 33)",
    discountPct: 12,
    productIds: ["10000000-0000-0000-0000-000000000001"],
    horizonDays: 7,
    scheduledStart: "2026-11-25T00:00:00+05:30",
    targetUpliftPct: 18.5,
    economics: {
      unitContribution: 42,
      breakevenUpliftPct: 14.3,
      verdict: "APPROVED_AS_DRAFT",
      reasons: ["Breakeven uplift +14.3% is well within 30% safety cap", "Unit contribution remains positive at ₹42"]
    }
  },
  payload_hash: "8fa2aa0dc0b3f6dbcb57bf412b6e70412f38434b874719fe469c5ea6a422f6c0",
  status: "PENDING",
  created_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  expires_at: new Date(Date.now() + 13 * 60 * 1000).toISOString()
};

export const FIXTURE_SIMULATE_7D: Simulate7dResult = {
  status: "SIMULATED",
  targetLiftPct: 18.5,
  actualLiftPct: 19.8,
  simulatedLiftPct: 19.8,
  assumedUpliftPct: 18.5,
  breakevenUpliftPct: 14.3,
  formula: "(baselineUC / promoUC - 1) × 100",
  revenueUplift: 48500,
  ordersUplift: 114,
  breakdown: [
    { day: "Day 1", baselineRevenue: 44000, simulatedRevenue: 51200, liftPct: 16.4 },
    { day: "Day 2", baselineRevenue: 45000, simulatedRevenue: 53800, liftPct: 19.6 },
    { day: "Day 3", baselineRevenue: 43000, simulatedRevenue: 52100, liftPct: 21.2 },
    { day: "Day 4", baselineRevenue: 42000, simulatedRevenue: 50400, liftPct: 20.0 },
    { day: "Day 5", baselineRevenue: 46000, simulatedRevenue: 55600, liftPct: 20.9 },
    { day: "Day 6", baselineRevenue: 52000, simulatedRevenue: 63100, liftPct: 21.3 },
    { day: "Day 7", baselineRevenue: 50000, simulatedRevenue: 59300, liftPct: 18.6 }
  ]
};

export const FIXTURE_SAMPLE_PROMPTS: string[] = [
  "Meri sales kam kyu ho rahi hai?",
  "Evening sales ₹5,200 se ₹3,978 kyu giri?",
  "Tata Tea Gold 500g stockout ka kya impact hua?"
];

export const FIXTURE_TOOL_CALLS = [
  {
    id: "tool-1",
    name: "compareSalesPeriods",
    summary: "Weekly revenue ₹40,000 vs ₹50,000 (-20.0% WoW); orders 900 vs 1,000, AOV ₹44.44 vs ₹50.00. Log-share: Orders 47.2%, AOV 52.8%",
    status: "completed" as const
  },
  {
    id: "tool-2",
    name: "analyzeHourlySales",
    summary: "18:00 - 21:59 evening window down -23.5% (₹3,978/day vs ₹5,200/day 4w weekday baseline)",
    status: "completed" as const
  },
  {
    id: "tool-3",
    name: "checkInventoryEvents",
    summary: "Stockout detected: Tata Tea Gold 500g ₹240/₹180 (0 units for 4 days; ROP 33 triggered)",
    status: "completed" as const
  },
  {
    id: "tool-4",
    name: "draftCampaign",
    summary: "Recovery campaign draft created for Sharma Kirana Store (breakeven uplift +14.3% <= cap 30%)",
    status: "completed" as const
  }
];

export const FIXTURE_APPROVAL_STATES = {
  tampered409: {
    status: "TAMPERED_409",
    code: 409,
    label: "409 TAMPERED",
    message: "Security Conflict (409): Canonical payload hash mismatch! Precondition tampered or draft altered after sign-off."
  },
  expired410: {
    status: "EXPIRED_410",
    code: 410,
    label: "410 EXPIRED",
    message: "Expired (410): 15-minute approval window has lapsed. Draft is invalid."
  },
  precondition412: {
    status: "PRECONDITION_FAILED_412",
    code: 412,
    label: "412 PRECONDITION FAILED",
    message: "Precondition Failed (412): Economic safety guard triggered. Unit contribution negative or discount cap exceeded."
  }
} as const;
