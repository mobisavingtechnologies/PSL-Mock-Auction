// All screen text: [Roman Urdu, Urdu, English]. Add a language by adding a column.
import * as RU from './lines.js';
import * as UR from './lines-ur.js';
import * as EN from './lines-en.js';
import { NAMES_UR } from './names-ur.js';
import { FRANCHISES } from './franchises.js';
import { ROLE, COUNTRY } from './players.js';

export const LANGS = { ru: 'Roman Urdu', ur: 'اردو', en: 'English' };
const ORDER = Object.keys(LANGS), TAG = { ru: 'ur-Latn', ur: 'ur', en: 'en' };
let lang = 'ru', col = 0;
export const getLang = () => lang;
export function setLang(l) { lang = ORDER.includes(l) ? l : 'ru'; col = ORDER.indexOf(lang); document.documentElement.lang = TAG[lang]; document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'; }
export const lines = () => ({ ru: RU, ur: UR, en: EN })[lang];

export const TEXT = {
  settings: ['Settings', 'سیٹنگز', 'Settings'], quit: ['Chhor dein', 'چھوڑ دیں', 'Leave'], close: ['Band karein', 'بند کریں', 'Close'], back: ['Wapas', 'واپس', 'Back'],
  language: ['Zubaan', 'زبان', 'Language'], theme: ['Theme', 'تھیم', 'Theme'], system: ['Auto', 'آٹو', 'Auto'], light: ['Light', 'لائٹ', 'Light'], dark: ['Dark', 'ڈارک', 'Dark'],
  sound: ['Awaaz', 'آواز', 'Sound'], on: ['On', 'آن', 'On'], off: ['Off', 'آف', 'Off'],
  quitTitle: ['Auction chhor dein?', 'آکشن چھوڑ دیں؟', 'Leave the auction?'], quitInfo: ['Aap ki team wapas nahi milegi.', 'آپ کی ٹیم واپس نہیں ملے گی۔', 'You cannot get your team back.'], stay: ['Khelte rahein', 'کھیلتے رہیں', 'Keep playing'],
  // guide and information pages
  guide: ['Kaise khelein', 'کیسے کھیلیں', 'How to play'], guideGo: ['Samajh gaya, shuru karein', 'سمجھ گیا، شروع کریں', 'Got it, let’s start'],
  tip1: ['Boli lagayein', 'بولی لگائیں', 'Place your bids'], tip1Info: ['Hara button dabayein. “Aik, do, teen” tak koi aur boli na aaye to khiladi aap ka.', 'ہرا بٹن دبائیں۔ “ایک، دو، تین” تک کوئی اور بولی نہ آئے تو کھلاڑی آپ کا۔', 'Tap the green button. If nobody else bids before the last call, the player is yours.'],
  tip2: ['Purse bacha ke', 'پرس بچا کے', 'Watch your purse'], tip2Info: ['Poori squad isi paise mein banani hai. Keeper, batter aur bowler, sab chahiye.', 'پوری اسکواڈ اسی پیسے میں بنانی ہے۔ کیپر، بیٹر اور بولر، سب چاہییں۔', 'It has to pay for the whole squad. You need a keeper, batters and bowlers.'],
  tip3: ['Golden Bat', 'گولڈن بیٹ', 'Golden Bat'], tip3Info: ['Aik hi baar mein boli bohat upar le jayein, taake doosre dar jayein.', 'ایک ہی بار میں بولی بہت اوپر لے جائیں، تاکہ دوسرے ڈر جائیں۔', 'Jump the bid a long way in one go and scare the others off.'],
  about: ['Is game ke baare mein', 'اس گیم کے بارے میں', 'About this game'], privacy: ['Privacy', 'پرائیویسی', 'Privacy'], feedback: ['Apni raaye dein', 'اپنی رائے دیں', 'Send feedback'],
  priv1: ['Account nahi banta. Ads ya tracking nahi hai.', 'اکاؤنٹ نہیں بنتا۔ اشتہار یا ٹریکنگ نہیں ہے۔', 'No account, no ads and no tracking.'],
  priv2: ['Aap ka naam, settings aur computer wali game sirf isi phone par rehti hai.', 'آپ کا نام، سیٹنگز اور کمپیوٹر والی گیم صرف اسی فون پر رہتی ہے۔', 'Your name, settings and games against the computer stay on this device.'],
  priv3: ['Dosto wale room mein aap ka naam, team aur boliyan server par jati hain aur room ke dosto ko nazar aati hain. Room band hone par server se khatam ho jati hain.', 'دوستوں والے روم میں آپ کا نام، ٹیم اور بولیاں سرور پر جاتی ہیں اور روم کے دوستوں کو نظر آتی ہیں۔ روم بند ہونے پر سرور سے ختم ہو جاتی ہیں۔', 'In a friend room, your name, team and bids go to our server and are shown to the friends in it. The server drops them when the room closes.'],
  priv4: ['Har website ki tarah, server aur hosting company ko aap ka internet address nazar aata hai.', 'ہر ویب سائٹ کی طرح، سرور اور ہوسٹنگ کمپنی کو آپ کا انٹرنیٹ ایڈریس نظر آتا ہے۔', 'As with any website, the server and its hosting company can see your internet address.'],
  feedInfo: ['Koi ghalti mili ya koi idea hai? GitHub par likh dein. Wahan free account chahiye, aur aap ka message sab ko nazar aayega.', 'کوئی غلطی ملی یا کوئی آئیڈیا ہے؟ گٹ ہب پر لکھ دیں۔ وہاں فری اکاؤنٹ چاہیے، اور آپ کا میسج سب کو نظر آئے گا۔', 'Found a mistake or have an idea? Write it on GitHub. You need a free account there, and your message is public.'], feedGo: ['GitHub kholein', 'گٹ ہب کھولیں', 'Open GitHub'],
  fonts: ['Fonts: Barlow aur Noto Nastaliq Urdu (SIL Open Font License).', 'فونٹس: Barlow اور Noto Nastaliq Urdu (SIL Open Font License)۔', 'Fonts: Barlow and Noto Nastaliq Urdu (SIL Open Font License).'],
  friends: ['Dosto ke sath khelein', 'دوستوں کے ساتھ کھیلیں', 'Play with friends'], change: ['Badlein', 'بدلیں', 'Change'], rivals: ['Doosri teams ka purse, crore mein', 'دوسری ٹیموں کا پرس، کروڑ میں', 'Rival purses, in crore'],
  crore: ['{n} crore', '{n} کروڑ', '{n} crore'], lakh: ['{n} lakh', '{n} لاکھ', '{n} lakh'],
  // home
  title: ['Apni franchise chalao, apni team banao', 'اپنی فرنچائز چلاؤ، اپنی ٹیم بناؤ', 'Run your franchise, build your team'],
  lead: ['PSL ke khiladi, 8 franchises, aur purse aap ke haath mein.', 'پی ایس ایل کے کھلاڑی، 8 فرنچائزز، اور پرس آپ کے ہاتھ میں۔', 'PSL players, 8 franchises, and the purse is in your hands.'],
  invited: ['Dost ne aap ko room {code} mein bulaya hai. Naam aur team chunein.', 'دوست نے آپ کو روم {code} میں بلایا ہے۔ نام اور ٹیم چنیں۔', 'A friend invited you to room {code}. Pick a name and a team.'],
  name: ['Aap ka naam', 'آپ کا نام', 'Your name'], nameHint: ['Maslan: Bilal', 'مثلاً: بلال', 'For example: Bilal'], team: ['Aap ki team', 'آپ کی ٹیم', 'Your team'],
  mode: ['Auction', 'آکشن', 'Auction'],
  quick: ['Jaldi wali', 'جلدی والی', 'Quick'], quickInfo: ['4 teams, 7 khiladi, 28 crore', '4 ٹیمیں، 7 کھلاڑی، 28 کروڑ', '4 teams, 7 players, 28 crore'],
  full: ['Poori auction', 'پوری آکشن', 'Full auction'], fullInfo: ['8 teams, 11 khiladi, 45 crore', '8 ٹیمیں، 11 کھلاڑی، 45 کروڑ', '8 teams, 11 players, 45 crore'],
  psl12: ['PSL 12', 'پی ایس ایل 12', 'PSL 12'], psl12Info: ['Retain karein, phir 18 ki squad, 6 overseas', 'ریٹین کریں، پھر 18 کی اسکواڈ، 6 اوورسیز', 'Retain, then a squad of 18 with 6 overseas'],
  pace: ['Boli ki raftaar', 'بولی کی رفتار', 'Bidding speed'], fast: ['Tez', 'تیز', 'Fast'], normal: ['Normal', 'نارمل', 'Normal'], slow: ['Aaraam se', 'آرام سے', 'Slow'],
  solo: ['Computer ke sath khelein', 'کمپیوٹر کے ساتھ کھیلیں', 'Play against the computer'], create: ['Dosto ke liye room banayein', 'دوستوں کے لیے روم بنائیں', 'Make a room for friends'],
  code: ['Dost ka room code', 'دوست کا روم کوڈ', 'Friend’s room code'], join: ['Join karein', 'جوائن کریں', 'Join'],
  daily: ['Aaj ka challenge #{n}', 'آج کا چیلنج #{n}', 'Today’s challenge #{n}'],
  dailyInfo: ['Aaj sab ke paas {t} hai, aur wohi khiladi. Kis ki team sab se achi?', 'آج سب کے پاس {t} ہے، اور وہی کھلاڑی۔ کس کی ٹیم سب سے اچھی؟', 'Everyone gets {t} and the same players today. Who builds the best team?'],
  dailyPlay: ['Challenge khelein', 'چیلنج کھیلیں', 'Play the challenge'], dailyDone: ['Aap ka score: {n}. Kal naya challenge aayega.', 'آپ کا اسکور: {n}۔ کل نیا چیلنج آئے گا۔', 'Your score: {n}. A new challenge comes tomorrow.'], dailyAgain: ['Practice karein', 'پریکٹس کریں', 'Practise'],
  streak: ['{n} din lagataar!', '{n} دن لگاتار!', '{n} days in a row!'], keepStreak: ['Aaj bhi khelein, silsila na toote.', 'آج بھی کھیلیں، سلسلہ نہ ٹوٹے۔', 'Play today to keep it going.'],
  shareDaily: ['Score share karein', 'اسکور شیئر کریں', 'Share your score'], beatMe: ['Mujhe hara ke dikhao!', 'مجھے ہرا کے دکھاؤ!', 'Can you beat me?'], dailyPlace: ['{b} mein se number {a}', '{b} میں سے نمبر {a}', 'number {a} of {b}'],
  marks: ['🟢 sasta  🟡 theek  🔴 mehnga  ⚪ khud mila', '🟢 سستا  🟡 ٹھیک  🔴 مہنگا  ⚪ خود ملا', '🟢 bargain  🟡 fair  🔴 too dear  ⚪ auto-filled'],
  needNet: ['Dosto ke sath khelne ke liye internet chahiye.', 'دوستوں کے ساتھ کھیلنے کے لیے انٹرنیٹ چاہیے۔', 'You need internet to play with friends.'],
  install: ['Phone par rakhein', 'فون پر رکھیں', 'Keep it on your phone'], installInfo: ['Computer ke sath game internet ke baghair bhi chalegi.', 'کمپیوٹر کے ساتھ گیم انٹرنیٹ کے بغیر بھی چلے گی۔', 'Play the computer even without internet.'], installDo: ['Install karein', 'انسٹال کریں', 'Install'],
  ios1: ['Yeh page Safari mein kholein.', 'یہ پیج سفاری میں کھولیں۔', 'Open this page in Safari.'], ios2: ['Share ka button dabayein.', 'شیئر کا بٹن دبائیں۔', 'Tap the Share button.'], ios3: ['“Add to Home Screen” chunein.', '“Add to Home Screen” چنیں۔', 'Choose “Add to Home Screen”.'],
  dailyFirst: ['Sirf pehli koshish ginti hai: {n}.', 'صرف پہلی کوشش گنی جاتی ہے: {n}۔', 'Only your first try counts: {n}.'],
  foot: ['Fans ka banaya hua game. PSL, PCB ya kisi franchise ka official game nahi. Badges hamare apne design hain. Sirf points, koi paisa nahi. Prices PSL 11 (2026) se hain.', 'فینز کا بنایا ہوا گیم۔ پی ایس ایل، پی سی بی یا کسی فرنچائز کا آفیشل گیم نہیں۔ بیجز ہمارے اپنے ڈیزائن ہیں۔ صرف پوائنٹس، کوئی پیسہ نہیں۔ قیمتیں پی ایس ایل 11 (2026) سے ہیں۔', 'Made by fans. Not an official game of the PSL, the PCB or any franchise. The badges are our own designs. Points only, no money. Prices are from PSL 11 (2026).'],
  credit: ['T20 stats:', 'ٹی ٹوئنٹی اعداد:', 'T20 stats:'],
  // messages
  needName: ['Pehle apna naam likhein.', 'پہلے اپنا نام لکھیں۔', 'Enter your name first.'], takenTry: ['{a} kisi dost ne le li. {b} chalegi? Dobara join dabayein.', '{a} کسی دوست نے لے لی۔ {b} چلے گی؟ دوبارہ جوائن دبائیں۔', 'A friend already has {a}. How about {b}? Press join again.'],
  'no-room': ['Is code ka room nahi mila. Code dobara dekhein.', 'اس کوڈ کا روم نہیں ملا۔ کوڈ دوبارہ دیکھیں۔', 'No room with this code. Check the code.'], 'no-seat': ['Is room mein aap ki seat nahi mili.', 'اس روم میں آپ کی سیٹ نہیں ملی۔', 'You have no seat in this room.'],
  started: ['Yeh auction shuru ho chuki hai.', 'یہ آکشن شروع ہو چکی ہے۔', 'This auction has already started.'], 'room-full': ['Room full hai.', 'روم فل ہے۔', 'The room is full.'], 'club-taken': ['Yeh team kisi dost ne le li. Doosri chunein.', 'یہ ٹیم کسی دوست نے لے لی۔ دوسری چنیں۔', 'A friend has this team. Pick another.'],
  'slow-down': ['Thora sabar! Aik minute baad koshish karein.', 'تھوڑا صبر! ایک منٹ بعد کوشش کریں۔', 'Slow down! Try again in a minute.'], busy: ['Abhi bohat rush hai. Thori der baad koshish karein.', 'ابھی بہت رش ہے۔ تھوڑی دیر بعد کوشش کریں۔', 'Very busy right now. Try again in a little while.'],
  oops: ['Kuch ghalat ho gaya. Dobara koshish karein.', 'کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔', 'Something went wrong. Please try again.'], offline: ['Internet ka masla hai. Dobara koshish karein.', 'انٹرنیٹ کا مسئلہ ہے۔ دوبارہ کوشش کریں۔', 'Connection problem. Please try again.'],
  tooLate: ['Kisi aur ki boli pehle aa gayi.', 'کسی اور کی بولی پہلے آ گئی۔', 'Someone else bid first.'], lost: ['Connection toot gaya. Dobara jor rahe hain…', 'کنکشن ٹوٹ گیا۔ دوبارہ جوڑ رہے ہیں…', 'Connection lost. Reconnecting…'], found: ['Connection wapas aa gaya.', 'کنکشن واپس آ گیا۔', 'Connected again.'], closed: ['Room band ho chuka hai.', 'روم بند ہو چکا ہے۔', 'The room has closed.'],
  copied: ['Copy ho gaya. WhatsApp par paste karein.', 'کاپی ہو گیا۔ واٹس ایپ پر پیسٹ کریں۔', 'Copied. Paste it in WhatsApp.'], noShare: ['Share nahi ho saka.', 'شیئر نہیں ہو سکا۔', 'Could not share.'], saved: ['Card download ho gaya: {f}', 'کارڈ ڈاؤن لوڈ ہو گیا: {f}', 'Card downloaded: {f}'],
  // lobby
  invite: ['Dosto ko bulayein', 'دوستوں کو بلائیں', 'Invite your friends'], sendCode: ['Yeh code bhej dein:', 'یہ کوڈ بھیج دیں:', 'Send them this code:'], shareLink: ['Link share karein', 'لنک شیئر کریں', 'Share link'],
  inviteText: ['Meri cricket auction mein aao! Room code: {code}', 'میری کرکٹ آکشن میں آؤ! روم کوڈ: {code}', 'Join my cricket auction! Room code: {code}'], you: ['aap', 'آپ', 'you'], You: ['Aap', 'آپ', 'You'], away: ['offline', 'آف لائن', 'offline'], computer: ['Computer', 'کمپیوٹر', 'Computer'],
  seats: ['{a}/{b} teams. Khaali teams computer chalayega.', '{a}/{b} ٹیمیں۔ خالی ٹیمیں کمپیوٹر چلائے گا۔', '{a}/{b} teams. The computer runs the empty ones.'], start: ['Auction shuru karein', 'آکشن شروع کریں', 'Start the auction'], waitHost: ['{name} auction shuru karenge. Intezar karein.', '{name} آکشن شروع کریں گے۔ انتظار کریں۔', 'Waiting for {name} to start the auction.'],
  // retentions
  retainTitle: ['Kis ko rakhna hai?', 'کس کو رکھنا ہے؟', 'Who do you keep?'], retainLead: ['{t} ke PSL 11 khiladi. Direct signings samait zyada se zyada {n} rakh sakte hain, baaqi auction mein jayenge.', '{t} کے پی ایس ایل 11 کھلاڑی۔ ڈائریکٹ سائننگز سمیت زیادہ سے زیادہ {n} رکھ سکتے ہیں، باقی آکشن میں جائیں گے۔', 'PSL 11 players of {t}. Keep up to {n}, direct signings included; the rest go to the auction.'],
  signing: ['Nayi direct signing', 'نئی ڈائریکٹ سائننگ', 'New direct signing'], announced: ['Retain ho chuke (khabar)', 'ریٹین ہو چکے (خبر)', 'Reported as retained'],
  captain: ['Captain', 'کپتان', 'Captain'], capShort: ['C', 'کپتان', 'C'], keptSign: ['Direct signing, retained', 'ڈائریکٹ سائننگ، ریٹینڈ', 'Direct signing, retained'],
  extraSign: ['Extra direct signing', 'اضافی ڈائریکٹ سائننگ', 'Extra direct signing'], outside: ['Purse se bahar', 'پرس سے باہر', 'Outside purse'],
  retainNote: ['Asli lists 13 January tak aani hain. Jin ki fees ka elaan nahi hua, un ki PSL 11 wali price maani gayi hai. {d} tak ki khabron se.', 'اصلی لسٹیں 13 جنوری تک آنی ہیں۔ جن کی فیس کا اعلان نہیں ہوا، ان کی پی ایس ایل 11 والی قیمت مانی گئی ہے۔ {d} تک کی خبروں سے۔', 'The real lists are due by 13 January. Where no fee is announced, the PSL 11 price is used. Based on news up to {d}.'],
  keep: ['{n} rakhein aur auction mein jayein', '{n} رکھیں اور آکشن میں جائیں', 'Keep {n} and go to the auction'], many: ['Sirf {n} rakh sakte hain', 'صرف {n} رکھ سکتے ہیں', 'You can keep only {n}'], tooDear: ['Baaqi squad ke liye purse nahi bachega', 'باقی اسکواڈ کے لیے پرس نہیں بچے گا', 'Not enough purse left for the rest'],
  waitTeams: ['Baaqi teams soch rahi hain…', 'باقی ٹیمیں سوچ رہی ہیں…', 'Waiting for the other teams…'], timeLeft: ['{n} second baaqi', '{n} سیکنڈ باقی', '{n} seconds left'], kept: ['Retained', 'ریٹینڈ', 'Retained'],
  // auction
  setNo: ['Set {a}/{b}', 'سیٹ {a}/{b}', 'Set {a}/{b}'], setIs: ['Set {n}: {s}', 'سیٹ {n}: {s}', 'Set {n}: {s}'], more: ['aur {n}', 'اور {n}', '{n} more'], playerNo: ['Khiladi {a}/{b}', 'کھلاڑی {a}/{b}', 'Player {a}/{b}'], overseas: ['overseas', 'اوورسیز', 'overseas'],
  category: ['Category', 'کیٹیگری', 'Category'], base: ['Base price', 'بیس پرائس', 'Base price'], was: ['PSL 11 price', 'پی ایس ایل 11 قیمت', 'PSL 11 price'], wasTeam: ['PSL 11 team', 'پی ایس ایل 11 ٹیم', 'PSL 11 team'], rating: ['Rating', 'ریٹنگ', 'Rating'], form: ['T20, 2023 se', 'ٹی ٹوئنٹی، 2023 سے', 'T20s since 2023'], sr: ['SR {n}', 'اسٹرائیک ریٹ {n}', 'SR {n}'], econ: ['econ {n}', 'اکانومی {n}', 'econ {n}'],
  now: ['Abhi ki boli', 'ابھی کی بولی', 'Current bid'], opening: ['Shuru ki boli', 'شروع کی بولی', 'Opening bid'], noBid: ['Abhi koi boli nahi', 'ابھی کوئی بولی نہیں', 'No bids yet'], ahead: ['Aap sab se aage hain', 'آپ سب سے آگے ہیں', 'You are leading'], yourTurn: ['Aap ki baari! Jawab dein?', 'آپ کی باری! جواب دیں؟', 'Your turn! Any answer?'],
  aik: ['Aik…', 'ایک…', 'Once…'], do: ['Do…', 'دو…', 'Twice…'], teen: ['Teen…', 'تین…', 'Last call…'], SOLD: ['SOLD', 'سولڈ', 'SOLD'], UNSOLD: ['UNSOLD', 'ان سولڈ', 'UNSOLD'],
  franchises: ['Franchises', 'فرنچائزز', 'Franchises'], justSold: ['Abhi abhi bike', 'ابھی ابھی بکے', 'Just sold'], noneSold: ['Pehla sauda abhi hona hai.', 'پہلا سودا ابھی ہونا ہے۔', 'No sales yet.'], unsold: ['Unsold', 'ان سولڈ', 'Unsold'],
  need: ['Abhi chahiye: {x}', 'ابھی چاہیے: {x}', 'Still needed: {x}'], short: ['Kami: {x}', 'کمی: {x}', 'Missing: {x}'], balanced: ['Team ka balance theek hai', 'ٹیم کا بیلنس ٹھیک ہے', 'The team is balanced'], seeSquad: ['Meri squad dekhein ({n})', 'میری اسکواڈ دیکھیں ({n})', 'See my squad ({n})'],
  keeper: ['keeper', 'کیپر', 'keeper'], bat: ['batter', 'بیٹر', 'batter'], bowl: ['bowler', 'بولر', 'bowler'],
  pass: ['Rehne do', 'رہنے دو', 'Pass'], golden: ['Golden Bat', 'گولڈن بیٹ', 'Golden Bat'], goldenPick: ['Kahan tak uchhalein?', 'کہاں تک اچھالیں؟', 'How high?'], goldenUp: ['Golden Bat uth gaya!', 'گولڈن بیٹ اٹھ گیا!', 'Golden Bat raised!'], bid: ['Boli lagayein', 'بولی لگائیں', 'Bid'], purse: ['Purse: {x}', 'پرس: {x}', 'Purse: {x}'], squad: ['Squad {a}/{b}, overseas {c}/{d}', 'اسکواڈ {a}/{b}، اوورسیز {c}/{d}', 'Squad {a}/{b}, overseas {c}/{d}'],
  waitSet: ['Naya set aa raha hai', 'نیا سیٹ آ رہا ہے', 'New set coming up'], waitNext: ['Agla khiladi aa raha hai', 'اگلا کھلاڑی آ رہا ہے', 'Next player coming up'], isFull: ['Aap ki squad mukammal hai', 'آپ کی اسکواڈ مکمل ہے', 'Your squad is complete'], noOverseas: ['Overseas limit poori ({n})', 'اوورسیز کی حد پوری ({n})', 'Overseas limit reached ({n})'], noPurse: ['Purse mein itni jagah nahi', 'پرس میں اتنی جگہ نہیں', 'Not enough purse'], passed: ['Aap ne chhor diya', 'آپ نے چھوڑ دیا', 'You passed'],
  pause: ['Rokein', 'روکیں', 'Pause'], play: ['Jaari rakhein', 'جاری رکھیں', 'Continue'], paused: ['Waqfa! Chai ka time.', 'وقفہ! چائے کا ٹائم۔', 'Paused! Tea break.'], react: ['Dosto ko jawab dein', 'دوستوں کو جواب دیں', 'React'],
  mySquad: ['Aap ki squad', 'آپ کی اسکواڈ', 'Your squad'], empty: ['Abhi koi khiladi nahi.', 'ابھی کوئی کھلاڑی نہیں۔', 'No players yet.'], sets: ['Auction sets', 'آکشن سیٹس', 'Auction sets'], onNow: ['Abhi boli par', 'ابھی بولی پر', 'On sale now'], done: ['Mukammal', 'مکمل', 'Finished'], running: ['Jaari hai', 'جاری ہے', 'In progress'], nPlayers: ['{n} khiladi', '{n} کھلاڑی', '{n} players'],
  players: ['Khiladi aur sets', 'کھلاڑی اور سیٹس', 'Players and sets'], findPlayer: ['Khiladi ka naam', 'کھلاڑی کا نام', 'Player name'], noPlayer: ['Is naam ka koi khiladi nahi mila.', 'اس نام کا کوئی کھلاڑی نہیں ملا۔', 'No player with that name.'], held: ['Pehle se kisi team mein', 'پہلے سے کسی ٹیم میں', 'Already with a team'],
  setsNote: ['{s} sets, {n} khiladi. Har naam ke saamne base price hai.', '{s} سیٹس، {n} کھلاڑی۔ ہر نام کے سامنے بیس پرائس ہے۔', '{s} sets, {n} players, each with a base price.'], quickNote: ['Jaldi wali auction mein har baar in mein se {n} khiladi aate hain.', 'جلدی والی آکشن میں ہر بار ان میں سے {n} کھلاڑی آتے ہیں۔', 'A quick auction draws {n} of them each time.'],
  psl12Note: ['Teams jin khiladiyon ko retain karein gi woh nikal jayenge, is liye auction mein sets thore badal sakte hain.', 'ٹیمیں جن کھلاڑیوں کو ریٹین کریں گی وہ نکل جائیں گے، اس لیے آکشن میں سیٹس تھوڑے بدل سکتے ہیں۔', 'Players that teams retain drop out, so the sets can change a little in the auction.'],
  // results
  first: ['Mubarak! Aap ki team number one', 'مبارک! آپ کی ٹیم نمبر ون', 'Congratulations! Your team is number one'], good: ['Acchi team! Aap number {n}', 'اچھی ٹیم! آپ نمبر {n}', 'Good team! You are number {n}'], low: ['Aap number {n}. Agli baar sahi!', 'آپ نمبر {n}۔ اگلی بار سہی!', 'You are number {n}. Next time!'],
  shareText: ['{t} ke liye meri auction squad. Rating {r}, number {p}:', '{t} کے لیے میری آکشن اسکواڈ۔ ریٹنگ {r}، نمبر {p}:', 'My auction squad for {t}. Rating {r}, number {p}:'], shareCard: ['Squad card share karein', 'اسکواڈ کارڈ شیئر کریں', 'Share squad card'], shareList: ['List share karein', 'لسٹ شیئر کریں', 'Share as text'], again: ['Dobara khelein', 'دوبارہ کھیلیں', 'Play again'],
  season: ['Is team se season khelein', 'اس ٹیم سے سیزن کھیلیں', 'Play a season with this team'], best: ['Sab se acha sauda', 'سب سے اچھا سودا', 'Best deal'], top: ['Sab se mehnga khiladi', 'سب سے مہنگا کھلاڑی', 'Most expensive player'], before: ['{x} (PSL 11 mein {y})', '{x} (پی ایس ایل 11 میں {y})', '{x} ({y} in PSL 11)'],
  real: ['PSL 11 wali {t} se muqabla', 'پی ایس ایل 11 والی {t} سے مقابلہ', 'Against the PSL 11 {t}'], realWin: ['Aap ki team behtar: {a} banaam {b}', 'آپ کی ٹیم بہتر: {a} بنام {b}', 'Your team is better: {a} to {b}'], realLose: ['Asli team aage: {b} banaam {a}', 'اصلی ٹیم آگے: {b} بنام {a}', 'The real team is ahead: {b} to {a}'], realTie: ['Barabar! Dono {a}', 'برابر! دونوں {a}', 'Level! Both on {a}'],
  table: ['Final table', 'فائنل ٹیبل', 'Final table'], how: ['Score squad ki average rating hai. Har kami par 3 point katte hain. Rating 2023 se T20 performance aur PSL 11 ki price se bani hai.', 'اسکور اسکواڈ کی اوسط ریٹنگ ہے۔ ہر کمی پر 3 پوائنٹ کٹتے ہیں۔ ریٹنگ 2023 سے ٹی ٹوئنٹی کارکردگی اور پی ایس ایل 11 کی قیمت سے بنی ہے۔', 'The score is the squad’s average rating, minus 3 points for each gap. Ratings combine T20 performance since 2023 with the PSL 11 price.'],
  // the story of the auction
  story: ['Auction ki kahani', 'آکشن کی کہانی', 'The story of the auction'], picSquad: ['Squad', 'اسکواڈ', 'Squad'], picStory: ['Kahani', 'کہانی', 'Story'], sharePic: ['Tasveer share karein', 'تصویر شیئر کریں', 'Share this picture'], savePic: ['Phone mein save karein', 'فون میں محفوظ کریں', 'Save picture'],
  mostBats: ['Sab se zyada Golden Bat', 'سب سے زیادہ گولڈن بیٹ', 'Most Golden Bats'], times: ['{n} baar', '{n} بار', '{n} times'], once: ['1 baar', '1 بار', 'once'], batHits: ['{n} khiladi isi se jeete', '{n} کھلاڑی اسی سے جیتے', '{n} won with it'], noBats: ['Kisi ne Golden Bat nahi uthaya.', 'کسی نے گولڈن بیٹ نہیں اٹھایا۔', 'Nobody raised the Golden Bat.'],
  mostWars: ['Sab se zyada bidding wars', 'سب سے زیادہ بڈنگ وارز', 'Most bidding wars'], against: ['Kis se: {x}', 'کس سے: {x}', 'Against: {x}'], noWars: ['Koi bidding war nahi hui.', 'کوئی بڈنگ وار نہیں ہوئی۔', 'There were no bidding wars.'], warIs: ['Jab do teams lagataar {n} boliyon tak aik doosre ko jawab dein, woh bidding war hai.', 'جب دو ٹیمیں لگاتار {n} بولیوں تک ایک دوسرے کو جواب دیں، وہ بڈنگ وار ہے۔', 'A bidding war is two teams answering each other for {n} bids in a row.'],
  feud: ['Sab se bari takkar', 'سب سے بڑی ٹکر', 'Biggest rivalry'], versus: ['{a} banaam {b}', '{a} بنام {b}', '{a} v {b}'], longest: ['Sab se lambi jang', 'سب سے لمبی جنگ', 'Longest war'], longestInfo: ['{n} boliyan lagataar. {t} ne {x} mein jeeta.', '{n} بولیاں لگاتار۔ {t} نے {x} میں جیتا۔', '{n} bids in a row. {t} won at {x}.'], winner: ['Sab se achi team', 'سب سے اچھی ٹیم', 'Best team'],
  spent: ['Kharch', 'خرچ', 'Spent'], place: ['Number', 'نمبر', 'Place'], cheap: ['Sasta', 'سستا', 'Bargain'], dear: ['Mehnga', 'مہنگا', 'Pricey'], autoFill: ['Khud mila', 'خود ملا', 'Auto-filled'], shareSquad: ['Yeh squad share karein', 'یہ اسکواڈ شیئر کریں', 'Share this squad'],
  top5: ['5 sab se mehnge sauday', '5 سب سے مہنگے سودے', 'Top 5 most expensive buys'],
  // season
  champions: ['{t} champion!', '{t} چیمپئن!', '{t} are champions!'], youWon: ['Trophy aap ki! {t} champion!', 'ٹرافی آپ کی! {t} چیمپئن!', 'The trophy is yours! {t} are champions!'], finish: ['League mein aap number {n}', 'لیگ میں آپ نمبر {n}', 'You finished number {n} in the league'], madeUp: ['Farzi season: computer ne ratings aur qismat se khela.', 'فرضی سیزن: کمپیوٹر نے ریٹنگ اور قسمت سے کھیلا۔', 'A make-believe season, played by the computer from ratings and luck.'],
  yours: ['Aap ke match', 'آپ کے میچ', 'Your matches'], knock: ['Playoffs', 'پلے آف', 'Playoffs'], final: ['Final', 'فائنل', 'Final'], qualifier: ['Qualifier', 'کوالیفائر', 'Qualifier'], eliminator: ['Eliminator', 'ایلیمینیٹر', 'Eliminator'], eliminator2: ['Eliminator 2', 'ایلیمینیٹر 2', 'Eliminator 2'], league: ['League table', 'لیگ ٹیبل', 'League table'],
  won: ['Jeet', 'جیت', 'Won'], lostM: ['Haar', 'ہار', 'Lost'], wl: ['{w} jeet, {l} haar', '{w} جیت، {l} ہار', '{w} won, {l} lost'], pts: ['{n} points', '{n} پوائنٹس', '{n} points'], runs: ['{n} runs', '{n} رنز', '{n} runs'], wickets: ['{n} wickets', '{n} وکٹوں', '{n} wickets'], topRuns: ['Sab se zyada runs', 'سب سے زیادہ رنز', 'Most runs'], topWickets: ['Sab se zyada wickets', 'سب سے زیادہ وکٹیں', 'Most wickets'],
  // picture card
  cardOf: ['{n} ki squad', '{n} کی اسکواڈ', '{n}’s squad'], cRating: ['RATING', 'ریٹنگ', 'RATING'], cPlace: ['POSITION', 'پوزیشن', 'POSITION'], cSpent: ['KHARCH', 'خرچ', 'SPENT'], cFoot: ['* overseas. Fan-made game, unofficial', '* اوورسیز۔ فینز کا گیم، ان آفیشل', '* overseas. Fan-made game, unofficial'],
  tagB: ['BAT', 'بیٹر', 'BAT'], tagW: ['WK', 'کیپر', 'WK'], tagA: ['AR', 'آل راؤنڈ', 'AR'], tagF: ['FAST', 'فاسٹ', 'FAST'], tagS: ['SPIN', 'اسپن', 'SPIN'],
};
export const t = (key, vars = {}) => TEXT[key][col].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const money = (l) => (l >= 100 ? t('crore', { n: +(l / 100).toFixed(2) }) : t('lakh', { n: l }));

/** What a squad member cost. Extra PSL 12 signings are paid outside the purse. */
export const paid = (s) => (s.extra ? t('outside') : money(s.price));
export const dearest = (a, b) => (b.extra ? 1e6 : b.price) - (a.extra ? 1e6 : a.price);

const TEAMS = { PZ: ['پشاور زلمی', 'زلمی'], LQ: ['لاہور قلندرز', 'قلندرز'], KK: ['کراچی کنگز', 'کنگز'], IU: ['اسلام آباد یونائیٹڈ', 'یونائیٹڈ'], QG: ['کوئٹہ گلیڈی ایٹرز', 'گلیڈی ایٹرز'], MS: ['ملتان سلطانز', 'سلطانز'], HK: ['حیدرآباد کنگز مین', 'کنگز مین'], RP: ['راولپنڈیز', 'پنڈیز'] };
export const teamName = (c) => (lang === 'ur' ? TEAMS[c][0] : FRANCHISES[c].name);
export const teamShort = (c) => (lang === 'ur' ? TEAMS[c][1] : FRANCHISES[c].short);
export const playerName = (p) => (lang === 'ur' ? NAMES_UR[p.name] ?? p.name : p.name);
const UR_WORDS = {
  Batter: 'بیٹر', 'Wicket-keeper': 'وکٹ کیپر', 'All-rounder': 'آل راؤنڈر', 'Fast bowler': 'فاسٹ بولر', Spinner: 'اسپنر',
  Batters: 'بیٹرز', 'Wicket-keepers': 'وکٹ کیپرز', 'All-rounders': 'آل راؤنڈرز', 'Fast bowlers': 'فاسٹ بولرز', Spinners: 'اسپنرز', Marquee: 'مارکی', 'Accelerated round': 'ایکسلریٹڈ راؤنڈ',
  Platinum: 'پلاٹینم', Diamond: 'ڈائمنڈ', Gold: 'گولڈ', Silver: 'سلور',
  Pakistan: 'پاکستان', England: 'انگلینڈ', Zimbabwe: 'زمبابوے', USA: 'امریکا', Australia: 'آسٹریلیا', Bangladesh: 'بنگلہ دیش', 'New Zealand': 'نیوزی لینڈ', 'West Indies': 'ویسٹ انڈیز', 'South Africa': 'جنوبی افریقہ', 'Sri Lanka': 'سری لنکا', UAE: 'یو اے ای', Nepal: 'نیپال', Oman: 'عمان',
};
/** Role, country, category or set name, with an optional number at the end. */
export const word = (w) => (lang === 'ur' ? w.replace(/^(.*?)( \d+)?$/, (_, a, n) => (UR_WORDS[a] ?? a) + (n ?? '')) : w);
export const role = (p) => word(ROLE[p.role]);
export const country = (p) => word(COUNTRY[p.country]);
