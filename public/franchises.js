// The eight PSL 11 franchises. Names identify the real teams; the crests are drawn by this game and are not the official logos.
// main/ink: background and text. alt: second colour. pattern: card artwork style.
// With permission from a franchise, put its artwork in public/logos/ and set logo: 'PZ.png'.
export const FRANCHISES = {
  PZ: { name: 'Peshawar Zalmi', short: 'Zalmi', main: '#ffd200', ink: '#141414', alt: '#141414', pattern: 'chevron', logo: '' },
  LQ: { name: 'Lahore Qalandars', short: 'Qalandars', main: '#8fd12f', ink: '#10240a', alt: '#12401f', pattern: 'ring', logo: '' },
  KK: { name: 'Karachi Kings', short: 'Kings', main: '#1450c8', ink: '#ffffff', alt: '#f2c230', pattern: 'crown', logo: '' },
  IU: { name: 'Islamabad United', short: 'United', main: '#c8142b', ink: '#ffffff', alt: '#ff9a2e', pattern: 'ray', logo: '' },
  QG: { name: 'Quetta Gladiators', short: 'Gladiators', main: '#552a8f', ink: '#ffffff', alt: '#f0bd45', pattern: 'chevron', logo: '' },
  MS: { name: 'Multan Sultans', short: 'Sultans', main: '#0c2461', ink: '#ffffff', alt: '#e0b04a', pattern: 'diamond', logo: '' },
  HK: { name: 'Hyderabad Kingsmen', short: 'Kingsmen', main: '#6b1026', ink: '#ffffff', alt: '#d9a93f', pattern: 'crown', logo: '' },
  RP: { name: 'Rawalpindiz', short: 'Pindiz', main: '#c9330f', ink: '#ffffff', alt: '#ffd23c', pattern: 'ray', logo: '' },
};
export const CLUBS = Object.keys(FRANCHISES);
/** Shield outline on a 100 x 116 grid, shared by the page and the picture card. */
export const SHIELD = 'M50 3 L94 15 V58 C94 86 74 104 50 113 C26 104 6 86 6 58 V15 Z';
