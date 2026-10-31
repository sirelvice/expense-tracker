/* This template is filled by build-offline.mjs after next build. */
const CACHE_PREFIX = "spendwise-offline-";
const CACHE_NAME = /* CACHE_NAME */ "";
const ASSETS = /* ASSETS */ [];
const SHELL = "/spendwise-offline.html";
const assetPaths = new Set(ASSETS);

async function prepareOffline() {
  const cache = await caches.open(CACHE_NAME);
  const present = await Promise.all(ASSETS.map((path) => cache.match(path)));
  if (present.some((response) => !response)) {
    await cache.addAll(
      ASSETS.map(
        (path) =>
          new Request(path, { cache: "reload", credentials: "same-origin" }),
      ),
    );
  }
  const shell = await cache.match(SHELL);
  if (
    !shell ||
    !(await shell.text()).includes(
      `name="spendwise-offline-cache" content="${CACHE_NAME}"`,
    )
  ) {
    throw new Error("The cached shell belongs to a different build.");
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    prepareOffline().catch(async (error) => {
      await caches.delete(CACHE_NAME);
      throw error;
    }),
  );
  // Let updates wait until existing tabs close. Never reload an unfinished entry.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "PREPARE_OFFLINE") return;
  event.waitUntil(
    prepareOffline().then(
      () => event.ports[0]?.postMessage({ ready: true }),
      () => event.ports[0]?.postMessage({ ready: false }),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/") {
    // Keep the HTML and JS on the same build until a prepared update activates.
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const shell = await cache.match(SHELL);
        if (!shell) return fetch(request);
        // A local production test may be followed by next dev on the same origin.
        if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 1500);
          try {
            const probe = await fetch(new URL("/", url.origin), {
              method: "HEAD",
              cache: "no-store",
              signal: controller.signal,
            });
            if (probe.headers.get("X-Spendwise-Mode") === "development")
              return fetch(request);
          } catch {
            /* The cached app remains usable without the local server. */
          } finally {
            clearTimeout(timeout);
          }
        }
        return shell;
      }),
    );
    return;
  }
  if (assetPaths.has(url.pathname)) {
    event.respondWith(
      caches
        .open(CACHE_NAME)
        .then(
          async (cache) => (await cache.match(url.pathname)) || fetch(request),
        ),
    );
  }
  // Other routes, RSC requests, and external requests use normal networking.
});
