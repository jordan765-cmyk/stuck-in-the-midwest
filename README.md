# Stuck In the Midwest

A 3D multiplayer browser game. Farmers vs Big Business, one shared world, more than 100 all-time leaderboards.

## Run it on your computer

    npm install
    npm start          # then open http://localhost:3000

Characters are saved in `data/`. Anyone on your Wi-Fi can join at `http://<your computer's address>:3000`.

## Put it online for friends

1. Put this folder in a GitHub repository.
2. Create a free Postgres database (Supabase, Neon). Copy its **session pooler** connection string.
3. On render.com: New > Blueprint > choose the repository. Paste the connection string when it asks for `DATABASE_URL`.
4. Send friends the address Render gives you.

The free Render plan sleeps after 15 quiet minutes; the next visitor waits about a minute. A paid plan stays awake.
Run exactly one copy of the server: the world lives in its memory, and characters save every 20 seconds and on shutdown.

One world runs at a time: "Original Server Pre Game 2026 Edition", up to 100 players at once. Change the name or the limit in `SERVER` at the top of `public/shared/data.js`, or set `MAX_PLAYERS`.
Players sign up with an email, a username and a password. Emails are only used to sign in and are never sent to other players. They are not verified, and there is no automatic password reset yet.

## Where things are

| To change | Edit |
| --- | --- |
| Characters, fighting styles, monsters, gear, balance | `public/shared/data.js` |
| How characters look | `public/js/models.js` (`LOOKS`) |
| Quests and stories | `public/shared/quests.js` |
| Leaderboards | `public/shared/boards.js` (one line each) |
| The map | `public/shared/world.js` |
| Game rules | `public/shared/sim.js` |
| Accounts, saving | `server/` |

The server decides everything that counts; browsers only send requests. Solo practice runs the same rules in the browser and never touches the online leaderboards.

    npm test           # rules, quests, accounts, anti-cheat
    TEST_DATABASE_URL=postgres://... npm test    # the same against Postgres

Player reports land in the `svh_reports` table (or `data/reports.jsonl`).
