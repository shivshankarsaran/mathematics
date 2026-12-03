/* Total visitors, shown in the footer.
   Each phone or computer is counted once, using a free public counter (abacus.jasoncameron.dev).
   No names, no tracking: it only adds 1 to a number. Turn it off with  counter: false  in data.js. */
"use strict";
(() => {
  const { $ } = App;
  const API = "https://abacus.jasoncameron.dev";
  const SEEN = "shelf-counted";   // set once this device has been counted (kept even if you erase your data)
  const LAST = "shelf-visitors";  // the last number shown, so the footer isn't empty offline
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };

  const setting = typeof SITE === "object" ? SITE.counter : undefined;
  const clean = (text) => String(text).replace(/[^A-Za-z0-9_.-]+/g, "-").replace(/^-+|-+$/g, "");
  // GitHub Pages: "yourname.github.io" plus the project folder, so every site gets its own number
  function names() {
    const own = setting && typeof setting === "object" ? setting : {};
    const folder = location.pathname.split("/")[1] || "";
    const base = own.namespace || clean(`${location.hostname}${folder && !/\.\w+$/.test(folder) ? `-${folder}` : ""}`);
    return { space: clean(base).slice(0, 64).padEnd(3, "x"), key: clean(own.key || "visitors").slice(0, 64).padEnd(3, "x") };
  }
  const local = () => /^(localhost|127\.|0\.0\.0\.0|\[::1\]|::1)/.test(location.hostname) || location.hostname.endsWith(".local");

  function show(total) {
    if (!Number.isFinite(total) || total < 0) return;
    write(LAST, String(total));
    $("visitCount").textContent = total.toLocaleString("en-IN");
    $("visitLabel").textContent = total === 1 ? "visitor so far" : "visitors so far";
    $("visits").hidden = false;
  }
  async function call(action) {
    const { space, key } = names();
    const response = await fetch(`${API}/${action}/${encodeURIComponent(space)}/${encodeURIComponent(key)}`, { cache: "no-store" });
    if (response.status === 404 && action === "get") return call("hit"); // first visit ever: creates the counter
    if (!response.ok) throw new Error(`Counter replied ${response.status}`);
    return (await response.json()).value;
  }

  async function start({ force = false } = {}) {
    if (setting === false || (!force && (!/^https?:$/.test(location.protocol) || local()))) return;
    const last = Number(read(LAST));
    if (read(LAST) !== null && Number.isFinite(last)) show(last);
    try {
      const first = read(SEEN) !== "1";
      const total = await call(first ? "hit" : "get");
      if (first) write(SEEN, "1");
      show(total);
    } catch (error) {
      console.info("Visitor counter unavailable right now", error);
    }
  }
  App.visitors = { start, names };
  if (navigator.onLine !== false) start(); else if (read(LAST) !== null && setting !== false && !local()) show(Number(read(LAST)));
})();
