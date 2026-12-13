import { db, type PersonalOsDb } from '@/core/db';
import { toLocalDate } from '@/core/lib/dates';
import { readReminderConfig, updateReminderConfig } from './config';

/**
 * The app's side of the daily learning reminder. The Worker (worker/) sends the
 * pushes; this subscribes the device and tells it when today's lesson is done.
 * See docs/reminders.md.
 */

export class ReminderError extends Error {}

async function api(path: string, token: string | null, init: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ReminderError("Couldn't reach the server. Check your connection.");
  }
  if (response.status === 401) throw new ReminderError('That reminder key is wrong.');
  if (response.status === 503) {
    throw new ReminderError("Reminders aren't set up on the server yet (see docs/reminders.md).");
  }
  if (!response.ok) throw new ReminderError(`The server said no (${response.status}).`);
  try {
    return (await response.json()) as unknown;
  } catch {
    // e.g. the dev server, or a deploy without the Worker, answering with index.html
    throw new ReminderError("The reminder server isn't available here.");
  }
}

/** Whether this browser can receive push at all (iPhone: only the installed app, iOS 16.4+). */
export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function serviceWorker(): Promise<ServiceWorkerRegistration> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(
      () => reject(new ReminderError('The app is still installing. Try again in a moment.')),
      10_000,
    ),
  );
  return Promise.race([navigator.serviceWorker.ready, timeout]);
}

/**
 * Turns reminders on for this device. Call it straight from a tap: iOS only
 * shows the permission prompt in response to one.
 */
export async function enableReminders(token: string): Promise<void> {
  if (!pushSupported()) {
    throw new ReminderError(
      'This browser can’t show notifications. On iPhone, open the app from the Home Screen.',
    );
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new ReminderError(
      'Notifications are blocked. Allow them in Settings → Notifications → Personal OS.',
    );
  }
  const key = token.trim();
  await api('/api/reminders/status', key); // checks the key before subscribing
  const { publicKey } = (await api('/api/push/key', null)) as { publicKey: string };

  const registration = await serviceWorker();
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: fromBase64Url(publicKey),
    }));
  await api('/api/push/subscription', key, {
    method: 'PUT',
    body: JSON.stringify(subscription.toJSON()),
  });
  updateReminderConfig({ enabled: true, token: key, reportedDate: null });
  await syncLearningDone();
}

/** Turns reminders off for this device (keeps the key for next time). */
export async function disableReminders(): Promise<void> {
  const { token } = readReminderConfig();
  updateReminderConfig({ enabled: false });
  if (!pushSupported()) return;
  const registration = await serviceWorker().catch(() => null);
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await api('/api/push/subscription', token, {
    method: 'DELETE',
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  }).catch(() => undefined); // offline: the server drops it when a push bounces
  await subscription.unsubscribe();
}

/** Asks the server to send a notification now. */
export async function sendTestReminder(): Promise<{ sent: number; failed: number }> {
  const { token } = readReminderConfig();
  return (await api('/api/push/test', token, { method: 'POST' })) as {
    sent: number;
    failed: number;
  };
}

/**
 * Tells the server today's lesson is done, so today's reminders stop.
 * Safe to call any time (on launch, after a lesson): it only reports once a
 * day, only if a lesson was finished today, and retries next time if offline.
 */
export async function syncLearningDone(
  database: PersonalOsDb = db,
  now: number = Date.now(),
): Promise<boolean> {
  const config = readReminderConfig();
  const today = toLocalDate(now);
  if (!config.enabled || !config.token || config.reportedDate === today) return false;
  const finished = await database.learningCompletions
    .where('localDate')
    .equals(today)
    .filter((record) => record.deletedAt === null)
    .count();
  if (finished === 0) return false;
  try {
    await api('/api/reminders/done', config.token, {
      method: 'POST',
      body: JSON.stringify({ date: today }),
    });
  } catch {
    return false; // offline or server trouble: try again on the next launch
  }
  updateReminderConfig({ reportedDate: today });
  return true;
}
