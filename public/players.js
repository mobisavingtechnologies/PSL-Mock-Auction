import { STATS } from './stats.js';

// name | country | role | 2026 price (lakh) | 2026 base (lakh) | PSL 11 franchise (the last one played for, from match records)
// Prices: Wikipedia, "2026 Pakistan Super League personnel signings and auction", checked on 22 December 2026 against
// Wisden's list of players sold and ProPakistani's squads. Where they differ, the figure two of the three give is used.
// The last block (a and n) only plays in the PSL 12 auction, which needs 144 players: a has a published price; n joined
// a squad after the auction, so no price was published and he is entered at the lowest base price.
// Retained and directly signed players had no auction base, so theirs is set from their price.
// PSL 12 signings (marked 12): reported yearly fee, held at 1400 for the biggest deals; Will Sutherland's is undisclosed, so he has 420.
// Roles are hand-entered. Roles: B batter, W keeper, A all-rounder, F fast bowler, S spinner.
const RAW = `
Saim Ayub|PAK|A|1260|420|HK
Shadab Khan|PAK|A|700|420|IU
Shaheen Shah Afridi|PAK|F|700|420|LQ
Babar Azam|PAK|B|700|420|PZ
Abrar Ahmed|PAK|S|700|420|QG
Mohammad Nawaz|PAK|A|616|420|MS
Usman Tariq|PAK|S|560|420|QG
Mohammad Rizwan|PAK|W|560|420|RP
Hassan Ali|PAK|F|476|420|KK
Usman Khan|PAK|W|462|420|HK
Sufiyan Muqeem|PAK|S|448|420|PZ
Hassan Nawaz|PAK|B|392|220|QG
Salman Mirza|PAK|F|392|220|IU
Khushdil Shah|PAK|A|336|220|KK
Abbas Afridi|PAK|F|308|220|KK
Sam Billings|ENG|W|308|220|RP
Sikandar Raza|ZIM|A|280|220|LQ
Abdul Samad|PAK|B|280|220|PZ
Ahmed Daniyal|PAK|F|224|220|QG
Abdullah Shafique|PAK|B|220|220|LQ
Akif Javed|PAK|F|196|110|HK
Ali Raza|PAK|F|196|110|PZ
Andries Gous|USA|W|140|110|IU
Salman Irshad|PAK|F|120|110|IU
Zaman Khan|PAK|F|112|110|RP
Shamyl Hussain|PAK|B|84|60|QG
Saad Masood|PAK|A|84|60|RP
Mohammad Naeem|PAK|B|70|60|LQ
Saad Baig|PAK|W|60|60|KK
Yasir Khan|PAK|B|60|60|RP
Steve Smith|AUS|B|1400|420|MS
Moeen Ali|ENG|A|644|420|KK
Mustafizur Rahman|BAN|F|644|420|LQ
Devon Conway|NZ|W|630|420|IU
Aaron Hardie|AUS|A|630|420|PZ
Marnus Labuschagne|AUS|B|588|420|HK
Alzarri Joseph|WI|F|560|420|QG
Faheem Ashraf|PAK|A|850|420|IU
David Warner|AUS|B|790|420|KK
Rilee Rossouw|SA|B|555|420|QG
Mohammad Ali|PAK|F|215|110|HK
Haris Rauf|PAK|F|760|420|LQ
Naseem Shah|PAK|F|865|420|RP
Azam Khan|PAK|W|365|110|KK
Sahibzada Farhan|PAK|B|570|420|MS
Rishad Hossain|BAN|S|300|110|RP
Mehran Mumtaz|PAK|S|120|60|IU
Faisal Akram|PAK|S|125|110|MS
Aamir Jamal|PAK|A|190|110|PZ
Arafat Minhas|PAK|A|110|110|MS
Usama Mir|PAK|S|350|220|LQ
Jahandad Khan|PAK|A|250|110|QG
Salman Ali Agha|PAK|A|585|420|KK
Fakhar Zaman|PAK|B|795|420|LQ
Daryl Mitchell|NZ|A|805|420|RP
Max Bryant|AUS|B|195|60|IU
Khurram Shahzad|PAK|F|270|110|PZ
Mohammad Amir|PAK|F|540|420|RP
Ubaid Shah|PAK|F|270|60|LQ
Kusal Perera|SL|W|310|220|HK
Mohammad Haris|PAK|W|220|110|PZ
Khawaja Nafay|PAK|W|650|110|QG
Haseebullah Khan|PAK|W|110|110|LQ
Irfan Khan Niazi|PAK|B|290|110|HK
Mark Chapman|NZ|B|700|420|IU
Ashton Turner|AUS|A|420|420|MS
Mohammad Wasim Jr.|PAK|F|410|220|MS
Mir Hamza|PAK|F|240|110|KK
Adam Zampa|AUS|S|450|420|KK
Peter Siddle|AUS|F|250|220|MS
Tabraiz Shamsi|SA|S|220|220|MS
Amad Butt|PAK|A|80|60|RP
Bismillah Khan|PAK|W|60|60|QG
Khalid Usman|PAK|S|60|60|PZ
Sameer Minhas|PAK|B|190|60|IU
Sameen Gul|PAK|F|60|60|IU
Hassan Khan|USA|A|185|110|HK
Shamar Joseph|WI|F|110|110|IU
Bevon Jacobs|NZ|B|60|60|QG
Delano Potgieter|SA|A|60|60|MS
Ottniel Baartman|SA|F|110|110|HK
James Vince|ENG|B|300|220|PZ
Riley Meredith|AUS|F|420|420|HK
Michael Bracewell|NZ|A|420|420|PZ
Dasun Shanaka|SL|A|75|60|LQ
Kusal Mendis|SL|W|420|220|PZ
Imad Wasim|PAK|A|220|220|IU
Richard Gleeson|ENG|F|110|110|IU
Johnson Charles|WI|W|200|110|KK
Iftikhar Ahmed|PAK|A|180|60|PZ
Josh Philippe|AUS|W|230|110|MS
Saud Shakeel|PAK|B|65|60|QG
Shan Masood|PAK|B|65|60|MS
Ben McDermott|AUS|W|110|110|QG
Muhammad Waseem|UAE|B|110|110|KK
Laurie Evans|ENG|B|110|110|RP
Nahid Rana|BAN|F|60|60|PZ
Asif Afridi|PAK|S|240|60|RP
Asif Ali|PAK|B|60|60|LQ
Haider Ali|PAK|B|150|60|IU
Hussain Talat|PAK|A|77.5|60|LQ
Ihsanullah|PAK|F|105|60|KK
Kamran Ghulam|PAK|B|65|60|RP
Mohammad Hasnain|PAK|F|77.5|60|IU
Sharjeel Khan|PAK|B|60|60|HK
Tayyab Tahir|PAK|B|60|60|LQ
Dipendra Singh Airee|NEP|A|60|60|IU
Asif Mehmood|PAK|F|60|60|HK
Hunain Shah|PAK|F|60|60|HK
Shahzaib Khan|PAK|B|60|60|RP
Tom Curran|ENG|A|420|420|QG
Gudakesh Motie|WI|S|110|110|LQ
Mirza Tahir Baig|PAK|B|60|60|PZ
Matthew Short|AUS|A|915|420|RP|12
Lockie Ferguson|NZ|F|763|420|QG|12
Matt Henry|NZ|F|707|420|IU|12
Kamindu Mendis|SL|A|638|420|LQ|12
Adil Rashid|ENG|S|620|420|KK|12
Lance Morris|AUS|F|550|420|MS|12
Mitchell Marsh|AUS|A|1400|420|HK|12
Liam Livingstone|ENG|A|1400|420|KK|12
Pathum Nissanka|SL|B|1100|420|KK|12
Wanindu Hasaranga|SL|A|996|420|QG|12
Jonny Bairstow|ENG|W|825|420|IU|12
Jake Fraser-McGurk|AUS|B|795|420|MS|12
Will Sutherland|AUS|A|420|420|QG|12
Maaz Sadaqat|PAK|A|350|220|HK|a
Rizwan Mehmood|PAK|W|60|60|HK|a
Saad Ali|PAK|B|60|60|HK|a
Ahmed Hussain|PAK|A|60|60|HK|a
Saad Khan|PAK|A|60|60|HK|n
Mohammad Faiq|PAK|B|60|60|IU|n
Mohsin Riaz|PAK|B|60|60|IU|n
Nisar Ahmad|PAK|F|60|60|IU|n
Shahid Aziz|PAK|A|92.5|60|KK|a
Mohammad Hamza Sohail|PAK|F|60|60|KK|a
Rizwanullah|PAK|F|60|60|KK|a
Faham-ul-Haq|PAK|A|60|60|KK|n
Omair Yousuf|PAK|B|60|60|KK|n
Mohammad Farooq|PAK|B|60|60|LQ|a
Maaz Khan|PAK|S|60|60|LQ|n
Shahab Khan|PAK|F|60|60|LQ|n
Momin Qamar|PAK|S|107.5|60|MS|a
Awais Zafar|PAK|B|60|60|MS|a
Mohammad Shehzad|PAK|A|60|60|MS|a
Arshad Iqbal|PAK|F|60|60|MS|a
Mohammad Ismail|PAK|F|60|60|MS|n
Atizaz Habib Khan|PAK|F|60|60|MS|n
Imran Randhawa|PAK|A|60|60|MS|n
Shehzad Gul|PAK|F|60|60|MS|n
Mohammad Huraira|PAK|B|60|60|MS|n
Abdul Subhan|PAK|F|62.5|60|PZ|a
Kashif Ali|PAK|F|60|60|PZ|a
Shahnawaz Dahani|PAK|F|60|60|PZ|n
Farhan Yousaf|PAK|B|60|60|PZ|n
Mohammad Basit|PAK|F|60|60|PZ|n
Umar Akmal|PAK|B|60|60|PZ|n
Wasim Akram Jr.|PAK|F|77.5|60|QG|a
Saqib Khan|PAK|F|60|60|QG|a
Jahanzaib Sultan|PAK|B|60|60|QG|a
Ahsan Ali|PAK|B|60|60|QG|n
Abdul Bangalzai|PAK|B|60|60|QG|n
Abdullah Fazal|PAK|B|67.5|60|RP|a
Fawad Ali|PAK|F|60|60|RP|a
Mohammad Amir Khan|PAK|F|60|60|RP|a
Mubasir Khan|PAK|A|60|60|RP|n
Jalat Khan|PAK|F|60|60|RP|n
Imam-ul-Haq|PAK|B|60|60|RP|n
Sajid Khan|PAK|S|60|60|RP|n
Abdul Faseeh|PAK|B|60|60|RP|n
Khuzaima Tanveer|UAE|F|90|60|KK|a
Aqib Ilyas|OMA|A|60|60|KK|a
Brett Hampton|NZ|A|60|60|QG|a
Sam Harper|AUS|W|60|60|QG|a
Shayan Jahangir|USA|W|60|60|HK|a
Hammad Azam|USA|A|60|60|HK|a
Lachlan Shaw|AUS|B|60|60|MS|a
Dian Forrester|SA|A|60|60|RP|a
Parvez Hossain Emon|BAN|W|60|60|LQ|a`;

/** Price and rating on one scale: 60 lakh is 60, 14 crore is 95. */
const fromPrice = (v) => 60 + 35 * Math.log(v / 60) / Math.log(1400 / 60);
const toPrice = (r) => 60 * (1400 / 60) ** ((r - 60) / 35);
const clamp = (v) => Math.max(60, Math.min(95, v));

// STATS holds T20 totals since 2023: matches, runs, balls faced, outs, balls bowled, runs given, wickets.
// Small samples are pulled towards an average player, then towards the PSL 11 price.
function rate(role, value, s) {
  const price = clamp(fromPrice(value));
  if (!s) return Math.round(price);
  const [, runs, balls, outs, bowled, given, wickets] = s;
  const sr = (runs + 187) / (balls + 150) * 100, avg = (runs + 176) / (outs + 8);
  const econ = (given + 280) / (bowled + 200) * 6, strike = (wickets + 9.6) / (bowled + 200) * 24;
  const bat = (sr - 125) / 14 + (avg - 22) / 7, bowl = (8.4 - econ) / 0.7 + (strike - 1.15) / 0.28;
  const skill = role === 'A' ? Math.max(bat, bowl) * 0.6 + Math.min(bat, bowl) * 0.3 + 1.1 : role === 'F' || role === 'S' ? bowl : bat + (role === 'W' ? 0.3 : 0);
  const seen = role === 'A' ? balls + bowled : role === 'F' || role === 'S' ? bowled : balls;
  const trust = 0.75 * seen / (seen + 250);
  return Math.round(clamp(clamp(76 + skill * 4.2) * trust + price * (1 - trust)));
}

export const PLAYERS = RAW.trim().split('\n').map((line, id) => {
  const [name, country, role, v, base, club, only] = line.split('|'), value = +v, stats = STATS[name] ?? null;
  const rating = rate(role, value, stats);
  // worth: what computer teams think a player should cost
  return { id, name, country, role, club, value, base: +base, stats, rating, worth: Math.round(value * 0.6 + toPrice(rating) * 0.4), psl12: only === '12', wide: only === 'a' || only === 'n', priced: only !== 'n' };
});

export const ROLE = { B: 'Batter', W: 'Wicket-keeper', A: 'All-rounder', F: 'Fast bowler', S: 'Spinner' };
export const CATEGORY = { 420: 'Platinum', 220: 'Diamond', 110: 'Gold', 60: 'Silver' };
export const COUNTRY = { PAK: 'Pakistan', ENG: 'England', ZIM: 'Zimbabwe', USA: 'USA', AUS: 'Australia', BAN: 'Bangladesh',
  NZ: 'New Zealand', WI: 'West Indies', SA: 'South Africa', SL: 'Sri Lanka', UAE: 'UAE', OMA: 'Oman', NEP: 'Nepal' };
