// PSL 12 facts. When the real lists come out (reported deadline 13 January 2027), fill RETAINED and set FINAL to true:
// the retention screen is then skipped and every team starts with its real squad.
// Names must match players.js. Fees are assumed to equal the PSL 11 price unless listed in FEES.
export const FINAL = false;
export const UPDATED = '2026-12-23';
export const SIGNED = { RP: 'Matthew Short', QG: 'Lockie Ferguson', IU: 'Matt Henry', LQ: 'Kamindu Mendis', KK: 'Adil Rashid', MS: 'Lance Morris' };
/** Direct signing of PSL 11, kept for PSL 12. It gives the same bigger purse as a new one. */
export const KEPT_SIGNING = { PZ: 'Aaron Hardie' };
/** Known captains. A captain always stays with his team, also before his retention is announced. */
export const CAPTAINS = { LQ: 'Shaheen Shah Afridi', IU: 'Shadab Khan', MS: 'Ashton Turner' };
/** Extra direct signings, allowed since 8 December 2026. Reported to be paid outside the auction purse, so they cost nothing here,
 * but they do use a place among the seven. The rest of a player's old franchise can no longer keep him. */
export const EXTRA = {
  PZ: ['Kusal Mendis', 'Michael Bracewell'], LQ: ['Sikandar Raza', 'Daryl Mitchell'], KK: ['Liam Livingstone', 'Pathum Nissanka'], IU: ['Jonny Bairstow'],
  QG: ['Wanindu Hasaranga', 'Will Sutherland'], MS: ['Jake Fraser-McGurk', 'Steve Smith'], HK: ['Mitchell Marsh'], RP: ['Riley Meredith'],
};
/** Announced so far. */
export const RETAINED = {
  PZ: ['Aaron Hardie'], IU: ['Mark Chapman'], MS: ['Ashton Turner', 'Arafat Minhas', 'Sahibzada Farhan'],
  LQ: [], KK: [], QG: [], HK: [], RP: [],
};
export const FEES = { 'Mark Chapman': 700, 'Aaron Hardie': 700 };
export const MAX_KEEP = 7; // direct signings, also the extra ones, are part of the seven
/** Rs 50.5 crore with a direct signing (new, or kept from PSL 11), otherwise Rs 45 crore. */
export const purse = (club) => (SIGNED[club] || KEPT_SIGNING[club] ? 5050 : 4500);
