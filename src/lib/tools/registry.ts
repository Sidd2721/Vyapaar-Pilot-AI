import { compareSalesPeriods } from "./compareSalesPeriods";
import { analyzeHourlySales } from "./analyzeHourlySales";
import { analyzeProductSales } from "./analyzeProductSales";
import { checkInventoryEvents } from "./checkInventoryEvents";
import { draftCampaign } from "./draftCampaign";
import {
  CompareSalesPeriodsInputSchema,
  AnalyzeHourlySalesInputSchema,
  AnalyzeProductSalesInputSchema,
  CheckInventoryEventsInputSchema,
  DraftCampaignInputSchema,
} from "./schemas";

export type ToolName =
  | "compareSalesPeriods"
  | "analyzeHourlySales"
  | "analyzeProductSales"
  | "checkInventoryEvents"
  | "draftCampaign";

export interface ToolDefinition {
  name: ToolName;
  description: string;
  schema: unknown;
  execute: (merchantId: string, args: unknown) => Promise<unknown>;
}

export const toolRegistry: Record<ToolName, ToolDefinition> = {
  compareSalesPeriods: {
    name: "compareSalesPeriods",
    description: "WoW revenue, orders, and AOV comparison with log-share decomposition and multiplicative identity check.",
    schema: CompareSalesPeriodsInputSchema,
    execute: compareSalesPeriods,
  },
  analyzeHourlySales: {
    name: "analyzeHourlySales",
    description: "Hourly revenue and orders compared against 4-week weekday-adjusted baseline.",
    schema: AnalyzeHourlySalesInputSchema,
    execute: analyzeHourlySales,
  },
  analyzeProductSales: {
    name: "analyzeProductSales",
    description: "Top SKU volume and revenue breakdown, tracking category share deltas.",
    schema: AnalyzeProductSalesInputSchema,
    execute: analyzeProductSales,
  },
  checkInventoryEvents: {
    name: "checkInventoryEvents",
    description: "Stockout and restock event history for products within a time window.",
    schema: CheckInventoryEventsInputSchema,
    execute: checkInventoryEvents,
  },
  draftCampaign: {
    name: "draftCampaign",
    description: "Drafts a promotional campaign with strict offer economics checks (unit contribution and breakeven uplift).",
    schema: DraftCampaignInputSchema,
    execute: draftCampaign,
  },
};

export async function executeTool(
  toolName: ToolName,
  merchantId: string,
  args: unknown
): Promise<unknown> {
  const tool = toolRegistry[toolName];
  if (!tool) {
    throw new Error(`Tool not found: ${toolName}`);
  }
  return await tool.execute(merchantId, args);
}
