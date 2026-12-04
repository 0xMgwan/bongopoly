# BONGOPOLY — Dar es Salaam

Mchezo wa kununua, kuuza na kukodisha mali kwenye maeneo halisi ya jiji la Dar es Salaam (Special Edition 2024), kwenye simu.

- **Na Kompyuta**: you against 1–9 bot players.
- **Na Marafiki**: pass-and-play on one phone, up to 10 players.
- **Mtandaoni**: online rooms, one phone each, up to 8 players.
  - Open a room and share its 4-letter code on WhatsApp.
  - The host can add bots.
  - When a player's turn timer runs out, the server makes a safe move for them.
  - If someone leaves, a bot takes their seat.

## Run locally

```bash
npm install
npm run dev        # local Postgres (PGlite, ./data) + API on :8791 + app on :5190
```

## Other scripts

```bash
npm run typecheck  # app + server
npm run sim        # 200 headless bot games (rules engine)
npx tsx scripts/net-sim.ts   # 300 online-layer games with invalid actions thrown at the server logic
```

## Deploy (Vercel + Neon)

1. Import the repo in Vercel. The framework (Vite) and the `/api` function are set up in `vercel.json`.
2. Add `DATABASE_URL`: a Neon **pooled** connection string. The tables (`bp_rooms`, `bp_seats`) are created on the first request.
3. Deploy. Room links look like `https://<domain>/?chumba=ABCD`.

## How online play works

- The server keeps each game. It runs the same engine as the app (`src/game`) and checks every action against whose decision it is (`src/game/net.ts`, `server/rooms.ts`).
- Clients poll about once a second, so there are no websockets.
- Each update carries the dice, hop path and events, so every screen replays the move with its sounds and haptics.
