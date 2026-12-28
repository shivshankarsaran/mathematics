/* A boat sails across a night river lit by floating diyas: every time the app opens, and whenever the logo is tapped */
"use strict";
(() => {
  const { el, icon } = App;
  const SB = {
    // gradients and clips shared by the boat and the lamps (ids start with sb- so they never clash with the page)
    defs: `<linearGradient id="sb-sailL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9e5ff"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="sb-sailR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#bdb5ff"/><stop offset="1" stop-color="#ebe8ff"/></linearGradient><linearGradient id="sb-goldRing" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a14"/><stop offset=".3" stop-color="#fff0b8"/><stop offset=".62" stop-color="#e0a030"/><stop offset="1" stop-color="#8a5a14"/></linearGradient><linearGradient id="sb-dClay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5a63a"/><stop offset=".55" stop-color="#d9762a"/><stop offset="1" stop-color="#9a3f14"/></linearGradient><linearGradient id="sb-dFlame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#ffbe3d"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient><radialGradient id="sb-flameHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd884" stop-opacity=".65"/><stop offset="1" stop-color="#ffd884" stop-opacity="0"/></radialGradient>`,
    boat: `<path d="M256 164V382" stroke="#e8e4ff" stroke-width="7" stroke-linecap="round"/><rect x="243" y="160" width="26" height="9" rx="4.5" fill="url(#sb-goldRing)"/>
   <path d="M250 184C244 266 212 332 160 372H250Z" fill="url(#sb-sailL)"/><path d="M262 204C268 278 298 334 352 372H262Z" fill="url(#sb-sailR)"/>
   <g fill="none" stroke="#4a45d6" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"><path d="M232 252C226 284 212 312 192 334"/><path d="M276 270C280 298 296 322 318 340"/></g>
   <circle class="sail-glow" cx="256" cy="92" r="132" fill="url(#sb-flameHalo)"/>
   <g class="sail-lamp-mast" transform="translate(255 120) scale(1.15)"><g>
    <g class="flame"><ellipse cx="0" cy="-48" rx="36" ry="52" fill="url(#sb-flameHalo)"/>
    <path d="M2 -78C13 -60 22 -49 22 -36C22 -25 13 -18 2 -18C-9 -18 -18 -25 -18 -36C-18 -49 -7 -58 2 -78Z" fill="url(#sb-dFlame)"/>
    <path d="M2 -50C8 -41 11 -37 11 -31C11 -25.500 7 -22 2 -22C-3 -22 -7 -25.500 -7 -31C-7 -37 -3 -41 2 -50Z" fill="#fffbe8"/>
    </g><path d="M2 -19V-8" stroke="#3b1a0a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M44 -2C58 -3 66 -9 72 -20C72 -4 64 10 46 14Z" fill="url(#sb-dClay)"/>
    <path d="M-50 -4C-48 26 -24 42 2 42C28 42 48 26 52 -4Z" fill="url(#sb-dClay)"/>
    <path d="M-38 16C-22 28 26 28 40 16" stroke="#ffe3a3" stroke-opacity=".75" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="2" cy="30" r="2.6" fill="#ffe3a3" fill-opacity=".8"/><circle cx="-16" cy="27" r="2.2" fill="#ffe3a3" fill-opacity=".65"/><circle cx="20" cy="27" r="2.2" fill="#ffe3a3" fill-opacity=".65"/>
    <ellipse cx="1" cy="-4" rx="51" ry="10" fill="#ffd27a"/><ellipse cx="1" cy="-4" rx="43" ry="7" fill="#5e2a0c"/><ellipse cx="1" cy="-3" rx="33" ry="4" fill="#ffb347"/>
  </g></g>
   <path d="M150 376H362C352 410 322 430 256 430C190 430 160 410 150 376Z" fill="#0f1c5a"/><path d="M150 376H362" stroke="#8c84ff" stroke-width="5" stroke-linecap="round"/>
   `,
    lamp: `<g>
    <g class="flame"><ellipse cx="0" cy="-48" rx="36" ry="52" fill="url(#sb-flameHalo)"/>
    <path d="M2 -78C13 -60 22 -49 22 -36C22 -25 13 -18 2 -18C-9 -18 -18 -25 -18 -36C-18 -49 -7 -58 2 -78Z" fill="url(#sb-dFlame)"/>
    <path d="M2 -50C8 -41 11 -37 11 -31C11 -25.500 7 -22 2 -22C-3 -22 -7 -25.500 -7 -31C-7 -37 -3 -41 2 -50Z" fill="#fffbe8"/>
    </g><path d="M2 -19V-8" stroke="#3b1a0a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M44 -2C58 -3 66 -9 72 -20C72 -4 64 10 46 14Z" fill="url(#sb-dClay)"/>
    <path d="M-50 -4C-48 26 -24 42 2 42C28 42 48 26 52 -4Z" fill="url(#sb-dClay)"/>
    <path d="M-38 16C-22 28 26 28 40 16" stroke="#ffe3a3" stroke-opacity=".75" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="2" cy="30" r="2.6" fill="#ffe3a3" fill-opacity=".8"/><circle cx="-16" cy="27" r="2.2" fill="#ffe3a3" fill-opacity=".65"/><circle cx="20" cy="27" r="2.2" fill="#ffe3a3" fill-opacity=".65"/>
    <ellipse cx="1" cy="-4" rx="51" ry="10" fill="#ffd27a"/><ellipse cx="1" cy="-4" rx="43" ry="7" fill="#5e2a0c"/><ellipse cx="1" cy="-3" rx="33" ry="4" fill="#ffb347"/>
  </g>`
  };

  // Temple, steps and palms against the far bank. It is cropped from the middle on tall screens.
  const GHAT = `<svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path d="M0 260V176C160 150 300 188 470 164S820 128 1040 170 1420 160 1600 172V260Z" fill="#3b3f9c" fill-opacity=".55"/>
    <path d="M0 260V200C140 188 280 212 420 200S700 184 900 204 1300 196 1600 206V260Z" fill="#161a6a" fill-opacity=".85"/>
    <g fill="#0a0e45">
      <path d="M40 260V226H110V214H190V202H270V190H350V260Z"/>
      <path d="M690 260V176H910V260Z"/>
      <path d="M716 176V158H884V176Z"/>
      <path d="M744 158C744 126 776 112 800 58C824 112 856 126 856 158Z"/>
      <path d="M800 58V38" stroke="#0a0e45" stroke-width="3"/><path d="M800 38l22 7-22 7Z"/>
      <path d="M652 260V196a28 28 0 0 1 56 0V260Z"/><path d="M892 260V196a28 28 0 0 1 56 0V260Z"/>
      <path d="M560 260V210C560 190 600 190 600 210V260Z"/><path d="M1000 260V214C1000 196 1040 196 1040 214V260Z"/>
      <path d="M1130 260V160" stroke="#0a0e45" stroke-width="7"/><path d="M1130 164c-34-8-58 6-74 28 28-14 52-18 74-14 22-4 46 0 74 14-16-22-40-36-74-28Z"/>
      <path d="M1260 260V132" stroke="#0a0e45" stroke-width="8"/><path d="M1260 138c-40-10-68 8-86 34 32-18 62-22 86-18 24-4 54 0 86 18-18-26-46-44-86-34Z"/>
      <path d="M1400 260V170" stroke="#0a0e45" stroke-width="6"/><path d="M1400 174c-28-6-46 6-58 24 22-12 40-14 58-12 18-2 36 0 58 12-12-18-30-30-58-24Z"/>
      <path d="M1180 260V210h160V260Z"/>
    </g>
    <g fill="#ffd27a"><circle class="sail-win" cx="800" cy="206" r="5"/><circle class="sail-win" cx="760" cy="224" r="4"/><circle class="sail-win" cx="840" cy="224" r="4"/><circle class="sail-win" cx="680" cy="216" r="3.5"/><circle class="sail-win" cx="920" cy="216" r="3.5"/><circle class="sail-win" cx="580" cy="226" r="3"/><circle class="sail-win" cx="1020" cy="228" r="3"/><circle class="sail-win" cx="800" cy="96" r="3"/></g>
  </svg>`;

  const LAMPS = [ // left %, up from the bottom %, size in px, bob seconds
    [8, 33, 22, 2.6], [20, 12, 40, 3.1], [33, 29, 24, 2.9], [46, 8, 46, 3.4], [58, 31, 22, 2.7],
    [66, 15, 38, 3.2], [79, 28, 26, 3], [90, 10, 44, 3.5], [14, 20, 30, 2.8], [72, 5, 52, 3.6]
  ];

  let root = null, opener = null, timer = 0, held = [];
  const waiting = []; // dialogs that wanted to open while the scene was playing

  // A dialog that opens during the scene would sit on top of it. It waits until the boat has gone.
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
    const stars = Array.from({ length: 70 }, () => `<i class="sail-star" style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 92).toFixed(1)}%;--s:${(1 + r() * 2.2).toFixed(1)}px;--d:${(2.4 + r() * 3).toFixed(1)}s;--w:${(-r() * 5).toFixed(1)}s"></i>`).join("");
    const lamps = LAMPS.map(([x, y, z, b], i) => `<div class="sail-lamp" style="--x:${x};--y:${y};--z:${z};--b:${b}s;animation-delay:${(-i * 0.4).toFixed(1)}s"><svg viewBox="-52 -82 126 128" aria-hidden="true">${SB.lamp}</svg></div>`).join("");
    const boat = `<svg viewBox="140 10 232 430" aria-hidden="true">${SB.boat}</svg>`;
    return `<div class="sail-stars">${stars}</div><div class="sail-sky-glow"></div>
      <div class="sail-ghat">${GHAT}</div>
      <div class="sail-river"></div>
      <div class="sail-lamps">${lamps}</div>
      <div class="sail-boat"><div class="sail-bob">${boat}</div><span class="sail-wake"></span><span class="sail-wake"></span><div class="sail-reflect">${boat}</div><span class="sail-skirt"></span></div>
      <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${SB.defs}</defs></svg>`;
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
    wrap.append(svg, el("p", { class: "sail-line" }, first ? `Fair winds, ${first}.` : "Fair winds for your studies."));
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
      root = el("div", { class: "sail", role: "dialog", "aria-modal": "true", "aria-label": "Adhyayan, sailing", tabindex: "-1", hidden: true });
      root.addEventListener("click", close);
      document.body.append(root);
    }
    opener = from;
    const calm = App.calm();
    root.classList.toggle("is-calm", calm);
    root.innerHTML = scene();
    root.append(
      title(),
      el("p", { class: "sr-only" }, "A boat carrying a diya on its mast crosses a night river lit by floating diyas."));
    // The page behind keeps still: nothing in it can be reached while the scene plays
    held = [...document.body.children].filter((n) => n !== root && n.tagName !== "SCRIPT" && !n.inert);
    held.forEach((node) => { node.inert = true; });
    root.hidden = false;
    document.addEventListener("keydown", onKey, true);
    root.focus({ preventScroll: true });
    clearTimeout(timer);
    timer = setTimeout(close, calm ? 2600 : 6300);
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a.brand");
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    play(link); // the link still takes you home underneath
  });
  App.sail = { play, close };

  // Opening the site or the app: the boat plays before anything else. The head script hides the page
  // until now so there is no flash of the home screen first, and clears it itself if this never runs.
  const page = document.documentElement;
  if (page.classList.contains("will-sail")) play(null);
  page.classList.remove("will-sail");
  // Coming back to a page the browser kept in memory is opening it again
  window.addEventListener("pageshow", (e) => { if (e.persisted && !navigator.webdriver) play(null); });
})();
