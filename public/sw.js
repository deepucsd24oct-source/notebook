/* NOTEBOOK Notification Service Worker */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const data = notification.data || {};
  const action = event.action || 'open';
  notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'NOTEBOOK_NOTIFICATION_ACTION',
            action,
            reminderId: data.reminderId,
            noteId: data.noteId,
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || msg.type !== 'NOTEBOOK_SHOW_NOTIFICATION') return;

  const { title, options } = msg;
  event.waitUntil(
    self.registration.showNotification(title, {
      icon: '/icon.svg',
      badge: '/icon.svg',
      requireInteraction: true,
      renotify: true,
      ...options,
    })
  );
});
