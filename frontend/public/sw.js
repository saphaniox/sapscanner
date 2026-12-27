const APP_VERSION = "2026.11.16.1";
const SHARED_CACHE = "sapscanner-shared";
const SHARED_KEY = "/__shared-file";
const PAGE_CACHE = `sapscanner-pages-${APP_VERSION}`;
const ASSET_CACHE = `sapscanner-assets-${APP_VERSION}`;

const CORE_ROUTES = [
  "/",
  "/scan",
  "/recent",
  "/compress",
  "/files",
  "/tools",
  "/settings",
  "/open",
  "/ai",
  "/trash",
  "/auth",
  "/account",
];

const CORE_ASSETS = ["/manifest.webmanifest", "/icon-512.png", "/favicon.png"];
const CACHE_PREFIXES = ["sapscanner-pages-", "sapscanner-assets-", "sapscanner-runtime-"];

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all([warmOfflineCache(), self.skipWaiting()]).catch(() => undefined));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
    return;
  }

  if (event.data?.type === "WARM_OFFLINE_CACHE") {
    event.waitUntil(
      warmOfflineCache().then(
        (ready) =>
          ready && sendMessageToClients({ type: "OFFLINE_CACHE_READY", version: APP_VERSION }),
      ),
    );
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGE_CACHE, ASSET_CACHE, SHARED_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)))
          .filter((key) => !keep.has(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
      await sendMessageToClients({ type: "SW_ACTIVATED", version: APP_VERSION });
    })(),
  );
});

async function warmOfflineCache() {
  const pageCache = await caches.open(PAGE_CACHE);
  const assetCache = await caches.open(ASSET_CACHE);

  const pages = await Promise.allSettled(
    CORE_ROUTES.map((url) =>
      fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then((response) => {
        if (response.ok) return pageCache.put(url, response);
        throw new Error("Offline resource unavailable");
      }),
    ),
  );

  const assets = await Promise.allSettled(
    CORE_ASSETS.map((url) =>
      fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then((response) => {
        if (response.ok) return assetCache.put(url, response);
        throw new Error("Offline resource unavailable");
      }),
    ),
  );
  return [...pages, ...assets].every((result) => result.status === "fulfilled");
}

async function sendMessageToClients(message) {
  const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  clientList.forEach((client) => client.postMessage(message));
}

function offlinePageResponse() {
  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>SapScanner offline</title>
    <style>
      :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #101820; color: #f8fafc; }
      main { width: min(92vw, 440px); border: 1px solid rgb(255 255 255 / 0.14); border-radius: 18px; padding: 28px; background: rgb(255 255 255 / 0.06); box-shadow: 0 24px 80px rgb(0 0 0 / 0.35); }
      h1 { margin: 0; font-size: 1.45rem; line-height: 1.2; }
      p { margin: 12px 0 0; color: #cbd5e1; line-height: 1.55; }
      nav { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
      a { color: #04111a; background: #79e0c3; border-radius: 10px; padding: 10px 14px; text-decoration: none; font-weight: 700; }
      a.secondary { color: #f8fafc; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.16); }
    </style>
  </head>
  <body>
    <main>
      <h1>SapScanner is offline</h1>
      <p>Your cached screens and documents are still available. Actions that need the server will continue after your connection returns.</p>
      <nav>
        <a href="/">Open scanner</a>
        <a class="secondary" href="/settings">Settings</a>
      </nav>
    </main>
  </body>
</html>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
      status: 200,
    },
  );
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const url = new URL(request.url);
    return (
      (await cache.match(request)) ||
      (await cache.match(url.pathname)) ||
      (await cache.match("/")) ||
      offlinePageResponse()
    );
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok || response.type === "opaque") {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (
    event.request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname === "/open"
  ) {
    event.respondWith(handleSharedFile(event.request));
    return;
  }

  if (event.request.method !== "GET") return;

  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin) return;
  if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) return;

  const acceptsHtml = event.request.headers.get("accept")?.includes("text/html");
  if (event.request.mode === "navigate" || acceptsHtml) {
    event.respondWith(networkFirstPage(event.request));
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirstAsset(event.request));
  }
});

async function handleSharedFile(request) {
  try {
    const form = await request.formData();
    const file = form.get("file") || form.get("files");
    if (file && typeof file !== "string") {
      const cache = await caches.open(SHARED_CACHE);
      await cache.put(
        SHARED_KEY,
        new Response(file, {
          headers: {
            "content-type": file.type || "application/octet-stream",
            "x-filename": file.name || "Shared document",
          },
        }),
      );
    }
  } catch {
    // The viewer will show its normal file picker if share handoff fails.
  }

  return Response.redirect("/open?shared=1", 303);
}

function isStaticAsset(pathname) {
  return /\.(js|css|woff2?|png|jpe?g|svg|webmanifest|mjs|wasm|ico)$/i.test(pathname);
}

self.addEventListener("push", (event) => {
  let payload = {
    title: "SapScanner",
    body: "You have a new notification.",
    url: "/settings",
  };

  try {
    payload = { ...payload, ...event.data?.json() };
  } catch {
    payload.body = event.data?.text() || payload.body;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon-512.png",
      badge: "/favicon.png",
      data: { url: payload.url || "/settings" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/settings";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    }),
  );
});
