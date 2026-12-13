import type { PushSubscriptionKeys } from './webpush';

/**
 * What the reminder Worker remembers: the devices to push to, and the days the
 * lesson was done. No lesson content or other personal data is stored.
 */
export interface ReminderStore {
  saveSubscription(subscription: PushSubscriptionKeys, now: number): Promise<void>;
  deleteSubscription(endpoint: string): Promise<void>;
  listSubscriptions(): Promise<PushSubscriptionKeys[]>;
  markDone(date: string, now: number): Promise<void>;
  isDone(date: string): Promise<boolean>;
  /** Forgets done days before `date`. */
  pruneDoneBefore(date: string): Promise<void>;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS learning_done (
  local_date TEXT PRIMARY KEY,
  reported_at INTEGER NOT NULL
);
`;

/** The D1-backed store. Tables are created on first use (no migration step). */
export class D1ReminderStore implements ReminderStore {
  private ready: Promise<unknown> | null = null;

  constructor(private readonly db: D1Database) {}

  private init() {
    this.ready ??= this.db.exec(SCHEMA.replace(/\s*\n\s*/g, ' ').trim());
    return this.ready;
  }

  async saveSubscription(subscription: PushSubscriptionKeys, now: number) {
    await this.init();
    await this.db
      .prepare(
        `INSERT INTO push_subscriptions (endpoint, p256dh, auth, created_at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`,
      )
      .bind(subscription.endpoint, subscription.p256dh, subscription.auth, now)
      .run();
  }

  async deleteSubscription(endpoint: string) {
    await this.init();
    await this.db
      .prepare('DELETE FROM push_subscriptions WHERE endpoint = ?1')
      .bind(endpoint)
      .run();
  }

  async listSubscriptions() {
    await this.init();
    const { results } = await this.db
      .prepare('SELECT endpoint, p256dh, auth FROM push_subscriptions')
      .all<PushSubscriptionKeys>();
    return results;
  }

  async markDone(date: string, now: number) {
    await this.init();
    await this.db
      .prepare('INSERT OR IGNORE INTO learning_done (local_date, reported_at) VALUES (?1, ?2)')
      .bind(date, now)
      .run();
  }

  async isDone(date: string) {
    await this.init();
    const row = await this.db
      .prepare('SELECT 1 AS done FROM learning_done WHERE local_date = ?1')
      .bind(date)
      .first();
    return row !== null;
  }

  async pruneDoneBefore(date: string) {
    await this.init();
    await this.db.prepare('DELETE FROM learning_done WHERE local_date < ?1').bind(date).run();
  }
}

/** An in-memory store for tests. */
export class MemoryReminderStore implements ReminderStore {
  readonly subscriptions = new Map<string, PushSubscriptionKeys>();
  readonly done = new Set<string>();

  async saveSubscription(subscription: PushSubscriptionKeys) {
    this.subscriptions.set(subscription.endpoint, subscription);
  }
  async deleteSubscription(endpoint: string) {
    this.subscriptions.delete(endpoint);
  }
  async listSubscriptions() {
    return [...this.subscriptions.values()];
  }
  async markDone(date: string) {
    this.done.add(date);
  }
  async isDone(date: string) {
    return this.done.has(date);
  }
  async pruneDoneBefore(date: string) {
    for (const day of this.done) if (day < date) this.done.delete(day);
  }
}
