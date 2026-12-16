const CACHE_NAME = "nodeshell-share-c8a4c9b36dbf";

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
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(["/share", "/share/icon-192.png", "/share/icon-512.png", "/share/manifest.webmanifest"]);
    const shell = await cache.match("/share");
    if (!shell) return;
    const html = await shell.text();
    const assets = [...new Set(
      [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)]
        .map((match) => match[1].replaceAll("&amp;", "&")),
    )];
    await Promise.all(assets.map(async (assetPath) => {
      try {
        const res = await fetch(assetPath);
        const pathname = new URL(assetPath, self.location.origin).pathname;
        if (res.type === "basic" && isValidStaticResponse(pathname, res)) {
          await cache.put(assetPath, res);
        }
      } catch {
        // Ignore transient asset fetch errors during install
      }
    }));
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith("nodeshell-share-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)),
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate" && (url.pathname === "/share" || url.pathname === "/share/")) {
    event.respondWith(fetch(request).then(async (response) => {
      if (response.ok) {
        const copy = response.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put("/share", copy).catch(() => undefined);
      }
      return response;
    }).catch(async () => (await caches.match("/share")) || Response.error()));
    return;
  }

  if (url.pathname.startsWith("/share/icon-") || url.pathname === "/share/manifest.webmanifest" || url.pathname.startsWith("/_next/static/")) {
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
  }
});
