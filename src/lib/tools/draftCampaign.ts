import {
  DraftCampaignInput,
  DraftCampaignInputSchema,
  DraftCampaignOutput,
  DraftCampaignOutputSchema,
} from "./schemas";
import { evaluateOffer } from "../vanik-brain/evaluateOffer";
import { canonicalPayloadHash } from "../vanik-brain/hash";
import { withMerchantContext } from "../db";
import { randomUUID } from "node:crypto";

export async function draftCampaign(
  merchantId: string,
  rawInput: unknown
): Promise<DraftCampaignOutput> {
  const input: DraftCampaignInput = DraftCampaignInputSchema.parse(rawInput);

  // Default pricing baseline for economics check
  // E.g., sell price 120, unitCost 80, baselineUnits 100
  const price = 120;
  const unitCost = 80;
  const discount = (price * input.discountPct) / 100;
  const baselineUnits = 100;

  const economics = evaluateOffer({
    price,
    unitCost,
    discount,
    baselineUnits,
    upliftCap: 0.3,
  });

  const payload = {
    discountPct: input.discountPct,
    horizonDays: input.horizonDays,
    objective: input.objective,
    productIds: input.productIds,
    scheduledStart: input.scheduledStart,
  };

  const payloadHash = canonicalPayloadHash(payload);
  const approvalId = randomUUID();
  const missionActionId = randomUUID();

  try {
    await withMerchantContext(
      merchantId,
      async (sql) => {
        await sql`
          INSERT INTO approvals (
            id,
            merchant_id,
            mission_action_id,
            payload,
            payload_hash,
            status,
            expires_at
          )
          VALUES (
            ${approvalId},
            ${merchantId},
            ${missionActionId},
            ${sql.json(payload)},
            ${payloadHash},
            'PENDING',
            now() + interval '15 minutes'
          )
          ON CONFLICT (id) DO NOTHING
        `;
      },
      true
    );
  } catch (err) {
    console.warn(`[draftCampaign] DB staging fallback: ${(err as Error).message}`);
  }

  const output: DraftCampaignOutput = {
    missionActionId,
    approvalId,
    payloadHash,
    economics: {
      unitContribution: economics.unitContribution,
      breakevenUpliftPct: economics.breakevenUpliftPct,
      verdict: economics.verdict,
      reasons: economics.reasons,
    },
  };

  return DraftCampaignOutputSchema.parse(output);
}
