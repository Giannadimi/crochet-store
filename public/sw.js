/* Jasmine Crochet service worker — offline fallback + static asset caching.
 * Bump VERSION when you change this file's caching logic or the precache list.
 */
const VERSION = "v6";
const PAGES = `jc-pages-${VERSION}`;
const ASSETS = `jc-assets-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = ["/", "/el", OFFLINE_URL, `/el${OFFLINE_URL}`, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      // Cache individually so one failure doesn't abort the install.
      await Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url, request) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    ["style", "script", "font", "image"].includes(request.destination)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Stripe, fonts CDN, etc.
  if (/^\/(api|_vercel)\//.test(url.pathname)) return; // never cache API/webhooks or visitor statistics
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return; // Next.js flight data

  // Pages: network-first, fall back to cache, then the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preload = await event.preloadResponse;
          const response = preload || (await fetch(request));
          // Don't cache pages with personal data (confirmation, order tracker, studio).
          const isPrivate = ["/checkout", "/orders", "/admin"].some((p) => url.pathname.replace(/^\/el(?=\/)/, "").startsWith(p));
          if (response.ok && !isPrivate) {
            const cache = await caches.open(PAGES);
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(PAGES);
          return (
            (await cache.match(request, { ignoreSearch: true })) ||
            (await cache.match(/^\/el(\/|$)/.test(url.pathname) ? `/el${OFFLINE_URL}` : OFFLINE_URL)) ||
            new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } })
          );
        }
      })(),
    );
    return;
  }

  // Static assets: cache-first (Next.js hashes filenames, so they're immutable).
  if (isStaticAsset(url, request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return Response.error();
        }
      })(),
    );
  }
});
