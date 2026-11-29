/**
 * Robust Modified Z-Score anomaly detector using Median Absolute Deviation (MAD).
 * Formula: M_i = 0.6745 * (x_i - median) / MAD
 * Threshold: |M_i| > 3.5
 * Reference: docs/CONTRACT.md §4 & §5 (Invariant 2)
 */

export interface ModifiedZResult {
  scores: number[];
  flags: boolean[];
}

function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function modifiedZ(series: number[]): ModifiedZResult {
  if (!series || series.length < 2) {
    return {
      scores: series ? series.map(() => 0) : [],
      flags: series ? series.map(() => false) : [],
    };
  }

  const median = calculateMedian(series);
  const deviations = series.map((x) => Math.abs(x - median));
  const mad = calculateMedian(deviations);

  const scores: number[] = [];
  const flags: boolean[] = [];

  for (const x of series) {
    let score: number;
    if (mad > 0) {
      score = (0.6745 * (x - median)) / mad;
    } else {
      // MAD = 0 fallback: scale by mean absolute deviation * sqrt(pi/2) (1.253314)
      const meanAd = deviations.reduce((sum, d) => sum + d, 0) / deviations.length;
      if (meanAd > 0) {
        score = (0.6745 * (x - median)) / (1.253314 * meanAd);
      } else {
        // Insufficient variation (all values equal): never divide by zero
        score = 0;
      }
    }

    scores.push(score);
    flags.push(Math.abs(score) > 3.5);
  }

  return { scores, flags };
}
