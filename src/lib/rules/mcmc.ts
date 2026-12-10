/**
 * BRIEF.md hard rule 6: under the Model Code, a film for screens or paid social
 * needs media committee (MCMC) clearance at least `mcmc_lead_days` days before it
 * runs. Pure functions, shared by the film bank, the scheduler, the seed and tests.
 */
import { addDays, istDate } from "@/lib/dates";

export type FilmStatus = "scripting" | "edited" | "submitted" | "cleared" | "rejected" | "expired";

/** The first day a film cleared on `clearedOn` (YYYY-MM-DD, IST) may play. */
export function earliestPlayDate(clearedOn: string, leadDays: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clearedOn)) throw new Error(`Bad date: ${clearedOn}`);
  if (!Number.isInteger(leadDays) || leadDays < 0) throw new Error(`Bad lead days: ${leadDays}`);
  return addDays(clearedOn, leadDays);
}

/** Same, from a clearance timestamp. The clearance day is the IST calendar day. */
export function earliestPlayDateFrom(clearedAt: Date, leadDays: number): string {
  return earliestPlayDate(istDate(clearedAt), leadDays);
}

export type PlayCheck = {
  status: FilmStatus;
  earliest_play_date: string | null;
  sizes: string[];
};

/** Why this film cannot play on `playDate` on a screen of `screenSize`. Null means it can. */
export function playProblem(film: PlayCheck, playDate: string, screenSize: string, screenActive = true): string | null {
  if (film.status !== "cleared") return `Only a film cleared by the MCMC can be scheduled. This one is ${film.status}.`;
  if (!film.earliest_play_date) return "This film has no earliest play date. Record the clearance first.";
  if (playDate < film.earliest_play_date)
    return `Too early: cleared films may play from ${film.earliest_play_date} (clearance date plus the MCMC lead time).`;
  if (!film.sizes.includes(screenSize)) return `This film is not cut for ${screenSize} screens.`;
  if (!screenActive) return "That screen is not active.";
  return null;
}

/** Days until a cleared film may play (0 = today or already). */
export function daysUntilPlayable(earliest: string | null, today: string): number | null {
  if (!earliest) return null;
  const d = Math.round((Date.parse(`${earliest}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  return Math.max(0, d);
}

/** Films that count toward a seat's stock: its own cleared films plus party-wide ones. */
export function clearedStock(films: { seat_id: string | null; status: FilmStatus }[], seatId: string): number {
  return films.filter((f) => f.status === "cleared" && (f.seat_id === seatId || f.seat_id === null)).length;
}

/** Live seats below the target number of cleared films (BRIEF.md screen 7). */
export function seatsShort<T extends { id: string }>(liveSeats: T[], films: { seat_id: string | null; status: FilmStatus }[], target: number) {
  return liveSeats
    .map((s) => ({ seat: s, cleared: clearedStock(films, s.id) }))
    .filter((x) => x.cleared < target)
    .sort((a, b) => a.cleared - b.cleared);
}
