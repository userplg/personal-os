/**
 * The Personal OS Worker. Cloudflare serves the app's static files (dist/) itself;
 * only `/api/*` reaches this code (`run_worker_first` in wrangler.jsonc).
 * It also runs the hourly cron that sends the daily learning reminder.
 * See docs/reminders.md.
 */
import { handleApi, runReminders, type ReminderConfig } from './reminders';
import { D1ReminderStore } from './store';

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  /** Secret: VAPID private JWK (JSON). */
  VAPID_KEY?: string;
  /** Secret: the key the app sends to use the API. */
  REMINDER_TOKEN?: string;
}

const config = (env: Env): ReminderConfig => ({
  vapidKey: env.VAPID_KEY,
  token: env.REMINDER_TOKEN,
});

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      return handleApi(request, new D1ReminderStore(env.DB), config(env));
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      runReminders(new D1ReminderStore(env.DB), config(env), controller.scheduledTime).then(
        (outcome) => console.log('reminders:', outcome),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
