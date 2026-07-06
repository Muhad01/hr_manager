/**
 * Returns an array of every calendar date between start and end (inclusive).
 * Both dates should be at midnight UTC.
 */
export function dateRange(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);
  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

/**
 * Returns only the business days (Mon–Fri) between start and end (inclusive).
 */
export function businessDays(start: Date, end: Date): Date[] {
  return dateRange(start, end).filter((d) => {
    const day = d.getUTCDay();
    return day !== 0 && day !== 6; // exclude Sunday (0) and Saturday (6)
  });
}

/**
 * Counts business days between two dates (inclusive).
 */
export function countBusinessDays(start: Date, end: Date): number {
  return businessDays(start, end).length;
}

/**
 * Formats a Date to a "YYYY-MM-DD" string in UTC.
 */
export function toDateString(d: Date): string {
  return d.toISOString().split("T")[0];
}

/**
 * Parses a "YYYY-MM-DD" string into a UTC midnight Date.
 */
export function parseDateString(s: string): Date {
  const d = new Date(`${s}T00:00:00.000Z`);
  if (isNaN(d.getTime())) throw new Error(`Invalid date: ${s}`);
  return d;
}
