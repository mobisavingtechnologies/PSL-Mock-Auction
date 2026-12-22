# Aik Do Teen

Mock cricket auction in Roman Urdu (default), Urdu and English. Unofficial fan game, points only. Real franchise names and colours, with badges drawn for this game.

- `npm start` opens it on http://127.0.0.1:4321 (no install needed, Node 20+)
- `npm test` runs all tests
- `PORT` and `HOST` change the address. A host on the internet normally needs `HOST=0.0.0.0`.

Friend rooms are kept in memory, so host it as one always-on Node process (not serverless). A restart ends running rooms.
`public/` alone works on any static host, with solo play only.

## Put it online (Render)

1. Push this folder to a GitHub repository (private is fine).
2. On https://render.com choose New, then Blueprint, and pick the repository. `render.yaml` holds all settings.
3. Render runs the tests, then starts the game at an `onrender.com` address.

Later pushes update the site and end any running rooms, so avoid updating during a match.
The free plan sleeps after 15 quiet minutes and takes about a minute to wake. Change `plan` in `render.yaml` to stay awake.

## Files

- `public/players.js`: players and prices
- `public/franchises.js`: franchise names, colours and badges. Official artwork needs the franchise's permission; see the note in the file
- `public/psl12.js`: PSL 12 signings and retentions (see below)
- `public/stats.js`: T20 totals used for ratings. Contains information from [Cricsheet](https://cricsheet.org), available under the [ODC-BY](https://opendatacommons.org/licenses/by/1-0/) licence. Keep the credit on the home screen
- `public/i18n.js`: all screen text, one column per language; `names-ur.js` has player names in Urdu
- `public/lines.js`, `lines-ur.js`, `lines-en.js`: everything the auctioneer says, the reactions and the season reports
- `public/season.js`, `public/daily.js`: make-believe season and the daily challenge
- `public/card.js`: the squad picture
- `public/og.png`: the picture shown when a link is shared. `icon-*.png`, `apple-touch-icon.png` and `manifest.webmanifest` are for installing on a phone
- `public/sw.js`: keeps a copy on the phone so solo play works offline. New JavaScript files must be added to the list at the top of `server.js`
- `public/nastaliq-v23.woff2`: Noto Nastaliq Urdu, the Urdu font, unchanged from Google Fonts. Its licence is in `nastaliq-OFL.txt` and must stay with it. It downloads only for people who pick Urdu
- `public/barlow-*.woff2`: Barlow, the English and Roman Urdu font, unchanged from Google Fonts, with its licence in `barlow-OFL.txt`. Browsers keep fonts for a year, so give a changed font a new file name
- `public/voice.js`: list of your own auctioneer recordings
- `public/engine.js`: auction rules and computer bidders
- `public/app.js`: screens and sound
- `server.js`: friend rooms

## When the PSL 12 retentions are announced

0. New direct signings go in `EXTRA` (paid outside the purse) with the player added to `players.js`, marked `12`.
1. In `public/psl12.js`, list every kept player under `RETAINED`, spelled as in `players.js`. Put a fee in `FEES` where it differs from the PSL 11 price (in lakh).
2. Put each captain under `CAPTAINS`. He is locked to his team and marked in the squad and on the shared picture.
3. Update `UPDATED`, set `FINAL` to `true` and run `npm test`. The choosing screen then disappears.

Simplified for now: squad of 18, 6 overseas, and no rule about releasing a top-price player. The PCB has not published every PSL 12 rule.

## Add a recorded voice

1. Record short clips on a phone in a quiet room: "Aik baar", "Do baar", "Teen baar", "Sold!", "Unsold", a set opening and a "Mubarak" for a win.
2. Save them as mp3, m4a or ogg in `public/voice/` with names made of letters, digits and dashes.
3. List them in `public/voice.js`. Record them yourself, or ask the speaker for permission.
