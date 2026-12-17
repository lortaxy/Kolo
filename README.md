# Kolo – ride-hailing prototype

Kolo (Croatian for “wheel”) is an original-brand ride-hailing app: real interactive map, real device GPS,
real place search and routing, and **simulated** drivers, fares, bookings and payments.
It is a fully static web app (no server), so it can be hosted on GitHub Pages.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

Browsers only allow GPS on `https://` or `localhost`. To test GPS on a phone, use an HTTPS tunnel
(e.g. `ngrok http 5173`) or the deployed Pages site.

## Deploy to GitHub Pages

1. Push this project to a GitHub repository (branch `main`).
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push again (or run the “Deploy to GitHub Pages” workflow). The site appears at `https://<you>.github.io/<repo>/`.
4. Optional nicer map: add a repository secret named `CARTO_API_KEY` (Settings → Secrets and variables → Actions).

## Map tiles and the optional CARTO key

CARTO now requires a free key for its basemaps (unkeyed tiles show “API KEY REQUIRED”), so Kolo defaults to
OpenStreetMap’s public tiles, with dark mode done by inverting them. OSM’s tile policy limits this to development
and light use. For nicer light/dark styles, request a free key at https://carto.com/basemaps/apikey and put
`VITE_CARTO_API_KEY=...` in `.env` (see `.env.example`). Restrict the key by **Referer** to `localhost` and
`<you>.github.io`. Browser keys are public by nature.

## What is real, what is simulated

| Capability | Provider |
| --- | --- |
| Map | Leaflet + OpenStreetMap (or CARTO with a key) |
| Location | Browser Geolocation API (asks permission; demo location fallback) |
| Place search / reverse geocoding | OpenStreetMap Nominatim, called from the browser |
| Routes, distance, ETA | OSRM public demo server, called from the browser |

If search or routing is unreachable, Kolo falls back to a small offline place list and a straight-line route
estimate (tagged “Estimated route”). Free OSM services are for development and light use; for production use your own
instances or a commercial provider (each is one small file in `client/src/services/`).

**Simulated:** drivers and their movement (grid-like wandering, not snapped to roads), fares
(`services/pricing.ts`), bookings (finding → on the way → arrived → in trip → completed/cancelled, at accelerated
speed along real routes) and payments. Data is stored in the browser (localStorage) only.

## Structure

```
client/src
  components/  MapView, PlanTrip, ChooseRide, TripCard, SearchBox, icons …
  views/       Activity, Places, Account, Alerts
  hooks/       useGeolocation, useDriverSim, useBooking, useRide, useRaf …
  lib/         geo maths, car illustrations, simulation, formatters
  services/    geocoding, routing, pricing, drivers (one provider per file)
  store/       settings / profile / history / notifications context
```

## Next steps toward a real product

A backend (auth, Postgres/PostGIS, trips, driver app, WebSocket location stream), real payments, a production
routing/geocoding provider, tests and CI.
