/* Page switching, theme and start-up */
"use strict";
(() => {
  const { $, icon, byId } = App;
  const VIEWS = ["home", "library", "planner", "attendance", "focus", "profile"];
  let view = null;

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === "main") return view || "home"; // "skip to content" link
    if (hash.startsWith("subject=")) {
      const id = hash.slice(8);
      const wanted = byId.get(id);
      // A link to a paper of another exam opens that exam first
      if (wanted && wanted.course !== App.courseId && App.profile() && App.setCourse(wanted.course)) {
        App.library.reset();
        App.toast(`Switched to ${App.course.name}`);
      }
      App.library.setSubject(byId.has(id) ? id : null);
      return "library";
    }
    if (hash === "library") App.library.setSubject(null);
    return VIEWS.includes(hash) ? hash : "home";
  }

  // Redraws the current page and keeps keyboard focus where it was
  App.render = () => {
    const key = document.activeElement?.dataset?.fk;
    fillSubjectSelects();
    App.views[view]?.();
    if (key && !$("viewer").open) document.querySelector(`[data-view="${view}"] [data-fk="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  };

  // Subject drop-downs list only your own papers
  function fillSubjectSelects() {
    const mine = App.mySubjects();
    const signature = `${App.semester()}:${mine.map((s) => s.id).join()}`;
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
      document.querySelectorAll("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== view));
      document.querySelectorAll("[data-tab]").forEach((a) =>
        a.dataset.tab === view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      $("demoNote").hidden = !SITE.demo || view !== "home";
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
    if (newSubject) $("subjectPanel").scrollIntoView({ block: "nearest" });
  });

  /* ---------- Theme ---------- */
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => (document.documentElement.dataset.theme || (systemDark.matches ? "dark" : "light")) === "dark";
  function paintTheme() {
    document.querySelectorAll(".theme-icon").forEach((n) => n.replaceChildren(icon(isDark() ? "sun" : "moon")));
    document.querySelector('meta[name="theme-color"]').content = isDark() ? "#0d0e24" : "#eef0fc";
  }
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("shelf-theme", next); } catch { /* storage blocked */ }
    paintTheme();
  }));
  systemDark.addEventListener("change", paintTheme);

  /* ---------- Fill in the fixed parts ---------- */
  document.querySelectorAll("[data-icon]").forEach((n) => n.replaceWith(icon(n.dataset.icon)));
  document.querySelectorAll("[data-site-name]").forEach((n) => (n.textContent = SITE.name));
  $("footerBy").textContent = `Shared by ${SITE.sharedBy}, ${SITE.college}`;
  const main = App.parseDrive(SITE.mainFolder);
  if (main) { $("mainFolder").href = main.open; $("mainFolder").hidden = false; }

  $("findBtn").addEventListener("click", App.library.focusSearch);
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if (e.key === "/" && !typing && !App.room.isOpen && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      App.library.focusSearch();
    }
  });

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
    if (!App.profile()) return App.openSetup();
    if ($("setup").open) $("setup").close();
    App.render();
  });

  /* ---------- Start ---------- */
  paintTheme();
  online();
  App.buildScene();
  document.body.classList.add("first-load");
  show(route());
  setTimeout(() => document.body.classList.remove("first-load"), 1600);
  App.startTimerLoop();
  App.loadDrive();
  App.openSetup(); // asks for a profile on the first visit
})();
