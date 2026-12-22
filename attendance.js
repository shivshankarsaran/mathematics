/* Attendance: a weekly schedule, marking each class, changing one day, and a report */
"use strict";
(() => {
  const { $, el, icon, store, byId, tint, dateKey, parseDate, minutes, clock, isTime, isDay, toast, DAYS, FULL_DAYS } = App;
  const MARKS = [["p", "Present"], ["a", "Absent"], ["c", "Cancelled"]];
  const LIMIT = { week: 300, days: 1000, marks: 2000 };
  const FIRST = "2000-01-01", LAST = "2100-12-31"; // the dates the pickers allow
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
    "att-goal": (v) => Number.isFinite(v) && v >= 1 && v <= 99,
    // The days the session runs. Attendance counts only inside them. The end is optional.
    "att-session": (v) => App.isObject(v) && [v.start, v.end].every((d) => d === undefined || d === "" || (isDay(d) && d >= FIRST && d <= LAST)) &&
      !(v.start && v.end && v.end < v.start)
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
  const session = () => { const v = read("att-session", {}); return { start: v.start || "", end: v.end || "" }; };
  const inSession = (key, s = session()) => (!s.start || key >= s.start) && (!s.end || key <= s.end);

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
  const state = { sec: "home", day: dateKey() };
  const note = (text, label, onclick) => el("div", { class: "hint" }, el("p", {}, text), label && el("button", { type: "button", class: "btn btn-solid", onclick }, label));
  const go = (sec) => { state.sec = sec; App.render(); window.scrollTo({ top: 0, behavior: "instant" }); };
  const longDate = (key, options) => parseDate(key).toLocaleDateString("en-IN", options);
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const fmt = (n) => String(Math.round(n * 10) / 10);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (key) => addDays(parseDate(key), -((parseDate(key).getDay() + 6) % 7));

  App.views.attendance = () => {
    $("attBody").replaceChildren(state.sec === "setup" ? setupView() : homeView());
  };

  /* ---------- Numbers ---------- */
  // Days outside the session never count
  function bounds() {
    const s = session();
    return [s.start || "0000-00-00", s.end || "9999-99-99"];
  }
  const outsideCount = () => Object.entries(marks()).filter(([date]) => !inSession(date)).reduce((n, [, day]) => n + Object.keys(day).length, 0);

  function standing(present, held, target) {
    if (!held) return { tone: "none", label: "Nothing yet", short: "No classes yet", head: "Let's start counting", text: "Tap Present or Absent for a class below. Your percentage shows up here." };
    const pct = (present * 100) / held;
    if (pct >= target) {
      const spare = Math.floor((present * 100) / target - held + 1e-9);
      return spare > 0
        ? { tone: "good", label: "Safe", short: `Can miss ${spare} more`, head: `You can miss ${plural(spare, "more class", "more classes")}`, text: `You are at ${fmt(pct)}% and need ${target}%.` }
        : { tone: "good", label: "Careful", short: "Don't miss the next one", head: "Don't miss the next class", text: `You are at ${fmt(pct)}%. One absence would take you below ${target}%.` };
    }
    const need = Math.ceil((target * held - 100 * present) / (100 - target) - 1e-9);
    const close = pct >= target - 10;
    return { tone: close ? "warn" : "bad", label: close ? "Close" : "Low", short: `Attend the next ${need}`,
      head: `Attend the next ${plural(need, "class", "classes")}`, text: `You are at ${fmt(pct)}% and need ${target}%. Attend ${need === 1 ? "it" : `all ${need}`} to get back.` };
  }

  // Counts per subject. Cancelled classes are listed but not counted.
  function tally() {
    const [from, to] = bounds();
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

  // Past classes nobody marked yet. Needs a start date: without one there is no way to know since when.
  function unmarkedDays(limit = 31) {
    const s = session();
    const found = [];
    if (!s.start) return found;
    for (let back = 1; back <= limit; back++) {
      const key = dateKey(addDays(new Date(), -back));
      if (!inSession(key, s)) continue;
      const left = periodsOn(key).filter((p) => !marksOn(key)[p.id]).length;
      if (left) found.push({ key, left });
    }
    return found;
  }

  /* ---------- The page ---------- */
  function homeView() {
    const fresh = !week().length && !Object.keys(days()).length && !Object.keys(marks()).length;
    if (fresh) return setupCard();
    return el("div", { class: "att-page" }, summaryCard(), dayCard(), subjectsCard(), footerRow());
  }

  // First visit: two plain steps
  function setupCard() {
    const s = session();
    const canImport = [0, 1, 2, 3, 4, 5, 6].some((d) => App.classesOn(d).length);
    return el("section", { class: "att-setup" },
      el("h2", {}, "Set up in a minute"),
      el("p", {}, "Tell us when your classes happen. After that you only tap Present or Absent."),
      el("ol", { class: "att-steps" },
        el("li", {},
          el("span", { class: "att-step-n", "aria-hidden": "true" }, "1"),
          el("div", {}, el("label", { class: "field" }, "When did your session start?",
            el("input", { type: "date", value: s.start, min: FIRST, max: LAST, "data-fk": "att-start", onchange: (e) => saveSession({ start: e.target.value }) })),
          el("p", { class: "note" }, "Days before this are not counted. You can skip it for now."))),
        el("li", {},
          el("span", { class: "att-step-n", "aria-hidden": "true" }, "2"),
          el("div", {}, el("b", {}, "Add your weekly classes"),
            el("div", { class: "form-row" },
              canImport && el("button", { type: "button", class: "btn btn-solid", "data-fk": "att-import", onclick: importClasses }, icon("download"), "Use my class timetable"),
              el("button", { type: "button", class: canImport ? "btn btn-quiet" : "btn btn-solid", "data-fk": "att-add-first", onclick: () => go("setup") }, icon("plus"), "Add classes myself"))))));
  }

  function summaryCard() {
    const target = goal();
    const { all } = tally();
    const total = standing(all.present, all.held, target);
    const pct = all.held ? (all.present * 100) / all.held : 0;
    const s = session();
    return el("section", { class: `att-hero tone-${total.tone}`, "aria-labelledby": "attHead" },
      el("div", { class: "att-ring", style: `--p:${Math.min(100, pct)}`, role: "img", "aria-label": all.held ? `${fmt(pct)} percent attendance` : "No attendance yet" },
        el("b", {}, all.held ? `${Math.round(pct)}%` : "0%")),
      el("div", { class: "att-say" },
        el("h2", { id: "attHead" }, total.head),
        el("p", {}, total.text),
        all.held > 0 && el("p", { class: "att-small" }, `${all.present} attended out of ${all.held} classes${all.cancelled ? `, ${all.cancelled} cancelled` : ""}.`),
        el("label", { class: "att-need" }, "Your college needs",
          el("input", { type: "number", min: "1", max: "99", step: "1", value: String(target), inputmode: "numeric", "aria-label": "Required attendance in percent", "data-fk": "att-goal",
            onchange: (e) => {
              const v = Math.round(Number(e.target.value));
              if (!(v >= 1 && v <= 99)) { toast("Enter a number from 1 to 99."); e.target.value = String(goal()); return; }
              write("att-goal", v);
              App.render();
            } }), "%"),
        !s.start && el("p", { class: "att-small" }, "Not counting from a set day yet. ",
          el("button", { type: "button", class: "link-btn", "data-fk": "att-nudge", onclick: () => go("setup") }, "Set your session start date"))));
  }

  function chipState(key, today) {
    if (key > today) return "future";
    if (!inSession(key)) return "out";
    if (isOff(key)) return "off";
    const list = periodsOn(key);
    if (!list.length) return "none";
    const done = marksOn(key);
    if (list.some((p) => !done[p.id])) return "todo";
    const status = list.map((p) => done[p.id].s);
    if (status.every((x) => x === "c")) return "off";
    return status.includes("a") ? "miss" : "done";
  }
  const CHIP_WORD = { future: "not here yet", out: "outside your session", off: "no classes", none: "no classes", todo: "classes to mark", miss: "marked, some absent", done: "all present" };

  function dayCard() {
    const key = state.day;
    const today = dateKey();
    const future = key > today;
    const s = session();
    const inside = inSession(key, s);
    const list = inside ? periodsOn(key) : [];
    const done = marksOn(key);
    const mon = mondayOf(key);
    const sun = addDays(mon, 6);
    const monKey = dateKey(mon);
    const thisWeek = today >= monKey && today <= dateKey(sun);
    const move = (n) => { let k = dateKey(addDays(parseDate(key), n * 7)); if (k > today) k = today; if (s.start && k < s.start) k = s.start; state.day = k; App.render(); };

    const title = key === today ? "Today" : key === dateKey(addDays(new Date(), -1)) ? "Yesterday" : longDate(key, { weekday: "long" });
    const head = el("div", { class: "att-day-head" },
      el("div", {}, el("h2", {}, title), el("p", {}, longDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))),
      key !== today && el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-today", onclick: () => { state.day = today; App.render(); } }, "Back to today"));

    const weekLabel = thisWeek ? "This week" : `${longDate(monKey, { day: "numeric", month: "short" })} to ${longDate(dateKey(sun), { day: "numeric", month: "short" })}`;
    const strip = el("div", { class: "att-week-bar" },
      el("div", { class: "att-week-nav" },
        el("button", { type: "button", class: "icon-btn small", "aria-label": "Earlier week", "data-fk": "att-prevweek", disabled: !!s.start && dateKey(addDays(mon, -1)) < s.start, onclick: () => move(-1) }, icon("left")),
        el("b", {}, weekLabel),
        el("button", { type: "button", class: "icon-btn small", "aria-label": "Later week", "data-fk": "att-nextweek", disabled: thisWeek, onclick: () => move(1) }, icon("right"))),
      el("div", { class: "att-chips", role: "group", "aria-label": `Days of the week of ${longDate(monKey, { day: "numeric", month: "long" })}` },
        Array.from({ length: 7 }, (_, i) => {
          const d = addDays(mon, i);
          const k = dateKey(d);
          const st = chipState(k, today);
          return el("button", { type: "button", class: `att-chip-day st-${st}`, "aria-pressed": String(k === key), disabled: st === "future" || st === "out", "data-fk": `chip:${k}`,
            "aria-label": `${longDate(k, { weekday: "long", day: "numeric", month: "long" })}, ${CHIP_WORD[st]}`, "aria-current": k === today ? "date" : null,
            onclick: () => { state.day = k; App.render(); } },
            el("span", {}, d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 3)), el("b", {}, String(d.getDate())), el("i", { "aria-hidden": "true" }));
        })));

    let content;
    if (!inside && s.start && key < s.start) content = note(`Your session starts on ${longDate(s.start, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. Attendance counts from that day.`,
      "Go to the start day", () => { state.day = s.start; App.render(); });
    else if (!inside) content = note(`Your session ended on ${longDate(s.end, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`,
      "Go to the last day", () => { state.day = s.end; App.render(); });
    else if (isOff(key)) content = el("div", { class: "att-off" }, el("p", {}, el("b", {}, "No classes this day."), " It is set as a holiday."),
      el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-unholiday", onclick: undoHoliday.bind(null, key) }, "Undo"));
    else if (!list.length) content = note(`No classes on ${FULL_DAYS[parseDate(key).getDay()]}s in your schedule. Use Change this day if there was one.`);
    else content = el("ul", { class: "att-list" }, list.map((p) => {
      const subject = byId.get(p.subject);
      const cancelled = done[p.id]?.s === "c";
      return el("li", { class: `att-row${cancelled ? " is-cancelled" : ""}`, style: tint(subject) },
        el("div", { class: "att-info" }, el("span", { class: "att-time" }, timeText(p)), el("b", {}, nameOf(p)), p.room && el("span", { class: "att-room" }, p.room)),
        cancelled
          ? el("div", { class: "att-cancelled" }, el("span", {}, "Class cancelled"),
            el("button", { type: "button", class: "link-btn", "data-fk": `mark:${p.id}:c`, onclick: () => { setMark(key, p, "c"); App.render(); } }, "Undo"))
          : el("div", { class: "att-marks", role: "group", "aria-label": `Attendance for ${nameOf(p)}` },
            [["p", "Present", "check"], ["a", "Absent", "close"]].map(([code, label, ic]) =>
              el("button", { type: "button", class: `mark mark-${code}`, "aria-pressed": String(done[p.id]?.s === code), disabled: future,
                "data-fk": `mark:${p.id}:${code}`, onclick: () => { setMark(key, p, code); App.render(); } }, icon(ic), label)),
            !done[p.id] && !future && el("button", { type: "button", class: "link-btn att-cancel", "data-fk": `mark:${p.id}:c`, onclick: () => { setMark(key, p, "c"); App.render(); } }, "Class cancelled")));
    }));

    const left = list.filter((p) => !done[p.id]).length;
    const actions = inside && !future ? el("div", { class: "att-actions-row" },
      left > 1 && el("button", { type: "button", class: "btn btn-solid", "data-fk": "att-all", onclick: () => { markRest(key, "p"); App.render(); } }, icon("check"), "Mark the rest present"),
      !isOff(key) && el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-holiday", onclick: () => setHoliday(key) }, "No classes today"),
      el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-edit-day", onclick: () => openDayEditor(key) }, icon("edit"), "Change this day")) : null;

    const behind = unmarkedDays().filter((d) => d.key !== key);
    const catchUp = behind.length ? el("div", { class: "att-catch" },
      el("p", {}, (() => { const n = behind.reduce((sum, d) => sum + d.left, 0); return `${plural(n, "class", "classes")} on ${plural(behind.length, "earlier day")} ${n === 1 ? "is" : "are"} not marked yet.`; })()),
      el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-catch", onclick: () => { state.day = behind.at(-1).key; App.render(); } }, "Mark them now")) : null;

    return el("section", { class: "att-day-card", "aria-label": "Mark your classes" }, head, strip, content, actions, catchUp);
  }

  function subjectsCard() {
    const target = goal();
    const { list } = tally();
    return el("section", { class: "att-subjects-card" },
      el("div", { class: "block-head" }, el("h2", {}, "Subject by subject")),
      list.length ? el("ul", { class: "att-subjects" }, list.map((r) => {
        const s = standing(r.present, r.held, target);
        const pct = r.held ? (r.present * 100) / r.held : 0;
        return el("li", { class: `att-subject tone-${s.tone}`, style: tint(r.subject) },
          el("div", { class: "att-subject-head" }, el("b", {}, r.name), el("span", { class: "att-pct" }, r.held ? `${Math.round(pct)}%` : "none")),
          el("div", { class: "att-bar", role: "img", "aria-label": `${r.held ? fmt(pct) : 0} percent, you need ${target} percent` },
            el("i", { style: `width:${Math.min(100, pct)}%` }), el("u", { style: `left:${target}%` })),
          el("p", { class: "att-small" }, `${r.present} of ${r.held} classes attended${r.cancelled ? `, ${r.cancelled} cancelled` : ""}`),
          el("p", {}, el("span", { class: "att-chip" }, r.held ? s.short : "No classes yet")));
      })) : note("Mark a class above and its subject shows up here with how many you can still miss."));
  }

  function footerRow() {
    const outside = outsideCount();
    const s = session();
    const span = (d) => longDate(d, { day: "numeric", month: "short", year: "numeric" });
    return el("div", { class: "att-foot" },
      el("p", { class: "note" }, s.start || s.end ? `Counting ${s.start ? `from ${span(s.start)}` : "every day"}${s.end ? ` until ${span(s.end)}` : ""}.` : "Counting every day you mark.",
        outside ? ` ${plural(outside, "marked class is", "marked classes are")} outside these dates and left out.` : ""),
      el("div", { class: "form-row" },
        el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-setup", onclick: () => go("setup") }, icon("edit"), "Schedule and dates"),
        el("button", { type: "button", class: "btn btn-quiet", "data-fk": "att-csv", onclick: downloadLog }, icon("download"), "Download CSV")));
  }

  const csv = (cells) => cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
  function downloadLog() {
    const rows = [csv(["Date", "Start", "Subject", "Status"])];
    for (const [date, day] of Object.entries(marks()).filter(([date]) => inSession(date)).sort(([a], [b]) => a.localeCompare(b))) {
      for (const m of Object.values(day).sort((a, b) => (a.t || "").localeCompare(b.t || ""))) {
        rows.push(csv([date, m.t || "", byId.get(m.k)?.name || m.n, MARKS.find(([c]) => c === m.s)[1]]));
      }
    }
    if (rows.length === 1) return toast("Mark some classes first.");
    App.saveFile(`attendance-${dateKey()}.csv`, `${rows.join("\r\n")}\r\n`, "text/csv", false);
  }

  // A holiday in one tap. Marks already on that day are dropped, so ask first.
  function setHoliday(key) {
    const all = days();
    const have = Object.keys(marksOn(key));
    if (!all[key] && Object.keys(all).length >= LIMIT.days) return toast("That is the most changed days the app can keep.");
    if (have.length && !window.confirm(`This removes ${plural(have.length, "marked class", "marked classes")} from this day. Continue?`)) return;
    if (have.length) dropMarks(key, have);
    write("att-days", { ...all, [key]: { off: true, periods: all[key]?.periods || [] } });
    App.render();
    toast("Marked as a day without classes");
  }
  function undoHoliday(key) {
    const all = { ...days() };
    const own = all[key];
    if (own?.periods?.length) all[key] = { off: false, periods: own.periods }; else delete all[key];
    write("att-days", all);
    App.render();
  }
  // Present for every class still waiting
  function markRest(key, status) {
    const all = { ...marks() };
    const day = { ...all[key] };
    periodsOn(key).filter((p) => !day[p.id]).forEach((p) => { day[p.id] = { s: status, k: keyOf(p), n: nameOf(p), t: p.start }; });
    all[key] = day;
    write("att-marks", all);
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

  // Where attendance starts, and optionally where it stops
  function saveSession(changes) {
    const next = { ...session(), ...changes };
    const bad = [next.start, next.end].some((d) => d && !(isDay(d) && d >= FIRST && d <= LAST));
    if (bad) toast("That date doesn't look right.");
    else if (next.start && next.end && next.end < next.start) toast("The end date must be on or after the start date.");
    else {
      write("att-session", next);
      toast(changes.start !== undefined ? (next.start ? "Session start saved" : "Session start cleared") : (next.end ? "Session end saved" : "Session end cleared"));
    }
    App.render();
  }

  function sessionBlock() {
    const s = session();
    const outside = outsideCount();
    const field = (label, key, value, min, max, hint) => el("div", { class: "att-date-field" },
      el("label", { class: "field" }, label, el("input", { type: "date", value, min, max, "data-fk": `att-${key}`, "aria-describedby": `att-${key}-hint`,
        onchange: (e) => saveSession({ [key]: e.target.value }) })),
      el("p", { class: "note", id: `att-${key}-hint` }, hint, value && el("span", {}, " "), value && el("button", { type: "button", class: "link-btn", "data-fk": `att-${key}-clear`,
        onclick: () => saveSession({ [key]: "" }) }, "Clear")));
    return el("section", { class: "block att-session" },
      el("div", { class: "block-head" }, el("h2", {}, "Session dates")),
      el("div", { class: "att-dates" },
        field("Session starts", "start", s.start, FIRST, s.end || LAST, s.start ? "Attendance is marked from this day." : "Pick the first day of classes. Earlier days won't show up or count."),
        field("Session ends (optional)", "end", s.end, s.start || FIRST, LAST, s.end ? "Days after this are left out." : "Leave empty if you don't know it yet.")),
      outside ? el("p", { class: "note" }, `${outside} marked class${outside === 1 ? " is" : "es are"} outside these dates. ${outside === 1 ? "It is" : "They are"} kept but not counted.`) : null);
  }

  function setupView() {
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
    return el("div", { class: "att-page att-setup-page" },
      el("button", { type: "button", class: "att-back", "data-fk": "att-back", onclick: () => go("home") }, icon("left"), "Back to attendance"),
      sessionBlock(),
      el("section", { class: "block" }, el("div", { class: "block-head" }, el("h2", {}, "Classes each week")), head,
        list.length ? grid : note("Add each class once and pick the days it repeats. For one odd day, use Change this day on the attendance page.", null),
        list.length > 0 && el("p", { class: "note" }, "Changing the schedule does not change days you already marked.")));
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

  App.attendance = { periodsOn, tally, standing, setMark, freeze, session };
})();
