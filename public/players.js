// name | country | role | 2026 price (lakh) | 2026 base (lakh)
// Prices: Wikipedia, "2026 Pakistan Super League personnel signings and auction".
// Retained and directly signed players had no auction base, so theirs is set from their price.
// Roles are hand-entered. Roles: B batter, W keeper, A all-rounder, F fast bowler, S spinner.
const RAW = `
Saim Ayub|PAK|A|1260|420
Shadab Khan|PAK|A|700|420
Shaheen Shah Afridi|PAK|F|700|420
Babar Azam|PAK|B|700|420
Abrar Ahmed|PAK|S|700|420
Mohammad Nawaz|PAK|A|616|420
Usman Tariq|PAK|S|560|420
Mohammad Rizwan|PAK|W|560|420
Hassan Ali|PAK|F|476|420
Usman Khan|PAK|W|462|420
Sufiyan Muqeem|PAK|S|440|420
Hassan Nawaz|PAK|B|392|220
Salman Mirza|PAK|F|392|220
Khushdil Shah|PAK|A|336|220
Abbas Afridi|PAK|F|308|220
Sam Billings|ENG|W|308|220
Sikandar Raza|ZIM|A|280|220
Abdul Samad|PAK|B|280|220
Ahmed Daniyal|PAK|F|224|220
Abdullah Shafique|PAK|B|220|220
Akif Javed|PAK|F|196|110
Ali Raza|PAK|F|196|110
Andries Gous|USA|W|140|110
Salman Irshad|PAK|F|120|110
Zaman Khan|PAK|F|112|110
Shamyl Hussain|PAK|B|84|60
Saad Masood|PAK|A|84|60
Mohammad Naeem|PAK|B|70|60
Saad Baig|PAK|W|60|60
Yasir Khan|PAK|B|60|60
Steve Smith|AUS|B|1400|420
Moeen Ali|ENG|A|644|420
Mustafizur Rahman|BAN|F|644|420
Devon Conway|NZ|W|630|420
Aaron Hardie|AUS|A|630|420
Marnus Labuschagne|AUS|B|588|420
Alzarri Joseph|WI|F|560|420
Faheem Ashraf|PAK|A|850|420
David Warner|AUS|B|790|420
Rilee Rossouw|SA|B|550|420
Mohammad Ali|PAK|F|215|110
Haris Rauf|PAK|F|760|420
Naseem Shah|PAK|F|865|420
Azam Khan|PAK|W|365|110
Sahibzada Farhan|PAK|B|570|420
Rishad Hossain|BAN|S|110|110
Mehran Mumtaz|PAK|S|120|60
Faisal Akram|PAK|S|125|110
Aamir Jamal|PAK|A|190|110
Arafat Minhas|PAK|A|110|110
Usama Mir|PAK|S|350|220
Jahandad Khan|PAK|A|250|110
Salman Ali Agha|PAK|A|585|420
Fakhar Zaman|PAK|B|795|420
Daryl Mitchell|NZ|A|805|420
Max Bryant|AUS|B|195|60
Khurram Shahzad|PAK|F|270|110
Mohammad Amir|PAK|F|540|420
Ubaid Shah|PAK|F|270|60
Kusal Perera|SL|W|310|220
Mohammad Haris|PAK|W|220|110
Khawaja Nafay|PAK|W|650|110
Haseebullah Khan|PAK|W|110|110
Irfan Khan Niazi|PAK|B|290|110
Mark Chapman|NZ|B|700|420
Ashton Turner|AUS|A|420|420
Mohammad Wasim Jr.|PAK|F|410|220
Mir Hamza|PAK|F|240|110
Adam Zampa|AUS|S|450|420
Peter Siddle|AUS|F|250|220
Tabraiz Shamsi|SA|S|220|220
Amad Butt|PAK|A|80|60
Bismillah Khan|PAK|W|60|60
Khalid Usman|PAK|S|60|60
Sameer Minhas|PAK|B|190|60
Sameen Gul|PAK|F|60|60
Hassan Khan|USA|A|185|110
Shamar Joseph|WI|F|110|110
Bevon Jacobs|NZ|B|60|60
Delano Potgieter|SA|A|60|60
Ottniel Baartman|SA|F|110|110
James Vince|ENG|B|300|220
Riley Meredith|AUS|F|420|420
Michael Bracewell|NZ|A|420|420
Dasun Shanaka|SL|A|75|60
Kusal Mendis|SL|W|420|220
Imad Wasim|PAK|A|220|220
Richard Gleeson|ENG|F|110|110
Johnson Charles|WI|W|200|110
Iftikhar Ahmed|PAK|A|180|60
Josh Philippe|AUS|W|230|110
Saud Shakeel|PAK|B|65|60
Shan Masood|PAK|B|65|60
Ben McDermott|AUS|W|110|110
Muhammad Waseem|UAE|B|110|110
Laurie Evans|ENG|B|110|110
Nahid Rana|BAN|F|60|60
Asif Afridi|PAK|S|240|60
Asif Ali|PAK|B|60|60
Haider Ali|PAK|B|150|60
Hussain Talat|PAK|A|78|60
Ihsanullah|PAK|F|105|60
Kamran Ghulam|PAK|B|65|60
Mohammad Hasnain|PAK|F|78|60
Sharjeel Khan|PAK|B|60|60
Tayyab Tahir|PAK|B|60|60
Dipendra Singh Airee|NEP|A|60|60
Asif Mehmood|PAK|F|60|60
Hunain Shah|PAK|F|60|60
Shahzaib Khan|PAK|B|60|60
Tom Curran|ENG|A|420|420
Gudakesh Motie|WI|S|110|110
Mirza Tahir Baig|PAK|B|60|60`;

export const PLAYERS = RAW.trim().split('\n').map((line, id) => {
  const [name, country, role, value, base] = line.split('|');
  const v = +value;
  return { id, name, country, role, value: v, base: +base,
    rating: Math.round(60 + 35 * Math.log(v / 60) / Math.log(1400 / 60)) };
});

export const ROLE = { B: 'Batter', W: 'Wicket-keeper', A: 'All-rounder', F: 'Fast bowler', S: 'Spinner' };
export const COUNTRY = { PAK: 'Pakistan', ENG: 'England', ZIM: 'Zimbabwe', USA: 'USA', AUS: 'Australia', BAN: 'Bangladesh',
  NZ: 'New Zealand', WI: 'West Indies', SA: 'South Africa', SL: 'Sri Lanka', UAE: 'UAE', NEP: 'Nepal' };
