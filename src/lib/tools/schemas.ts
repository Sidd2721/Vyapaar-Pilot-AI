import { z } from "zod";

/**
 * Lean Tool Zod Schemas
 * Invariant: Every schema MUST be .strict() per CONTRACT.md §3 & Non-negotiable Rule #5
 */

// 1. compareSalesPeriods
export const CompareSalesPeriodsInputSchema = z
  .object({
    metric: z.enum(["revenue", "orders", "aov"]),
    current: z
      .object({
        from: z.string(),
        to: z.string(),
      })
      .strict(),
    previous: z
      .object({
        from: z.string(),
        to: z.string(),
      })
      .strict(),
    segmentBy: z.enum(["none", "hour", "weekday", "category"]).default("none"),
  })
  .strict();

export type CompareSalesPeriodsInput = z.infer<typeof CompareSalesPeriodsInputSchema>;

export const CompareSalesPeriodsOutputSchema = z
  .object({
    rows: z
      .array(
        z
          .object({
            segment: z.string(),
            current: z.number(),
            previous: z.number(),
            deltaPct: z.number().nullable(),
          })
          .strict()
      )
      .max(60),
    decomposition: z
      .object({
        ordersDeltaPct: z.number(),
        aovDeltaPct: z.number(),
        multiplicativeCheck: z.number(),
        logShareOrdersPct: z.number(),
        logShareAovPct: z.number(),
      })
      .strict()
      .optional(),
    brainNotes: z
      .object({
        computedBy: z.literal("vanikbrain"),
      })
      .strict(),
  })
  .strict();

export type CompareSalesPeriodsOutput = z.infer<typeof CompareSalesPeriodsOutputSchema>;

// 2. analyzeHourlySales
export const AnalyzeHourlySalesInputSchema = z
  .object({
    window: z
      .object({
        from: z.string(),
        to: z.string(),
      })
      .strict(),
    compareWithWeekdayBaseline: z.boolean().default(true),
  })
  .strict();

export type AnalyzeHourlySalesInput = z.infer<typeof AnalyzeHourlySalesInputSchema>;

export const AnalyzeHourlySalesOutputSchema = z
  .object({
    hourly: z.array(
      z
        .object({
          hour: z.number(),
          revenue: z.number(),
          orders: z.number(),
          baselineExpected: z.number().optional(),
          levelRatio: z.number().optional(),
          deltaPct: z.number().nullable().optional(),
        })
        .strict()
    ),
    brainNotes: z
      .object({
        computedBy: z.literal("vanikbrain"),
      })
      .strict(),
  })
  .strict();

export type AnalyzeHourlySalesOutput = z.infer<typeof AnalyzeHourlySalesOutputSchema>;

// 3. analyzeProductSales
export const AnalyzeProductSalesInputSchema = z
  .object({
    window: z
      .object({
        from: z.string(),
        to: z.string(),
      })
      .strict(),
    limit: z.number().int().min(1).max(50).default(10),
    category: z.string().optional(),
  })
  .strict();

export type AnalyzeProductSalesInput = z.infer<typeof AnalyzeProductSalesInputSchema>;

export const AnalyzeProductSalesOutputSchema = z
  .object({
    products: z.array(
      z
        .object({
          productId: z.string(),
          name: z.string(),
          category: z.string(),
          unitsSold: z.number(),
          revenue: z.number(),
          sharePct: z.number(),
        })
        .strict()
    ),
    brainNotes: z
      .object({
        computedBy: z.literal("vanikbrain"),
      })
      .strict(),
  })
  .strict();

export type AnalyzeProductSalesOutput = z.infer<typeof AnalyzeProductSalesOutputSchema>;

// 4. checkInventoryEvents
export const CheckInventoryEventsInputSchema = z
  .object({
    productIds: z.array(z.string()).optional(),
    window: z
      .object({
        from: z.string(),
        to: z.string(),
      })
      .strict(),
  })
  .strict();

export type CheckInventoryEventsInput = z.infer<typeof CheckInventoryEventsInputSchema>;

export const CheckInventoryEventsOutputSchema = z
  .object({
    events: z.array(
      z
        .object({
          productId: z.string(),
          productName: z.string(),
          reason: z.string(),
          deltaQty: z.number(),
          occurredAt: z.string(),
        })
        .strict()
    ),
    stockoutDays: z.number(),
    brainNotes: z
      .object({
        computedBy: z.literal("vanikbrain"),
      })
      .strict(),
  })
  .strict();

export type CheckInventoryEventsOutput = z.infer<typeof CheckInventoryEventsOutputSchema>;

// 5. draftCampaign
export const DraftCampaignInputSchema = z
  .object({
    objective: z.string(),
    discountPct: z.number().min(0).max(25),
    productIds: z.array(z.string()).min(1),
    horizonDays: z.number().int().min(1).max(14),
    scheduledStart: z.string(),
  })
  .strict();

export type DraftCampaignInput = z.infer<typeof DraftCampaignInputSchema>;

export const DraftCampaignOutputSchema = z
  .object({
    missionActionId: z.string(),
    approvalId: z.string(),
    payloadHash: z.string(),
    economics: z
      .object({
        unitContribution: z.number(),
        breakevenUpliftPct: z.number(),
        verdict: z.enum(["APPROVED_AS_DRAFT", "BLOCKED_ECONOMICS", "NEEDS_PARAMS"]),
        reasons: z.array(z.string()),
      })
      .strict(),
  })
  .strict();

export type DraftCampaignOutput = z.infer<typeof DraftCampaignOutputSchema>;
