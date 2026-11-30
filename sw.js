// Kitchen Rush application shell. Versioned registration prevents stale JS/CSS after deploys.
const VERSION = new URL(self.location.href).searchParams.get("v") || "1";
const CACHE = "kr-shell-" + VERSION;
const FILES = ["./","./index.html","./fr.html","./manifest.json","./manifest.fr.json","./style.css","./config.js","./wording.js","./wording-fr.js","./wording-dom.js","./config-boot.js","./analytics.js","./storage.js","./storage-ux.js","./storage-premium.js","./storage-runs.js","./game.js","./audio.js","./fx.js","./characters.js","./share-card.js","./duel.js","./ui-overlays.js","./ui-modals.js","./ui-sharing.js","./ui-screens.js","./ui.js","./pwa.js","./email.js","./main.js","./rally-progress.js","./manifest-us.json","./rally.css","./rally-config.js","./rally-rules.js","./rally-view.js","./rally-app.js","./rally-feedback.js","./icons/kr-favicon.svg","./icons/kr-icon-192x192.png","./icons/kr-icon-512x512.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE") void self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("kr-shell-") && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  const path = url.pathname.replace(self.registration.scope.replace(location.origin, ""), "./");
  if (!FILES.includes(path) && !(event.request.mode === "navigate" && url.pathname === new URL("./", self.registration.scope).pathname)) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    if (event.request.mode === "navigate") return (await cache.match("./index.html")) || fetch(event.request);
    return fetch(event.request);
  }));
});