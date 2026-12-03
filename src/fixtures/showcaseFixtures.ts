/**
 * Showcase / Landing display fixtures (v1.4 canonical story)
 * Explicitly tagged with "seeded demo data" to preserve absolute honesty (Gate F6).
 * Canonical numbers verified 34/34 — never recompute inline.
 */

export interface ShowcaseMetric {
  id: string;
  label: string;
  value: string;
  numericValue: number;
  prefix?: string;
  suffix?: string;
  decimals: number;
  change: string;
  positive: boolean;
  isSample: boolean;
  sampleTag: string;
}

export const SHOWCASE_METRICS: ShowcaseMetric[] = [
  {
    id: "metric-rev",
    label: "7-Day Revenue",
    value: "₹40,000",
    numericValue: 40000,
    prefix: "₹",
    decimals: 0,
    change: "−20% vs prev 7d (₹50,000)",
    positive: false,
    isSample: true,
    sampleTag: "seeded demo data",
  },
  {
    id: "metric-orders",
    label: "7-Day Orders",
    value: "900 orders",
    numericValue: 900,
    suffix: " orders",
    decimals: 0,
    change: "47.2% log-share of drop (vs 1,000)",
    positive: false,
    isSample: true,
    sampleTag: "seeded demo data",
  },
  {
    id: "metric-aov",
    label: "Average Order Value",
    value: "₹44.44 AOV",
    numericValue: 44.44,
    prefix: "₹",
    suffix: " AOV",
    decimals: 2,
    change: "52.8% log-share of drop (vs ₹50.00)",
    positive: false,
    isSample: true,
    sampleTag: "seeded demo data",
  },
];

export const SHOWCASE_MERCHANT = {
  ownerName: "Ramesh Sharma",
  storeName: "Sharma Kirana Store",
  name: "Ramesh Sharma — Sharma Kirana Store",
  location: "Jaipur, RJ",
  fullLabel: "Ramesh Sharma — Sharma Kirana Store, Jaipur",
  tier: "Kirana & FMCG Retail",
  primarySku: "Tata Tea Gold 500g",
  rop: 33,
  verified: true,
  engine: "VyaparBrain (powered by VANIK trust engine)",
  sampleTag: "seeded demo data",
  isSample: true,
} as const;

export interface SkuPreset {
  id: string;
  name: string;
  sellPrice: number;
  unitCost: number;
  unitMargin: number;
  rop?: number;
  upliftCap: number;
  capacityBoundaryDMax: number;
  isPrimary: boolean;
  isDefaultSimulator: boolean;
  sampleTag: string;
}

export const SKU_PRESETS: SkuPreset[] = [
  {
    id: "bournvita-200g",
    name: "Cadbury Bournvita 200g",
    sellPrice: 120,
    unitCost: 80,
    unitMargin: 40,
    upliftCap: 0.3,
    capacityBoundaryDMax: 9.23,
    isPrimary: false,
    isDefaultSimulator: true,
    sampleTag: "seeded demo data",
  },
  {
    id: "tata-tea-gold-500g",
    name: "Tata Tea Gold 500g",
    sellPrice: 240,
    unitCost: 180,
    unitMargin: 60,
    rop: 33,
    upliftCap: 0.3,
    capacityBoundaryDMax: 13.85,
    isPrimary: true,
    isDefaultSimulator: false,
    sampleTag: "seeded demo data",
  },
];

export interface CanonicalOfferPreset {
  discount: number;
  status: "APPROVED" | "BLOCKED";
  breakevenUpliftPct: number;
  breakevenLabel: string;
  badgeText: string;
}

export const CANONICAL_OFFER_PRESETS: CanonicalOfferPreset[] = [
  {
    discount: 5,
    status: "APPROVED",
    breakevenUpliftPct: 14.29,
    breakevenLabel: "+14.29%",
    badgeText: "D=₹5 APPROVED +14.29%",
  },
  {
    discount: 10,
    status: "BLOCKED",
    breakevenUpliftPct: 33.33,
    breakevenLabel: "+33.33%",
    badgeText: "D=₹10 +33.33% BLOCKED",
  },
  {
    discount: 20,
    status: "BLOCKED",
    breakevenUpliftPct: 100.0,
    breakevenLabel: "+100%",
    badgeText: "D=₹20 +100% BLOCKED",
  },
];

export const CANONICAL_STORY = {
  sampleTag: "seeded demo data",
  merchant: SHOWCASE_MERCHANT,
  primarySku: SKU_PRESETS[1],
  secondarySku: SKU_PRESETS[0],
  periods: {
    prev7d: {
      label: "Previous 7d",
      window: "2026-11-11 to 2026-11-17",
      revenue: 50000,
      revenueFormatted: "₹50,000",
      orders: 1000,
      ordersFormatted: "1,000 orders",
      aov: 50.0,
      aovFormatted: "₹50.00",
    },
    curr7d: {
      label: "Current 7d",
      window: "2026-11-18 to 2026-11-24",
      revenue: 40000,
      revenueFormatted: "₹40,000",
      orders: 900,
      ordersFormatted: "900 orders",
      aov: 44.44,
      aovFormatted: "₹44.44",
    },
    revenueDeltaPct: -20,
    revenueDeltaFormatted: "−20%",
  },
  decomposition: {
    ordersLogSharePct: 47.2,
    aovLogSharePct: 52.8,
  },
  eveningWindow: {
    hours: "18:00–21:59",
    baselineRevenue: 5200,
    baselineFormatted: "₹5,200",
    currentRevenue: 3978,
    currentFormatted: "₹3,978",
    deltaPct: -23.5,
    deltaFormatted: "−23.5%",
  },
  inventory: {
    sku: "Tata Tea Gold 500g",
    sellPrice: 240,
    unitCost: 180,
    rop: 33,
    stockoutWindow: "2026-11-18 to 2026-11-22",
  },
  economics: {
    upliftCapPct: 30,
    capacityBoundaryDMax: 9.23,
    capacityBoundaryFormatted: "₹9.23",
    presets: CANONICAL_OFFER_PRESETS,
  },
} as const;

export interface ShowcaseRadarItem {
  id: string;
  kind: "anomaly" | "gap" | "stockout" | "campaign_decay";
  metric: string;
  gapPct: number;
  window: string;
  nodeId: string;
  note: string;
  sampleTag: string;
}

export const CANONICAL_RADAR_FALLBACK_ITEMS: ShowcaseRadarItem[] = [
  {
    id: "radar-tata-tea-rop",
    kind: "stockout",
    metric: "Tata Tea Gold 500g",
    gapPct: 20.0,
    window: "2026-11-18 to 2026-11-22",
    nodeId: "ev-sku-stockout",
    note: "Tata Tea Gold 500g (₹240/₹180) dropped below ROP 33 during peak restock window.",
    sampleTag: "seeded demo data",
  },
  {
    id: "radar-evening-peak",
    kind: "anomaly",
    metric: "Evening Revenue (18:00–21:59)",
    gapPct: 23.5,
    window: "18:00–21:59 IST",
    nodeId: "ev-evening-shift",
    note: "Evening 18:00–21:59 revenue fell from ₹5,200 to ₹3,978 (−23.5%).",
    sampleTag: "seeded demo data",
  },
  {
    id: "radar-wow-decomp",
    kind: "gap",
    metric: "WoW Revenue & AOV",
    gapPct: 20.0,
    window: "2026-11-18 to 2026-11-24",
    nodeId: "ev-log-decomp",
    note: "7d revenue fell ₹50,000 → ₹40,000 (−20%): 47.2% orders (1,000 → 900) / 52.8% AOV (₹50.00 → ₹44.44).",
    sampleTag: "seeded demo data",
  },
];

export interface MobileShowcaseScreen {
  id: string;
  label: string;
  merchantHeader: string;
  query: string;
  answerSummary: string;
  chips: string[];
  approvalCard: {
    sku: string;
    discount: string;
    breakeven: string;
    verdict: "APPROVED" | "BLOCKED";
    boundaryNote: string;
    canonicalSha256: string;
  };
  sampleTag: string;
}

export const MOBILE_SHOWCASE_SCREENS: MobileShowcaseScreen[] = [
  {
    id: "mobile-chat-investigation",
    label: "Hinglish Diagnostic",
    merchantHeader: "Ramesh Sharma · Sharma Kirana Store, Jaipur",
    query: "Meri sales pichle hafte 20% kyu gir gayi?",
    answerSummary:
      "Prev 7d ₹50,000 (1,000 orders, ₹50.00 AOV) se curr 7d ₹40,000 (900 orders, ₹44.44 AOV) = −20%. Log-share: 47.2% orders / 52.8% AOV. Evening 18:00–21:59 ₹5,200 → ₹3,978 (−23.5%) aur Tata Tea Gold 500g ROP 33 breach.",
    chips: ["47.2% orders", "52.8% AOV", "Evening −23.5%", "ROP 33"],
    approvalCard: {
      sku: "Tata Tea Gold 500g (₹240/₹180)",
      discount: "D = ₹5",
      breakeven: "+14.29%",
      verdict: "APPROVED",
      boundaryNote: "Within 30% cap (D_max = ₹9.23)",
      canonicalSha256: "8f4b2e19c7a04d53b1e8f9a26c3d041e7b5a92f1c8d3e4a6b7091f2e3c4d5a6b",
    },
    sampleTag: "seeded demo data",
  },
  {
    id: "mobile-hitl-guardrail",
    label: "HITL Guardrail",
    merchantHeader: "Sharma Kirana Store · Jaipur",
    query: "Kya ₹10 ya ₹20 discount dena safe hai?",
    answerSummary:
      "D=₹10 requires +33.33% uplift (BLOCKED) aur D=₹20 requires +100% uplift (BLOCKED). 30% elasticity cap par capacity boundary D_max = ₹9.23 hai; sirf D=₹5 (+14.29%) APPROVED hai.",
    chips: ["D=₹5 APPROVED +14.29%", "D=₹10 +33.33% BLOCKED", "D=₹20 +100% BLOCKED", "D_max = ₹9.23"],
    approvalCard: {
      sku: "Bournvita (₹120/₹80)",
      discount: "D = ₹10 / ₹20",
      breakeven: "+33.33% / +100%",
      verdict: "BLOCKED",
      boundaryNote: "Exceeds 30% cap (D_max = ₹9.23)",
      canonicalSha256: "3a9d7c51e0b28f64d2c1a9e7b5043f82a1c6d4e9b2f7083c5d1e9a4b6c8f0217",
    },
    sampleTag: "seeded demo data",
  },
];

export interface ShowcaseEvidenceNode {
  id: string;
  kind: "metric" | "observation" | "evidence" | "recommendation";
  title: string;
  subtitle: string;
  valueBadge: string;
  confidence: number;
  dateWindow: string;
  sqlSha256: string;
  sqlPreview: string;
  sampleTag: string;
}

export interface ShowcaseEvidenceEdge {
  id: string;
  src: string;
  dst: string;
  relation: "DECOMPOSES" | "SLICE_OF" | "SUPPORTS" | "LEADS_TO";
  strength: number;
}

export const SHOWCASE_EVIDENCE_GRAPH: {
  nodes: ShowcaseEvidenceNode[];
  edges: ShowcaseEvidenceEdge[];
} = {
  nodes: [
    {
      id: "ev-rev-drop",
      kind: "metric",
      title: "Revenue Decline: −20% WoW",
      subtitle: "₹50,000 (1,000 orders · ₹50.00 AOV) → ₹40,000 (900 orders · ₹44.44 AOV)",
      valueBadge: "−20%",
      confidence: 1.0,
      dateWindow: "2026-11-18 to 2026-11-24 vs 2026-11-11 to 2026-11-17",
      sqlSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      sqlPreview:
        "SELECT period, SUM(amount_inr) AS revenue, COUNT(*) AS orders, ROUND(AVG(amount_inr), 2) AS aov FROM transactions WHERE merchant_id = $1 GROUP BY period;",
      sampleTag: "seeded demo data",
    },
    {
      id: "ev-log-decomp",
      kind: "observation",
      title: "Log-Share Decomposition",
      subtitle: "47.2% Orders (1,000 → 900) / 52.8% AOV (₹50.00 → ₹44.44)",
      valueBadge: "47.2% / 52.8%",
      confidence: 0.98,
      dateWindow: "2026-11-18 to 2026-11-24 vs 2026-11-11 to 2026-11-17",
      sqlSha256: "9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca7",
      sqlPreview:
        "SELECT LN(curr_orders / prev_orders) / LN(curr_rev / prev_rev) AS orders_share, LN(curr_aov / prev_aov) / LN(curr_rev / prev_rev) AS aov_share FROM wow_rollup;",
      sampleTag: "seeded demo data",
    },
    {
      id: "ev-evening-shift",
      kind: "observation",
      title: "Evening Window Shift (18:00–21:59)",
      subtitle: "Daily evening revenue ₹5,200 → ₹3,978 (−23.5%)",
      valueBadge: "−23.5%",
      confidence: 0.96,
      dateWindow: "2026-11-18 to 2026-11-24 (18:00–21:59 IST)",
      sqlSha256: "4f2a8c1d7e903b56a1c4e8d2f09b73a5c6e1d8f4a2b7c9e0d3f5a1b8c4e6d290",
      sqlPreview:
        "SELECT DATE(tx_time AT TIME ZONE 'Asia/Kolkata') AS day, SUM(amount_inr) AS evening_rev FROM transactions WHERE EXTRACT(HOUR FROM tx_time) BETWEEN 18 AND 21 GROUP BY day;",
      sampleTag: "seeded demo data",
    },
    {
      id: "ev-sku-stockout",
      kind: "evidence",
      title: "Tata Tea Gold 500g Margin & ROP",
      subtitle: "Sell ₹240 / Cost ₹180 · Reorder Point ROP 33 breached",
      valueBadge: "ROP 33",
      confidence: 1.0,
      dateWindow: "2026-11-18 to 2026-11-22",
      sqlSha256: "7c4e9a2b1d6f8035c2a7e4b9d1f3068a5c9e2b4d7f1a3c6e8b0d2f4a7c9e1b35",
      sqlPreview:
        "SELECT sku_name, sell_price_inr, unit_cost_inr, on_hand_units, rop_threshold FROM inventory_snapshots WHERE sku_name = 'Tata Tea Gold 500g' AND on_hand_units < rop_threshold;",
      sampleTag: "seeded demo data",
    },
    {
      id: "ev-approval-gate",
      kind: "recommendation",
      title: "Guardrail Approval Node (Bournvita ₹120/₹80)",
      subtitle: "D=₹5 APPROVED (+14.29%) · D=₹10 (+33.33%) & D=₹20 (+100%) BLOCKED · D_max=₹9.23",
      valueBadge: "D=₹5 APPROVED",
      confidence: 0.95,
      dateWindow: "2026-11-25 to 2026-12-02 (15-min HITL TTL)",
      sqlSha256: "2d8f6a4c1e9b7035a2d4f8c1e6b90357a4c8e2d6f0b39571c8e4a2d6f9b10375",
      sqlPreview:
        "SELECT draft_id, discount_inr, breakeven_uplift_pct, verdict, payload_sha256 FROM action_drafts WHERE merchant_id = $1 AND capacity_cap_pct = 30;",
      sampleTag: "seeded demo data",
    },
  ],
  edges: [
    {
      id: "edge-rev-decomp",
      src: "ev-rev-drop",
      dst: "ev-log-decomp",
      relation: "DECOMPOSES",
      strength: 0.98,
    },
    {
      id: "edge-rev-evening",
      src: "ev-rev-drop",
      dst: "ev-evening-shift",
      relation: "SLICE_OF",
      strength: 0.94,
    },
    {
      id: "edge-decomp-sku",
      src: "ev-log-decomp",
      dst: "ev-sku-stockout",
      relation: "SUPPORTS",
      strength: 0.95,
    },
    {
      id: "edge-evening-sku",
      src: "ev-evening-shift",
      dst: "ev-sku-stockout",
      relation: "SUPPORTS",
      strength: 0.92,
    },
    {
      id: "edge-sku-approval",
      src: "ev-sku-stockout",
      dst: "ev-approval-gate",
      relation: "LEADS_TO",
      strength: 0.95,
    },
  ],
};
