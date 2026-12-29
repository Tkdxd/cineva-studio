/* Cineva Packs Service Worker — iOS 16.4+ & Android Direct Web Push */
const DEFAULT_HUB_URL = "/cineva-studio/pack/";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "Cineva Packs",
    body: "Bạn có thông báo mới từ Cineva Studio.",
    url: DEFAULT_HUB_URL,
    tag: "cineva-alert",
  };
  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = {
          title: String(parsed.title || payload.title),
          body: String(parsed.body || payload.body),
          url: String(parsed.url || DEFAULT_HUB_URL),
          tag: String(parsed.tag || "cineva-alert"),
        };
      }
    } catch (_err) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: payload.tag,
      renotify: true,
      data: { url: payload.url || DEFAULT_HUB_URL },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || DEFAULT_HUB_URL;
  let targetUrl;
  try {
    targetUrl = new URL(rawUrl, self.registration.scope).href;
  } catch (_e) {
    targetUrl = new URL(DEFAULT_HUB_URL, self.registration.scope).href;
  }
  const sameScope = targetUrl.startsWith(self.registration.scope);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          const navigatePromise =
            sameScope && "navigate" in client && client.url !== targetUrl
              ? client.navigate(targetUrl).catch(() => client)
              : Promise.resolve(client);
          return navigatePromise.then((c) => (c && "focus" in c ? c.focus() : client.focus()));
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(sameScope ? targetUrl : DEFAULT_HUB_URL);
      }
      return undefined;
    })
  );
});
