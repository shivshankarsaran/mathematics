/* Offline support. Online visitors always get your newest files;
   the saved copy is used only when the internet is slow or missing. */
// The cache name includes the site's address, so other GitHub Pages sites on your account are left alone
const PREFIX = `adhyayan:${self.registration.scope}:`;
const LEGACY = `msc-shelf:${self.registration.scope}:`; // saved copies from before the rename
const CACHE = `${PREFIX}v19`;
// Sounds and video clips the visitor saved for offline use. A separate name, so updating the app never wipes them.
const MEDIA = `adhyayan-media:${self.registration.scope}`;
const CORE = [
  "./", "index.html", "style.css", "data.js", "core.js", "flip.js", "library.js", "companion.js", "exams.js", "notify.js", "attendance.js", "register.js", "profile.js", "app.js", "counter.js", "pwa.js",
  "room.css", "profile.css", "attendance.css", "scenes.js", "soundlab.js", "room.js",
  "scenes/tokyo.jpg", "scenes/nyc.jpg", "scenes/autumn.jpg", "scenes/garden.jpg", "scenes/winter.jpg",
  "scenes/fire.jpg", "scenes/ocean.jpg", "scenes/aurora.jpg", "scenes/space.jpg",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"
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
    await Promise.all(names.filter((n) => (n.startsWith(PREFIX) && n !== CACHE) || n.startsWith(LEGACY)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const url = new URL(request.url);
  url.search = "";
  const cache = await caches.open(/\/sounds\/[^/]+$/.test(url.pathname) ? MEDIA : CACHE);
  const saved = () => cache.match(url.href).then((hit) => hit || (request.mode === "navigate" ? caches.open(CACHE).then((main) => main.match("index.html")) : undefined));
  const fromNetwork = fetch(request.url, { cache: "no-cache", credentials: "same-origin" }).then(async (response) => {
    const copy = clean(response);
    if (copy.status === 200) await cache.put(url.href, copy.clone()).catch(() => {}); // partial (206) answers cannot be stored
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

// A saved video clip, handed out in pieces the way a video player asks for them
async function savedClip(request) {
  const media = await caches.open(MEDIA);
  const url = new URL(request.url);
  url.search = "";
  const hit = await media.match(url.href);
  if (!hit) return fetch(request);
  const range = request.headers.get("range");
  const found = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!found) return hit;
  const body = await hit.arrayBuffer();
  const size = body.byteLength;
  const start = found[1] === "" ? Math.max(0, size - Number(found[2])) : Number(found[1]);
  const end = found[1] === "" || found[2] === "" ? size - 1 : Math.min(Number(found[2]), size - 1);
  if (!(start <= end && start < size)) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(body.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
    "Content-Type": hit.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" } });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const path = new URL(request.url).pathname;
  const inScope = request.url.startsWith(self.registration.scope);
  // Your own media goes straight to the internet
  if (path.includes("/media/")) return;
  // Video clips: a saved copy if there is one, otherwise the internet (video loads in pieces, so they are never saved automatically)
  if (/\.(mp4|webm)$/i.test(path)) { if (inScope) event.respondWith(savedClip(request)); return; }
  if (request.headers.has("range")) return; // partial requests are left to the browser
  if (inScope) event.respondWith(networkFirst(request));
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
