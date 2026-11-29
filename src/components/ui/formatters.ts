/**
 * Currency & Number Formatters for VyaparPilot AI · powered by the VANIK trust engine
 * Enforces Indian numbering system: ₹1,00,000 per CONTRACT.md
 */

export function formatINR(val: number | null | undefined, options?: { showDecimals?: boolean; compact?: boolean }): string {
  if (val === null || val === undefined || isNaN(val)) {
    return "₹0";
  }

  const isNegative = val < 0;
  const absVal = Math.abs(val);

  if (options?.compact && absVal >= 10000000) {
    const cr = (absVal / 10000000).toFixed(2);
    return `${isNegative ? "-" : ""}₹${cr} Cr`;
  }

  if (options?.compact && absVal >= 100000) {
    const lakh = (absVal / 100000).toFixed(2);
    return `${isNegative ? "-" : ""}₹${lakh} L`;
  }

  const formatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: options?.showDecimals ? 2 : 0,
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
  });

  const formatted = formatter.format(absVal);
  return isNegative ? `-${formatted}` : formatted;
}

export function formatPercent(val: number | null | undefined, showSign = true): string {
  if (val === null || val === undefined || isNaN(val)) {
    return "0.0%";
  }
  const prefix = showSign && val > 0 ? "+" : "";
  return `${prefix}${val.toFixed(1)}%`;
}

export function formatIndianNumber(val: number | null | undefined): string {
  if (val === null || val === undefined || isNaN(val)) {
    return "0";
  }
  return new Intl.NumberFormat("en-IN").format(val);
}
