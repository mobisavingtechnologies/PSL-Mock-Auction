// Everything the auctioneer says. Add your own lines freely.
// {p} player, {t} leading team, {o} the team it is fighting, {x} price, {base} base price, {s} set name.
// Avoid words that need the player's gender or a changing verb ending.
export const LINES = {
  set: ['Hazraat, ab pesh hai: {s}!', '{s} ki baari. Purse sambhaal ke!', 'Naya set, nayi jang: {s}.', 'Paddle tayyar rakhein. Aa raha hai {s}!', 'Table par khamoshi… {s} shuru hone wala hai.'],
  setMarquee: ['Bismillah karte hain! Sab se bare naam sab se pehle.', 'Marquee set! Aaj tijoriyan khulengi.', 'Shuruaat hi dhamake se: marquee set!'],
  setLast: ['Accelerated round! Jo reh gaye, un ka aakhri mauqa.', 'Ab jaldi jaldi! Accelerated round mein sab ka base 60 lakh.'],
  openB: ['{p}! Balla bolta hai, ab paisa bolega. Base {base}.', 'Runs ki guarantee kaun kharidega? {p}, {base} se shuru.', 'Chauke chhakke chahiye? Pesh hai {p}!'],
  openW: ['Dastaane tayyar! {p}, wicket ke peechay ka bharosa. Base {base}.', 'Har team ko keeper chahiye. {p} ki boli {base} se.'],
  openA: ['Balla bhi, gend bhi! {p}, base {base}.', 'Aik ticket mein do mazay: {p}! Boli {base} se.', 'All-rounder ka shauq mehnga hota hai. {p}, {base}!'],
  openF: ['Raftaar chahiye? {p}! Base {base}.', 'Stumps urein ge, purse bhi! {p}, {base} se shuru.', 'Death overs ka hal: {p}. Kaun kholega boli?'],
  openS: ['Gend ghoomegi, sar bhi! {p}, base {base}.', 'Spin ka jaadu: {p}. Boli {base} se.', 'Middle overs jeetne hain? Pesh hai {p}.'],
  openStar: ['Khare ho jaiye! {p} ka naam aa gaya!', 'Yeh hai woh naam jis ka sab ko intezar tha: {p}!', 'Dil thaam ke baithein: {p}! Base price {base}.', 'Calculators nikaal lein. {p} stage par!'],
  openLocal: ['Apna desi talent: {p}! Base sirf {base}.', 'Kal ka star aaj ki qeemat mein? {p}, {base}.', 'Scouts ki nazar yahan hai: {p}. {base} se shuru.'],
  second: ['{p} ko aik aur mauqa. Sirf {base} se shuru!', 'Dobara maidan mein: {p}. Ab to le lo koi!', 'Pichli baar chook gaye? {p} phir haazir!', 'Sale lagi hai! {p}, sirf {base}.'],
  quiet: ['Koi hai? {base} mein {p}…', 'Itni khamoshi? Chai pee rahe hain sab?', 'Paddle utha lein, kiraya nahi lagta!', 'Aankhein mat churayein, boli lagayein!', 'Sochne ka time khatam ho raha hai…', 'Baad mein mat kehna ke bataya nahi tha!'],
  first: ['Khaata khul gaya! {t}, {x}.', 'Aur pehli boli {t} ki taraf se: {x}.', '{t} ne darwaza khatkhataya. {x}!', 'Shuru ho gaya khel! {x}, {t}.'],
  bid: ['{t} ne {x} laga diye!', '{t} peechay hatne wale nahi. {x}!', 'Aur yeh aayi {t} ki boli: {x}!', '{x}! {t} ka paddle upar!', '{t} ka jawab: {x}. Mazaa aa raha hai!', '{x} {t} ki taraf se. Aur koi?', 'Haan ji, {t}! {x} mil gaye.', '{t} table se ishara: {x}!', '{x}! Agla kaun?', 'Boli barh rahi hai: {t}, {x}.', '{t} abhi bhi race mein. {x}!', 'Wah {t}! {x} ho gaye.', '{t} ne foran jawab diya: {x}!', 'Sar hila, boli lagi! {t}, {x}.'],
  jump: ['Seedha {x}! {t} ne sab ko chup kara diya!', 'Oho! {t} ne chhalaang laga di: {x}!', '{t} mazaaq ke mood mein nahi. Seedha {x}!', 'Yeh hui na baat! {x}, {t} ka dhamaka!', 'Gear badal gaya! {t}, {x}!'],
  duel: ['{t} banaam {o}! Koi haarne ko tayyar nahi. {x}!', 'Aankhon mein aankhein: {t} aur {o}. {x}!', '{o}, jawab hai? {t} ne {x} keh diye.', 'Yeh ab izzat ka sawal hai! {t}, {x}.', '{t} aur {o} ka derby auction hall mein! {x}.', 'Ping pong chal raha hai! Ab {t}: {x}.', '{o} soch mein par gaye. {t} {x} par.'],
  hot: ['{x}! Mahaul garam hai!', 'Bhai, yeh to jang ban gayi! {t}, {x}!', '{t} ne {x} keh diya. Accountant pareshan!', 'AC tez karo koi! {x}, {t}!', 'Popcorn mangwa lein. {t}, {x}!', 'Dil ki dharkan tez! {t}, {x}.', 'Yeh ruk nahi rahe! {x}, {t}!'],
  over: ['Pichlay saal ki qeemat se kahin upar! {t}, {x}.', '{x}! Itne mein to poora stadium rang ho jaye!', 'Purse ro raha hai, fans hans rahe hain. {t}, {x}!', '{t}, sab theek hai na? {x}!', 'Dil se khel rahe hain {t}, calculator se nahi. {x}!'],
  mine: ['Aap ka paddle upar! {x}.', 'Shabash! Boli aap ke paas: {x}.', '{x}, aur aage hain aap!', 'Wah captain! {x} aap ke naam.', 'Aap ne {x} laga diye. Ab dekhte hain kaun aata hai.'],
  aik: ['Aik baar… {t}, {x}…', '{x} aik baar… koi aur?', 'Pehli pukaar! {t} ke paas {x}…'],
  do: ['Do baar… aakhri mauqa!', 'Doosri pukaar… {p} ja rahe hain!', 'Do baar! Hathora uth gaya…'],
  teen: ['Aur teen…!', 'Teen baar…!'],
  sold: ['SOLD! {p} ab {t} ke!', 'Thak! {p}, {x} mein {t} ke naam.', 'Boli khatam! {t} ko {p} mubarak.', '{t} table par taliyan! {p} aa gaye.', 'Jersey tayyar karo! {p}, {t}.', 'Sauda pakka: {p}, {t}, {x}.'],
  soldMine: ['Mubarak! {p} aap ki team mein!', 'Zabardast! {p} ab aap ke hain, {x} mein.', 'Kya kharidari hai! {p} aap ke naam.', 'Dressing room mein jashan! Khush aamdeed {p}.'],
  cheap: ['Itne mein to shaadi ka khana nahi aata! {p}, sirf {x}. {t} ki chaandi!', 'Loot liya! {t} ko {p} sirf {x} mein mil gaye.', 'Sasta bhi, acha bhi! {p}, {t}, {x}.', 'Baaqi teams so rahi thin kya? {p} sirf {x}!', 'Itwar bazaar wali deal! {t} ko {p}, {x}.'],
  dear: ['{x}! {t} ne tijori khol di {p} ke liye!', 'Purse halka, dil bhaari: {t} ne {p} par {x} kharch kar diye.', 'Itna paisa! {p} ke liye {x}. Ab khel ke dikhana hoga!', '{t} ne thaan li thi: {p} chahiye to chahiye. {x}!'],
  unsold: ['{p} ke liye koi boli nahi. Unsold.', 'Khamoshi… {p} filhaal unsold.', 'Aaj nahi to accelerated round mein. {p} unsold.', 'Hairat hai! {p} par kisi ka paddle nahi utha.'],
};
/** Short remarks from the team that was just outbid. */
export const TALK = ['Abhi khel baaqi hai!', 'Aik minute, calculator kahan hai?', 'Itna? Socha nahi tha!', 'Hum aate hain wapas…', 'Coach se pooch lein zara.', 'Yeh hamara plan tha!', 'Chalo dekhte hain kitna dum hai.', 'Purse check karo jaldi!', 'Dil maange more…', 'Owner sahib ka phone aa raha hai.', 'Rehne dein? Nahi, ruko!', 'Yeh to apna larka tha!'];
/** Quick reactions for friends. Every language needs the same eight, in the same order. */
export const REACT = ['Pagal ho gaye ho?', 'Chai pee lo bhai!', 'Wah ji wah!', 'Rehne do yaar', 'Yeh hamara hai!', 'Himmat hai to barho!', 'Loot liya!', 'Ab rona mat!'];
/** Season results. {w} winner, {l} loser, {n} margin, {p} batter, {r} runs, {q} bowler, {k} wickets. */
export const MATCH = {
  close: ['Saansein ruk gayi thin! {w} sirf {n} se jeet gaye.', 'Aakhri over ka drama! {w} ne {l} ko {n} se hara diya.', '{l} qareeb aa ke reh gaye. {w}, {n} se.'],
  big: ['Aik tarfa muqabla! {w} ne {l} ko {n} se rond diya.', '{l} ka bura din. {w} ki {n} se jeet, {p} ke {r}.', '{w} ka toofan! {n} se jeet.'],
  bat: ['{p} ke {r} runs, aur {w} {n} se kamyab.', '{p} ka balla bola: {r} runs! {w} ki jeet, {n} se.', '{r} runs {p} ke. {l} ke paas jawab nahi tha.'],
  bowl: ['{q} ki {k} wickets! {w} {n} se jeet gaye.', '{q} ne {l} ki batting urha di: {k} wickets.', '{k} wickets {q} ke naam, match {w} ke naam.'],
};
