# Deployment & Installation

The app is a static site hosted free on **Cloudflare** (Workers static assets), which deploys automatically on every push to `main`. Pull-request branches get their own preview build.

## How it is set up

- [`wrangler.jsonc`](../wrangler.jsonc) in the repo root tells Cloudflare what to serve: the built `dist/` folder, with unknown paths (deep links) answered by `index.html`. The `name` must match the project name in the dashboard (`personal-os`).
- The same Worker runs the reminder API (`/api/*`, code in `worker/`) and an hourly cron for the daily learning reminder. It needs a D1 database and two secrets: see [reminders.md](reminders.md).
- Cloudflare applies the headers in `public/_headers` (security policy, no caching for the service worker and `index.html`, long caching for hashed assets).
- Cloudflare's commands: production (`main`) runs `npx wrangler deploy`; other branches run `npx wrangler preview`, which produces a preview URL. Both read `wrangler.jsonc`; the preview command fails unless the file has a `previews` block (it can be empty) (decision #27).

## One-time setup (you do this; it needs your accounts)

1. **Push the repo to GitHub** (public).
2. On GitHub: _Settings → Code security_ → turn on **Secret scanning** and **Push protection**.
3. Create a free **Cloudflare** account → _Workers & Pages_ → _Create_ → _Import a repository_ → connect GitHub and select the repo (only that repo).
4. Build settings:
   - Project name: `personal-os` (must match `name` in `wrangler.jsonc`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (default)
   - Non-production branch deploy command: `npx wrangler preview` (default; needs the `previews` block in `wrangler.jsonc`)
   - Environment variable: `NODE_VERSION` = `24`
   - Optional: `VITE_SENTRY_DSN` = your Sentry DSN
5. Deploy. You get a URL like `https://personal-os.<your-subdomain>.workers.dev`.

> A classic **Pages** project (_Create → Pages → Connect to Git_, output directory `dist`) also works; it ignores `wrangler.jsonc`'s Worker settings and serves `dist` the same way.

## Install on iPhone

1. Open the URL in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open the app from the Home Screen. Use it from there, not from Safari: the Home Screen app keeps its own storage.

### Reinstalling (e.g. to get a new app icon)

iOS keeps the Home Screen icon from the day the app was added. Deleting the app also deletes its data, so:

1. In the app: Settings → **Export data** → _Save to Files_.
2. Delete the app from the Home Screen, then add it again from Safari (steps above).
3. In the new app: Settings → **Import data** → pick the export.

Everything comes back except practice video files, which you add again from your camera roll. Settings → Appearance and Reminders are per device, so set them again.

## Install on Windows

Open the URL in **Edge** or **Chrome** → the install icon in the address bar (or _⋯ → Apps → Install_).

## Updates

Push to `main` → Cloudflare deploys → next time the app is opened, a "New version available" banner appears → tap **Update**. If no banner shows, close the app fully and open it again.

## Device checklist (Phase 0 "done")

- [ ] Opens full-screen from the iPhone Home Screen
- [ ] Opens in airplane mode
- [ ] A changed setting survives closing the app and restarting the phone
- [ ] Settings → Storage shows "Persistent" (if not, note it: export regularly)
- [ ] Export produces a JSON file you can save to Files / iCloud Drive
- [ ] Installs on Windows from Edge or Chrome
