// One puzzle a day: the same franchise, players and computer teams for everybody. The day changes at midnight in Pakistan.
import { CLUBS } from './franchises.js';
export function today(now = Date.now()) {
  const day = Math.floor((now + 5 * 3600e3) / 86400e3), number = day - 20808; // number 1 is 22 December 2026
  return { number, club: CLUBS[(((day * 5) % 8) + 8) % 8], seed: Math.imul(day, 2654435761) | 0 };
}
