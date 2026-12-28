/* Install as an app, and offline support */
"use strict";
(() => {
  const { $, el, icon, store, toast, device } = App;
  const WEEK = 7 * 864e5;
  let installed = false;

  const available = () => device.secure && !installed && !device.standalone() && (device.mobile || !!window.__installEvent);
  const snoozed = () => Date.now() - store.get("install-dismissed", 0) < WEEK;

  function paint() {
    document.querySelectorAll("[data-install]").forEach((b) => (b.hidden = !available()));
    $("installNow").textContent = window.__installEvent ? "Install app" : "Show me how";
    if (window.__installEvent) {
      $("installSteps").hidden = true;
      $("installNow").hidden = false;
      $("installLater").textContent = "Not now";
    }
    if (!available()) $("installSheet").hidden = true;
  }

  function open() {
    if (!available()) return;
    $("installTitle").textContent = `Install ${SITE.name}`;
    $("installNow").hidden = false;
    $("installSteps").hidden = true;
    $("installLater").textContent = "Not now";
    $("installSheet").hidden = false;
    paint();
  }

  function dismiss() {
    $("installSheet").hidden = true;
    store.set("install-dismissed", Date.now());
  }

  async function promptInstall() {
    const request = window.__installEvent;
    if (!request) return false;
    request.prompt();
    const choice = await request.userChoice;
    window.__installEvent = null; // each event can be used only once
    if (choice.outcome === "accepted") { installed = true; $("installSheet").hidden = true; }
    else dismiss();
    paint();
    return true;
  }
  $("installNow").addEventListener("click", async () => {
    if (await promptInstall()) return;
    $("installSteps").replaceChildren(...device.installSteps().map((text) => el("li", {}, text)));
    $("installSteps").hidden = false;
    $("installNow").hidden = true;
    $("installLater").textContent = "Got it";
  });
  $("installLater").addEventListener("click", dismiss);
  document.querySelectorAll("[data-install]").forEach((b) => b.addEventListener("click", open));

  // Offered on phones and tablets, but never on top of the profile setup
  function offer() {
    if (device.mobile && !snoozed() && App.profile() && $("installSheet").hidden && !document.querySelector("dialog[open]")) open();
  }
  window.addEventListener("installready", () => {
    installed = false;
    paint();
    offer();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    window.__installEvent = null;
    paint();
    toast(`${SITE.name} installed`);
  });

  /* ---------- Working without internet ---------- */
  let scopeUrl = new URL("./", location.href).href;
  const mediaName = () => `adhyayan-media:${scopeUrl}`;
  const mediaFiles = () => {
    const sounds = [...new Set(Object.values(App.room?.sounds || {}).map((s) => s.file).filter(Boolean))].map((f) => `sounds/${f}.m4a`);
    const videos = (App.room?.scenes || []).map((s) => s.video).filter(Boolean);
    return { sounds, videos };
  };
  const absolute = (path) => new URL(path, scopeUrl).href;
  async function offlineStatus() {
    const { sounds, videos } = mediaFiles();
    const out = { app: false, sounds: 0, videos: 0, soundTotal: sounds.length, videoTotal: videos.length, worker: false };
    if (!("caches" in window) || !device.secure) return out;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.scope) scopeUrl = reg.scope;
      out.worker = !!reg?.active;
      const prefix = `adhyayan:${scopeUrl}:`;
      for (const name of (await caches.keys()).filter((n) => n.startsWith(prefix))) {
        if (await (await caches.open(name)).match(absolute("index.html"))) out.app = true;
      }
      const media = await caches.open(mediaName());
      for (const path of sounds) if (await media.match(absolute(path))) out.sounds++;
      for (const path of videos) if (await media.match(absolute(path))) out.videos++;
    } catch { /* the page still works, it just cannot tell */ }
    return out;
  }

  // Sounds and scene videos save themselves in the background, one file at a time, so the focus room
  // works without internet. Nothing to tap. Skipped on Data Saver, and tried again later if it was cut short.
  let saving = false;
  async function saveMedia() {
    if (saving || !device.secure || !("caches" in window) || !navigator.onLine || navigator.connection?.saveData) return false;
    saving = true;
    let complete = true;
    try {
      const { sounds, videos } = mediaFiles();
      const media = await caches.open(mediaName());
      for (const path of [...videos, ...sounds]) {
        const url = absolute(path);
        if (await media.match(url)) continue;
        const response = await fetch(url, { cache: "reload" });
        if (response.status !== 200) throw new Error(`Could not save ${path}`);
        await media.put(url, response);
      }
    } catch (error) {
      complete = false;
      console.warn(error);
    }
    saving = false;
    return complete;
  }
  const quietly = () => setTimeout(() => saveMedia(), 0);

  window.addEventListener("online", () => { toast("Back online"); quietly(); });
  window.addEventListener("offline", () => toast("You are offline. The app keeps working. Drive files need internet."));
  // A link to the internet cannot open without it: say so instead of showing a browser error page
  document.addEventListener("click", (event) => {
    if (navigator.onLine) return;
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    let target;
    try { target = new URL(link.href); } catch { return; }
    if (/^https?:$/.test(target.protocol) && target.origin !== location.origin) {
      event.preventDefault();
      toast("You are offline. This link opens when you are back online.");
    }
  }, true);

  paint();
  setTimeout(offer, 1800);
  window.addEventListener("shelf:ready", () => setTimeout(offer, 1500));

  App.offline = { status: offlineStatus, save: saveMedia };
  if ("serviceWorker" in navigator && device.secure) {
    navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline support unavailable", error));
    // Once the app itself is saved and the first screen has had its moment, fetch the sounds and videos
    navigator.serviceWorker.ready.then(() => setTimeout(() => saveMedia(), 8000)).catch(() => {});
  }
})();
