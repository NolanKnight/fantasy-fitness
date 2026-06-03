# Fantasy Fitness

Team-based fitness competitions with customizable exercise scoring. Built with React, Vite, Convex, WorkOS, and Tailwind CSS.

## Features

- **Groups** — Create a league and invite members with a shareable code
- **Teams** — Split members into teams for each competition
- **Custom scoring** — Configure points per exercise (e.g. 1 pt/min cardio, 2 pts/push-up)
- **Competitions** — Run seasons from 1 week to 1 year; scores reset when a competition ends
- **Live leaderboard** — Real-time team and individual standings via Convex

## Stack

| Layer    | Tech                          |
| -------- | ----------------------------- |
| Frontend | React 19, Vite, Tailwind CSS  |
| Backend  | Convex (queries, mutations, crons) |
| Auth     | WorkOS AuthKit                |
| Hosting  | Vercel (frontend)             |

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Convex

```bash
npx convex dev
```

This creates a dev deployment, generates `convex/_generated`, and writes `VITE_CONVEX_URL` to `.env.local`.

Set the same WorkOS client ID on your Convex deployment (required for backend auth):

```bash
npx convex env set WORKOS_CLIENT_ID client_...
```

Restart `npx convex dev` after setting it so `convex/auth.config.ts` is applied.

### 3. Set up WorkOS AuthKit

1. Create an account at [workos.com](https://workos.com) and create an AuthKit application.
2. On **Redirects**, add `http://localhost:5173` (must match `VITE_WORKOS_REDIRECT_URI` exactly).
3. On **Authentication**, add `http://localhost:5173` to **Allowed origins** (required — without this, the browser blocks the token exchange with a CORS error on `/user_management/authenticate`).
4. Add to `.env.local`:

```env
VITE_WORKOS_CLIENT_ID=client_...
VITE_WORKOS_REDIRECT_URI=http://localhost:5173
```

### 4. Run the app

In one terminal:

```bash
npx convex dev
```

In another:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Deploy

### Frontend (Vercel)

1. Import the repo in [Vercel](https://vercel.com).
2. Set environment variables:
   - `VITE_CONVEX_URL` — your production Convex URL
   - `VITE_WORKOS_CLIENT_ID`
   - `VITE_WORKOS_REDIRECT_URI` — your Vercel domain (e.g. `https://fantasy-fitness.vercel.app`)
3. Deploy. `vercel.json` handles SPA routing.

### Backend (Convex)

```bash
npx convex deploy
```

Use the production deployment URL in Vercel.

## Project structure

```
convex/           # Backend schema, queries, mutations, crons
src/
  components/     # UI and auth wrapper
  pages/          # Home, group, competition views
  providers/      # Convex + WorkOS integration
```

## Competition flow

1. **Create a group** — Owner gets an invite code; default exercises are seeded.
2. **Customize exercises** — Admins set point values and units.
3. **Create a competition** — Pick a duration (7–365 days).
4. **Add teams & assign members** — At least 2 teams required.
5. **Start** — Members log workouts; leaderboard updates in real time.
6. **End** — Competition is marked complete; start a new one for a fresh scoreboard.

Expired active competitions are auto-completed hourly via a Convex cron job.
