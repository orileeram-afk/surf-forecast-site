// Service worker: lets the site open as an app and show the last forecast without signal.
// Pages: network first (fresh data when there is signal), cached copy when offline.
// Static files (CSS, JS, icons): cache first (they change rarely; the ?v= query busts the cache).
// Nothing from other origins is cached, and no personal data exists on the site.

const CACHE = "ori-forecast-v14";
const SHELL = ["static/style.css", "static/app.js", "static/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // forecast pages: network first, fall back to the last copy we saw
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(req.url.split("?")[0]) || Response.error()))
    );
    return;
  }

  if (req.url.includes("/static/")) {
    // static assets: cache first
    e.respondWith(
      caches.match(req).then((hit) =>
        hit || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
      )
    );
  }
});
