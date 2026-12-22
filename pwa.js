/* Install as an app, and offline support */
"use strict";
(() => {
  const { $, el, icon, store, toast, device } = App;
  const WEEK = 7 * 864e5;
  let installed = false;

  const available = () => device.secure && !installed && !device.standalone() && (device.mobile || !!window.__installEvent);
  const snoozed = () => Date.now() - store.get("install-dismissed", 0) < WEEK;

  function paint() {
    paintApp();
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
  let busy = null; // { done, total } while saving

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

  async function saveMedia() {
    if (busy) return;
    const { sounds, videos } = mediaFiles();
    const all = [...sounds, ...videos];
    busy = { done: 0, total: all.length };
    paintApp();
    try {
      const media = await caches.open(mediaName());
      for (const path of all) {
        const url = absolute(path);
        if (!(await media.match(url))) {
          const response = await fetch(url, { cache: "reload" });
          if (response.status !== 200) throw new Error(`Could not save ${path}`);
          await media.put(url, response);
        }
        busy.done++;
        paintApp();
      }
      toast("Sounds and videos saved for offline use");
    } catch (error) {
      toast(navigator.onLine ? "Could not save everything. Try again in a moment." : "You went offline. Try again when you are connected.");
      console.warn(error);
    }
    busy = null;
    paintApp();
  }
  async function removeMedia() {
    if (!window.confirm("Remove the saved sounds and videos from this device? You can save them again any time.")) return;
    await caches.delete(mediaName()).catch(() => {});
    toast("Saved sounds and videos removed");
    paintApp();
  }

  let painting = 0;
  async function paintApp() {
    const install = $("appInstall"), offline = $("appOffline");
    if (!install || !offline) return;
    const turn = ++painting;
    const status = await offlineStatus();
    if (turn !== painting) return;

    // Install
    const asApp = device.standalone() || installed;
    install.replaceChildren(...[
      el("h3", {}, asApp ? "You are using the app" : `Install ${SITE.name}`),
      asApp
        ? el("p", { class: "app-state" }, icon("check"), el("span", {}, `${SITE.name} is installed. Open it from your home screen or app list.`))
        : el("p", {}, "It opens full screen from your home screen, like any other app, and works without internet."),
      !asApp && !device.secure && el("p", { class: "note" }, "Installing needs a secure address (https). GitHub Pages gives you that automatically."),
      !asApp && device.secure && (window.__installEvent
        ? el("div", { class: "form-row" }, el("button", { type: "button", class: "btn btn-solid", "data-fk": "app-install", onclick: promptInstall }, icon("install"), "Install app"))
        : el("ol", {}, device.installSteps().map((text) => el("li", {}, text))))].filter(Boolean));

    // Offline
    const left = status.soundTotal - status.sounds + status.videoTotal - status.videos;
    const any = status.sounds + status.videos > 0;
    const fact = (label, ok, text) => el("li", {}, el("span", {}, label), el("b", { class: ok ? "ok" : "todo" }, text));
    offline.replaceChildren(...[
      el("h3", {}, "Use it without internet"),
      el("p", {}, "Your papers list, planner, attendance, notes and timer all work offline, because they live on this device. Google Drive files need internet."),
      el("ul", { class: "app-facts" },
        fact("The app and its screens", status.app, status.app ? "Saved" : device.secure ? "Not saved yet" : "Needs https"),
        fact("Study sounds", status.sounds === status.soundTotal, `${status.sounds} of ${status.soundTotal} saved`),
        fact("Scene videos", status.videos === status.videoTotal, `${status.videos} of ${status.videoTotal} saved`)),
      !status.app && device.secure && el("p", { class: "note" }, "Keep the app open with internet for a few seconds and it saves itself."),
      busy && el("progress", { class: "app-progress", max: String(busy.total), value: String(busy.done), "aria-label": "Saving sounds and videos" }),
      busy && el("p", { class: "note", role: "status" }, `Saving ${busy.done} of ${busy.total}…`),
      !busy && el("div", { class: "form-row" },
        left > 0 && el("button", { type: "button", class: "btn btn-solid", "data-fk": "app-save", disabled: !device.secure || !("caches" in window), onclick: saveMedia }, icon("download"), "Save sounds and videos"),
        any && el("button", { type: "button", class: "btn btn-quiet", "data-fk": "app-remove", onclick: removeMedia }, icon("trash"), "Remove them")),
      !busy && left > 0 && el("p", { class: "note" }, "About 15 MB. Wi-Fi is best. Without it the focus room still shows its pictures and plays its built-in sounds.")].filter(Boolean));
  }

  window.addEventListener("hashchange", paintApp);
  window.addEventListener("online", () => { toast("Back online"); paintApp(); });
  window.addEventListener("offline", () => { toast("You are offline. The app keeps working. Drive files need internet."); paintApp(); });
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
  window.addEventListener("shelf:ready", () => { paintApp(); setTimeout(offer, 1500); });

  if ("serviceWorker" in navigator && device.secure) {
    navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline support unavailable", error));
  }
})();
