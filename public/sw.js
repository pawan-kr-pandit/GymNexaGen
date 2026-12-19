self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open("gymnexagen-v11")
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
  event.waitUntil(
    Promise.all(
      [
        "gymnexagen-v1",
        "gymnexagen-v2",
        "gymnexagen-v3",
        "gymnexagen-v4",
        "gymnexagen-v5",
        "gymnexagen-v6",
        "gymnexagen-v7",
        "gymnexagen-v8",
        "gymnexagen-v9",
        "gymnexagen-v10",
      ].map((key) => caches.delete(key)),
    ),
  );
});
