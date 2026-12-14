const CACHE_NAME = "nodeshell-static-v2";
const CACHE_PREFIX = "nodeshell-static-";
const STATIC_PATHS = new Set(["/icon.svg", "/manifest.webmanifest"]);

function isValidStaticResponse(pathname, response) {
  if (!response || !response.ok) return false;
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("text/html")) return false;
  if (pathname.endsWith(".js") || pathname.endsWith(".mjs")) {
    return contentType.includes("javascript") || contentType.includes("ecmascript");
  }
  if (pathname.endsWith(".css")) {
    return contentType.includes("text/css");
  }
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll([...STATIC_PATHS])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode === "navigate") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  const isStaticAsset = STATIC_PATHS.has(url.pathname) || url.pathname.startsWith("/_next/static/");
  if (!isStaticAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) {
      if (isValidStaticResponse(url.pathname, cached)) {
        return cached;
      }
      await cache.delete(request);
    }

    const response = await fetch(request);
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (url.pathname.startsWith("/_next/static/") && contentType.includes("text/html")) {
      return new Response("", {
        status: 404,
        statusText: "Chunk Not Found",
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (response.type === "basic" && isValidStaticResponse(url.pathname, response)) {
      const copy = response.clone();
      await cache.put(request, copy).catch(() => undefined);
    }
    return response;
  })());
});
