// PSL 12 facts. When the real lists come out (reported deadline 13 January 2027), fill RETAINED and set FINAL to true:
// the retention screen is then skipped and every team starts with its real squad.
// Names must match players.js. Fees are assumed to equal the PSL 11 price unless listed in FEES.
export const FINAL = false;
export const UPDATED = '2026-12-22';
export const SIGNED = { RP: 'Matthew Short', QG: 'Lockie Ferguson', IU: 'Matt Henry', LQ: 'Kamindu Mendis', KK: 'Adil Rashid', MS: 'Lance Morris' };
/** Announced so far. */
export const RETAINED = {
  PZ: ['Aaron Hardie'], IU: ['Mark Chapman'], MS: ['Ashton Turner', 'Arafat Minhas', 'Sahibzada Farhan'],
  LQ: [], KK: [], QG: [], HK: [], RP: [],
};
export const FEES = { 'Mark Chapman': 700 };
export const MAX_KEEP = 7; // a new direct signing uses one of the seven
/** Rs 50.5 crore with a direct signing (new, or kept from PSL 11), otherwise Rs 45 crore. */
export const purse = (club) => (SIGNED[club] || club === 'PZ' ? 5050 : 4500);
