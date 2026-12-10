/** India Standard Time helpers (UTC+5:30, no daylight saving). */
const IST_MS = 330 * 60_000;

/** YYYY-MM-DD for a moment, in IST. */
export function istDate(d: Date = new Date()): string {
  return new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);
}

/** Add days to a YYYY-MM-DD string. */
export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** A Date for YYYY-MM-DD at hh:mm IST. */
export function istAt(ymd: string, hh: number, mm = 0): Date {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + (hh * 60 + mm) * 60_000 - IST_MS);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
