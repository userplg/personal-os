# Reminders (web push)

The app sends a **daily learning reminder**: a notification at 9am, then every 2 hours until 9pm (UK time), until that day's lesson is done. That's up to 7 a day, and they stop as soon as a lesson is finished. Decision #28.

## How it works

```mermaid
sequenceDiagram
    participant Phone as App (phone)
    participant W as Worker /api/*
    participant D1 as D1 database
    participant Push as Apple / Google push service

    Phone->>W: PUT /api/push/subscription (once, when turned on)
    W->>D1: save device
    loop every hour (cron, UTC)
        W->>W: UK time is 9, 11 … 21 and today not done?
        W->>Push: encrypted push (VAPID-signed)
        Push->>Phone: "Daily code lesson"
    end
    Phone->>W: POST /api/reminders/done {date} (after a lesson)
    W->>D1: mark today done, so later reminders are skipped
```

- **The Worker** is in [`worker/`](../worker). Cloudflare serves the app's files itself; only `/api/*` reaches Worker code (`run_worker_first` in [`wrangler.jsonc`](../wrangler.jsonc)). The same Worker runs the hourly cron.
  - `webpush.ts` does Web Push with WebCrypto, with no libraries: VAPID signing (RFC 8292) and payload encryption (RFC 8291).
  - `schedule.ts` holds the times and the messages.
  - `reminders.ts` holds the API and the cron logic.
  - `store.ts` is the D1 storage. Its tables are created on first use, so there is no migration step.
- **What the server stores:** each device's push address and keys, and the dates a lesson was done (kept for 60 days). No lesson content and no other data.
- **Access:** every call except `GET /api/push/key` needs the reminder key (`Authorization: Bearer …`), so nobody else can subscribe or silence your reminders. It stands in for logins until phase 2 (accounts).
- **The app side** is in [`src/core/reminders/`](../src/core/reminders):
  - Settings → Reminders turns reminders on or off and sends a test.
  - After a lesson, and on launch or return to the app, `syncLearningDone()` reports a lesson finished today. It does this once a day and retries if the phone was offline.
  - The key and the on/off state live in this device's `localStorage`, not in the database or exports.
- **The service worker** loads [`public/push-handler.js`](../public/push-handler.js) through `workbox.importScripts`. It shows the notification and, when it's tapped, opens `/learn`.
- **Changing the times or wording:** edit `REMINDER_HOURS` / `reminderMessage` in `worker/schedule.ts`. The cron itself stays hourly.

## One-time setup (you do this; it needs your Cloudflare account)

1. **Create the database** (done 2026-12-13): Cloudflare dashboard → _Storage & databases → D1_ → **Create**, named `personal-os`. Its **Database ID** goes in `database_id` in `wrangler.jsonc` (not secret).
2. **Generate the secrets** on your PC:

   ```powershell
   npm run reminder-keys
   ```

3. **Add them to the Worker:** _Workers & Pages → personal-os → Settings → Variables and Secrets → Add_. Set the type to **Secret** for both:
   - `VAPID_KEY`: the whole `{…}` line
   - `REMINDER_TOKEN`: the key

   Never put them in a file in this repo.

4. Deploy (merge to `main`).
5. **On the iPhone:** open the app **from the Home Screen** (iOS 16.4 or later; Safari tabs can't receive push).
   1. Go to Settings → Reminders, paste the reminder key and switch **Daily lesson** to **On**.
   2. Allow notifications when asked.
   3. Tap **Send a test notification**.

If you lose the key, generate new secrets, replace both in Cloudflare, and turn reminders off and on again in the app.

## Troubleshooting

- **"Reminders aren't set up on the server yet":** a secret is missing or misnamed.
- **"That reminder key is wrong":** the key pasted in the app doesn't match `REMINDER_TOKEN`.
- **The test says sent, but nothing shows up:**
  - Check iPhone Settings → Notifications → Personal OS, and Focus modes.
  - The cron's runs and logs are under the Worker's _Logs_ and _Settings → Triggers_ in the dashboard.
