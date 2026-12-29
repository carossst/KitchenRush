/* sw.js - Service Worker for Kitchen Rush */
/* Kitchen Rush */

const SW_VERSION = (() => {
  try {
    const v = new URL(self.location.href).searchParams.get("v");
    const s = String(v || "").trim();
    if (!s) return "dev";
    if (!/^[a-zA-Z0-9._-]{1,32}$/.test(s)) return "dev";
    return s;
  } catch (_) {
    return "dev";
  }
})();

const CACHE_PREFIX = "kr";
const CACHE_NAME = `${CACHE_PREFIX}-cache-v2-${SW_VERSION}`;

self.addEventListener("message", (event) => {
  // The page sends this only when the player taps "Reload" on the update notice, never during a match.
  const type = event.data?.type;
  if (type === "SKIP_WAITING" || type === "ACTIVATE") self.skipWaiting();
});

const ASSET_GROUPS = {
  shell: [
    "./",
    "./index.html",
    "./classic.html",
    "./classic-fr.html",
    "./style.css",
    "./manifest.json",
    "./fr.html",
    "./manifest.fr.json"
  ],
  appScripts: [
    "./config.js",
    "./wording.js",
    "./wording-fr.js",
    "./wording-dom.js",
    "./config-boot.js",
    "./analytics.js",
    "./storage.js",
    "./storage-ux.js",
    "./storage-premium.js",
    "./storage-runs.js",
    "./game.js",
    "./audio.js",
    "./fx.js",
    "./characters.js",
    "./share-card.js",
    "./duel.js",
    "./fight-engine.js",
    "./fight.js",
    "./ui-overlays.js",
    "./ui-modals.js",
    "./ui-sharing.js",
    "./ui-screens.js",
    "./ui.js",
    "./pwa.js",
    "./email.js",
    "./main.js",
    "./splash/characters.js",
    "./splash/splash-engine.js",
    "./splash/splash-audio.js",
    "./splash/splash.js"
  ],
  sharedPages: [
    "./success.html",
    "./404.html",
    "./press.html",
    "./privacy.html",
    "./terms.html",
    "./footer.js",
    "./success.js",
    "./page-404.js"
  ],
  icons: [
    "./icons/kr-favicon.svg",
    "./icons/kr-favicon.ico",
    "./icons/kr-icon-32x32.png",
    "./icons/kr-icon-152x152.png",
    "./icons/kr-icon-180x180.png",
    "./icons/kr-icon-192x192.png",
    "./icons/kr-icon-192x192-maskable.png",
    "./icons/kr-icon-512x512.png",
    "./icons/kr-icon-512x512-maskable.png",
    "./icons/kr-icon-512x512-rond.png"
  ]
};

const ASSETS_TO_CACHE = Array.from(
  new Set([]
    .concat(ASSET_GROUPS.shell)
    .concat(ASSET_GROUPS.appScripts)
    .concat(ASSET_GROUPS.sharedPages)
    .concat(ASSET_GROUPS.icons))
);

const CRITICAL_ASSETS = []
  .concat(ASSET_GROUPS.shell)
  .concat(ASSET_GROUPS.appScripts);

// Install: cache app shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const results = await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (url) => {
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) throw new Error(`${url}: ${res.status}`);
          await cache.put(url, res);
        })
      );

      const okByUrl = new Map();
      for (let i = 0; i < ASSETS_TO_CACHE.length; i++) {
        okByUrl.set(ASSETS_TO_CACHE[i], results[i]?.status === "fulfilled");
      }
      const criticalOk = CRITICAL_ASSETS.every((u) => okByUrl.get(u) === true);
      if (!criticalOk) throw new Error("Incomplete offline cache");
      // No skip-waiting call here: taking over at once made open pages reload by themselves, even mid-match.
      // Code files are fetched network-first below, so the next page load already gets the new version;
      // the new worker takes over when every tab is closed, or when the player taps "Reload".
    })()
  );
});

// Activate: clean old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(`${CACHE_PREFIX}-`) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

function isStripeRequest(href) {
  return href.includes("stripe.com") || href.includes("buy.stripe.com");
}

// Refresh app code online and keep cached assets available offline.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  if (isStripeRequest(url.href)) return;
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const refresh = req.mode === "navigate" || /\.(?:js|css|html)$/.test(url.pathname);
      const cached = await cache.match(req);
      if (cached && !refresh) return cached;

      try {
        const res = await fetch(req, { cache: "reload" });
        if (res && res.ok) {
          try { await cache.put(req, res.clone()); } catch (_) { /* Online response remains usable. */ }
        }
        return res;
      } catch (_) {
        if (cached) return cached;
        if (req.mode === "navigate") {
          const shell = await cache.match(url.pathname.endsWith("/classic-fr.html") ? "./classic-fr.html" : url.pathname.endsWith("/classic.html") ? "./classic.html" : "./index.html");
          return shell || new Response("Offline", { status: 503 });
        }
        return new Response("", { status: 504 });
      }
    })()
  );
});
