// The auctioneer in English. Same keys and placeholders as lines.js.
export const LINES = {
  set: ['Ladies and gentlemen, next up: {s}!', 'Time for {s}. Mind your purse!', 'New set, new battle: {s}.', 'Paddles ready. Here comes {s}!', 'Quiet at the tables… {s} is about to start.'],
  setMarquee: ['Here we go! The biggest names come first.', 'Marquee set! Time to open the vaults.', 'Starting with a bang: the marquee set!'],
  setLast: ['Accelerated round! One last chance for the unsold.', 'Quickly now! Everyone starts at 60 lakh in this round.'],
  openB: ['{p}! The bat has talked, now let the money talk. Base {base}.', 'Who wants guaranteed runs? {p}, starting at {base}.', 'Need fours and sixes? Here is {p}!'],
  openW: ['Gloves on! {p}, safe hands behind the stumps. Base {base}.', 'Every team needs a keeper. {p}, from {base}.'],
  openA: ['Bat and ball! {p}, base {base}.', 'Two for the price of one: {p}! Starting at {base}.', 'All-rounders never come cheap. {p}, {base}!'],
  openF: ['Need pace? {p}! Base {base}.', 'Stumps will fly, and so will your purse! {p}, from {base}.', 'Death overs sorted: {p}. Who opens the bidding?'],
  openS: ['The ball will turn, and so will heads! {p}, base {base}.', 'Spin magic: {p}. Starting at {base}.', 'Want to win the middle overs? Here is {p}.'],
  openStar: ['On your feet! It is {p}!', 'The name everyone was waiting for: {p}!', 'Hold on to your hearts: {p}! Base price {base}.', 'Calculators out. {p} takes the stage!'],
  openLocal: ['Home-grown talent: {p}! Base only {base}.', 'Tomorrow’s star at today’s price? {p}, {base}.', 'The scouts are watching this one: {p}, from {base}.'],
  second: ['One more chance for {p}. Starting at just {base}!', 'Back again: {p}. Somebody take a chance!', 'Missed out last time? {p} is back!', 'It is a sale! {p}, only {base}.'],
  quiet: ['Anyone? {p} for {base}…', 'So quiet? Is everyone on a tea break?', 'Raising a paddle is free, you know!', 'Do not look away, make a bid!', 'Thinking time is nearly over…', 'Do not say later that nobody told you!'],
  first: ['We are off! {t}, {x}.', 'The first bid comes from {t}: {x}.', '{t} knock on the door. {x}!', 'Game on! {x}, {t}.'],
  bid: ['{t} go to {x}!', '{t} are not backing down. {x}!', 'And here come {t}: {x}!', '{x}! Up goes the {t} paddle!', '{t} answer with {x}. This is fun!', '{x} from {t}. Anyone else?', 'Yes, {t}! I have {x}.', 'A signal from the {t} table: {x}!', '{x}! Who is next?', 'Up it goes: {t}, {x}.', '{t} are still in the race. {x}!', 'Well played, {t}! {x} now.', '{t} reply at once: {x}!', 'A nod is a bid! {t}, {x}.'],
  jump: ['Golden Bat! {t} go straight to {x}!', 'Oh my! {t} raise the Golden Bat: {x}!', '{t} are not joking around. Straight to {x}!', 'The Golden Bat is up! {x} from {t}!', 'Change of gear! {t}, {x}!'],
  duel: ['{t} against {o}! Nobody wants to lose. {x}!', 'Eye to eye: {t} and {o}. {x}!', '{o}, any answer? {t} said {x}.', 'This is about pride now! {t}, {x}.', 'A {t} and {o} derby in the auction hall! {x}.', 'It is table tennis! Now {t}: {x}.', '{o} are thinking. {t} lead at {x}.'],
  hot: ['{x}! It is getting hot in here!', 'This is a war now! {t}, {x}!', '{t} say {x}. The accountant looks worried!', 'Turn up the AC! {x}, {t}!', 'Order some popcorn. {t}, {x}!', 'Hearts are racing! {t}, {x}.', 'They will not stop! {x}, {t}!'],
  over: ['Far above last year’s price! {t}, {x}.', '{x}! You could paint the whole stadium for that!', 'The purse is crying, the fans are smiling. {t}, {x}!', '{t}, is everything all right? {x}!', '{t} are bidding with the heart, not the calculator. {x}!'],
  mine: ['Your paddle is up! {x}.', 'Well done! You lead at {x}.', '{x}, and you are in front!', 'Nice one, captain! {x} is yours.', 'You went to {x}. Let us see who follows.'],
  aik: ['Going once… {t}, {x}…', '{x}, going once… anyone else?', 'First call! {t} have it at {x}…'],
  do: ['Going twice… last chance!', 'Second call… {p} is about to go!', 'Going twice! The hammer is up…'],
  teen: ['And…!', 'Third and final call…!'],
  sold: ['SOLD! {p} joins {t}!', 'Bang! {p} goes to {t} for {x}.', 'Bidding closed! Congratulations {t}, you have {p}.', 'Applause at the {t} table! Welcome {p}.', 'Get the shirt ready! {p}, {t}.', 'Done deal: {p}, {t}, {x}.'],
  soldMine: ['Congratulations! {p} is in your team!', 'Brilliant! {p} is yours for {x}.', 'What a buy! {p} is yours.', 'Party in the dressing room! Welcome {p}.'],
  cheap: ['That would not even pay for a wedding dinner! {p}, only {x}. Lucky {t}!', 'Daylight robbery! {t} get {p} for only {x}.', 'Cheap and good! {p}, {t}, {x}.', 'Were the other teams asleep? {p} for only {x}!', 'A Sunday market deal! {p} to {t}, {x}.'],
  dear: ['{x}! {t} open the vault for {p}!', 'Light purse, full heart: {t} spend {x} on {p}.', 'So much money! {x} for {p}. Time to deliver!', '{t} had made up their mind: they wanted {p}. {x}!'],
  unsold: ['No bids for {p}. Unsold.', 'Silence… {p} is unsold for now.', 'Maybe in the accelerated round. {p} is unsold.', 'What a surprise! No paddle for {p}.'],
};
export const TALK = ['This is not over!', 'Wait, where is the calculator?', 'That much? Did not see that coming!', 'We will be back…', 'Let us ask the coach.', 'That was our plan!', 'Let us see how far you go.', 'Check the purse, quick!', 'The heart wants more…', 'The owner is calling.', 'Let it go? No, wait!', 'But he was one of ours!'];
export const REACT = ['Are you crazy?', 'Go have some tea!', 'Well played!', 'Let it go, mate', 'This one is ours!', 'Go higher if you dare!', 'Daylight robbery!', 'No crying now!'];
export const MATCH = {
  close: ['Nobody could breathe! {w} win by just {n}.', 'Last-over drama! {w} beat {l} by {n}.', 'So close for {l}. {w} win by {n}.'],
  big: ['One-way traffic! {w} crush {l} by {n}.', 'A bad day for {l}. {w} win by {n}, {p} made {r}.', '{w} are a storm! They win by {n}.'],
  bat: ['{r} runs from {p}, and {w} win by {n}.', '{p} let the bat talk: {r} runs! {w} win by {n}.', '{r} runs by {p}. {l} had no answer.'],
  bowl: ['{k} wickets for {q}! {w} win by {n}.', '{q} blew {l} away: {k} wickets.', '{k} wickets for {q}, and the match goes to {w}.'],
};
