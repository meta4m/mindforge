/** Pure helpers for the daily practice loop and trend views. */

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Set of local days on which at least one session happened. */
export function practiceDays(dates: readonly string[]): Set<string> {
  const days = new Set<string>();
  for (const iso of dates) {
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) days.add(dayKey(date));
  }
  return days;
}

/**
 * Consecutive practice days ending today or yesterday (so the streak is not
 * lost before today's session). Returns 0 when neither day was practiced.
 */
export function currentStreak(
  days: ReadonlySet<string>,
  now = new Date(),
): number {
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function practicedToday(
  days: ReadonlySet<string>,
  now = new Date(),
): boolean {
  return days.has(dayKey(now));
}

/** Oldest→newest slice of a newest-first history, for sparklines. */
export function trend(values: readonly number[], limit = 12): number[] {
  return values.slice(0, limit).reverse();
}
