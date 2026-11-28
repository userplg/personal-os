# Deployment & Installation

The app is a static site hosted free on **Cloudflare Pages**, which deploys automatically on every push to `main`.

## One-time setup (you do this; it needs your accounts)

1. **Push the repo to GitHub** (public).
2. On GitHub: _Settings → Code security_ → turn on **Secret scanning** and **Push protection**.
3. Create a free **Cloudflare** account → _Workers & Pages_ → _Create_ → _Pages_ → _Connect to Git_ → select the repo.
4. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `24`
   - Optional: `VITE_SENTRY_DSN` = your Sentry DSN
5. Deploy. You get a URL like `https://personal-os-xyz.pages.dev`.

Cloudflare Pages serves `index.html` for unknown paths (single-page app routing) and applies the headers in `public/_headers`.

## Install on iPhone

1. Open the URL in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open the app from the Home Screen. Use it from there, not from Safari: the Home Screen app keeps its own storage.

## Install on Windows

Open the URL in **Edge** or **Chrome** → the install icon in the address bar (or _⋯ → Apps → Install_).

## Updates

Push to `main` → Cloudflare deploys → next time the app is opened, a "New version available" banner appears → tap **Update**.

## Device checklist (Phase 0 "done")

- [ ] Opens full-screen from the iPhone Home Screen
- [ ] Opens in airplane mode
- [ ] A changed setting survives closing the app and restarting the phone
- [ ] Settings → Storage shows "Persistent" (if not, note it: export regularly)
- [ ] Export produces a JSON file you can save to Files / iCloud Drive
- [ ] Installs on Windows from Edge or Chrome
