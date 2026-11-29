import { describe, it, expect } from "vitest";
import { formatCurrencyINR, formatPercent } from "./formatters";

describe("formatters", () => {
  it("formats Indian currency correctly with commas at thousands and lakhs", () => {
    expect(formatCurrencyINR(100000)).toBe("₹1,00,000");
    expect(formatCurrencyINR(50000)).toBe("₹50,000");
    expect(formatCurrencyINR(1250000)).toBe("₹12,50,000");
  });

  it("formats percentage with sign and single decimal precision", () => {
    expect(formatPercent(14.3)).toBe("+14.3%");
    expect(formatPercent(-10)).toBe("-10.0%");
    expect(formatPercent(0)).toBe("+0.0%");
  });
});
