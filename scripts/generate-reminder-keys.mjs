// Generates the two Worker secrets the daily reminder needs (docs/reminders.md).
// Run: npm run reminder-keys
// Paste each value into Cloudflare (Worker → Settings → Variables and Secrets,
// type "Secret"). Never commit them: this repo is public.
import { webcrypto as crypto } from 'node:crypto';

const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
  'sign',
  'verify',
]);
const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');

console.log('\nVAPID_KEY (secret):\n');
console.log(JSON.stringify({ kty, crv, x, y, d }));
console.log('\nREMINDER_TOKEN (secret; also paste it into the app: Settings → Reminders):\n');
console.log(token);
console.log('\nKeep these private. Close this window once they are saved.\n');
