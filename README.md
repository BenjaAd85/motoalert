# MotoWatch 🏍️

Real-time police check & radar trap reporting for motorbike riders. Tag hazards on a live map, get proximity alerts when approaching a reported check, and confirm/dismiss reports from other riders.

## Features

- **Live map** — OpenStreetMap tiles via MapLibre GL JS (free, no API key)
- **Tap-to-report** — tap the map, pick a hazard type, optional note
- **5 hazard types** — Police Check, Radar Trap, Speed Camera, Accident, Road Block
- **Real-time sync** — Supabase Realtime pushes new reports to all nearby riders instantly
- **Proximity alerts** — fullscreen + haptic alert when a hazard is < 1.5 km ahead of you
- **Confirm/dismiss** — upvotes extend TTL; 3+ dismisses auto-deactivate a report
- **Auto-expiry** — reports expire after 2 hours (extended by confirmations, max 4 h)
- **PWA** — add to home screen on iOS/Android, wake lock keeps screen on while riding
- **Rate limiting** — max 5 reports per 10 minutes per user

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Map | MapLibre GL JS + OpenStreetMap tiles |
| Backend | Supabase (PostgreSQL + PostGIS + Realtime + Auth) |
| Language | TypeScript |

## Getting Started

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the SQL Editor, run the migration:
   ```
   supabase/migrations/001_initial.sql
   ```
3. Enable **Realtime** for the `hazards` table in Table Editor → Realtime

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in your Supabase URL and anon key (from Project Settings → API).

### 3. Install & run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

### 4. Allow location in browser

The app needs location permission. On mobile, HTTPS is required for `watchPosition`. For local dev, `localhost` is exempt.

## Project Structure

```
app/
  (auth)/login/       Login & signup page
  (app)/map/          Main map page (core of the app)
  api/hazards/        POST endpoint with rate limiting
  layout.tsx          Root layout (dark mode, PWA meta)
components/
  map/
    MapCanvas.tsx     MapLibre GL wrapper, marker management
    HazardDetailSheet Tap-a-marker detail + vote UI
  report/
    ReportSheet.tsx   Bottom sheet for reporting a new hazard
  alerts/
    ProximityAlert    Fullscreen alert overlay with auto-dismiss
lib/
  supabase/           Client, server, and type definitions
  hooks/              useGeolocation, useNearbyHazards, useProximityAlerts, useWakeLock
  realtime/           useHazardsChannel (Supabase Realtime subscription)
  hazards/            Constants and data repository
  geo/                Haversine distance + bearing utilities
supabase/
  migrations/         SQL schema with PostGIS, RLS, RPCs
```

## How It Works

1. **Rider opens the app** → GPS starts, `hazards_nearby` RPC fetches reports within 8 km
2. **Rider taps the map** → bottom sheet appears, picks hazard type → `INSERT` to Supabase
3. **All riders in the area** receive the new pin via Supabase Realtime within seconds
4. **Approaching a hazard** → `useProximityAlerts` checks distance + bearing every position update → fullscreen alert + haptic feedback
5. **Rider confirms/dismisses** → atomic RPC updates counts; dismisses can deactivate stale reports

## Legal Notice

Radar detector and police alert apps may be regulated in your jurisdiction. This software is provided for informational purposes. Users are responsible for compliance with local laws.
