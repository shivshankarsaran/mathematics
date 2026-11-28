/* Install as an app, and offline support */
"use strict";
(() => {
  const { $, el, store, toast, device } = App;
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

  $("installNow").addEventListener("click", async () => {
    const request = window.__installEvent;
    if (!request) {
      $("installSteps").replaceChildren(...device.installSteps().map((text) => el("li", {}, text)));
      $("installSteps").hidden = false;
      $("installNow").hidden = true;
      $("installLater").textContent = "Got it";
      return;
    }
    request.prompt();
    const choice = await request.userChoice;
    window.__installEvent = null; // each event can be used only once
    if (choice.outcome === "accepted") { installed = true; $("installSheet").hidden = true; }
    else dismiss();
    paint();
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

  paint();
  setTimeout(offer, 1800);
  window.addEventListener("shelf:ready", () => setTimeout(offer, 1500));

  if ("serviceWorker" in navigator && device.secure) {
    navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline support unavailable", error));
  }
})();
