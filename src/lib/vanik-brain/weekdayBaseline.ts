/**
 * Computes weekday baseline expected revenue and level ratio.
 * Reference: docs/CONTRACT.md §4
 */

export interface DailyTotal {
  date: string;
  total: number;
}

export interface WeekdayBaselineResult {
  expected: number;
  levelRatio: number;
}

function getDayOfWeek(dateStr: string): number {
  if (dateStr.includes("T")) {
    return new Date(dateStr).getDay();
  }
  const parts = dateStr.split("-").map(Number);
  if (parts.length === 3 && parts[0] !== undefined && parts[1] !== undefined && parts[2] !== undefined) {
    return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  }
  return new Date(dateStr).getDay();
}

export function weekdayBaseline(
  dailyTotals: DailyTotal[],
  targetWeekday: number,
  weeks: number = 4
): WeekdayBaselineResult {
  if (targetWeekday < 0 || targetWeekday > 6 || !Number.isInteger(targetWeekday)) {
    throw new Error(`Invalid targetWeekday: ${targetWeekday}. Must be an integer between 0 and 6.`);
  }

  if (!dailyTotals || dailyTotals.length === 0) {
    return { expected: 0, levelRatio: 1 };
  }

  // Filter matching target weekday
  const matching = dailyTotals
    .filter((d) => getDayOfWeek(d.date) === targetWeekday)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, weeks);

  if (matching.length === 0) {
    return { expected: 0, levelRatio: 1 };
  }

  const expected = matching.reduce((sum, item) => sum + item.total, 0) / matching.length;

  const overallSum = dailyTotals.reduce((sum, item) => sum + item.total, 0);
  const overallAvg = dailyTotals.length > 0 ? overallSum / dailyTotals.length : 0;
  const levelRatio = overallAvg > 0 ? expected / overallAvg : 1;

  return {
    expected,
    levelRatio,
  };
}
