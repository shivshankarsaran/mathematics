/* Offline support. Online visitors always get your newest files;
   the saved copy is used only when the internet is slow or missing. */
// The cache name includes the site's address, so other GitHub Pages sites on your account are left alone
const PREFIX = `msc-shelf:${self.registration.scope}:`;
const CACHE = `${PREFIX}v7`;
const CORE = [
  "./", "index.html", "style.css", "data.js", "core.js", "library.js", "companion.js", "exams.js", "notify.js", "attendance.js", "profile.js", "app.js", "counter.js", "pwa.js",
  "room.css", "scenes.js", "soundlab.js", "room.js",
  "scenes/tokyo.jpg", "scenes/nyc.jpg", "scenes/autumn.jpg", "scenes/garden.jpg", "scenes/winter.jpg",
  "scenes/fire.jpg", "scenes/ocean.jpg", "scenes/aurora.jpg", "scenes/space.jpg",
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
  // Video clips and your own media go straight to the internet (video loads in pieces, which a saved copy can't do)
  const path = new URL(request.url).pathname;
  if (path.includes("/media/") || /\.(mp4|webm)$/i.test(path)) return;
  if (request.url.startsWith(self.registration.scope)) event.respondWith(networkFirst(request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(new URL(request.url).hostname)) event.respondWith(fonts(request));
  // Google Drive requests go straight to the internet
});

// Tapping a reminder brings the app to the front
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./#planner", self.registration.scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const mine = open.find((c) => c.url.startsWith(self.registration.scope));
    if (mine) {
      await mine.focus();
      if ("navigate" in mine) await mine.navigate(target).catch(() => {});
    } else {
      await self.clients.openWindow(target);
    }
  })());
});
