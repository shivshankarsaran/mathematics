/* Attendance: a weekly schedule, marking each class, changing one day, and a report */
"use strict";
(() => {
  const { $, el, icon, store, byId, tint, dateKey, parseDate, minutes, clock, isTime, isDay, toast, DAYS, FULL_DAYS } = App;
  const MARKS = [["p", "Present"], ["a", "Absent"], ["c", "Cancelled"]];
  const LIMIT = { week: 300, days: 1000, marks: 2000 };
  const uid = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  /* ---------- What is saved ---------- */
  const isPeriod = (p) => App.isObject(p) && App.isText(p.id) && isTime(p.start) && (!p.end || isTime(p.end)) &&
    App.isText(p.subject ?? "") && App.isText(p.title ?? "") && App.isText(p.room ?? "");
  const isSlot = (p) => isPeriod(p) && DAYS.includes(p.day);
  const checks = {
    // The weekly schedule: one entry per class per weekday
    "att-week": (v) => Array.isArray(v) && v.length <= LIMIT.week && v.every(isSlot),
    // A day that differs from the schedule: its own list of classes, or a holiday
    "att-days": (v) => App.isObject(v) && Object.keys(v).length <= LIMIT.days && Object.entries(v).every(([k, d]) => isDay(k) && App.isObject(d) &&
      (d.off === undefined || typeof d.off === "boolean") && Array.isArray(d.periods ?? []) && (d.periods ?? []).length <= 40 && (d.periods ?? []).every(isPeriod)),
    // Marks by date, then by class: p present, a absent, c cancelled. The subject is copied in, so history survives schedule changes.
    "att-marks": (v) => App.isObject(v) && Object.keys(v).length <= LIMIT.marks && Object.entries(v).every(([k, day]) => isDay(k) && App.isObject(day) &&
      Object.values(day).every((m) => App.isObject(m) && ["p", "a", "c"].includes(m.s) && App.isText(m.k) && App.isText(m.n) && App.isText(m.t ?? ""))),
    "att-goal": (v) => Number.isFinite(v) && v >= 1 && v <= 99
  };
  Object.entries(checks).forEach(([key, check]) => App.registerStore(key, check));
  const read = (key, fallback) => { const v = store.get(key, null); return v !== null && checks[key](v) ? v : fallback; };
  let warned = false;
  const write = (key, value) => {
    if (!store.set(key, value) && !warned) { warned = true; toast("Your browser could not save this. Check that saving is allowed."); }
    return value;
  };
  const week = () => read("att-week", []);
  const days = () => read("att-days", {});
  const marks = () => read("att-marks", {});
  const goal = () => read("att-goal", 75);

  /* ---------- Classes on a day ---------- */
  const nameOf = (p) => byId.get(p.subject)?.name || p.title || "Class";
  const keyOf = (p) => (byId.has(p.subject) ? p.subject : `~${(p.title || "class").trim().toLowerCase()}`);
  const timeText = (p) => `${clock(p.start)}${p.end ? ` to ${clock(p.end)}` : ""}`;
  const clean = ({ id, start, end, subject, title, room }) => ({ id, start, end: end || "", subject: subject || "", title: title || "", room: room || "" });
  const sorted = (list) => [...list].sort((a, b) => minutes(a.start) - minutes(b.start) || nameOf(a).localeCompare(nameOf(b)));
  const weekFor = (key) => sorted(week().filter((p) => p.day === DAYS[parseDate(key).getDay()]).map(clean));
  const isOff = (key) => !!days()[key]?.off;
  const hasOverride = (key) => !!days()[key];
  const periodsOn = (key) => { const own = days()[key]; return own ? (own.off ? [] : sorted(own.periods || [])) : weekFor(key); };
  const marksOn = (key) => marks()[key] || {};

  // Before the weekly schedule changes, days you already marked keep the classes they had
  function freeze() {
    const all = days();
    let changed = false;
    for (const key of Object.keys(marks())) {
      if (all[key]) continue;
      all[key] = { periods: weekFor(key) };
      changed = true;
    }
    if (changed) write("att-days", all);
  }

  /* ---------- Marking ---------- */
  function setMark(key, p, status) {
    const all = { ...marks() };
    const day = { ...all[key] };
    if (!status || day[p.id]?.s === status) delete day[p.id];
    else day[p.id] = { s: status, k: keyOf(p), n: nameOf(p), t: p.start };
    if (Object.keys(day).length) all[key] = day; else delete all[key];
    write("att-marks", all);
  }
  function markAll(key, status) {
    const all = { ...marks() };
    const day = {};
    if (status) periodsOn(key).forEach((p) => { day[p.id] = { s: status, k: keyOf(p), n: nameOf(p), t: p.start }; });
    if (Object.keys(day).length) all[key] = day; else delete all[key];
    write("att-marks", all);
  }
  const dropMarks = (key, ids) => {
    const all = { ...marks() };
    const day = { ...all[key] };
    ids.forEach((id) => delete day[id]);
    if (Object.keys(day).length) all[key] = day; else delete all[key];
    write("att-marks", all);
  };

  /* ---------- Screens ---------- */
  const state = { sec: "mark", day: dateKey(), range: "month", month: dateKey().slice(0, 7) };
  const note = (text, label, onclick) => el("div", { class: "hint" }, el("p", {}, text), label && el("button", { type: "button", class: "btn btn-solid", onclick }, label));
  const go = (sec) => { state.sec = sec; App.render(); window.scrollTo({ top: 0, behavior: "instant" }); };
  const longDate = (key, options) => parseDate(key).toLocaleDateString("en-IN", options);

  App.views.attendance = () => {
    $("attTabs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sec === state.sec)));
    $("attBody").replaceChildren(state.sec === "mark" ? markView() : state.sec === "report" ? reportView() : scheduleView());
  };
  $("attTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.sec = b.dataset.sec; App.render(); } });

  // Past classes nobody marked yet
  function unmarkedDays(limit = 14) {
    const found = [];
    for (let back = 1; back <= limit; back++) {
      const d = new Date();
      d.setDate(d.getDate() - back);
      const key = dateKey(d);
      const left = periodsOn(key).filter((p) => !marksOn(key)[p.id]).length;
      if (left) found.push({ key, left });
    }
    return found;
  }

  function markView() {
    const key = state.day;
    const today = dateKey();
    const future = key > today;
    const list = periodsOn(key);
    const done = marksOn(key);
    const shift = (n) => { const d = parseDate(state.day); d.setDate(d.getDate() + n); state.day = dateKey(d); App.render(); };

    const nav = el("div", { class: "att-nav" },
      el("button", { type: "button", class: "icon-btn", "aria-label": "Previous day", "data-fk": "att-prev", onclick: () => shift(-1) }, icon("left")),
      el("div", { class: "att-date" }, el("h2", {}, longDate(key, { weekday: "long", day: "numeric", month: "long" })),
        key === today ? el("em", {}, "Today") : future ? el("em", {}, "Upcoming") : null),
      el("button", { type: "button", class: "icon-btn", "aria-label": "Next day", "data-fk": "att-next", onclick: () => shift(1) }, icon("right")));
    const tools = el("div", { class: "form-row att-tools" },
      el("input", { type: "date", value: key, "aria-label": "Go to a date", "data-fk": "att-date",
        onchange: (e) => { if (isDay(e.target.value)) { state.day = e.target.value; App.render(); } } }),
      key !== today && el("button", { type: "button", class: "btn btn-quiet", onclick: () => { state.day = today; App.render(); } }, "Today"),
      el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-edit-day", onclick: () => openDayEditor(key) }, icon("edit"), "Edit this day"));

    let content;
    if (!week().length && !hasOverride(key)) content = note("Set your weekly schedule first. Then every class shows up here to mark.", "Set weekly schedule", () => go("schedule"));
    else if (isOff(key)) content = note("No classes this day. It is set as a holiday.", "Change this day", () => openDayEditor(key));
    else if (!list.length) content = note(`No classes on ${FULL_DAYS[parseDate(key).getDay()]}. Use Edit this day to add one.`);
    else {
      const count = (code) => list.filter((p) => done[p.id]?.s === code).length;
      content = el("div", {},
        el("ul", { class: "att-list" }, list.map((p) => {
          const subject = byId.get(p.subject);
          return el("li", { class: "att-row", style: tint(subject) },
            el("div", { class: "att-info" }, el("span", { class: "att-time" }, timeText(p)),
              el("b", {}, nameOf(p)), p.room && el("span", { class: "att-room" }, p.room)),
            el("div", { class: "att-marks", role: "group", "aria-label": `Attendance for ${nameOf(p)}` }, MARKS.map(([code, label]) =>
              el("button", { type: "button", class: `mark mark-${code}`, "aria-pressed": String(done[p.id]?.s === code), disabled: future,
                "data-fk": `mark:${p.id}:${code}`, onclick: () => { setMark(key, p, code); App.render(); } }, label))));
        })),
        future ? el("p", { class: "note" }, "You can mark a class once its day arrives.") : el("div", { class: "form-row att-bulk" },
          el("p", { class: "att-sum", role: "status" }, `${count("p")} present, ${count("a")} absent, ${count("c")} cancelled, ${list.length - count("p") - count("a") - count("c")} not marked`),
          el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-all", onclick: () => { markAll(key, "p"); App.render(); } }, icon("check"), "Mark all present"),
          Object.keys(done).length > 0 && el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-clear", onclick: () => { markAll(key, null); App.render(); } }, "Clear day")));
    }

    const behind = unmarkedDays().filter((d) => d.key !== key);
    const catchUp = behind.length ? el("div", { class: "att-catch" },
      el("p", {}, `${behind.reduce((n, d) => n + d.left, 0)} classes on ${behind.length} earlier day${behind.length === 1 ? "" : "s"} are not marked yet.`),
      el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-catch", onclick: () => { state.day = behind[0].key; App.render(); } }, "Mark them")) : null;
    return el("section", { class: "block" }, nav, tools, content, catchUp);
  }

  /* ---------- Report ---------- */
  const RANGES = [["month", "This month"], ["last", "Last month"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["all", "All time"]];
  function bounds(range) {
    const now = new Date();
    if (range === "all") return ["0000-00-00", "9999-99-99"];
    if (range === "month" || range === "last") {
      const first = new Date(now.getFullYear(), now.getMonth() - (range === "last" ? 1 : 0), 1);
      const prefix = dateKey(first).slice(0, 8);
      return [`${prefix}01`, `${prefix}31`];
    }
    const from = new Date(now);
    from.setDate(from.getDate() - (Number(range) - 1));
    return [dateKey(from), dateKey(now)];
  }
  const fmt = (n) => String(Math.round(n * 10) / 10);

  function standing(present, held, target) {
    if (!held) return { tone: "none", label: "Nothing yet", text: "No classes counted in this period." };
    const pct = (present * 100) / held;
    if (pct >= target) {
      const spare = Math.floor((present * 100) / target - held + 1e-9);
      return { tone: "good", label: "On track", text: spare > 0 ? `You can miss ${spare} more class${spare === 1 ? "" : "es"} and stay at ${target}% or above.`
        : `Missing the next class would take you below ${target}%.` };
    }
    const need = Math.ceil((target * held - 100 * present) / (100 - target) - 1e-9);
    const close = pct >= target - 10;
    return { tone: close ? "warn" : "bad", label: close ? "Close" : "Low", text: `Attend the next ${need} class${need === 1 ? "" : "es"} in a row to reach ${target}%.` };
  }

  // Counts per subject for a range. Cancelled classes are listed but not counted.
  function tally(range) {
    const [from, to] = bounds(range);
    const rows = new Map();
    for (const [date, day] of Object.entries(marks())) {
      if (date < from || date > to) continue;
      for (const m of Object.values(day)) {
        const row = rows.get(m.k) || { k: m.k, name: byId.get(m.k)?.name || m.n, subject: byId.get(m.k), present: 0, absent: 0, cancelled: 0 };
        row[m.s === "p" ? "present" : m.s === "a" ? "absent" : "cancelled"]++;
        rows.set(m.k, row);
      }
    }
    const list = [...rows.values()].map((r) => ({ ...r, held: r.present + r.absent }));
    const all = list.reduce((t, r) => ({ present: t.present + r.present, absent: t.absent + r.absent, cancelled: t.cancelled + r.cancelled }), { present: 0, absent: 0, cancelled: 0 });
    const lowFirst = (a, b) => (a.held ? (a.present / a.held) : 2) - (b.held ? (b.present / b.held) : 2) || a.name.localeCompare(b.name);
    return { list: list.sort(lowFirst), all: { ...all, held: all.present + all.absent } };
  }

  const csv = (cells) => cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
  function downloadLog() {
    const rows = [csv(["Date", "Start", "Subject", "Status"])];
    for (const [date, day] of Object.entries(marks()).sort(([a], [b]) => a.localeCompare(b))) {
      for (const m of Object.values(day).sort((a, b) => (a.t || "").localeCompare(b.t || ""))) {
        rows.push(csv([date, m.t || "", byId.get(m.k)?.name || m.n, MARKS.find(([c]) => c === m.s)[1]]));
      }
    }
    if (rows.length === 1) return toast("Mark some classes first.");
    App.saveFile(`attendance-${dateKey()}.csv`, `${rows.join("\r\n")}\r\n`, "text/csv", false);
  }

  function dayStatus(key) {
    const counts = { p: 0, a: 0, c: 0 };
    Object.values(marksOn(key)).forEach((m) => counts[m.s]++);
    if (!counts.p && !counts.a) return counts.c ? ["off", "all cancelled"] : isOff(key) ? ["off", "holiday"] : ["none", "nothing marked"];
    return !counts.a ? ["ok", "all present"] : !counts.p ? ["bad", "all absent"] : ["mix", "some absent"];
  }

  function monthGrid() {
    const [y, m] = state.month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const total = new Date(y, m, 0).getDate();
    const shiftMonth = (n) => { const d = new Date(y, m - 1 + n, 1); state.month = dateKey(d).slice(0, 7); App.render(); };
    const cells = Array.from({ length: (first.getDay() + 6) % 7 }, () => el("span", { class: "cal-gap" }));
    for (let n = 1; n <= total; n++) {
      const key = `${state.month}-${String(n).padStart(2, "0")}`;
      const [tone, word] = dayStatus(key);
      cells.push(el("button", { type: "button", class: `cal-day cal-${tone}`, "data-fk": `cal:${key}`, "aria-label": `${longDate(key, { day: "numeric", month: "long" })}, ${word}`,
        "aria-current": key === dateKey() ? "date" : null, onclick: () => { state.day = key; go("mark"); } }, String(n)));
    }
    return el("div", { class: "cal" },
      el("div", { class: "cal-head" },
        el("button", { type: "button", class: "icon-btn small", "aria-label": "Previous month", "data-fk": "cal-prev", onclick: () => shiftMonth(-1) }, icon("left")),
        el("h3", {}, first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })),
        el("button", { type: "button", class: "icon-btn small", "aria-label": "Next month", "data-fk": "cal-next", onclick: () => shiftMonth(1) }, icon("right"))),
      el("div", { class: "cal-grid" }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => el("b", { "aria-hidden": "true" }, d[0])), cells),
      el("p", { class: "cal-key" }, el("span", { class: "cal-ok" }, "All present"), el("span", { class: "cal-mix" }, "Some absent"), el("span", { class: "cal-bad" }, "All absent"),
        el("span", { class: "cal-off" }, "Holiday or cancelled")));
  }

  function reportView() {
    const target = goal();
    const { list, all } = tally(state.range);
    const total = standing(all.present, all.held, target);
    const percent = all.held ? (all.present * 100) / all.held : 0;

    const controls = el("div", { class: "form-row att-controls" },
      el("label", { class: "inline-field" }, "Show", el("select", { "aria-label": "Period", "data-fk": "att-range", onchange: (e) => { state.range = e.target.value; App.render(); } },
        RANGES.map(([value, name]) => el("option", { value, selected: value === state.range }, name)))),
      el("label", { class: "inline-field" }, "Required attendance",
        el("input", { type: "number", min: "1", max: "99", step: "1", value: String(target), "aria-label": "Required attendance in percent", "data-fk": "att-goal",
          onchange: (e) => {
            const v = Math.round(Number(e.target.value));
            if (!(v >= 1 && v <= 99)) { toast("Enter a number from 1 to 99."); e.target.value = String(goal()); return; }
            write("att-goal", v);
            App.render();
          } }), "%"));

    const overall = el("div", { class: `att-overall tone-${total.tone}` },
      el("div", { class: "att-big" }, el("b", {}, all.held ? `${fmt(percent)}%` : "No data"), el("span", {}, "overall attendance")),
      el("div", {}, el("p", {}, el("b", {}, total.label), all.held ? ` ${all.present} of ${all.held} classes attended` : ""),
        el("p", {}, total.text),
        el("p", { class: "att-small" }, `${all.present} present, ${all.absent} absent, ${all.cancelled} cancelled`)));

    const subjects = list.length ? el("ul", { class: "att-subjects" }, list.map((r) => {
      const s = standing(r.present, r.held, target);
      const pct = r.held ? (r.present * 100) / r.held : 0;
      return el("li", { class: `att-subject tone-${s.tone}`, style: tint(r.subject) },
        el("div", { class: "att-subject-head" }, el("b", {}, r.name), el("span", { class: "att-pct" }, r.held ? `${fmt(pct)}%` : "n/a")),
        el("div", { class: "att-bar", role: "img", "aria-label": `${r.held ? fmt(pct) : 0} percent, goal ${target} percent` },
          el("i", { style: `width:${Math.min(100, pct)}%` }), el("u", { style: `left:${target}%` })),
        el("p", { class: "att-small" }, `${r.present} of ${r.held} attended. ${r.absent} absent, ${r.cancelled} cancelled.`),
        el("p", {}, el("span", { class: "att-chip" }, s.label), " ", s.text));
    })) : note("Nothing marked in this period yet. Mark your classes on the Mark tab and the report fills in.", "Go to Mark", () => go("mark"));

    return el("div", { class: "att-report" },
      el("section", { class: "block" }, controls, overall, subjects),
      el("section", { class: "block" }, el("div", { class: "block-head" }, el("h2", {}, "Day by day"),
        el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-csv", onclick: downloadLog }, icon("download"), "Download CSV")), monthGrid()));
  }

  /* ---------- Weekly schedule ---------- */
  function importClasses() {
    const wanted = [0, 1, 2, 3, 4, 5, 6].flatMap((d) => App.classesOn(d)).filter((c) => c.day && isTime(c.time));
    const have = week();
    const fresh = wanted.filter((c) => !have.some((p) => p.day === c.day && p.start === c.time && p.subject === c.subject))
      .map((c) => ({ id: uid(), day: c.day, start: c.time, end: isTime(c.end || "") ? c.end : "", subject: c.subject || "", title: byId.get(c.subject)?.name || c.title || "", room: c.room || "" }));
    if (!fresh.length) return toast("Your class timetable is already in your schedule.");
    if (have.length + fresh.length > LIMIT.week) return toast("That would be more classes than the schedule can hold.");
    freeze();
    write("att-week", [...have, ...fresh]);
    App.render();
    toast(`${fresh.length} class${fresh.length === 1 ? "" : "es"} added to your schedule`);
  }

  function scheduleView() {
    const list = week();
    const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].filter((d) => d !== "Sun" || list.some((p) => p.day === "Sun"));
    const head = el("div", { class: "form-row" },
      el("button", { type: "button", class: "btn btn-solid", "data-fk": "att-add", onclick: () => openPeriodForm({ mode: "week" }) }, icon("plus"), "Add a class"),
      [0, 1, 2, 3, 4, 5, 6].some((d) => App.classesOn(d).length) && el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-import", onclick: importClasses }, icon("download"), "Import my class timetable"));
    const grid = el("div", { class: "att-week" }, order.map((d) => {
      const slots = sorted(list.filter((p) => p.day === d).map((p) => ({ ...clean(p), day: p.day })));
      return el("article", { class: "att-day" }, el("h3", {}, FULL_DAYS[DAYS.indexOf(d)]),
        slots.length ? el("ul", {}, slots.map((p) => el("li", { style: tint(byId.get(p.subject)) },
          el("div", {}, el("span", { class: "att-time" }, timeText(p)), el("b", {}, nameOf(p)), p.room && el("span", { class: "att-room" }, p.room)),
          el("div", { class: "att-actions" },
            el("button", { type: "button", class: "icon-btn small", "aria-label": `Edit ${nameOf(p)} on ${d}`, "data-fk": `slot-edit:${p.id}`, onclick: () => openPeriodForm({ mode: "week", period: p }) }, icon("edit")),
            el("button", { type: "button", class: "icon-btn small", "aria-label": `Remove ${nameOf(p)} on ${d}`, "data-fk": `slot-del:${p.id}`, onclick: () => {
              freeze();
              write("att-week", week().filter((x) => x.id !== p.id));
              App.render();
              toast("Removed from your schedule");
            } }, icon("trash")))))) : el("p", { class: "att-none" }, "No classes"));
    }));
    return el("section", { class: "block" }, head,
      list.length ? grid : note("Add each class once and pick the days it repeats. For one odd day, use Edit this day on the Mark tab.", null),
      list.length > 0 && el("p", { class: "note" }, "Changing the schedule does not change days you already marked."));
  }

  /* ---------- Add or edit one class ---------- */
  const dlg = $("periodDlg");
  const form = $("periodForm");
  let after = null; // what to do with a saved class: { mode, id, replace }

  function fillSubjects(current) {
    const groups = App.myExams().map((c) => ({ c, papers: App.papersOfExam(c.id) })).filter((g) => g.papers.length);
    const known = groups.some((g) => g.papers.some((s) => s.id === current));
    const options = groups.map((g) => g.papers.map((s) => new Option(s.name, s.id)));
    $("periodSubject").replaceChildren(new Option("Choose a subject", ""),
      ...(groups.length > 1 ? groups.map((g, i) => el("optgroup", { label: g.c.name }, options[i])) : options.flat()),
      ...(byId.has(current) && !known ? [new Option(byId.get(current).name, current)] : []),
      new Option("Something else", "~"));
  }
  const syncName = () => { $("periodNameBox").hidden = $("periodSubject").value !== "~"; };
  $("periodSubject").addEventListener("change", () => { syncName(); if (!$("periodNameBox").hidden) form.elements.title.focus(); });

  // mode "week": repeats on days. mode "day": one class on one date, handed to onSave.
  function openPeriodForm({ mode, period, onSave }) {
    const f = form.elements;
    form.reset();
    $("periodError").textContent = "";
    $("periodTitle").textContent = period ? "Edit this class" : "Add a class";
    fillSubjects(period?.subject);
    $("periodSubject").value = byId.has(period?.subject) ? period.subject : period?.title ? "~" : "";
    f.title.value = period && !byId.has(period.subject) ? period.title || "" : "";
    f.start.value = period?.start || "";
    f.end.value = period?.end || "";
    f.room.value = period?.room || "";
    $("periodDays").hidden = mode !== "week";
    form.querySelectorAll('input[name="days"]').forEach((box) => { box.checked = period ? box.value === period.day : false; });
    syncName();
    after = { mode, id: period?.id, onSave };
    dlg.showModal();
    $("periodSubject").focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    const fail = (text, field) => { $("periodError").textContent = text; field.focus(); };
    const pick = f.subject.value;
    const custom = pick === "~";
    if (!pick) return fail("Choose a subject, or pick Something else.", f.subject);
    if (custom && !f.title.value.trim()) return fail("Give this class a name.", f.title);
    if (!isTime(f.start.value)) return fail("Choose the start time.", f.start);
    if (f.end.value && minutes(f.end.value) <= minutes(f.start.value)) return fail("The end time must come after the start time.", f.end);
    const chosen = [...form.querySelectorAll('input[name="days"]:checked')].map((b) => b.value);
    if (after.mode === "week" && !chosen.length) return fail("Pick at least one day.", form.querySelector('input[name="days"]'));
    const one = { start: f.start.value, end: f.end.value, room: f.room.value.trim(),
      subject: custom ? "" : pick, title: custom ? f.title.value.trim() : byId.get(pick)?.name || "" };

    if (after.mode === "day") {
      dlg.close();
      return after.onSave({ id: after.id || uid(), ...one });
    }
    const current = week();
    const editing = current.find((p) => p.id === after.id);
    const added = chosen.slice(editing ? 1 : 0).map((day) => ({ id: uid(), day, ...one }));
    if (current.length + added.length > LIMIT.week) return fail("That is more classes than the schedule can hold.", f.start);
    freeze();
    write("att-week", [...current.map((p) => (p.id === after.id ? { id: p.id, day: chosen[0], ...one } : p)), ...added]);
    dlg.close();
    App.render();
    toast(editing ? "Class saved" : chosen.length > 1 ? `Added to ${chosen.length} days` : "Class added");
  });
  $("periodClose").addEventListener("click", () => dlg.close());
  $("periodCancel").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  /* ---------- Change one day ---------- */
  const dayDlg = $("dayDlg");
  let draft = null;

  const dayRow = (p) => el("li", { style: tint(byId.get(p.subject)) },
    el("div", {}, el("span", { class: "att-time" }, timeText(p)), el("b", {}, nameOf(p)), p.room && el("span", { class: "att-room" }, p.room)),
    el("div", { class: "att-actions" },
      el("button", { type: "button", class: "icon-btn small", "aria-label": `Edit ${nameOf(p)}`, "data-fk": `day-edit:${p.id}`,
        onclick: () => openPeriodForm({ mode: "day", period: p, onSave: (next) => {
          draft.periods = draft.periods.map((x) => (x.id === next.id ? next : x));
          paintDay();
        } }) }, icon("edit")),
      el("button", { type: "button", class: "icon-btn small", "aria-label": `Remove ${nameOf(p)}`, "data-fk": `day-del:${p.id}`,
        onclick: () => { draft.periods = draft.periods.filter((x) => x.id !== p.id); paintDay(); } }, icon("trash"))));

  function paintDay() {
    $("dayOff").checked = draft.off;
    $("dayAdd").disabled = draft.off;
    let body;
    if (draft.off) body = el("p", { class: "note" }, "This day counts as a holiday. Your classes are kept if you untick it.");
    else if (draft.periods.length) body = el("ul", { class: "att-edit-list" }, sorted(draft.periods).map(dayRow));
    else body = el("p", { class: "note" }, "No classes on this day yet.");
    $("dayList").replaceChildren(body);
    $("dayReset").hidden = !draft.had;
  }

  function openDayEditor(key) {
    const own = days()[key];
    draft = { key, had: !!own, off: !!own?.off, periods: (own ? own.periods || [] : weekFor(key)).map(clean) };
    $("dayTitle").textContent = `Edit ${longDate(key, { weekday: "long", day: "numeric", month: "long" })}`;
    $("dayError").textContent = "";
    paintDay();
    dayDlg.showModal();
  }
  $("dayOff").addEventListener("change", (e) => { draft.off = e.target.checked; paintDay(); });
  $("dayAdd").addEventListener("click", () => openPeriodForm({ mode: "day", onSave: (next) => { draft.periods.push(next); paintDay(); } }));

  function commitDay(replace) {
    const key = draft.key;
    const keep = new Set((replace.off ? [] : replace.periods).map((p) => p.id));
    const lost = Object.keys(marksOn(key)).filter((id) => !keep.has(id));
    if (lost.length && !window.confirm(`This removes ${lost.length} marked class${lost.length === 1 ? "" : "es"} from this day. Continue?`)) return false;
    if (lost.length) dropMarks(key, lost);
    return true;
  }
  $("daySave").addEventListener("click", () => {
    const all = days();
    if (!all[draft.key] && Object.keys(all).length >= LIMIT.days) return ($("dayError").textContent = "That is the most changed days the app can keep.");
    if (!draft.off && !draft.periods.length && !window.confirm("This day has no classes. Save it as a day without classes?")) return;
    if (!commitDay(draft)) return;
    write("att-days", { ...all, [draft.key]: { off: draft.off, periods: draft.periods.map(clean) } });
    dayDlg.close();
    App.render();
    toast("This day is saved");
  });
  $("dayReset").addEventListener("click", () => {
    const back = { off: false, periods: weekFor(draft.key) };
    if (!commitDay(back)) return;
    const all = { ...days() };
    delete all[draft.key];
    write("att-days", all);
    dayDlg.close();
    App.render();
    toast("Back to your weekly schedule");
  });
  $("dayClose").addEventListener("click", () => dayDlg.close());
  dayDlg.addEventListener("click", (e) => { if (e.target === dayDlg) dayDlg.close(); });

  App.attendance = { periodsOn, tally, standing, setMark, freeze };
})();
