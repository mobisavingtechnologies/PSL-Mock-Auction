// One puzzle a day: the same franchise, players and computer teams for everybody. The day changes at midnight in Pakistan.
import { CLUBS } from './franchises.js';
export function today(now = Date.now()) {
  const day = Math.floor((now + 5 * 3600e3) / 86400e3), number = day - 20808; // number 1 is 22 December 2026
  return { number, club: CLUBS[(((day * 5) % 8) + 8) % 8], seed: Math.imul(day, 2654435761) | 0 };
}
/** Turns today's finished game into the saved record. Only the first try counts, so the same or an older day changes nothing. */
export function record(prev, result) {
  if (prev && prev.number >= result.number) return prev;
  const streak = prev?.number === result.number - 1 ? (prev.streak ?? 1) + 1 : 1;
  return { ...result, streak, best: Math.max(streak, prev?.best ?? 0) };
}
/** The saved record that belongs to this finished game, or null. Ordinary auctions have no daily number. */
export const recordFor = (g, rec) => (g.daily && rec && rec.number === g.daily && rec.marks ? rec : null);
/** Days in a row, still alive if yesterday was played. */
export const streakNow = (rec, number) => (rec && rec.number >= number - 1 ? rec.streak ?? 1 : 0);
/** One dot per player: a bargain, a fair price, too dear, or filled in automatically. Gives no names away. */
export const mark = (bought, worth) => (bought.auto ? '⚪' : bought.price < worth * 0.85 ? '🟢' : bought.price <= worth * 1.15 ? '🟡' : '🔴');
