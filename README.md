# Aik Do Teen

Roman Urdu mock cricket auction. Unofficial fan game, points only. Real franchise names and colours, with badges drawn for this game.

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
- `public/lines.js`: everything the auctioneer says
- `public/engine.js`: auction rules and computer bidders
- `public/app.js`: screens, sound and the squad card
- `server.js`: friend rooms
