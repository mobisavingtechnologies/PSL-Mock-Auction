// The eight PSL franchises. Names identify the real teams; the crests are drawn by this game and are not the official logos.
// main/ink: background and text. alt: second colour. pattern: card artwork style. mark: a symbol of the city, drawn for this game.
// With permission from a franchise, put its artwork in public/logos/ and set logo: 'PZ.png'.
export const FRANCHISES = {
  // Khyber mountains
  PZ: { name: 'Peshawar Zalmi', short: 'Zalmi', main: '#ffd200', ink: '#141414', alt: '#141414', pattern: 'chevron', logo: '', mark: 'M25 42 L41 20 L50 32 L58 16 L75 42 Z' },
  // minaret and domes
  LQ: { name: 'Lahore Qalandars', short: 'Qalandars', main: '#8fd12f', ink: '#10240a', alt: '#12401f', pattern: 'ring', logo: '', mark: 'M46 42 V22 H43 V18 H47 L50 11 L53 18 H57 V22 H54 V42 Z M27 42 V33 Q35 21 42 33 V42 Z M58 42 V33 Q65 21 73 33 V42 Z' },
  // sea waves
  KK: { name: 'Karachi Kings', short: 'Kings', main: '#1450c8', ink: '#ffffff', alt: '#f2c230', pattern: 'crown', logo: '', mark: 'M22 25 Q29 14 36 25 T50 25 T64 25 T78 25 V31 Q71 42 64 31 T50 31 T36 31 T22 31 Z M29 38 Q36 30 43 38 T57 38 T71 38 V43 H29 Z' },
  // tent-shaped mosque
  IU: { name: 'Islamabad United', short: 'United', main: '#c8142b', ink: '#ffffff', alt: '#ff9a2e', pattern: 'ray', logo: '', mark: 'M31 42 L50 14 L69 42 H59 L50 28 L41 42 Z M24 42 V16 L26 11 L28 16 V42 Z M72 42 V16 L74 11 L76 16 V42 Z' },
  // crossed swords
  QG: { name: 'Quetta Gladiators', short: 'Gladiators', main: '#552a8f', ink: '#ffffff', alt: '#f0bd45', pattern: 'chevron', logo: '', mark: 'M30 12 L37 14 L62 35 L66 31 L69 34 L65 38 L71 43 L67 46 L61 41 L57 45 L54 42 L58 38 L33 18 Z M70 12 L63 14 L38 35 L34 31 L31 34 L35 38 L29 43 L33 46 L39 41 L43 45 L46 42 L42 38 L67 18 Z' },
  // shrine dome
  MS: { name: 'Multan Sultans', short: 'Sultans', main: '#0c2461', ink: '#ffffff', alt: '#e0b04a', pattern: 'diamond', logo: '', mark: 'M34 33 Q34 19 49 15 V9 H51 V15 Q66 19 66 33 Z M28 35 H72 V43 H28 Z' },
  // fort gate
  HK: { name: 'Hyderabad Kingsmen', short: 'Kingsmen', main: '#6b1026', ink: '#ffffff', alt: '#d9a93f', pattern: 'crown', logo: '', mark: 'M28 43 V18 H35 V23 H42 V18 H47 V23 H53 V18 H58 V23 H65 V18 H72 V43 H57 V36 Q50 27 43 36 V43 Z' },
  // express bolt
  RP: { name: 'Rawalpindiz', short: 'Pindiz', main: '#c9330f', ink: '#ffffff', alt: '#ffd23c', pattern: 'ray', logo: '', mark: 'M56 9 L34 30 H47 L42 45 L66 22 H53 Z' },
};
export const CLUBS = Object.keys(FRANCHISES);
const SHIELD = 'M50 3 L94 15 V58 C94 86 74 104 50 113 C26 104 6 86 6 58 V15 Z';
/** The badge as shapes on a 100 x 116 grid, shared by the page and the picture card. Lettering goes at 50, 76. */
export const crestShapes = (f) => [
  { d: SHIELD, fill: f.alt },
  { d: 'M50 9 L88 19.5 V58 C88 82 71 98 50 106.500 C29 98 12 82 12 58 V19.500 Z', fill: f.main },
  { d: 'M50 9 L88 19.500 V58 C88 82 71 98 50 106.500 Z', fill: '#000000', opacity: 0.1 },
  { d: f.mark, fill: f.alt },
  { d: 'M17 80 Q50 92 83 80 L78 88 Q50 99 22 88 Z', fill: f.alt },
];
