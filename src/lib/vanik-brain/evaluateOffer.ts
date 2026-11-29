/**
 * Evaluates promotional offer economics.
 * Invariants: §5 items 3, 4, 5
 * Reference: docs/CONTRACT.md §4 & config.ts
 */

import { upliftCap as defaultUpliftCap, discountDepthCap } from "./config";

export interface OfferEvaluationParams {
  price: number;
  unitCost: number;
  discount: number;
  baselineUnits: number;
  upliftCap?: number;
}

export type OfferVerdict = "APPROVED_AS_DRAFT" | "BLOCKED_ECONOMICS" | "NEEDS_PARAMS";

export interface OfferEvaluationResult {
  verdict: OfferVerdict;
  unitContribution: number;
  breakevenUpliftPct: number;
  reasons: string[];
}

export function evaluateOffer(params: OfferEvaluationParams): OfferEvaluationResult {
  const { price, unitCost, discount, baselineUnits } = params;
  const upliftCap = params.upliftCap ?? defaultUpliftCap;
  const capPct = upliftCap <= 1 ? upliftCap * 100 : upliftCap;

  const reasons: string[] = [];

  // Parameter validation
  if (
    typeof price !== "number" ||
    typeof unitCost !== "number" ||
    typeof discount !== "number" ||
    typeof baselineUnits !== "number" ||
    isNaN(price) ||
    isNaN(unitCost) ||
    isNaN(discount) ||
    isNaN(baselineUnits)
  ) {
    return {
      verdict: "NEEDS_PARAMS",
      unitContribution: 0,
      breakevenUpliftPct: 0,
      reasons: ["Missing or non-numeric pricing parameters."],
    };
  }

  if (price <= 0) {
    reasons.push("Price must be greater than zero.");
  }
  if (unitCost < 0) {
    reasons.push("Unit cost cannot be negative.");
  }
  if (discount < 0) {
    reasons.push("Discount cannot be negative.");
  }
  if (baselineUnits <= 0) {
    reasons.push("Baseline units must be greater than zero.");
  }
  if (unitCost >= price) {
    reasons.push("Unit cost is greater than or equal to selling price.");
  }

  if (reasons.length > 0) {
    return {
      verdict: "NEEDS_PARAMS",
      unitContribution: 0,
      breakevenUpliftPct: 0,
      reasons,
    };
  }

  const baselineUnitContribution = price - unitCost;
  const unitContribution = price - discount - unitCost;

  if (unitContribution <= 0) {
    reasons.push("Unit contribution is zero or negative; offer causes direct financial loss per unit.");
    return {
      verdict: "BLOCKED_ECONOMICS",
      unitContribution,
      breakevenUpliftPct: Infinity,
      reasons,
    };
  }

  // Breakeven uplift % = (baselineUC / promotionalUC - 1) * 100 = (discount / promotionalUC) * 100
  const breakevenUpliftPct = (baselineUnitContribution / unitContribution - 1) * 100;

  // Check discount depth against policy cap
  const maxDiscountAllowed = price * discountDepthCap;
  if (discount > maxDiscountAllowed) {
    reasons.push(
      `Discount depth (${((discount / price) * 100).toFixed(1)}%) exceeds maximum cap of ${(
        discountDepthCap * 100
      ).toFixed(0)}%.`
    );
  }

  // Check breakeven uplift against realistic elasticity cap
  if (breakevenUpliftPct > capPct) {
    reasons.push(
      `Breakeven uplift ${breakevenUpliftPct.toFixed(1)}% exceeds the maximum realistic uplift cap of ${capPct}%.`
    );
  }

  if (reasons.length > 0) {
    return {
      verdict: "BLOCKED_ECONOMICS",
      unitContribution,
      breakevenUpliftPct,
      reasons,
    };
  }

  reasons.push("Offer meets unit contribution and breakeven uplift economic constraints.");
  return {
    verdict: "APPROVED_AS_DRAFT",
    unitContribution,
    breakevenUpliftPct,
    reasons,
  };
}
