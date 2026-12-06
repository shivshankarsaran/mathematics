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
    const stars = Array.from({ length: 70 }, () => el("i", { class: "star-dot", style:
      `left:${random() * 100}%;top:${random() * 68}%;--s:${1 + random() * 2}px;animation-delay:${-random() * 4}s` }));
    const clouds = [0, 1, 2].map((n) => el("i", { class: `cloud c${n}` }));
    // Campus skyline: library building between two hills
    const windows = [];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 7; col++) {
        windows.push(`<rect class="win${(row * 7 + col) % 3 === 0 ? " dim" : ""}" x="${846 + col * 28}" y="${106 + row * 30}" width="12" height="18" rx="6"/>`);
      }
    }
    const art = el("div", { class: "sky-layers" }, ...stars, ...clouds, el("i", { class: "comet" }), el("i", { class: "orb", id: "orb" }));
    const land = el("div", { class: "land" });
    land.innerHTML = `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMaxYMax slice">
      <path class="hill-far" d="M0 150C150 90 290 100 430 140S720 190 880 120s240-50 320-10v110H0Z"/>
      <g class="campus"><path d="M826 96 938 46l112 50v6H826Z"/><rect x="834" y="100" width="208" height="90"/>
        <rect x="930" y="20" width="16" height="34"/><circle cx="938" cy="76" r="11" class="win"/></g>
      ${windows.join("")}
      <path class="hill-near" d="M0 190c130-40 260-30 390-2s290 22 430-6 270-12 380 10v28H0Z"/>
      <g class="trees"><circle cx="770" cy="176" r="20"/><circle cx="798" cy="184" r="14"/><circle cx="1072" cy="178" r="18"/><circle cx="170" cy="168" r="16"/><circle cx="194" cy="176" r="11"/></g>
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
    $("skyDate").textContent = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    $("profileLink").textContent = semesters.length > 1 ? `Semester ${App.semester()}, edit profile` : "Edit profile";
    $("courseChipName").textContent = App.course.name;

    const exam = App.allExams()[0];
    const open = store.get("tasks", []).filter((x) => !x.done).length;
    const left = classesOn(now.getDay()).filter((c) => minutes(c.end || c.time) > hour * 60).length;
    $("skyLine").textContent = [
      exam ? `${exam.info ? `${exam.info.name} ${exam.title.charAt(0).toLowerCase()}${exam.title.slice(1)}` : exam.title} is ${inDays(exam.days)}.` : "",
      left ? `${left} ${left === 1 ? "thing" : "things"} left on today's timetable.` : "",
      open ? `${open} ${open === 1 ? "task" : "tasks"} to finish.` : ""
    ].filter(Boolean).join(" ") || "Your notes, classes and plans in one place.";
  }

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

  function renderToday() {
    const now = new Date();
    const at = now.getHours() * 60 + now.getMinutes();
    const list = classesOn(now.getDay());
    const note = electiveNote() && el("p", { class: "note" }, electiveNote());
    const fill = (content) => $("today").replaceChildren(...[content, note].filter(Boolean));
    if (!list.length) {
      const offset = [1, 2, 3, 4, 5, 6, 7].find((n) => classesOn((now.getDay() + n) % 7).length);
      return fill(offset
        ? hint(`Nothing planned today. Next up is ${FULL_DAYS[(now.getDay() + offset) % 7]} at ${clock(classesOn((now.getDay() + offset) % 7)[0].time)}.`)
        : hint("No classes or plans yet. Build your own weekly timetable.", "Make my timetable", "#planner"));
    }
    let nextFound = false;
    fill(el("ol", { class: "timeline" }, list.map((c) => {
      const start = minutes(c.time), end = minutes(c.end || c.time) || start + 60;
      let status = "";
      if (at >= end) status = "past";
      else if (at >= start) status = "now";
      else if (!nextFound) { status = "next"; nextFound = true; }
      return classRow(c, status);
    })));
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

  function renderShelves() {
    let i = 0, gaps = 0;
    const current = App.semester();
    const many = semesters.length > 1;
    const own = !!App.course.mine;
    $("shelves").replaceChildren(...[current, ...semesters.filter((s) => s !== current)].map((sem) => {
      const books = App.papers(sem).map(({ slot, label, subject: s }, n) => {
        const height = [100, 96, 104, 90, 98, 93, 101][n % 7];
        if (!s) { // not picked yet: just the box name, no book
          gaps++;
          return el("button", { type: "button", class: "gap", style: `--h:${height}`, "data-fk": `gap:${sem}:${slot}`,
            "aria-label": `Choose ${slot} for ${App.termLabel(sem)}`, onclick: () => App.openPicker(sem, slot) }, slot);
        }
        const p = App.progressOf(s);
        const about = `${s.name}, ${label}, ${Math.round(p.ratio * 100)}% of ${s.mine ? "topics" : "syllabus"} done`;
        return el("a", { class: "book", href: `#subject=${encodeURIComponent(s.id)}`, "data-id": s.id, title: about,
          "data-fk": `book:${s.id}`, "aria-label": about,
          style: `${tint(s)};--h:${height};--i:${i++};--p:${p.ratio}` },
          p.count > 0 && el("i", { class: "ribbon" }),
          el("span", { class: "book-name" }, s.name),
          el("span", { class: "book-count" }, label));
      });
      if (own) books.push(el("button", { type: "button", class: "gap", style: "--h:94", "data-fk": "add-paper", "aria-label": "Add a paper to this exam",
        onclick: () => App.openCourseEditor(App.courseId) }, "+"));
      return el("div", { class: "shelf" }, el("div", { class: "books" }, books),
        el("h3", {}, App.termLabel(sem), many && sem === current && el("em", {}, "Current")));
    }));
    $("shelfNote").textContent = `${gaps ? "Tap an empty DSE space to choose that elective. " : ""}The gold ribbon grows as you tick off ${own ? "topics" : "syllabus units"}.`;
  }

  function renderRecents() {
    const recent = App.recentItems().slice(0, 4);
    if (!recent.length) return $("recents").replaceChildren(hint("Files you open will wait for you here.", "Browse the library", "#library"));
    $("recents").replaceChildren(el("ul", { class: "recent-list" }, recent.map((f) => el("li", {},
      el("button", { type: "button", style: tint(f.subject), "data-fk": `recent:${f.key}`, onclick: () => App.library.openFile(f) },
        el("span", { class: "badge" }, f.badge), el("span", {}, el("b", {}, f.title), el("small", {}, f.subject.name)))))));
  }

  const focusLog = () => store.get("focus-log", {});
  function streak() {
    const log = focusLog();
    const day = new Date();
    if (!log[dateKey(day)]) day.setDate(day.getDate() - 1);
    let count = 0;
    while (log[dateKey(day)]) { count++; day.setDate(day.getDate() - 1); }
    return count;
  }
  const stat = (value, label) => el("div", { class: "stat" }, el("b", {}, value), el("span", {}, label));

  function renderProgress() {
    const sem = App.semester();
    const totals = App.papers(sem).filter((p) => p.subject).map((p) => App.progressOf(p.subject))
      .reduce((sum, p) => ({ count: sum.count + p.count, total: sum.total + p.total }), { count: 0, total: 0 });
    const ratio = totals.total ? totals.count / totals.total : 0;
    const missing = unpicked();
    $("progress").replaceChildren(el("div", { class: "progress-card" },
      el("div", { class: "ring big", style: `--p:${Math.round(ratio * 100)}`, role: "img", "aria-label": `${Math.round(ratio * 100)}% of syllabus done` },
        el("span", {}, `${Math.round(ratio * 100)}%`)),
      el("div", {}, el("p", {}, totals.total ? `${totals.count} of ${totals.total} ${App.course.mine ? "topics" : "units"} done${semesters.length > 1 ? ` in Semester ${sem}` : ""}` : "Add topics to your papers in the Library to track your progress."),
        el("div", { class: "stats" }, stat(String(focusLog()[dateKey()]?.min || 0), "minutes focused today"), stat(String(streak()), "day streak")),
        missing.length > 0 && el("button", { type: "button", class: "card-link", "data-fk": "pick-next",
          onclick: () => App.openPicker(sem, missing[0].slot) }, `Choose ${listOf(missing.map((p) => p.slot))}`))));
  }

  function renderNotices() {
    $("noticeBlock").hidden = !App.notices.length;
    $("notices").replaceChildren(...App.notices.map((n) => el("article", { class: "sticky" },
      el("h3", {}, n.title), el("p", {}, n.text), n.date && el("time", {}, niceDate(n.date)))));
  }

  App.views.home = () => {
    renderSky(); renderToday(); renderShelves(); renderRecents(); renderProgress(); renderNotices();
    const exams = App.allExams().slice(0, 3);
    $("homeExams").replaceChildren(exams.length ? el("ul", { class: "tickets" }, exams.map((e) => examTicket(e, false)))
      : hint("No upcoming exams. Add a date to start a countdown.", "Add a date", "#planner"));
  };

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

  /* ---------- Focus timer ---------- */
  const PRESETS = { "25": [25, 5], "50": [50, 10], "90": [90, 15], "15": [15, 3] };
  const fresh = (preset = "25", mode = "focus", subject = "", goal = "") =>
    ({ preset, mode, subject, goal, endsAt: null, left: PRESETS[preset][mode === "focus" ? 0 : 1] * 60 });
  const readTimer = () => { const t = store.get("timer", null); return t && PRESETS[t.preset] ? t : fresh(); };
  const length = (t) => PRESETS[t.preset][t.mode === "focus" ? 0 : 1] * 60;
  const remaining = (t) => t.endsAt ? Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000)) : t.left;
  const watchers = new Set(); // the focus room follows the same clock
  const todayLog = () => focusLog()[dateKey()] || { min: 0, sessions: 0 };

  function finishRound(t) {
    if (t.mode === "focus") {
      const log = focusLog();
      const key = dateKey(new Date(t.endsAt));
      const day = log[key] || { min: 0, sessions: 0 };
      store.set("focus-log", { ...log, [key]: { min: day.min + PRESETS[t.preset][0], sessions: day.sessions + 1 } });
    }
    store.set("timer", fresh(t.preset, t.mode === "focus" ? "break" : "focus", t.subject, t.mode === "focus" ? t.goal : ""));
    const inRoom = App.room?.isOpen;
    App.room?.roundDone(t);
    if (!inRoom) toast(t.mode === "focus" ? "Round complete. Take a short break." : "Break over. Ready for the next round?");
    App.render();
    paintTimer();
    if (t.mode === "focus" && !inRoom) App.celebrate($("lobbyTime").offsetParent ? $("lobbyTime") : null);
  }

  function paintTimer() {
    const t = readTimer();
    if (t.endsAt && Date.now() >= t.endsAt) return finishRound(t);
    const left = remaining(t);
    const text = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
    const started = !!t.endsAt || left < length(t);
    $("lobbyTime").textContent = text;
    $("lobbyMode").textContent = `${t.mode === "focus" ? "Focus" : "Break"}${started && !t.endsAt ? ", paused" : t.endsAt ? ", running" : " round"}`;
    const label = t.endsAt ? "Return to focus room" : started ? "Resume in focus room" : t.mode === "focus" ? "Enter focus room" : "Start break";
    if ($("startLabel").textContent !== label) $("startLabel").textContent = label;
    $("skipBtn").textContent = t.mode === "focus" ? "Skip to break" : "Skip the break";
    $("liveDot").hidden = !t.endsAt;
    document.title = t.endsAt ? `${text} ${t.mode} | ${SITE.name}` : SITE.name;
    watchers.forEach((fn) => fn(t, left, text));
  }

  function renderStats() {
    const log = focusLog();
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { day: DAYS[d.getDay()], full: FULL_DAYS[d.getDay()], min: log[dateKey(d)]?.min || 0, today: i === 6 };
    });
    const max = Math.max(60, ...week.map((d) => d.min));
    const today = todayLog();
    $("focusStats").replaceChildren(...[
      el("div", { class: "stats" }, stat(String(today.min), "minutes today"), stat(String(today.sessions), "rounds today"), stat(String(streak()), "day streak")),
      el("h3", { class: "chart-title" }, "Minutes focused, last 7 days"),
      el("ul", { class: "chart" }, week.map((d) => el("li", { class: d.today ? "today" : "", tabindex: "0",
        "aria-label": `${d.full}: ${d.min} minutes`, "data-tip": `${d.min} min` },
        el("div", { class: "bar-space" }, el("span", { class: "bar-value" }, d.min ? String(d.min) : ""),
          el("i", { style: `height:${(d.min / max) * 82}%` })),
        el("small", {}, d.today ? "Today" : d.day)))),
      !week.some((d) => d.min) && el("p", { class: "chart-empty" }, "Finish a round and your first bar appears here.")
    ].filter(Boolean));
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
    $("presets").replaceChildren(...Object.entries(PRESETS).map(([id, [f, b]]) =>
      el("button", { type: "button", "aria-pressed": String(t.preset === id), "data-fk": `preset:${id}`,
        "aria-label": `${f} minutes of focus, ${b} minute break`,
        onclick: () => {
          if (readTimer().endsAt) return toast("Pause or reset the timer first.");
          store.set("timer", fresh(id, "focus", t.subject, t.goal));
          App.render();
        } }, `${f} + ${b}`)));
    $("focusSubject").value = App.mySubjects().some((s) => s.id === t.subject) ? t.subject : "";
    if (document.activeElement !== $("focusGoal")) $("focusGoal").value = t.goal || "";
    $("goalIdeas").replaceChildren(...store.get("tasks", []).filter((x) => !x.done).slice(0, 8).map((x) => el("option", { value: x.text })));
    renderLobby(); renderStats(); paintTimer();
  };

  const change = (next) => { store.set("timer", next); paintTimer(); };
  const timer = {
    PRESETS, read: readTimer, length, today: todayLog, paint: paintTimer,
    watch: (fn) => watchers.add(fn),
    start() { const t = readTimer(); if (!t.endsAt) change({ ...t, endsAt: Date.now() + t.left * 1000 }); else paintTimer(); },
    pause() { const t = readTimer(); if (t.endsAt) change({ ...t, left: remaining(t), endsAt: null }); },
    toggle() { if (readTimer().endsAt) timer.pause(); else timer.start(); },
    reset() { const t = readTimer(); change(fresh(t.preset, t.mode, t.subject, t.goal)); },
    skip() { const t = readTimer(); change(fresh(t.preset, t.mode === "focus" ? "break" : "focus", t.subject, t.goal)); }
  };
  $("resetBtn").addEventListener("click", () => { timer.reset(); toast("Round reset"); });
  $("skipBtn").addEventListener("click", timer.skip);
  $("focusSubject").addEventListener("change", (e) => change({ ...readTimer(), subject: e.target.value }));
  $("focusGoal").addEventListener("input", (e) => change({ ...readTimer(), goal: e.target.value }));

  App.classesOn = classesOn;
  App.timer = timer;
  App.startTimerLoop = () => { paintTimer(); setInterval(paintTimer, 500); };
  App.buildScene = buildScene;
})();
