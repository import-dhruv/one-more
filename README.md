<div align="center">

# ONE MORE

A minimalist browser game with one button, five timed levels, and one goal:
beat the clock.

</div>

**Live:** https://one-more-psi.vercel.app

Originally generated with [Google AI Studio](https://ai.studio/apps/23c7440c-7986-4a1f-821f-6ecbde55b51b).
This repo contains the runnable local/dev setup and a Vercel-ready serverless deployment.

## Gameplay

- Five timed levels: **100 → 1,000 → 2,500 → 5,000 → 10,000** clicks.
- Each level has its own countdown. Hit the target before time runs out.
- Clear all five levels to win; run out of time and the run ends.
- Win or lose, share your result on X.

## What's in the box

- **React 19 + Vite 8 + Tailwind 4** front end (`src/`)
- **Five timed levels** (100 → 1,000 → 2,500 → 5,000 → 10,000 clicks) with win/lose screens and X sharing
- **Express** API (`src/server/app.ts`) for player sessions, verified click batches,
  nickname/reset, and a global leaderboard
- **Drizzle ORM + PostgreSQL** persistence (`src/db/`)
- **Vercel Analytics** (`@vercel/analytics`) for page views and custom events
- Optional **Firebase Google sign-in** (anonymous play works without it)
- Offline-first local snapshots in `localStorage` + IndexedDB, synced when back online

## Run locally

Prerequisites: Node.js 22+, npm, and a PostgreSQL server.

```bash
npm install
cp .env.example .env       # then edit the values (see below)
npm run db:push            # create the users/players/click_batches tables
npm run dev                # http://localhost:3000
```

For a local Postgres instance you can use the `SQL_*` variables:

```env
SQL_HOST=127.0.0.1
SQL_USER=one_more
SQL_PASSWORD=change-me
SQL_DB_NAME=one_more
SQL_ADMIN_USER=postgres
SQL_ADMIN_PASSWORD=change-me
SESSION_SECRET=generate-with-openssl-rand-hex-32
APP_URL=http://localhost:3000
```

Or point `DATABASE_URL` at any hosted Postgres (Neon, Supabase, etc.). When
`DATABASE_URL` is present it takes precedence over the `SQL_*` variables and TLS
is enabled automatically for remote hosts.

`npm run db:push` applies the Drizzle schema directly. `npm run db:generate`
regenerates the SQL migration files in `drizzle/` from `src/db/schema.ts`.

### Production build, locally

```bash
npm run build
NODE_ENV=production npm start   # serves dist/ and the API from one Express process
```

Useful checks:

```bash
npm run lint                    # TypeScript type-check
curl localhost:3000/api/health  # -> {"ok":true}
```

## Deploy to Vercel

The same Express app is exported as a catch-all serverless function in
`api/[...path].ts`; Vercel serves `dist/` as static assets and rewrites SPA
routes to `index.html` (see `vercel.json`).

1. Create a Vercel project and link it:

   ```bash
   vercel project create one-more
   vercel link --project one-more --yes
   ```

2. Provision a Postgres database (e.g. Neon from the Vercel Marketplace) and
   set these environment variables for **production** (and preview if needed):

   ```bash
   vercel env add DATABASE_URL production --value 'postgresql://...?sslmode=require'
   vercel env add SESSION_SECRET production --value 'a-long-random-string'
   vercel env add APP_URL production --value 'https://one-more-psi.vercel.app'
   ```

3. Apply the schema to the production database once:

   ```bash
   vercel env pull .env.production.local --environment=production
   set -a; source .env.production.local; set +a
   psql "${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" -f drizzle/0000_slimy_nicolaos.sql
   ```

4. Deploy:

   ```bash
   vercel --prod
   ```

Firebase is optional and disabled by default. To enable Google sign-in, set the
`VITE_FIREBASE_*` variables (client config) and `FIREBASE_PROJECT_ID` (server
token verification) in your environment. No project keys are committed to this
repository; anonymous play and the leaderboard work without Firebase.

## Notes / fixes applied for portability

- Root `esbuild` is pinned to `^0.28.0` to match Vite 8's peer requirement;
  `drizzle-kit` keeps its own nested 0.25 copy.
- Session cookies use `SameSite=None; Secure; Partitioned` on HTTPS and
  `SameSite=Lax` on plain HTTP, so local development over `http://localhost`
  keeps working.
- Database configuration accepts either component `SQL_*` variables or a
  single `DATABASE_URL`, making the same code usable locally and on Vercel.
- The Postgres session timezone is pinned to UTC so server-side click-rate
  validation matches the Node clock.
- `server.ts` only boots the HTTP listener; the API itself lives in a reusable
  `createApp()` factory shared with the Vercel function.
