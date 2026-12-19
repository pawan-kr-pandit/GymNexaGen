self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open("gymnexagen-v2")
      .then((c) =>
        c.addAll([
          "/",
          "/app.js",
          "/app.css",
          "/font.woff2",
          "/192.png",
          "/512.png",
          "/app.webmanifest",
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete("gymnexagen-v1"));
});
