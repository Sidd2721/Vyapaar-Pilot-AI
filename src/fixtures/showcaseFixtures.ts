/**
 * Showcase / Landing display fixtures
 * Explicitly tagged with "sample data" to preserve absolute honesty (Gate F6).
 * No hard-coded mock IDs (#A-942, 8b4e...92c).
 */

export interface ShowcaseMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  positive: boolean;
  isSample: boolean;
}

export const SHOWCASE_METRICS: ShowcaseMetric[] = [
  {
    id: "metric-rev",
    label: "Monthly Revenue (Sample)",
    value: "₹4,82,500",
    change: "+14.2% vs last month",
    positive: true,
    isSample: true,
  },
  {
    id: "metric-orders",
    label: "Orders Processed (Sample)",
    value: "1,240",
    change: "+8.1% WoW",
    positive: true,
    isSample: true,
  },
  {
    id: "metric-margin",
    label: "Gross Unit Margin (Sample)",
    value: "33.4%",
    change: "Protected by VanikBrain",
    positive: true,
    isSample: true,
  },
];

export const SHOWCASE_MERCHANT = {
  name: "Sharma General Store",
  location: "Mumbai, MH",
  tier: "Retail & FMCG Merchant",
  verified: true,
  engine: "VyaparBrain (powered by VANIK trust engine)",
  isSample: true,
};
