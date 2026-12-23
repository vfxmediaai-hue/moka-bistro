// Moka Bistro service worker — Web Push lock-screen notifications.
//
// The customer taps «فعّل إشعارات الطلب» on the tracking screen; the page
// registers this worker and subscribes with PushManager. From then on the
// server (server.mjs + push.mjs) sends an encrypted push on every cashier
// status change, and this worker shows it on the phone's lock screen even
// when the page/tab is closed. Tapping the notification opens the app on
// the customer's order tracking.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "موكا بيسترو";
  const options = {
    body: data.body || "في تحديث جديد على طلبك",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    dir: "rtl",
    lang: "ar",
    // One notification per order: a newer status replaces the older one
    // on the lock screen instead of stacking.
    tag: data.orderId ? `moka-order-${data.orderId}` : "moka-order",
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: data.url || "/?track=1", orderId: data.orderId || null },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/?track=1";
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      // App already open: focus it and tell the page to show tracking.
      if ("focus" in client) {
        try { await client.focus(); } catch { /* fall through to open */ }
        client.postMessage({ type: "moka-track", orderId: event.notification.data?.orderId ?? null });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
