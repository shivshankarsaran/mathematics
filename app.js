/* Page switching, theme and start-up */
"use strict";
(() => {
  const { $, icon, byId } = App;
  const VIEWS = ["home", "library", "attendance", "profile"];
  let view = null;

  const hashText = () => {
    try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } // a damaged link
  };

  // A link to one paper or one file. Anyone can open it, with or without a profile.
  function sharedTarget(hash = hashText()) {
    if (hash.startsWith("subject=")) {
      const subject = byId.get(hash.slice(8));
      return subject ? { subject } : null;
    }
    if (hash.startsWith("file=")) {
      const item = App.items.find((f) => f.key === hash.slice(5));
      return item ? { subject: item.subject, item } : null;
    }
    return null;
  }

  function route() {
    const hash = hashText();
    if (hash === "main") return view || "home"; // "skip to content" link
    if (hash.startsWith("subject=") || hash.startsWith("file=")) {
      const target = sharedTarget(hash);
      if (!target) {
        if (hash.startsWith("file=")) App.toast("That link isn't available any more.");
        App.library.setSubject(null);
        return "library";
      }
      const { subject, item } = target;
      // A link to a paper of an exam you don't follow yet adds that exam to your courses
      if (!App.follows(subject.course)) {
        if (!App.profile()) App.lookAt(subject.course); // just looking: nothing is added to anyone's courses
        else if (App.setCourse(subject.course)) {
          App.library.reset();
          App.toast(`${App.course.name} added to your courses`);
        }
      }
      if (!App.profile()) App.guestHash = location.hash;
      App.library.setSubject(subject.id);
      if (item) App.afterShow = () => App.library.openShared(App.items.find((f) => f.key === item.key) || item);
      return "library";
    }
    if (hash === "library") App.library.setSubject(null);
    if (hash === "planner" || hash === "focus") history.replaceState(null, "", "#home"); // the Planner and Focus pages are gone: the focus room opens from the Home card
    return VIEWS.includes(hash) ? hash : "home";
  }

  // Without a profile, a shared link can be read. Everything else asks for a profile first.
  function gate() {
    const guest = !App.profile();
    const reading = guest && !!sharedTarget();
    document.body.classList.toggle("is-guest", reading);
    $("guestBar").hidden = !reading;
    if (guest && !reading) App.openSetup();
  }
  App.backToShared = () => {
    if (!App.guestHash) return gate();
    if (location.hash !== App.guestHash) location.hash = App.guestHash.slice(1);
    else { show(route()); gate(); }
  };

  // Redraws the current page and keeps keyboard focus where it was
  App.render = () => {
    const key = document.activeElement?.dataset?.fk;
    fillSubjectSelects();
    App.views[view]?.();
    App.paintAvatar?.();
    if (key && !$("viewer").open) document.querySelector(`[data-view="${view}"] [data-fk="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  };

  // Subject drop-downs list only your own papers
  function fillSubjectSelects() {
    const mine = App.mySubjects();
    const signature = mine.map((s) => s.id).join();
    document.querySelectorAll("[data-subjects]").forEach((select) => {
      if (select.dataset.signature === signature) return;
      const value = select.value;
      select.replaceChildren(new Option(select.dataset.none || "Any subject", ""), ...mine.map((s) => new Option(s.name, s.id)));
      select.value = mine.some((s) => s.id === value) ? value : "";
      select.dataset.signature = signature;
    });
  }

  function show(next) {
    const changed = next !== view;
    const apply = () => {
      view = next;
      document.body.dataset.page = view;
      document.querySelectorAll("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== view));
      document.querySelectorAll("[data-tab]").forEach((a) =>
        a.dataset.tab === view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      App.render();
      if (changed) window.scrollTo({ top: 0, behavior: "instant" });
      App.afterShow?.();
      App.afterShow = null;
    };
    if (changed && view && document.startViewTransition && !App.calm()) document.startViewTransition(apply);
    else apply();
  }
  window.addEventListener("hashchange", () => {
    const next = route();
    const newSubject = next === "library" && view === "library" && location.hash.startsWith("#subject=");
    show(next);
    gate();
    if (newSubject) $("subjectPanel").scrollIntoView({ block: "nearest" });
  });

  /* ---------- Theme ---------- */
  // Auto is the default: dark from 7 pm to 6 am, light the rest of the day.
  // Light or Dark stays only if you pick it yourself (button at the top, or Profile).
  // Choices saved by earlier versions are cleared once (see the script in index.html), so everyone starts on Auto.
  const saved = () => { try { const t = localStorage.getItem("shelf-theme"); return t === "light" || t === "dark" ? t : "auto"; } catch { return "auto"; } };
  const byClock = () => { const h = new Date().getHours(); return h >= 19 || h < 6 ? "dark" : "light"; };
  const isDark = () => document.documentElement.dataset.theme === "dark";
  const MODE_NAME = { auto: "Auto", light: "Light", dark: "Dark" };
  function paintTheme() {
    const mode = saved();
    document.querySelectorAll(".theme-icon").forEach((n) => n.replaceChildren(icon(mode === "auto" ? "auto" : mode === "dark" ? "moon" : "sun")));
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
      b.setAttribute("aria-label", `Theme: ${MODE_NAME[mode]}. Tap to change`);
      b.title = `Theme: ${MODE_NAME[mode]}`;
    });
    document.querySelector('meta[name="theme-color"]').content = isDark() ? "#0d0e24" : "#eef0fc";
  }
  function applyTheme() {
    const wanted = saved() === "auto" ? byClock() : saved();
    if (document.documentElement.dataset.theme !== wanted) document.documentElement.dataset.theme = wanted;
    paintTheme();
  }
  App.theme = {
    mode: saved,
    set(mode) {
      try { mode === "auto" ? localStorage.removeItem("shelf-theme") : localStorage.setItem("shelf-theme", mode); } catch { /* storage blocked */ }
      applyTheme();
    }
  };
  // The button at the top goes Auto, Light, Dark, then back to Auto
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => button.addEventListener("click", () => {
    const next = { auto: "light", light: "dark", dark: "auto" }[saved()];
    App.theme.set(next);
    App.toast(next === "auto" ? "Theme: Auto. Dark from 7 pm to 6 am, light by day." : `Theme: ${MODE_NAME[next]}, until you change it.`);
    if (view === "profile") App.render();
  }));
  setInterval(applyTheme, 60000); // dusk and dawn arrive while the app is open
  document.addEventListener("visibilitychange", () => { if (!document.hidden) applyTheme(); });

  /* ---------- Fill in the fixed parts ---------- */
  document.querySelectorAll("[data-icon]").forEach((n) => n.replaceWith(icon(n.dataset.icon)));
  document.querySelectorAll("[data-site-name]").forEach((n) => (n.textContent = SITE.name));
  $("footerBy").textContent = (typeof SITE.author === "string" && SITE.author.trim()) || "Shiv";
  const main = App.parseDrive(SITE.mainFolder);
  if (main) { $("mainFolder").href = main.open; $("mainFolder").hidden = false; }

  // Gentle depth effect on the sky when using a mouse
  $("sky").addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || App.calm()) return;
    const box = $("sky").getBoundingClientRect();
    $("sky").style.setProperty("--mx", ((e.clientX - box.left) / box.width - .5).toFixed(3));
    $("sky").style.setProperty("--my", ((e.clientY - box.top) / box.height - .5).toFixed(3));
  });

  const online = () => ($("offline").hidden = navigator.onLine);
  window.addEventListener("online", () => { online(); App.loadDrive(); });
  window.addEventListener("offline", online);

  // Keep the clock-based parts fresh, without interrupting typing
  let lastMinute = new Date().getMinutes();
  const tick = () => {
    const minute = new Date().getMinutes();
    if (minute !== lastMinute && !document.hidden && view === "home") { lastMinute = minute; App.render(); }
  };
  setInterval(tick, 5000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) App.render(); });
  window.addEventListener("storage", () => { // changes made in another tab
    App.sync();
    if (!App.profile()) return gate();
    if ($("setup").open) $("setup").close();
    gate();
    App.render();
  });

  /* ---------- Start ---------- */
  applyTheme();
  online();
  App.buildScene();
  document.body.classList.add("first-load");
  show(route());
  setTimeout(() => document.body.classList.remove("first-load"), 1600);
  App.startTimerLoop();
  App.loadDrive();
  $("guestMake").addEventListener("click", () => App.openSetup());
  window.addEventListener("shelf:ready", gate);
  gate(); // asks for a profile on the first visit, unless the visitor came through a shared link
})();
