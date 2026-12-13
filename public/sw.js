// Shows an alert when the shop calls, even with the phone locked.
const note = "/__ticket";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
async function read() {
  const r = await (await caches.open("nouba")).match(note);
  return r ? r.json() : null;
}
async function alertUser() {
  const n = await read();
  let title = "Nouba · نوبة",
    body = n ? n.openit : "";
  if (n) {
    title = n.name;
    try {
      const r = await fetch("/api/" + n.key, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "peek",
          id: crypto.randomUUID(),
          token: n.token,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const s = await r.json();
      const line = n[s.state === "waiting" ? "soon" : s.state];
      if (r.ok && line) {
        title = (s.n ? "A" + s.n + " · " : "") + line;
        body =
          n.name +
          (s.state === "called"
            ? " · " + n.desk + " " + s.desk
            : s.state === "waiting"
              ? " · " + n.ahead + ": " + s.ahead
              : "");
      }
    } catch {
      // No answer: the general message is still better than silence.
    }
  }
  await self.registration.showNotification(title, {
    body,
    icon: "/icon-192.png",
    badge: "/badge.png",
    tag: "nouba",
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300],
    lang: n ? n.lang : "",
    dir: n && n.lang.startsWith("ar") ? "rtl" : "ltr",
  });
}
self.addEventListener("push", (e) => e.waitUntil(alertUser()));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const n = await read();
      const path = n ? "/ticket/" + n.key : "/";
      for (const c of await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      }))
        if (new URL(c.url).pathname === path) return c.focus();
      return self.clients.openWindow(n ? path + "#" + n.token : path);
    })(),
  );
});
