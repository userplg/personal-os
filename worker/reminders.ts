import { reminderDue, reminderMessage, ukClock } from './schedule';
import type { ReminderStore } from './store';
import {
  parseVapidKey,
  sendPush,
  vapidPublicKey,
  type PushMessage,
  type PushSubscriptionKeys,
  type VapidKey,
} from './webpush';

/** Settings the Worker reads from its secrets (see docs/deployment.md). */
export interface ReminderConfig {
  /** VAPID private JWK, as JSON. */
  vapidKey: string | undefined;
  /** Shared secret the app sends as `Authorization: Bearer …`. */
  token: string | undefined;
}

/** Identifies us to the push services (required by VAPID); the public repo. */
export const VAPID_SUBJECT = 'https://github.com/userplg/personal-os';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function sameSecret(given: string, expected: string): Promise<boolean> {
  // Compare digests so the time taken doesn't reveal how much matched.
  const digest = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

function readVapid(config: ReminderConfig): VapidKey | null {
  if (!config.vapidKey) return null;
  try {
    return parseVapidKey(config.vapidKey);
  } catch {
    return null;
  }
}

function isSubscription(
  value: unknown,
): value is { endpoint: string; keys: { p256dh: string; auth: string } } {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  return (
    typeof v.endpoint === 'string' &&
    v.endpoint.startsWith('https://') &&
    v.endpoint.length < 2048 &&
    typeof v.keys?.p256dh === 'string' &&
    typeof v.keys.auth === 'string'
  );
}

/** Sends `message` to every device, removing subscriptions that have expired. */
export async function sendToAll(
  store: ReminderStore,
  key: VapidKey,
  message: PushMessage,
  fetcher: typeof fetch = fetch,
): Promise<{ sent: number; gone: number; failed: number }> {
  const counts = { sent: 0, gone: 0, failed: 0 };
  for (const subscription of await store.listSubscriptions()) {
    try {
      const { result } = await sendPush(
        subscription,
        message,
        { key, subject: VAPID_SUBJECT },
        fetcher,
      );
      counts[result]++;
      if (result === 'gone') await store.deleteSubscription(subscription.endpoint);
    } catch (error) {
      console.error('push failed', error);
      counts.failed++;
    }
  }
  return counts;
}

/** The hourly cron: sends the reminder if one is due and the lesson isn't done. */
export async function runReminders(
  store: ReminderStore,
  config: ReminderConfig,
  now: number,
  fetcher: typeof fetch = fetch,
): Promise<'sent' | 'not-due' | 'not-configured'> {
  const key = readVapid(config);
  if (!key) return 'not-configured';
  const { date, hour } = ukClock(now);
  const done = await store.isDone(date);
  if (!reminderDue(now, (day) => day === date && done)) return 'not-due';
  await sendToAll(store, key, reminderMessage(hour), fetcher);
  if (hour === 9) {
    // Done days are only needed for today; keep a few weeks for debugging.
    const cutoff = new Date(now - 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await store.pruneDoneBefore(cutoff);
  }
  return 'sent';
}

/**
 * The app's reminder API (same origin as the app):
 *
 * - `GET  /api/push/key`           VAPID public key (no token needed)
 * - `GET  /api/reminders/status`   checks the token; is today done; device count
 * - `PUT  /api/push/subscription`  `{ endpoint, keys: { p256dh, auth } }`
 * - `DELETE /api/push/subscription` `{ endpoint }`
 * - `POST /api/reminders/done`     `{ date: 'YYYY-MM-DD' }` stops today's reminders
 * - `POST /api/push/test`          sends a test notification now
 */
export async function handleApi(
  request: Request,
  store: ReminderStore,
  config: ReminderConfig,
  now: number = Date.now(),
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const { pathname } = new URL(request.url);
  const key = readVapid(config);
  if (!key || !config.token) return json({ error: 'Reminders are not set up on the server' }, 503);

  if (pathname === '/api/push/key' && request.method === 'GET') {
    return json({ publicKey: vapidPublicKey(key) });
  }

  const auth = request.headers.get('Authorization') ?? '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await sameSecret(given, config.token))) {
    return json({ error: 'Wrong reminder key' }, 401);
  }

  const body = async (): Promise<unknown> => {
    try {
      return await request.json();
    } catch {
      return null;
    }
  };

  switch (`${request.method} ${pathname}`) {
    case 'GET /api/reminders/status': {
      const today = ukClock(now).date;
      return json({
        doneToday: await store.isDone(today),
        devices: (await store.listSubscriptions()).length,
      });
    }
    case 'PUT /api/push/subscription': {
      const value = await body();
      if (!isSubscription(value)) return json({ error: 'Invalid subscription' }, 400);
      const subscription: PushSubscriptionKeys = {
        endpoint: value.endpoint,
        p256dh: value.keys.p256dh,
        auth: value.keys.auth,
      };
      await store.saveSubscription(subscription, now);
      return json({ ok: true });
    }
    case 'DELETE /api/push/subscription': {
      const value = (await body()) as { endpoint?: unknown } | null;
      if (typeof value?.endpoint !== 'string') return json({ error: 'Missing endpoint' }, 400);
      await store.deleteSubscription(value.endpoint);
      return json({ ok: true });
    }
    case 'POST /api/reminders/done': {
      const value = (await body()) as { date?: unknown } | null;
      if (typeof value?.date !== 'string' || !DATE.test(value.date)) {
        return json({ error: 'Invalid date' }, 400);
      }
      await store.markDone(value.date, now);
      return json({ ok: true });
    }
    case 'POST /api/push/test': {
      const counts = await sendToAll(
        store,
        key,
        {
          title: 'Reminders are on',
          body: 'This is what your daily lesson reminder will look like.',
          url: '/learn',
          tag: 'test',
        },
        fetcher,
      );
      return json(counts);
    }
    default:
      return json({ error: 'Not found' }, 404);
  }
}
