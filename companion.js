/* Home screen and the study timer */
"use strict";
(() => {
  const { $, el, icon, store, subjects, byId, semesters, tint, dateKey, daysUntil, niceDate, inDays, pad, toast } = App;
  const { DAYS, FULL_DAYS, minutes, clock } = App;
  const classesOn = (day) => App.classes().filter((c) => c.day === DAYS[day]).sort((a, b) => minutes(a.time) - minutes(b.time));
  /* ---------- Sky that follows the time of day ---------- */
  const timeOfDay = (h) => h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 16.5 ? "day" : h >= 16.5 && h < 19 ? "dusk" : "night";

  function buildScene() {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 34 }, () => el("i", { class: "star-dot", style:
      `left:${random() * 100}%;top:${random() * 62}%;--s:${1 + random() * 1.8}px;animation-delay:${-random() * 4}s` }));
    const clouds = [0, 1, 2].map((n) => el("i", { class: `cloud c${n}` }));
    const art = el("div", { class: "sky-layers" }, ...stars, ...clouds, el("i", { class: "comet" }), el("i", { class: "orb", id: "orb" }));
    // A college with a dome and two small chhatris, between two hills
    const lit = (x, y, w, h, dim) => `<rect class="win${dim ? " dim" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}"/>`;
    const chhatri = (x) => `<g><rect x="${x - 10}" y="86" width="20" height="8"/><path d="M${x - 12} 86a12 12 0 0 1 24 0Z"/><rect x="${x - 1}" y="68" width="2" height="8"/></g>`;
    const land = el("div", { class: "land" });
    land.innerHTML = `<svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMax slice">
      <path class="hill-far" d="M0 122C46 96 96 108 150 100S256 82 300 108V170H0Z"/>
      <g class="campus">
        <rect x="58" y="104" width="184" height="50"/>
        <rect x="112" y="82" width="76" height="72"/>
        <path d="M118 82a32 32 0 0 1 64 0Z"/>
        <rect x="148.5" y="34" width="3" height="16"/><circle cx="150" cy="32" r="3.2"/>
        ${chhatri(76)}${chhatri(224)}
      </g>
      ${lit(130, 92, 10, 22)}${lit(145, 92, 10, 22, 1)}${lit(160, 92, 10, 22)}
      ${lit(70, 112, 9, 18)}${lit(86, 112, 9, 18, 1)}${lit(205, 112, 9, 18)}${lit(221, 112, 9, 18, 1)}
      <rect class="campus-step" x="128" y="150" width="44" height="5"/>
      <path class="hill-near" d="M0 150c60-16 118-6 176-10s92-14 124-2v32H0Z"/>
      <g class="trees"><circle cx="30" cy="150" r="15"/><circle cx="50" cy="156" r="11"/><circle cx="266" cy="148" r="14"/><circle cx="284" cy="156" r="10"/></g>
    </svg>`;
    $("skyArt").replaceChildren(art, land);
  }

  function renderSky() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const mood = timeOfDay(hour);
    $("sky").dataset.time = mood;
    // The sun or moon crosses the sky through the day
    const isDay = hour >= 6 && hour < 19;
    const t = isDay ? (hour - 6) / 13 : ((hour + 5) % 24) / 11;
    const orb = $("orb");
    orb.classList.toggle("moon", !isDay);
    orb.style.setProperty("--x", t.toFixed(3));
    orb.style.setProperty("--y", Math.sin(t * Math.PI).toFixed(3));

    const name = App.profile()?.name || "";
    const hello = hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : hour >= 17 && hour < 22 ? "Good evening" : "Up late";
    const mark = hello === "Up late" ? "?" : "";
    $("greeting").replaceChildren(...(name ? [el("span", {}, `${hello},`), " ", el("span", {}, `${name}${mark}`)] : [`${hello}${mark}`]));
    fitGreeting();
  }

  // A long name gets a smaller size instead of being cut in the middle of a word.
  // If even that does not fit beside the window, the window steps aside.
  function fitGreeting() {
    const sky = $("sky"), h = $("greeting");
    sky.classList.remove("is-long");
    const longest = (h.lastElementChild?.textContent || h.textContent).split(/\s+/).reduce((a, w) => (w.length > a.length ? w : a), "");
    const fit = () => {
      h.style.fontSize = "";
      if (!longest || !h.clientWidth) return true;
      const probe = el("span", { "aria-hidden": "true", style: "position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit" }, longest);
      h.append(probe);
      const need = probe.getBoundingClientRect().width;
      probe.remove();
      if (need <= h.clientWidth) return true;
      const size = parseFloat(getComputedStyle(h).fontSize) * (h.clientWidth / need) * .97;
      h.style.fontSize = `${Math.max(28, size).toFixed(1)}px`;
      return size >= 28;
    };
    if (!fit()) { sky.classList.add("is-long"); fit(); }
  }
  let fitFrame = 0;
  window.addEventListener("resize", () => { cancelAnimationFrame(fitFrame); fitFrame = requestAnimationFrame(() => App.views.home && document.body.dataset.page === "home" && fitGreeting()); });
  document.fonts?.ready.then(() => document.body.dataset.page === "home" && fitGreeting());

  /* ---------- Home blocks ---------- */
  /* ---------- Exam countdown ---------- */
  const whenText = (d) => d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
  const examName = (e) => e.headline || e.info?.name || e.title;
  const examSub = (e) => e.sub || (e.info ? e.title : e.mine ? "Added by you" : "For everyone");
  const dayLine = (e) => [niceDate(e.date, { weekday: "short", day: "numeric", month: "short" }), e.time && App.isTime(e.time) ? clock(e.time) : ""].filter(Boolean).join(", ");

  // The countdown is a card like the student card: the front shows the next exam, the back lists every date
  const ROSETTE = '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="#f6b73c">' + Array.from({ length: 8 }, (_, i) =>
    `<ellipse cx="20" cy="9.5" rx="3.3" ry="7.2" transform="rotate(${i * 45} 20 20)"/>`).join("") + '</g><circle cx="20" cy="20" r="4.6" fill="#fff"/><circle cx="20" cy="20" r="2" fill="#15174a"/></svg>';
  const mark = () => { const n = el("span", { class: "xc-mark", "aria-hidden": "true" }); n.innerHTML = ROSETTE; return n; };
  let turned = false;
  const shortDate = (e) => niceDate(e.date, { weekday: "short", day: "numeric", month: "short" });

  function turnCard(to = !turned) {
    const card = $("examCard");
    if (!card.querySelector(".xc-back")) return;
    turned = to;
    card.dataset.flipped = String(turned);
    syncFaces(card);
    // keyboard focus follows the face that is showing
    requestAnimationFrame(() => card.querySelector(turned ? ".xc-back .xc-turn" : ".xc-front .xc-turn")?.focus({ preventScroll: true }));
  }
  function syncFaces(card) {
    card.querySelector(".xc-front")?.toggleAttribute("inert", turned);
    card.querySelector(".xc-back")?.toggleAttribute("inert", !turned);
  }
  const focusAdd = () => document.querySelector('[data-view="home"] [data-fk="exam-add"]')?.focus({ preventScroll: true });

  function renderExams() {
    const list = App.allExams();
    const card = $("examCard");
    const tone = App.cardTone?.() || "neela";
    // Redraw only when something changed, so a list being read keeps its place
    const sig = JSON.stringify([tone, dateKey(), list.map((e) => [e.id, e.days, e.date, examName(e), examSub(e), e.time || ""])]);
    if (card.dataset.sig === sig) return;
    card.dataset.sig = sig;
    card.dataset.tone = tone;
    if (!list.length) turned = false;
    card.dataset.flipped = String(turned);
    card.classList.toggle("is-empty", !list.length);

    const open = () => openDateForm();

    if (!list.length) {
      const front = el("section", { class: "xc-face xc-front", "aria-label": "Exam countdown" },
        el("i", { class: "xc-slot", "aria-hidden": "true" }),
        el("div", { class: "xc-top" }, mark(), el("b", {}, "Exam countdown")),
        el("div", { class: "xc-empty" },
          el("span", { class: "xc-empty-icon", "aria-hidden": "true" }, icon("planner")),
          el("b", {}, "No exam dates yet"),
          el("p", {}, "Add a date and the countdown starts here."),
          el("button", { type: "button", class: "xc-add", "data-fk": "exam-add", onclick: open }, icon("plus"), "Add an exam date")));
      card.replaceChildren(el("div", { class: "xc-in" }, front));
      return;
    }

    const [next, ...rest] = list;
    const second = rest[0];
    const digits = next.days === 0 ? [el("span", { class: "xc-digit is-word" }, el("b", {}, "Today"))]
      : String(next.days).split("").map((d) => el("span", { class: "xc-digit" }, el("b", {}, d)));
    const unit = next.days === 0 ? "All the best!" : next.days === 1 ? "day left" : "days left";

    const front = el("section", { class: "xc-face xc-front", "aria-label": "Next exam", style: `--c:${next.info?.color || "#555a84"}` }, // only the dot colour: the card keeps its own text colour
      el("i", { class: "xc-slot", "aria-hidden": "true" }),
      el("div", { class: "xc-top" },
        mark(), el("b", {}, "Exam countdown"),
        el("button", { type: "button", class: "xc-turn", "data-fk": "exam-turn", "aria-label": "See all dates", onclick: (e) => { e.stopPropagation(); turnCard(true); } }, icon("flip"), "All dates")),
      el("div", { class: "xc-hero" },
        el("div", { class: "xc-leaf", role: "img", "aria-label": next.days === 0 ? "Exam today" : `${next.days} ${next.days === 1 ? "day" : "days"} left` },
          el("div", { class: "xc-digits", "aria-hidden": "true" }, ...digits),
          el("span", { class: "xc-unit", "aria-hidden": "true" }, unit)),
        el("div", { class: "xc-text" },
          el("p", { class: "xc-kind" }, el("i", { "aria-hidden": "true" }), examSub(next)),
          el("h3", { title: examName(next) }, examName(next)),
          el("div", { class: "xc-meta" },
            el("p", { class: "xc-when" }, icon("planner"), dayLine(next)),
            next.info && el("a", { class: "xc-open", href: `#subject=${encodeURIComponent(next.info.id)}` }, "Open this paper")))),
      second
        ? el("button", { type: "button", class: "xc-next", "data-fk": "exam-next", "aria-label": `Next after this: ${examName(second)}, ${whenText(second.days)}. See all dates.`, onclick: (e) => { e.stopPropagation(); turnCard(true); } },
          el("span", { class: "xc-next-tag" }, "Next"),
          el("span", { class: "xc-next-name" }, el("b", {}, examName(second)), el("span", {}, shortDate(second))),
          el("span", { class: "xc-next-when" }, whenText(second.days)),
          icon("right"))
        : el("div", { class: "xc-next is-plain" },
          el("span", { class: "xc-next-name" }, el("b", {}, "That's your only date"), el("span", {}, "Add the next one to see it here")),
          el("button", { type: "button", class: "xc-link", "data-fk": "exam-add", onclick: open }, "Add a date")));
    front.addEventListener("click", (e) => { if (!e.target.closest("a, button")) turnCard(true); });

    const rows = list.map((e) => {
      const d = App.parseDate(e.date);
      return el("li", { class: "xc-row", style: tint(e.info) },
        el("div", { class: "xc-row-date", "aria-hidden": "true" }, el("b", {}, String(d.getDate())), el("span", {}, d.toLocaleDateString("en-IN", { month: "short" }))),
        el("div", { class: "xc-row-text" }, el("b", { title: examName(e) }, examName(e)), el("span", {}, dayLine(e))),
        el("span", { class: "xc-row-when" }, whenText(e.days)),
        e.mine && el("button", { type: "button", class: "icon-btn small", "data-fk": `exam:${e.id}`, "aria-label": `Remove ${examName(e)}`, onclick: () => removeOwnExam(e) }, icon("trash")));
    });
    const back = el("section", { class: "xc-face xc-back", "aria-label": "All exam dates" },
      el("div", { class: "xc-top" },
        el("b", {}, "All dates"), el("span", { class: "xc-count" }, `${list.length} coming up`),
        el("button", { type: "button", class: "xc-turn", "data-fk": "exam-turn-back", "aria-label": "Back to the next exam", onclick: () => turnCard(false) }, icon("reset"), "Back")),
      el("ul", { class: "xc-list", "aria-label": "Coming exams" }, ...rows),
      el("div", { class: "xc-foot" }, el("span", {}, "Dates you add stay on this device"),
        el("button", { type: "button", class: "xc-add", "data-fk": "exam-add", onclick: open }, icon("plus"), "Add a date")));
    // Tap anywhere on the back (not on a button or link) to turn it over again
    back.addEventListener("click", (e) => { if (!e.target.closest("a, button")) turnCard(false); });
    card.replaceChildren(el("div", { class: "xc-in" }, front, back));
    syncFaces(card);
  }

  const focusLog = () => store.get("focus-log", {});
  const stat = (value, label) => el("div", { class: "stat" }, el("b", {}, value), el("span", {}, label));

  App.views.home = () => { renderSky(); renderExams(); };

  /* ---------- Add a date to the countdown ---------- */
  const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const dateDlg = $("dateDlg"), dateForm = $("dateForm");
  function openDateForm() {
    dateForm.reset();
    $("dateError").textContent = "";
    dateForm.elements.date.min = dateKey();
    dateDlg.showModal();
    dateForm.elements.title.focus();
  }
  const closeDateForm = () => { dateDlg.close(); focusAdd(); };
  $("dateClose").addEventListener("click", closeDateForm);
  $("dateCancel").addEventListener("click", closeDateForm);
  dateDlg.addEventListener("click", (e) => { if (e.target === dateDlg) closeDateForm(); });
  dateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = dateForm.elements.title.value.trim(), date = dateForm.elements.date.value;
    const fail = (text) => { $("dateError").textContent = text; };
    if (!title) return fail("Give the date a name, like Topology internal test.");
    if (!date || daysUntil(date) === null) return fail("Pick a date.");
    if (daysUntil(date) < 0) return fail("Pick today or a later date.");
    const own = store.get("exams", []);
    if (own.length >= 40) return fail("That is a lot of dates. Remove a few first.");
    store.set("exams", [...own, { id: newId(), title, date }]);
    dateDlg.close();
    App.render();
    toast("Date added");
  });
  const removeOwnExam = (e) => {
    store.set("exams", store.get("exams", []).filter((x) => x.id !== e.id));
    App.render();
    toast("Date removed");
    focusAdd();
  };

  /* ---------- Study timer ---------- */
  // A stopwatch: it counts up while you study. Time is added to each day's total as it passes,
  // so leaving halfway still counts, and the weekly chart is always up to date.
  const NEW_TIMER = { subject: "", goal: "", elapsed: 0, startedAt: null, beat: null };
  const num = (v) => Number.isFinite(v) && v >= 0;
  const readTimer = () => {
    const t = store.get("timer", null);
    if (!t || typeof t !== "object") return { ...NEW_TIMER };
    return { subject: typeof t.subject === "string" ? t.subject : "", goal: typeof t.goal === "string" ? t.goal : "",
      elapsed: num(t.elapsed) ? t.elapsed : 0, startedAt: num(t.startedAt) ? t.startedAt : null, beat: num(t.beat) ? t.beat : null };
  };
  const elapsedOf = (t, now = Date.now()) => t.elapsed + (t.startedAt ? Math.max(0, (now - t.startedAt) / 1000) : 0);
  const secondsOf = (day) => !day ? 0 : num(day.sec) ? day.sec : num(day.min) ? day.min * 60 : 0;
  const todaySeconds = () => secondsOf(focusLog()[dateKey()]);
  const clockText = (secs) => { const s = Math.min(359999, Math.floor(secs)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
  // "1h 05m", "25m", "<1m"
  const lasting = (secs) => {
    const s = Math.round(secs);
    if (s <= 0) return "0m";
    if (s < 60) return "<1m";
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h ? `${h}h ${pad(m)}m` : `${m}m`;
  };
  const watchers = new Set(); // the focus room follows the same clock
  let lastTick = 0;

  // Adds the time since the last beat to the day it belongs to (a run can cross midnight)
  function credit(t, now) {
    if (!t.startedAt || !t.beat || now <= t.beat) return { ...t, beat: t.startedAt ? now : null };
    const log = { ...focusLog() };
    let from = t.beat;
    while (from < now) {
      const day = new Date(from);
      const to = Math.min(now, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime());
      const secs = (to - from) / 1000, key = dateKey(day), before = log[key] || { min: 0 };
      const total = secondsOf(before) + secs;
      const next = { ...before, min: Math.floor(total / 60), sec: Math.round(total * 10) / 10 };
      if (t.subject) next.subjects = { ...(before.subjects || {}), [t.subject]: Math.round(((before.subjects || {})[t.subject] || 0) * 10 + secs * 10) / 10 };
      log[key] = next;
      from = to;
    }
    store.set("focus-log", log);
    return { ...t, beat: now };
  }
  // The timer, stopped at "now", with the time so far counted
  const stopped = (t, now) => ({ ...credit(t, now), elapsed: elapsedOf(t, now), startedAt: null, beat: null });
  // A timer left running when the page closed comes back paused, with what was counted before it closed
  function settleOnLoad() {
    const t = readTimer();
    if (t.startedAt) store.set("timer", { ...t, elapsed: t.elapsed + Math.max(0, ((t.beat || t.startedAt) - t.startedAt) / 1000), startedAt: null, beat: null });
  }

  function paintTimer() {
    let t = readTimer();
    const now = Date.now();
    if (t.startedAt) {
      if (lastTick && now - lastTick > 120000) { // the phone slept or the tab was frozen: don't count the gap
        t = { ...t, elapsed: t.elapsed + Math.max(0, ((t.beat || t.startedAt) - t.startedAt) / 1000), startedAt: null, beat: null };
        store.set("timer", t);
        toast("Timer paused while you were away");
      } else if (!t.beat || now - t.beat >= 5000) {
        t = credit(t, now);
        store.set("timer", t);
      }
    }
    lastTick = now;
    const secs = Math.floor(elapsedOf(t, now)), running = !!t.startedAt, text = clockText(secs);
    document.title = running ? `${text} | ${SITE.name}` : SITE.name;
    watchers.forEach((fn) => fn(t, secs, text));
  }

  const change = (next) => { store.set("timer", next); paintTimer(); };
  const timer = {
    read: readTimer, today: todaySeconds, paint: paintTimer, text: clockText, lasting,
    elapsed: () => elapsedOf(readTimer()), get running() { return !!readTimer().startedAt; },
    watch: (fn) => watchers.add(fn),
    start() { const t = readTimer(); if (!t.startedAt) { const now = Date.now(); change({ ...t, startedAt: now, beat: now }); } else paintTimer(); },
    pause() { const t = readTimer(); if (t.startedAt) change(stopped(t, Date.now())); },
    toggle() { if (readTimer().startedAt) timer.pause(); else timer.start(); },
    // Choose what the timer is for. Time already counted stays with the old subject.
    setFocus(subject, goal = "") {
      const t = readTimer(), now = Date.now();
      const done = t.startedAt ? credit(t, now) : t;
      change({ ...done, subject: byId.has(subject) ? subject : "", goal: String(goal).slice(0, 80) });
    },
    // Back to 0:00:00. The study time already counted for today stays in your week.
    reset() {
      const t = readTimer(), now = Date.now();
      const done = t.startedAt ? credit(t, now) : t;
      change({ ...done, elapsed: 0, startedAt: t.startedAt ? now : null, beat: t.startedAt ? now : null });
    }
  };
  App.classesOn = classesOn;
  App.timer = timer;
  App.startTimerLoop = () => { settleOnLoad(); paintTimer(); setInterval(paintTimer, 500); };
  App.buildScene = buildScene;
})();
