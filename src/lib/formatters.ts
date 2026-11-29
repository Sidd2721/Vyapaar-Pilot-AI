/**
 * Formats a number according to the Indian numbering system (e.g. ₹1,00,000).
 */
export function formatCurrencyINR(amount: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
  return `₹${formatted}`;
}

/**
 * Formats a percentage change (e.g. +14.3% or -10.0%).
 */
export function formatPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}
