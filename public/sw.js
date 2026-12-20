// Sentenco's service worker. It does one thing: when Vercel can't serve a page (a 5xx error, or no answer),
// it shows our own "Sentenco will be right back" page (down.html) instead of Vercel's plain error text.
// Everything else goes to the network as usual. Nothing of the app is cached, so a release is never held back.
const CACHE = "sentenco-down-v1";
const KEEP = ["/down.html", "/errors/down.jpg", "/logo-sentenco.png", "/favicon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KEEP)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const down = () => caches.match("/down.html").then((r) => r || Response.error());

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pages: our page when the site is down.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((r) => (r.status >= 500 ? down() : r)).catch(down));
    return;
  }
  // The few files down.html needs, from the network when it works, else from the saved copy.
  if (KEEP.includes(url.pathname)) {
    e.respondWith(fetch(req).then((r) => (r.ok ? r : caches.match(url.pathname).then((c) => c || r))).catch(() => caches.match(url.pathname).then((c) => c || Response.error())));
  }
});
