/* global self, clients */
// Loaded into the generated service worker (vite.config.ts → workbox.importScripts).
// Shows the daily learning reminder sent by the Worker (worker/reminders.ts), and
// opens the app at the right screen when it's tapped. iOS requires every push
// to show a notification, so this always shows one.

self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = { body: event.data ? event.data.text() : '' };
  }
  const title = message.title || 'Personal OS';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: message.body || "Time for today's code lesson.",
      tag: message.tag || 'personal-os',
      icon: '/pwa-192x192.png',
      badge: '/pwa-64x64.png',
      data: { url: message.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then((focused) => focused.navigate(url).catch(() => focused));
        }
      }
      return clients.openWindow(url);
    }),
  );
});
