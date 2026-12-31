/* An arrow hits the bullseye of a target, and the target becomes the logo: every time the app opens, and whenever the logo is tapped */
"use strict";
(() => {
  const { el } = App;
  // The same drawing as icons/icon.svg, drawn in layers so each can move. Colours come from the logo tile: indigo, periwinkle, ivory and gold.
  const RINGS = [[176, "#f0f1ff"], [142, "#252d8c"], [108, "#8f9bff"], [74, "#3a44c8"], [40, "url(#sl-gold)"]];
  const ART = `<svg class="sail-art" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="sl-gold" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#ffb81c"/></radialGradient>
      <linearGradient id="sl-streak" gradientUnits="userSpaceOnUse" x1="455" y1="59" x2="660" y2="-146"><stop offset="0" stop-color="#ffe58a" stop-opacity=".95"/><stop offset="1" stop-color="#ffe58a" stop-opacity="0"/></linearGradient>
    </defs>
    <g class="sail-shake">${RINGS.map(([r, fill], i) => `<circle class="sail-ring" style="--i:${i}" cx="244" cy="268" r="${r}" fill="${fill}" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/>`).join("")}
      <ellipse class="sail-hole" cx="263" cy="251" rx="13" ry="10" fill="#07091f" opacity=".6"/></g>
    <circle class="sail-flash" cx="244" cy="268" r="64" fill="#fff"/>
    <g class="sail-wobble"><g class="sail-fly">
      <path class="sail-streak" d="M455 59L660 -146" stroke="url(#sl-streak)" stroke-width="7" stroke-linecap="round" fill="none"/>
      <g transform="translate(448 66) rotate(135)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 0H262" stroke="#080b2e" stroke-opacity=".7" stroke-width="17"/>
        <path d="M0 0H262" stroke="#fff6dc" stroke-width="10"/>
        <path d="M12 -36L34 -4L112 -4L90 -36Z" fill="#ffc93c" stroke="#080b2e" stroke-opacity=".6" stroke-width="3.5"/>
        <path d="M12 36L34 4L112 4L90 36Z" fill="#c9c2ff" stroke="#080b2e" stroke-opacity=".55" stroke-width="3.5"/>
        <path d="M-2 0H14" stroke="#080b2e" stroke-opacity=".7" stroke-width="19"/>
        <path d="M-2 0H14" stroke="#ffc93c" stroke-width="13"/>
      </g></g></g>
    <circle class="sail-ripple" cx="263" cy="251" r="14" fill="none" stroke="#ffe58a" stroke-width="4"/>
    <g class="sail-sparks" transform="translate(263 251)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<g style="--a:${a + 22}deg;--d:${i % 2 ? 54 : 74}px"><path class="sail-spark" d="M0 0h14" stroke="${i % 2 ? "#ffe58a" : "#fff"}" stroke-width="4" stroke-linecap="round"/></g>`).join("")}</g>
  </svg>`;

  let root = null, opener = null, timer = 0, held = [];
  const waiting = []; // dialogs that wanted to open while the scene was playing

  // A dialog that opens during the scene would sit on top of it. It waits until the scene has gone.
  const nativeShow = HTMLDialogElement.prototype.showModal, nativeClose = HTMLDialogElement.prototype.close;
  const sailing = () => !!root && !root.hidden;
  HTMLDialogElement.prototype.showModal = function () {
    if (sailing() && !this.open) { if (!waiting.includes(this)) waiting.push(this); return; }
    return nativeShow.call(this);
  };
  HTMLDialogElement.prototype.close = function (...args) {
    const at = waiting.indexOf(this);
    if (at >= 0) waiting.splice(at, 1);
    return nativeClose.apply(this, args);
  };
  const openWaiting = () => { waiting.splice(0).forEach((d) => { if (d.isConnected && !d.open) nativeShow.call(d); }); };

  const rand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function scene() {
    const r = rand(Date.now() % 2147483646 + 1);
    const stars = Array.from({ length: 56 }, () => `<i class="sail-star" style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;--s:${(1 + r() * 2.2).toFixed(1)}px;--d:${(2.4 + r() * 3).toFixed(1)}s;--w:${(-r() * 5).toFixed(1)}s"></i>`).join("");
    return `<div class="sail-stars">${stars}</div><div class="sail-aura"></div>
      <div class="sail-stage"><div class="sail-logo"><div class="sail-tile"></div>${ART}</div></div>`;
  }

  // The page's own wordmark, redrawn stroke by stroke
  function title() {
    const source = document.querySelector("#wordmark > g");
    const wrap = el("div", { class: "sail-title" });
    if (!source) return wrap;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "-1.6 -16.6 109.2 23.7");
    svg.setAttribute("class", "sail-word");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const g = source.cloneNode(true);
    g.querySelectorAll("path, circle").forEach((shape, i) => { shape.setAttribute("pathLength", "1"); shape.style.setProperty("--i", String(i)); });
    svg.append(g);
    const first = String(App.profile?.()?.name || "").trim().split(/\s+/)[0].slice(0, 20);
    wrap.append(svg, el("p", { class: "sail-line" }, first ? `Aim high, ${first}.` : "Aim high with your studies."));
    return wrap;
  }

  function close() {
    if (!root || root.classList.contains("is-leaving")) return;
    clearTimeout(timer);
    root.classList.add("is-leaving");
    document.removeEventListener("keydown", onKey, true);
    const done = () => {
      root.hidden = true;
      root.classList.remove("is-leaving");
      root.replaceChildren();
      held.forEach((node) => { node.inert = false; });
      held = [];
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
      openWaiting();
    };
    setTimeout(done, App.calm() ? 30 : 460);
  }
  function onKey(e) {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") e.preventDefault(); // nothing else on this screen can be reached
  }

  function play(from) {
    if (root && !root.hidden) return;
    if (App.room?.isOpen) return;
    if (!root) {
      root = el("div", { class: "sail", role: "dialog", "aria-modal": "true", "aria-label": "Adhyayan", tabindex: "-1", hidden: true });
      root.addEventListener("click", close);
      document.body.append(root);
    }
    opener = from;
    const calm = App.calm();
    root.classList.toggle("is-calm", calm);
    root.innerHTML = scene();
    root.querySelector(".sail-stage").append(title());
    root.append(el("p", { class: "sr-only" }, "An arrow hits the bullseye of a target, and the target becomes the Adhyayan logo."));
    // The page behind keeps still: nothing in it can be reached while the scene plays
    held = [...document.body.children].filter((n) => n !== root && n.tagName !== "SCRIPT" && !n.inert);
    held.forEach((node) => { node.inert = true; });
    root.hidden = false;
    document.addEventListener("keydown", onKey, true);
    root.focus({ preventScroll: true });
    clearTimeout(timer);
    timer = setTimeout(close, calm ? 2600 : 5200);
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a.brand");
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    play(link); // the link still takes you home underneath
  });
  App.sail = { play, close };

  // Opening the site or the app: the arrow plays before anything else. The head script hides the page
  // until now so there is no flash of the home screen first, and clears it itself if this never runs.
  const page = document.documentElement;
  if (page.classList.contains("will-sail")) play(null);
  page.classList.remove("will-sail");
  // Coming back to a page the browser kept in memory is opening it again
  window.addEventListener("pageshow", (e) => { if (e.persisted && !navigator.webdriver) play(null); });
})();
