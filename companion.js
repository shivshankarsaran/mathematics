/* Home screen, planner and the study timer */
"use strict";
(() => {
  const { $, el, icon, store, subjects, byId, semesters, tint, dateKey, daysUntil, niceDate, inDays, pad, toast } = App;
  const { DAYS, FULL_DAYS, minutes, clock } = App;
  // Your own entries (kept on this device) sit beside the classes your teacher listed
  const validSlot = (x) => x && typeof x === "object" && DAYS.includes(x.day) && /^\d\d:\d\d$/.test(x.time) && typeof x.title === "string" && typeof x.id === "string";
  const myTable = () => { const raw = store.get("mytable", []); return Array.isArray(raw) ? raw.filter(validSlot) : []; };
  const classesOn = (day) => [...App.classes(), ...myTable().map((x) => ({ ...x, mine: true }))]
    .filter((c) => c.day === DAYS[day]).sort((a, b) => minutes(a.time) - minutes(b.time) || (a.mine ? 1 : 0) - (b.mine ? 1 : 0));
  const listOf = (words) => words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
  // Elective boxes still empty in the current semester
  const unpicked = () => App.papers(App.semester()).filter((p) => !p.subject && App.optionsFor(p.sem, p.slot).length);
  const electiveNote = () => {
    const slots = unpicked().map((p) => p.slot);
    return slots.length ? `Classes for ${listOf(slots)} appear after you choose ${slots.length === 1 ? "it" : "them"}.` : "";
  };
  const hint = (text, label, href) => el("div", { class: "hint" }, el("p", {}, text), label && el("a", { class: "btn btn-quiet", href }, label));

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
  function classRow(c, status, editable) {
    const s = byId.get(c.subject);
    const detail = [c.mine && s && c.title !== s.name ? s.name : "", c.end && `Until ${clock(c.end)}`, c.room].filter(Boolean).join(", ");
    const text = [el("b", {}, c.mine ? c.title : s?.name || c.subject), el("span", {}, detail)];
    const card = c.mine
      ? el("div", { class: "slot-card mine" }, ...text, editable && el("div", { class: "slot-actions" },
        el("button", { type: "button", class: "link-btn", "data-fk": `slot-edit:${c.id}`, "aria-label": `Edit ${c.title}`, onclick: () => editSlot(c) }, "Edit"),
        el("button", { type: "button", class: "link-btn", "data-fk": `slot-del:${c.id}`, "aria-label": `Remove ${c.title}`, onclick: () => removeSlot(c) }, "Remove")))
      : el("a", { href: s ? `#subject=${encodeURIComponent(s.id)}` : "#library" }, ...text);
    return el("li", { class: `slot ${status || ""}${c.mine ? " is-mine" : ""}`, style: tint(s) },
      el("time", {}, clock(c.time)), card,
      status === "now" && el("em", {}, "Now"), status === "next" && el("em", {}, "Next"));
  }

  function examTicket(e, removable) {
    const d = App.parseDate(e.date);
    return el("li", { class: "ticket", style: tint(e.info) },
      el("div", { class: "ticket-date" }, el("b", {}, String(d.getDate())), el("span", {}, d.toLocaleDateString("en-IN", { month: "short" }))),
      el("div", { class: "ticket-text" }, el("b", {}, e.headline || e.info?.name || e.title), el("span", {}, e.sub || (e.info ? e.title : e.mine ? "Added by you" : "For everyone"))),
      el("div", { class: "ticket-left" }, e.days === 0 ? el("b", { class: "word" }, "Today") : [el("b", {}, String(e.days)), el("span", {}, e.days === 1 ? "day left" : "days left")]),
      removable && e.mine && el("button", { type: "button", class: "icon-btn small", "aria-label": `Remove ${e.title}`, "data-fk": `exam:${e.id}`,
        onclick: () => { store.set("exams", store.get("exams", []).filter((x) => x.id !== e.id)); App.render(); } }, icon("trash")));
  }

  /* ---------- Exam countdown ---------- */
  const whenText = (d) => d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
  const examName = (e) => e.headline || e.info?.name || e.title;
  const examSub = (e) => e.sub || (e.info ? e.title : e.mine ? "Added by you" : "For everyone");
  const dayLine = (e) => [niceDate(e.date, { weekday: "short", day: "numeric", month: "short" }), e.time && App.isTime(e.time) ? clock(e.time) : ""].filter(Boolean).join(", ");

  function renderExams() {
    const list = App.allExams();
    const card = $("examCard");
    card.style.cssText = "";
    if (!list.length) {
      card.classList.add("is-empty");
      card.replaceChildren(el("div", { class: "exam-empty" },
        el("span", { class: "exam-empty-icon", "aria-hidden": "true" }, icon("planner")),
        el("b", {}, "No exam dates yet"),
        el("p", {}, "Add a date in the Planner and the countdown starts here."),
        el("a", { class: "btn btn-solid", href: "#planner" }, "Add an exam date")));
      return;
    }
    card.classList.remove("is-empty");
    const [next, ...rest] = list;
    card.style.cssText = tint(next.info);
    const digits = next.days === 0 ? [el("span", { class: "leaf-digit is-word" }, el("b", {}, "Today"))]
      : String(next.days).split("").map((d) => el("span", { class: "leaf-digit" }, el("b", {}, d)));
    const unit = next.days === 0 ? "All the best!" : next.days === 1 ? "day left" : "days left";
    card.replaceChildren(...[
      el("div", { class: "exam-lead" },
        el("div", { class: "leaf", role: "img", "aria-label": next.days === 0 ? "Exam today" : `${next.days} ${next.days === 1 ? "day" : "days"} left` },
          el("div", { class: "leaf-digits", "aria-hidden": "true" }, ...digits),
          el("span", { class: "leaf-unit", "aria-hidden": "true" }, unit)),
        el("div", { class: "exam-main" },
          el("p", { class: "exam-kind" }, el("i", { "aria-hidden": "true" }), examSub(next)),
          el("h3", {}, examName(next)),
          el("p", { class: "exam-when" }, icon("planner"), dayLine(next)),
          next.info && el("a", { class: "btn btn-quiet exam-open", href: `#subject=${encodeURIComponent(next.info.id)}` }, "Open this paper"))),
      rest.length && el("ul", { class: "exam-list", "aria-label": "Exams after this one" }, ...rest.slice(0, 3).map((e) => {
        const d = App.parseDate(e.date);
        return el("li", { class: "exam-row", style: tint(e.info) },
          el("div", { class: "exam-row-date", "aria-hidden": "true" }, el("b", {}, String(d.getDate())), el("span", {}, d.toLocaleDateString("en-IN", { month: "short" }))),
          el("div", { class: "exam-row-text" }, el("b", {}, examName(e)), el("span", {}, examSub(e))),
          el("span", { class: "exam-row-when" }, whenText(e.days)));
      }))
    ].filter(Boolean));
  }

  const focusLog = () => store.get("focus-log", {});
  const stat = (value, label) => el("div", { class: "stat" }, el("b", {}, value), el("span", {}, label));

  App.views.home = () => { renderSky(); renderExams(); };

  /* ---------- Planner ---------- */
  let pickedDay = new Date().getDay() || 1;
  const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  function renderTasks() {
    const tasks = store.get("tasks", []).sort((a, b) => a.done - b.done || (a.due || "9999").localeCompare(b.due || "9999") ||
      (a.start || a.end || "99:99").localeCompare(b.start || b.end || "99:99"));
    $("clearDone").hidden = !tasks.some((t) => t.done);
    if (!tasks.length) return $("tasks").replaceChildren(hint("Nothing to do yet. Add your first task."));
    $("tasks").replaceChildren(el("ul", { class: "task-list" }, tasks.map((t) => {
      const s = byId.get(t.subject);
      const days = t.due ? daysUntil(t.due) : null;
      const due = days === null ? "" : days < 0 ? `Overdue since ${niceDate(t.due)}` : `Due ${days < 2 ? inDays(days) : niceDate(t.due)}`;
      const when = t.start && t.end ? `${clock(t.start)} to ${clock(t.end)}` : t.start ? `Starts ${clock(t.start)}` : t.end ? `Ends ${clock(t.end)}` : "";
      const bell = (t.start || t.end) && !t.done;
      return el("li", { class: `task${t.done ? " done" : ""}${days !== null && days < 0 && !t.done ? " late" : ""}`, style: tint(s) },
        el("label", {},
          el("input", { type: "checkbox", checked: t.done, "data-fk": `task:${t.id}`, onchange: (e) => {
            const spot = e.target.getBoundingClientRect();
            const checked = e.target.checked;
            store.set("tasks", store.get("tasks", []).map((x) => x.id === t.id ? { ...x, done: checked } : x));
            App.render();
            if (checked) App.celebrate({ getBoundingClientRect: () => spot });
          } }),
          el("span", {}, el("b", {}, t.text), (s || due || when) && el("small", {}, s && el("i", {}, s.name), due && el("span", {}, due),
            when && el("span", { class: "when" }, bell && icon("bell"), when)))),
        el("button", { type: "button", class: "icon-btn small", "aria-label": `Edit ${t.text}`, "data-fk": `task-edit:${t.id}`, onclick: () => openTaskForm(t) }, icon("edit")),
        el("button", { type: "button", class: "icon-btn small", "aria-label": `Delete ${t.text}`,
          onclick: () => { store.set("tasks", store.get("tasks", []).filter((x) => x.id !== t.id)); App.render(); } }, icon("trash")));
    })));
  }

  function renderWeek() {
    const today = new Date().getDay();
    const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => d !== 0 || classesOn(0).length);
    if (!days.includes(pickedDay)) pickedDay = days[0];
    $("dayTabs").replaceChildren(...days.map((d) => el("button", { type: "button", "aria-pressed": String(d === pickedDay), "data-fk": `day:${d}`,
      onclick: () => { pickedDay = d; renderWeek(); document.querySelector(`[data-fk="day:${d}"]`)?.focus(); } }, DAYS[d])));
    $("week").style.setProperty("--days", days.length);
    $("week").replaceChildren(...days.map((d) => el("div", { class: `day${d === pickedDay ? " picked" : ""}${d === today ? " is-today" : ""}` },
      el("h3", {}, FULL_DAYS[d]),
      classesOn(d).length ? el("ol", {}, classesOn(d).map((c) => classRow(c, "", true))) : el("p", { class: "free" }, "Nothing planned"))));
    const mine = myTable().length;
    $("weekNote").textContent = [electiveNote(), mine ? "" : "Tap Add my own to build your personal timetable. It stays on this device."].filter(Boolean).join(" ");
  }

  /* ---------- Your own timetable ---------- */
  const slotForm = $("slotForm");
  function openSlotForm(entry) {
    slotForm.hidden = false;
    slotForm.reset();
    slotForm.elements.id.value = entry?.id || "";
    $("slotHeading").textContent = entry ? "Edit this entry" : "Add to my timetable";
    slotForm.elements.title.value = entry?.title || "";
    slotForm.elements.subject.value = byId.has(entry?.subject) ? entry.subject : "";
    slotForm.elements.room.value = entry?.room || "";
    slotForm.elements.time.value = entry?.time || "";
    slotForm.elements.end.value = entry?.end || "";
    slotForm.querySelectorAll('input[name="days"]').forEach((box) => { box.checked = entry ? box.value === entry.day : box.value === DAYS[pickedDay]; });
    $("addSlotBtn").setAttribute("aria-expanded", "true");
    slotForm.elements.title.focus({ preventScroll: false });
    slotForm.scrollIntoView({ block: "nearest", behavior: App.calm() ? "auto" : "smooth" });
  }
  function closeSlotForm() {
    slotForm.hidden = true;
    $("addSlotBtn").setAttribute("aria-expanded", "false");
    $("addSlotBtn").focus({ preventScroll: true });
  }
  function editSlot(entry) { openSlotForm(entry); }
  function removeSlot(entry) {
    store.set("mytable", myTable().filter((x) => x.id !== entry.id));
    App.render();
    toast("Removed from your timetable");
    $("addSlotBtn").focus({ preventScroll: true });
  }
  $("addSlotBtn").addEventListener("click", () => (slotForm.hidden ? openSlotForm() : closeSlotForm()));
  $("slotCancel").addEventListener("click", closeSlotForm);
  slotForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = slotForm.elements;
    const subject = f.subject.value;
    const title = f.title.value.trim() || byId.get(subject)?.name || "";
    const chosen = [...slotForm.querySelectorAll('input[name="days"]:checked')].map((box) => box.value);
    if (!title) return toast("Give it a name or choose a subject.");
    if (!chosen.length) return toast("Pick at least one day.");
    if (!f.time.value) return toast("Add a start time.");
    if (f.end.value && minutes(f.end.value) <= minutes(f.time.value)) return toast("The end time must come after the start time.");
    const editing = f.id.value;
    const kept = myTable().filter((x) => x.id !== editing);
    if (kept.length + chosen.length > 150) return toast("That is a lot of entries. Remove a few first.");
    const added = chosen.map((day) => ({ id: newId(), day, time: f.time.value, end: f.end.value, title, subject, room: f.room.value.trim() }));
    store.set("mytable", [...kept, ...added]);
    pickedDay = DAYS.indexOf(chosen[0]);
    slotForm.hidden = true;
    $("addSlotBtn").setAttribute("aria-expanded", "false");
    App.render();
    toast(editing ? "Entry updated" : chosen.length > 1 ? `Added to ${chosen.length} days` : "Added to your timetable");
    $("addSlotBtn").focus({ preventScroll: true });
  });

  App.views.planner = () => {
    renderTasks(); renderWeek(); taskHint(); App.paintReminders();
    const exams = App.allExams();
    $("plannerExams").replaceChildren(exams.length ? el("ul", { class: "tickets" }, exams.map((e) => examTicket(e, true)))
      : hint("No upcoming dates."));
  };

  const taskForm = $("taskForm");
  const taskHint = () => {
    const { lead } = App.notify.settings();
    $("taskHint").textContent = `Add a time and you get a reminder ${App.notify.leadName(lead)} before it starts and before it ends.`;
  };
  function openTaskForm(task) {
    taskForm.reset();
    taskForm.elements.id.value = task?.id || "";
    taskForm.elements.text.value = task?.text || "";
    taskForm.elements.subject.value = byId.has(task?.subject) ? task.subject : "";
    taskForm.elements.due.value = task?.due || "";
    taskForm.elements.start.value = task?.start || "";
    taskForm.elements.end.value = task?.end || "";
    $("taskSave").lastChild.textContent = task ? "Save task" : "Add task";
    $("taskCancel").hidden = !task;
    taskHint();
    if (task) { taskForm.scrollIntoView({ block: "center", behavior: App.calm() ? "instant" : "smooth" }); taskForm.elements.text.focus(); }
  }
  $("taskCancel").addEventListener("click", () => openTaskForm());
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = taskForm.elements;
    const text = f.text.value.trim();
    if (!text) return;
    const start = f.start.value, end = f.end.value;
    if (start && end && minutes(end) <= minutes(start)) return toast("The end time must come after the start time.");
    const old = store.get("tasks", []).find((x) => x.id === f.id.value);
    // A time needs a day, so a task with a time but no date is for today
    const task = { id: old?.id || newId(), text, subject: f.subject.value, due: f.due.value || (start || end ? dateKey() : ""), start, end, done: old?.done || false };
    store.set("tasks", old ? store.get("tasks", []).map((x) => (x.id === old.id ? task : x)) : [...store.get("tasks", []), task]);
    App.notify.afterSave(task);
    openTaskForm();
    App.render();
    toast(old ? "Task saved" : (start || end) ? `Task added. Reminder set ${App.notify.leadName(App.notify.settings().lead)} before.` : "Task added");
  });
  $("clearDone").addEventListener("click", () => { store.set("tasks", store.get("tasks", []).filter((t) => !t.done)); App.render(); });
  $("examForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const title = data.get("title").trim(), date = data.get("date");
    if (!title) return;
    if (daysUntil(date) === null || daysUntil(date) < 0) return toast("Pick today or a later date.");
    store.set("exams", [...store.get("exams", []), { id: newId(), title, date }]);
    e.target.reset();
    App.render();
    toast("Date added");
  });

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
    lobbyFlip.set(text);
    $("lobbyClock").setAttribute("aria-label", `${lasting(secs)} on the timer`);
    $("lobbyMode").textContent = running ? "Counting now" : secs > 0 ? "Paused" : "Ready when you are";
    const label = running ? "Return to focus room" : secs > 0 ? "Resume in focus room" : "Enter focus room";
    if ($("startLabel").textContent !== label) $("startLabel").textContent = label;
    $("resetBtn").disabled = secs === 0 && !running;
    $("liveDot").hidden = !running;
    document.title = running ? `${text} | ${SITE.name}` : SITE.name;
    watchers.forEach((fn) => fn(t, secs, text));
  }

  /* ---------- Your week ---------- */
  let weekShift = 0; // 0 = this week, -1 = last week ...
  const WEEK = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  const short = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  function renderStats() {
    const log = focusLog();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) + weekShift * 7);
    const days = WEEK.map((dow, i) => {
      const d = new Date(monday); d.setDate(monday.getDate() + i);
      const entry = log[dateKey(d)];
      return { date: d, day: DAYS[dow], full: FULL_DAYS[dow], secs: secondsOf(entry), subjects: entry?.subjects || {},
        today: d.getTime() === today.getTime(), future: d.getTime() > today.getTime() };
    });
    const sunday = days[6].date;
    const total = days.reduce((sum, d) => sum + d.secs, 0);
    const counted = days.filter((d) => !d.future).length;
    const best = days.reduce((top, d) => d.secs > top.secs ? d : top, days[0]);
    const max = Math.max(3600, ...days.map((d) => d.secs));
    const title = weekShift === 0 ? "This week" : weekShift === -1 ? "Last week" : `${short(monday)} to ${short(sunday)}`;

    const nav = el("div", { class: "week-nav" },
      el("button", { type: "button", class: "icon-btn", "aria-label": "Previous week", "data-fk": "week-prev", onclick: () => { weekShift--; renderStats(); } }, icon("left")),
      el("div", {}, el("b", {}, title), el("span", {}, `${short(monday)} to ${short(sunday)}`)),
      el("button", { type: "button", class: "icon-btn", "aria-label": "Next week", "data-fk": "week-next", disabled: weekShift >= 0, onclick: () => { weekShift++; renderStats(); } }, icon("right")));

    const numbers = el("div", { class: "stats week-stats" },
      stat(lasting(total), "studied this week"),
      stat(lasting(total / Math.max(1, counted)), "a day on average"),
      stat(best.secs ? `${best.full.slice(0, 3)} ${lasting(best.secs)}` : "None yet", "best day"));

    const chart = el("ul", { class: "chart week-chart" }, days.map((d) => el("li", { class: `${d.today ? "today " : ""}${d.future ? "future" : ""}`, tabindex: "0",
      "aria-label": `${d.full}: ${d.future ? "not yet" : lasting(d.secs)}`, "data-tip": `${d.full}, ${lasting(d.secs)}` },
      el("div", { class: "bar-space" },
        el("span", { class: "bar-value" }, d.secs >= 60 ? lasting(d.secs) : ""),
        el("i", { style: `height:${d.secs ? Math.max(3, (d.secs / max) * 100) : 0}%` })),
      el("small", {}, d.today ? "Today" : d.day))));

    // Where the time went, by paper
    const bySubject = {};
    days.forEach((d) => Object.entries(d.subjects).forEach(([id, s]) => { bySubject[id] = (bySubject[id] || 0) + s; }));
    const named = Object.values(bySubject).reduce((a, b) => a + b, 0);
    const rows = Object.entries(bySubject).filter(([id, s]) => byId.get(id) && s > 0).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([id, s]) => ({ name: byId.get(id).name, s, style: tint(byId.get(id)) }));
    if (total - named >= 60) rows.push({ name: "No subject chosen", s: total - named, style: "--c:var(--muted)" });
    const split = total > 0 ? el("div", { class: "split" }, el("h3", { class: "chart-title" }, "Where the time went"),
      el("ul", {}, rows.map((r) => el("li", { style: r.style },
        el("span", { class: "split-name" }, r.name), el("span", { class: "split-time" }, lasting(r.s)),
        el("i", { class: "split-bar", "aria-hidden": "true" }, el("b", { style: `width:${Math.max(3, (r.s / total) * 100)}%` })))))) : null;

    const table = el("table", { class: "sr-only" }, el("caption", {}, `Study time, ${short(monday)} to ${short(sunday)}`),
      el("tbody", {}, days.map((d) => el("tr", {}, el("th", { scope: "row" }, d.full), el("td", {}, d.future ? "Not yet" : lasting(d.secs))))));

    $("focusStats").replaceChildren(...[nav, numbers, el("h3", { class: "chart-title" }, "Time studied each day"), chart, table,
      total === 0 ? el("p", { class: "chart-empty" }, weekShift === 0
        ? "Time is counted while the timer runs in the focus room. Your first bar appears here."
        : "No study time was counted in this week.") : null, split].filter(Boolean));
  }

  const lobbyClip = $("lobbyVideo");
  lobbyClip.addEventListener("playing", () => lobbyClip.classList.add("live"));
  lobbyClip.addEventListener("error", () => { lobbyClip.hidden = true; });
  // The preview only plays while it is on screen
  if ("IntersectionObserver" in window) new IntersectionObserver(([seen]) => {
    if (seen.isIntersecting && lobbyClip.getAttribute("src")) lobbyClip.play().catch(() => {}); else lobbyClip.pause();
  }).observe(lobbyClip);

  function renderLobby() {
    const current = App.room.prefs().scene;
    const scenes = App.room.scenes;
    const scene = scenes.find((s) => s.id === current) || scenes[0];
    $("lobbyArt").src = `scenes/${scene.id}.jpg`;
    $("lobbyScene").textContent = scene.name;
    const clip = App.room.clipOf(scene);
    if (clip && !App.calm() && !navigator.connection?.saveData) {
      if (lobbyClip.getAttribute("src") !== clip) { lobbyClip.classList.remove("live"); lobbyClip.src = clip; }
      lobbyClip.hidden = false;
    } else {
      lobbyClip.pause();
      lobbyClip.classList.remove("live");
      lobbyClip.hidden = true;
      lobbyClip.removeAttribute("src");
    }
    $("sceneStrip").replaceChildren(...scenes.map((s) => el("button", { type: "button", "aria-pressed": String(s.id === current),
      "data-fk": `scene:${s.id}`, onclick: () => App.room.setScene(s.id) },
      el("img", { src: `scenes/${s.id}.jpg`, alt: "", width: "960", height: "540", loading: "lazy" }), el("span", {}, s.name))));
    $("roomTip").textContent = App.device.ios && !App.device.standalone()
      ? "On iPhone, add this app to your Home Screen for a focus room without browser bars."
      : "The room opens full screen and keeps your screen awake.";
  }

  App.views.focus = () => {
    const t = readTimer();
    $("focusSubject").value = App.mySubjects().some((s) => s.id === t.subject) ? t.subject : "";
    if (document.activeElement !== $("focusGoal")) $("focusGoal").value = t.goal || "";
    $("goalIdeas").replaceChildren(...store.get("tasks", []).filter((x) => !x.done).slice(0, 8).map((x) => el("option", { value: x.text })));
    renderLobby(); renderStats(); paintTimer();
  };

  const change = (next) => { store.set("timer", next); paintTimer(); };
  const timer = {
    read: readTimer, today: todaySeconds, paint: paintTimer, text: clockText, lasting,
    elapsed: () => elapsedOf(readTimer()), get running() { return !!readTimer().startedAt; },
    watch: (fn) => watchers.add(fn),
    start() { const t = readTimer(); if (!t.startedAt) { const now = Date.now(); change({ ...t, startedAt: now, beat: now }); } else paintTimer(); },
    pause() { const t = readTimer(); if (t.startedAt) change(stopped(t, Date.now())); },
    toggle() { if (readTimer().startedAt) timer.pause(); else timer.start(); },
    // Back to 0:00:00. The study time already counted for today stays in your week.
    reset() {
      const t = readTimer(), now = Date.now();
      const done = t.startedAt ? credit(t, now) : t;
      change({ ...done, elapsed: 0, startedAt: t.startedAt ? now : null, beat: t.startedAt ? now : null });
    }
  };
  $("resetBtn").addEventListener("click", () => { timer.reset(); toast("Timer reset. Your study time is saved."); });
  $("focusSubject").addEventListener("change", (e) => { const t = readTimer(); change(t.startedAt ? { ...credit(t, Date.now()), subject: e.target.value } : { ...t, subject: e.target.value }); });
  $("focusGoal").addEventListener("input", (e) => change({ ...readTimer(), goal: e.target.value }));

  const lobbyFlip = App.flipClock($("lobbyClock"));
  App.classesOn = classesOn;
  App.timer = timer;
  App.startTimerLoop = () => { settleOnLoad(); paintTimer(); setInterval(paintTimer, 500); };
  App.buildScene = buildScene;
})();
