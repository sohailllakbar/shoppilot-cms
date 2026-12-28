/*
 * Runs beside the admin, also when it is closed: it shows the news on the phone, and one page for when there is no
 * internet. Nothing else is kept, because an old number of orders is worse than none.
 */
const kept = "shoppilot-admin-1";
const offlinePage = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(kept).then((cache) => cache.add(offlinePage)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  const tidy = async () => {
    for (const name of await caches.keys()) if (name.startsWith("shoppilot-admin-") && name !== kept) await caches.delete(name);
    await self.clients.claim();
  };
  event.waitUntil(tidy());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") event.respondWith(fetch(event.request).catch(() => caches.match(offlinePage)));
});

const read = (data) => {
  try {
    return data.json();
  } catch {
    return {};
  }
};

self.addEventListener("push", (event) => {
  const news = read(event.data);
  const show = self.registration.showNotification(news.title || "News from your shop", {
    body: news.body || "",
    icon: "/app/icon-192.png",
    badge: "/app/badge-96.png",
    tag: news.tag,
    vibrate: [200, 100, 200],
    data: { url: news.url, id: news.tag }
  });
  // The small number on the picture of the app, where the phone has one.
  const count = news.unread && self.navigator.setAppBadge ? self.navigator.setAppBadge(news.unread).catch(() => undefined) : undefined;
  event.waitUntil(Promise.all([show, count]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url, id } = event.notification.data || {};
  const goal = new URL(url || "/notifications", self.location.origin);
  if (goal.origin !== self.location.origin) return;
  // The page marks it as read when it opens.
  if (/^[a-f\d]{24}$/.test(id || "")) goal.searchParams.set("news", id);

  const open = async () => {
    const windows = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter((each) => each.frameType === "top-level");
    const window = windows.find((each) => each.focused) || windows.find((each) => each.visibilityState === "visible") || windows[0];
    if (!window) return self.clients.openWindow(goal.href);
    // The page goes there by itself, so that it can ask first about changes that are not saved.
    window.postMessage({ type: "shoppilot-open", path: goal.pathname + goal.search });
    return window.focus();
  };
  event.waitUntil(open());
});
