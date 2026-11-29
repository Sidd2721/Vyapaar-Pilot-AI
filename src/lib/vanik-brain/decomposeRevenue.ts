/**
 * Decomposes revenue change into Orders and AOV effects using log-shares.
 * Reference: docs/CONTRACT.md §4 & §5 (Invariant 1)
 */

export interface RevenueInputs {
  revenue: number;
  orders: number;
  aov?: number;
}

export interface RevenueDecomposition {
  deltaPct: number;
  ordersDeltaPct: number;
  aovDeltaPct: number;
  multiplicativeCheck: number;
  logShareOrdersPct: number;
  logShareAovPct: number;
}

export function decomposeRevenue(
  prev: RevenueInputs,
  curr: RevenueInputs
): RevenueDecomposition {
  if (prev.revenue <= 0 || prev.orders <= 0) {
    throw new Error("Previous revenue and orders must be greater than zero");
  }
  if (curr.revenue <= 0 || curr.orders <= 0) {
    throw new Error("Current revenue and orders must be greater than zero");
  }

  const prevAov = prev.aov ?? prev.revenue / prev.orders;
  const currAov = curr.aov ?? curr.revenue / curr.orders;

  const revenueDelta = (curr.revenue - prev.revenue) / prev.revenue;
  const ordersDelta = (curr.orders - prev.orders) / prev.orders;
  const aovDelta = (currAov - prevAov) / prevAov;

  // Invariant verification: (1 + deltaO) * (1 + deltaA) == 1 + deltaR
  const multiplicativeCheck = (1 + ordersDelta) * (1 + aovDelta);
  const expectedCheck = 1 + revenueDelta;
  if (Math.abs(multiplicativeCheck - expectedCheck) > 1e-9) {
    throw new Error(
      `Kernel invariant violated: multiplicativeCheck (${multiplicativeCheck}) does not match expected (${expectedCheck})`
    );
  }

  // Log-share decomposition: ln(R1/R0) = ln(O1/O0) + ln(A1/A0)
  const lnR = Math.log(curr.revenue / prev.revenue);
  const lnO = Math.log(curr.orders / prev.orders);
  const lnA = Math.log(currAov / prevAov);

  let logShareOrdersPct: number;
  let logShareAovPct: number;

  if (Math.abs(lnR) < 1e-12) {
    const totalAbs = Math.abs(lnO) + Math.abs(lnA);
    if (totalAbs < 1e-12) {
      logShareOrdersPct = 50;
      logShareAovPct = 50;
    } else {
      logShareOrdersPct = (Math.abs(lnO) / totalAbs) * 100;
      logShareAovPct = (Math.abs(lnA) / totalAbs) * 100;
    }
  } else {
    logShareOrdersPct = (lnO / lnR) * 100;
    logShareAovPct = (lnA / lnR) * 100;
  }

  return {
    deltaPct: revenueDelta * 100,
    ordersDeltaPct: ordersDelta * 100,
    aovDeltaPct: aovDelta * 100,
    multiplicativeCheck,
    logShareOrdersPct,
    logShareAovPct,
  };
}
