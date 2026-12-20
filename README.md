# Bus 80 Tracker

Real-time tracker for bus line 80 (Zandvoort ↔ Amsterdam), Netherlands. Shows live bus positions on an interactive map with estimated arrival times, departure alerts, and a social check-in feature.

## How It Works

- **Live Map** — React + Leaflet map showing bus positions updated in real-time via SSE, with predictive positioning between updates
- **Departures** — Real-time departure schedules per stop with walk time filtering and stale data detection
- **Departure Alerts** — Set personalized alerts for specific stops with time windows and day-of-week filters, delivered via push notifications
- **Check-ins** — Anonymous "bustie" check-in system: tap a bus to check in, see how many riders are on each bus. Auto-resets when a bus starts a new trip
- **PWA** — Installable as a Progressive Web App with offline support and push notifications (iOS Safari 16.4+)
- **Analytics** — Self-hosted Umami instance for privacy-focused visitor analytics

## Stack

- React 19 + TypeScript + Vite (PWA via vite-plugin-pwa + Workbox)
- Node.js + Express + SQLite (better-sqlite3)
- Leaflet + OpenStreetMap
- Web Push API (VAPID)
- Docker Compose
- Umami + PostgreSQL (analytics)

## Running Locally

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

The app runs on `http://localhost:3000`.


## Route Data

Bus 80's routes, trips, shapes and stops come from the static [GTFS-NL feed](https://gtfs.ovapi.nl/) and are stored in `backend/src/data/route.json`. Trip and stop IDs rotate whenever the feed is republished (at the latest with each yearly timetable change), so the backend refreshes this data by itself:

- When no buses show up during operating hours, or when the daily feed check sees a new version, it extracts fresh data from the feed.
- Refreshed data is saved on the data volume (`/app/data/route.json`), so it survives container rebuilds. On startup the backend loads whichever copy, the volume one or the bundled one, comes from the newest feed.

To regenerate the bundled copy by hand, run `cd backend && npm run extract-gtfs`. It downloads a ~240 MB zip, so only do this when trip IDs have rotated.
