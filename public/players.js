// name | country | role | 2026 price (lakh) | 2026 base (lakh) | PSL 11 franchise
// Prices: Wikipedia, "2026 Pakistan Super League personnel signings and auction".
// Retained and directly signed players had no auction base, so theirs is set from their price.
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
Sufiyan Muqeem|PAK|S|440|420|PZ
Hassan Nawaz|PAK|B|392|220|QG
Salman Mirza|PAK|F|392|220|MS
Khushdil Shah|PAK|A|336|220|KK
Abbas Afridi|PAK|F|308|220|KK
Sam Billings|ENG|W|308|220|RP
Sikandar Raza|ZIM|A|280|220|LQ
Abdul Samad|PAK|B|280|220|PZ
Ahmed Daniyal|PAK|F|224|220|MS
Abdullah Shafique|PAK|B|220|220|LQ
Akif Javed|PAK|F|196|110|HK
Ali Raza|PAK|F|196|110|PZ
Andries Gous|USA|W|140|110|IU
Salman Irshad|PAK|F|120|110|IU
Zaman Khan|PAK|F|112|110|RP
Shamyl Hussain|PAK|B|84|60|QG
Saad Masood|PAK|A|84|60|MS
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
Rilee Rossouw|SA|B|550|420|QG
Mohammad Ali|PAK|F|215|110|HK
Haris Rauf|PAK|F|760|420|LQ
Naseem Shah|PAK|F|865|420|RP
Azam Khan|PAK|W|365|110|KK
Sahibzada Farhan|PAK|B|570|420|MS
Rishad Hossain|BAN|S|110|110|RP
Mehran Mumtaz|PAK|S|120|60|IU
Faisal Akram|PAK|S|125|110|QG
Aamir Jamal|PAK|A|190|110|PZ
Arafat Minhas|PAK|A|110|110|QG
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
Mohammad Wasim Jr.|PAK|F|410|220|IU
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
Hussain Talat|PAK|A|78|60|LQ
Ihsanullah|PAK|F|105|60|KK
Kamran Ghulam|PAK|B|65|60|RP
Mohammad Hasnain|PAK|F|78|60|LQ
Sharjeel Khan|PAK|B|60|60|HK
Tayyab Tahir|PAK|B|60|60|LQ
Dipendra Singh Airee|NEP|A|60|60|IU
Asif Mehmood|PAK|F|60|60|HK
Hunain Shah|PAK|F|60|60|HK
Shahzaib Khan|PAK|B|60|60|RP
Tom Curran|ENG|A|420|420|QG
Gudakesh Motie|WI|S|110|110|LQ
Mirza Tahir Baig|PAK|B|60|60|PZ`;

export const PLAYERS = RAW.trim().split('\n').map((line, id) => {
  const [name, country, role, value, base, club] = line.split('|');
  const v = +value;
  return { id, name, country, role, club, value: v, base: +base,
    rating: Math.round(60 + 35 * Math.log(v / 60) / Math.log(1400 / 60)) };
});

export const ROLE = { B: 'Batter', W: 'Wicket-keeper', A: 'All-rounder', F: 'Fast bowler', S: 'Spinner' };
export const CATEGORY = { 420: 'Platinum', 220: 'Diamond', 110: 'Gold', 60: 'Silver' };
export const COUNTRY = { PAK: 'Pakistan', ENG: 'England', ZIM: 'Zimbabwe', USA: 'USA', AUS: 'Australia', BAN: 'Bangladesh',
  NZ: 'New Zealand', WI: 'West Indies', SA: 'South Africa', SL: 'Sri Lanka', UAE: 'UAE', NEP: 'Nepal' };
