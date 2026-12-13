// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { handleApi, runReminders, type ReminderConfig } from './reminders';
import { reminderDue, reminderMessage, ukClock, REMINDER_HOURS } from './schedule';
import { MemoryReminderStore } from './store';
import {
  deriveContentKeys,
  encryptPayload,
  fromBase64Url,
  toBase64Url,
  vapidAuthorization,
  vapidPublicKey,
  type VapidKey,
} from './webpush';

async function makeVapidKey(): Promise<VapidKey> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
  return { kty: 'EC', crv: 'P-256', x: jwk.x!, y: jwk.y!, d: jwk.d! };
}

/** A pretend browser subscription, keeping its private key to decrypt with. */
async function makeBrowser(endpoint = 'https://push.example.com/abc') {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const publicRaw = new Uint8Array(
    (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer,
  );
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return {
    privateKey: pair.privateKey,
    subscription: { endpoint, p256dh: toBase64Url(publicRaw), auth: toBase64Url(auth) },
  };
}

/** Decrypts like the browser does (RFC 8291 from the receiving side). */
async function decrypt(browser: Awaited<ReturnType<typeof makeBrowser>>, body: Uint8Array) {
  const salt = body.slice(0, 16);
  const idLength = body[20]!;
  const senderPublic = body.slice(21, 21 + idLength);
  const ciphertext = body.slice(21 + idLength);
  const senderKey = await crypto.subtle.importKey(
    'raw',
    senderPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: senderKey } as unknown as SubtleCryptoDeriveKeyAlgorithm,
      browser.privateKey,
      256,
    ),
  );
  const { key, nonce } = await deriveContentKeys({
    ecdhSecret,
    authSecret: fromBase64Url(browser.subscription.auth),
    receiverPublic: fromBase64Url(browser.subscription.p256dh),
    senderPublic,
    salt,
  });
  const aesKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, ciphertext),
  );
  expect(plain[plain.length - 1]).toBe(2); // last-record delimiter
  return new TextDecoder().decode(plain.slice(0, -1));
}

describe('web push', () => {
  it('encrypts a payload only the subscribed browser can read', async () => {
    const browser = await makeBrowser();
    const body = await encryptPayload(browser.subscription, '{"title":"Hi"}');
    expect(new DataView(body.buffer).getUint32(16)).toBe(4096);
    expect(await decrypt(browser, body)).toBe('{"title":"Hi"}');
  });

  it('signs a VAPID token the push service can verify', async () => {
    const key = await makeVapidKey();
    const header = await vapidAuthorization(
      key,
      'https://web.push.apple.com/abc',
      'mailto:x@y.z',
      0,
    );
    const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, h, c, s, k] = match!;
    expect(k).toBe(vapidPublicKey(key));
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(c!))) as Record<
      string,
      unknown
    >;
    expect(claims).toEqual({ aud: 'https://web.push.apple.com', exp: 43200, sub: 'mailto:x@y.z' });
    const publicKey = await crypto.subtle.importKey(
      'raw',
      fromBase64Url(k!),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      fromBase64Url(s!),
      new TextEncoder().encode(`${h}.${c}`),
    );
    expect(valid).toBe(true);
  });
});

describe('reminder schedule', () => {
  it('uses UK time across the clock change', () => {
    expect(ukClock(Date.parse('2026-12-14T09:00:00Z'))).toEqual({ date: '2026-12-14', hour: 9 });
    expect(ukClock(Date.parse('2026-07-01T08:00:00Z'))).toEqual({ date: '2026-07-01', hour: 9 });
    expect(ukClock(Date.parse('2026-07-01T23:30:00Z'))).toEqual({ date: '2026-07-02', hour: 0 });
  });

  it('is due at 9am then every 2 hours to 9pm, unless done', () => {
    const at = (hour: number) => Date.parse(`2026-12-14T${String(hour).padStart(2, '0')}:00:00Z`);
    const due = Array.from({ length: 24 }, (_, hour) => hour).filter((hour) =>
      reminderDue(at(hour), () => false),
    );
    expect(due).toEqual([9, 11, 13, 15, 17, 19, 21]);
    expect(reminderDue(at(9), (date) => date === '2026-12-14')).toBe(false);
  });

  it('makes the last reminder of the day a last call', () => {
    expect(reminderMessage(21).title).toBe('Last call for today');
    for (const hour of REMINDER_HOURS.slice(0, -1)) {
      expect(reminderMessage(hour).body.length).toBeGreaterThan(0);
      expect(reminderMessage(hour).url).toBe('/learn');
    }
  });
});

describe('reminder API', () => {
  async function setup() {
    const key = await makeVapidKey();
    const config: ReminderConfig = { vapidKey: JSON.stringify(key), token: 'secret-token' };
    const store = new MemoryReminderStore();
    const pushed: string[] = [];
    const fetcher = (async (url: string | URL | Request) => {
      pushed.push(String(url));
      return new Response(null, { status: String(url).includes('gone') ? 410 : 201 });
    }) as typeof fetch;
    const call = (method: string, path: string, body?: unknown, token = 'secret-token') =>
      handleApi(
        new Request(`https://app.example${path}`, {
          method,
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
        store,
        config,
        Date.parse('2026-12-14T12:00:00Z'),
        fetcher,
      );
    return { key, config, store, pushed, fetcher, call };
  }

  it('refuses to work until the secrets are set', async () => {
    const response = await handleApi(
      new Request('https://app.example/api/push/key'),
      new MemoryReminderStore(),
      { vapidKey: undefined, token: undefined },
    );
    expect(response.status).toBe(503);
  });

  it('gives out the public key, but needs the token for everything else', async () => {
    const { key, call } = await setup();
    const keyResponse = await call('GET', '/api/push/key', undefined, '');
    expect(await keyResponse.json()).toEqual({ publicKey: vapidPublicKey(key) });
    expect((await call('GET', '/api/reminders/status', undefined, 'wrong')).status).toBe(401);
    expect((await call('GET', '/api/reminders/status', undefined, '')).status).toBe(401);
  });

  it('stores a device, marks a day done and reports status', async () => {
    const { store, call } = await setup();
    const browser = await makeBrowser();
    const { endpoint, p256dh, auth } = browser.subscription;
    expect(
      (await call('PUT', '/api/push/subscription', { endpoint, keys: { p256dh, auth } })).status,
    ).toBe(200);
    expect((await call('PUT', '/api/push/subscription', { endpoint: 'http://x' })).status).toBe(
      400,
    );
    expect((await call('POST', '/api/reminders/done', { date: '14/12/2026' })).status).toBe(400);
    expect((await call('POST', '/api/reminders/done', { date: '2026-12-14' })).status).toBe(200);
    expect(await (await call('GET', '/api/reminders/status')).json()).toEqual({
      doneToday: true,
      devices: 1,
    });
    await call('DELETE', '/api/push/subscription', { endpoint });
    expect(store.subscriptions.size).toBe(0);
  });

  it('sends a test push and drops expired devices', async () => {
    const { store, pushed, call } = await setup();
    const live = await makeBrowser('https://push.example.com/live');
    const gone = await makeBrowser('https://push.example.com/gone');
    await store.saveSubscription(live.subscription);
    await store.saveSubscription(gone.subscription);
    const result = await call('POST', '/api/push/test');
    expect(await result.json()).toEqual({ sent: 1, gone: 1, failed: 0 });
    expect(pushed).toHaveLength(2);
    expect([...store.subscriptions.keys()]).toEqual(['https://push.example.com/live']);
  });

  it('cron sends only when due and the lesson is not done', async () => {
    const { config, store, pushed, fetcher } = await setup();
    await store.saveSubscription((await makeBrowser()).subscription);
    const nine = Date.parse('2026-12-14T09:00:00Z');
    expect(await runReminders(store, config, Date.parse('2026-12-14T10:00:00Z'), fetcher)).toBe(
      'not-due',
    );
    expect(await runReminders(store, config, nine, fetcher)).toBe('sent');
    expect(pushed).toHaveLength(1);
    await store.markDone('2026-12-14');
    expect(await runReminders(store, config, nine + 2 * 3600_000, fetcher)).toBe('not-due');
    expect(await runReminders(store, { vapidKey: undefined, token: 'x' }, nine, fetcher)).toBe(
      'not-configured',
    );
  });
});
