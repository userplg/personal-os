# Development Guide

## Prerequisites

- Node.js 24+ and npm
- Git

## Everyday commands

| Command                       | What it does                                                            |
| ----------------------------- | ----------------------------------------------------------------------- |
| `npm install`                 | Install dependencies                                                    |
| `npm run dev`                 | Dev server at http://localhost:5173                                     |
| `npm run dev:host`            | Dev server reachable from your iPhone on the same Wi-Fi (see below)     |
| `npm run build`               | Type-check and build the production app into `dist/`                    |
| `npm run preview`             | Serve the production build locally (service worker active on localhost) |
| `npm run test` / `test:watch` | Run unit tests (Vitest)                                                 |
| `npm run lint` / `format`     | ESLint / Prettier                                                       |
| `npm run check`               | Everything CI runs: typecheck, lint, test, build                        |
| `npm run logo`                | Redraw `public/logo.svg` (the app icon) from the pixel-art sprites      |
| `npm run icons`               | Regenerate app icons from `public/logo.svg` (run after `npm run logo`)  |

## Testing on the iPhone

- **Quick UI check (same Wi-Fi):** `npm run dev:host`, then open the "Network" URL shown (e.g. `http://192.168.1.20:5173`) in Safari on the iPhone. Over plain HTTP the service worker and persistent storage are disabled, so **offline mode can't be tested this way**.
- **Real test (HTTPS):** deploy to Cloudflare (see [deployment.md](deployment.md)) and install from there. This is how the app is meant to be used.
- **Debugging Safari on iPhone** needs the Mac: iPhone _Settings → Safari → Advanced → Web Inspector_ on, connect by cable, then Safari on the Mac → _Develop_ menu.

## Project structure & rules

See [02-architecture.md](02-architecture.md) §4. In short:

- `src/app` — routing and shell; `src/features/*` — modules; `src/ui` — design system; `src/core` — database, settings, export, helpers.
- Import another feature only through its `index.ts`. `ui/` never imports features or the database. `domain/` folders are pure TypeScript. ESLint enforces this.

## Database changes

1. Add a new `this.version(n + 1).stores({...})` block in `src/core/db/db.ts`. Never edit old versions.
2. Add `.upgrade(tx => ...)` if existing data must be transformed.
3. Add a test that creates data at version n and opens it at version n + 1.

## Environment variables

Copy `.env.example` to `.env.local`. `.env*` files are git-ignored and must never be committed (the repo is public).

| Variable          | Purpose                                                                              |
| ----------------- | ------------------------------------------------------------------------------------ |
| `VITE_SENTRY_DSN` | Optional. Enables crash reporting. A DSN is not a secret, but keep it in env config. |
