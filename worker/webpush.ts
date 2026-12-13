/**
 * Web Push without libraries, on WebCrypto (available in Workers, browsers and Node).
 *
 * - VAPID (RFC 8292): an ES256-signed JWT proves the push comes from us.
 * - Payload encryption (RFC 8291, `aes128gcm` of RFC 8188): only the subscribed
 *   browser can read the message.
 */

export interface PushSubscriptionKeys {
  endpoint: string;
  /** The browser's P-256 public key (65 bytes, base64url). */
  p256dh: string;
  /** The browser's 16-byte auth secret (base64url). */
  auth: string;
}

/** Our VAPID key pair as a private JWK (it carries the public `x`/`y` too). */
export interface VapidKey {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
  d: string;
}

const encoder = new TextEncoder();

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** The uncompressed public key (0x04 || x || y) the browser needs to subscribe. */
export function vapidPublicKey(key: VapidKey): string {
  return toBase64Url(concat(new Uint8Array([4]), fromBase64Url(key.x), fromBase64Url(key.y)));
}

export function parseVapidKey(json: string): VapidKey {
  const key = JSON.parse(json) as Partial<VapidKey>;
  if (key.kty !== 'EC' || key.crv !== 'P-256' || !key.x || !key.y || !key.d) {
    throw new Error('VAPID_KEY must be a P-256 private JWK with x, y and d');
  }
  return { kty: 'EC', crv: 'P-256', x: key.x, y: key.y, d: key.d };
}

/** `Authorization` header value for a push to `endpoint`. */
export async function vapidAuthorization(
  key: VapidKey,
  endpoint: string,
  subject: string,
  now: number = Date.now(),
): Promise<string> {
  const header = toBase64Url(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = toBase64Url(
    encoder.encode(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(now / 1000) + 12 * 60 * 60,
        sub: subject,
      }),
    ),
  );
  const signingKey = await crypto.subtle.importKey(
    'jwk',
    { ...key, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  // WebCrypto returns the raw r || s signature, which is what JWS ES256 uses.
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      signingKey,
      encoder.encode(`${header}.${claims}`),
    ),
  );
  return `vapid t=${header}.${claims}.${toBase64Url(signature)}, k=${vapidPublicKey(key)}`;
}

async function hkdf(
  salt: Uint8Array,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

/** Key and nonce for one message (RFC 8291 §3.4 and RFC 8188 §2.2). */
export async function deriveContentKeys(input: {
  ecdhSecret: Uint8Array;
  authSecret: Uint8Array;
  receiverPublic: Uint8Array;
  senderPublic: Uint8Array;
  salt: Uint8Array;
}): Promise<{ key: Uint8Array; nonce: Uint8Array }> {
  const keyInfo = concat(
    encoder.encode('WebPush: info\0'),
    input.receiverPublic,
    input.senderPublic,
  );
  const ikm = await hkdf(input.authSecret, input.ecdhSecret, keyInfo, 32);
  const key = await hkdf(input.salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(input.salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);
  return { key, nonce };
}

const RECORD_SIZE = 4096;

/** Encrypts `payload` for one subscription, as a single `aes128gcm` record. */
export async function encryptPayload(
  subscription: PushSubscriptionKeys,
  payload: string,
): Promise<Uint8Array> {
  const receiverPublic = fromBase64Url(subscription.p256dh);
  const authSecret = fromBase64Url(subscription.auth);

  const sender = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const senderPublic = new Uint8Array(
    (await crypto.subtle.exportKey('raw', sender.publicKey)) as ArrayBuffer,
  );
  const receiverKey = await crypto.subtle.importKey(
    'raw',
    receiverPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      // `public` is the Web Crypto name; Workers' types call it `$public`.
      {
        name: 'ECDH',
        public: receiverKey,
        $public: receiverKey,
      } as unknown as SubtleCryptoDeriveKeyAlgorithm,
      sender.privateKey,
      256,
    ),
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const { key, nonce } = await deriveContentKeys({
    ecdhSecret,
    authSecret,
    receiverPublic,
    senderPublic,
    salt,
  });

  // The last (and only) record ends with the 0x02 delimiter.
  const plaintext = concat(encoder.encode(payload), new Uint8Array([2]));
  if (plaintext.length + 16 > RECORD_SIZE) throw new Error('Push payload too large');
  const aesKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plaintext),
  );

  const header = new Uint8Array(16 + 4 + 1);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, RECORD_SIZE);
  header[20] = senderPublic.length;
  return concat(header, senderPublic, ciphertext);
}

export interface PushMessage {
  title: string;
  body: string;
  /** Where tapping the notification opens. */
  url: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
}

export type SendResult = 'sent' | 'gone' | 'failed';

/** Sends one push. `gone` means the subscription has expired and should be removed. */
export async function sendPush(
  subscription: PushSubscriptionKeys,
  message: PushMessage,
  vapid: { key: VapidKey; subject: string },
  fetcher: typeof fetch = fetch,
): Promise<{ result: SendResult; status: number }> {
  const body = await encryptPayload(subscription, JSON.stringify(message));
  const response = await fetcher(subscription.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuthorization(vapid.key, subscription.endpoint, vapid.subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      // Drop it if the phone stays unreachable for an hour; the next reminder follows.
      TTL: '3600',
      Urgency: 'normal',
    },
    body,
  });
  const status = response.status;
  if (status === 404 || status === 410) return { result: 'gone', status };
  return { result: response.ok ? 'sent' : 'failed', status };
}
