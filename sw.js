/* Offline support. Online visitors always get your newest files;
   the saved copy is used only when the internet is slow or missing. */
// The cache name includes the site's address, so other GitHub Pages sites on your account are left alone
const PREFIX = `msc-shelf:${self.registration.scope}:`;
const CACHE = `${PREFIX}v4`;
const CORE = [
  "./", "index.html", "style.css", "data.js", "core.js", "library.js", "companion.js", "profile.js", "app.js", "pwa.js",
  "room.css", "scenes.js", "soundlab.js", "room.js",
  "scenes/rain.jpg", "scenes/fire.jpg", "scenes/ocean.jpg", "scenes/aurora.jpg", "scenes/forest.jpg", "scenes/space.jpg",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

// Some hosts redirect pages; a redirected copy can't be replayed, so store a clean one
const clean = (response) => response.redirected
  ? new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers })
  : response;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async (path) => {
      const response = await fetch(path, { cache: "reload" });
      if (!response.ok) throw new Error(`Could not save ${path}`);
      await cache.put(path, clean(response));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  url.search = "";
  const saved = () => cache.match(url.href).then((hit) => hit || (request.mode === "navigate" ? cache.match("index.html") : undefined));
  const fromNetwork = fetch(request.url, { cache: "no-cache", credentials: "same-origin" }).then(async (response) => {
    const copy = clean(response);
    if (copy.ok) await cache.put(url.href, copy.clone());
    return copy;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(saved).then((hit) => hit || fromNetwork);
  try {
    const response = await Promise.race([fromNetwork, slow]);
    return response.ok ? response : (await saved()) || response;
  } catch {
    return (await saved()) || Response.error();
  }
}

async function fonts(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  // Your own video and sound clips go straight to the internet (they load in pieces)
  if (new URL(request.url).pathname.includes("/media/")) return;
  if (request.url.startsWith(self.registration.scope)) event.respondWith(networkFirst(request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(new URL(request.url).hostname)) event.respondWith(fonts(request));
  // Google Drive requests go straight to the internet
});
