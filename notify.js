/* Reminders: a notice before a to-do starts and before it ends.
   A website can only notify while it is running (open, or open in the background).
   For a fully closed phone, the Planner can also hand your to-dos to your calendar app. */
"use strict";
(() => {
  const { $, el, icon, store, parseDate, pad, minutes, clock, isTime, toast, DAYS } = App;
  const LEADS = [[15, "15 minutes"], [30, "30 minutes"], [60, "1 hour"], [120, "2 hours"]];
  const DEFAULTS = { on: true, lead: 60, classes: false };
  const leadName = (m) => (LEADS.find(([x]) => x === m) || LEADS[2])[1];

  App.registerStore("notify", (v) => App.isObject(v) && (v.on === undefined || typeof v.on === "boolean") &&
    (v.lead === undefined || LEADS.some(([m]) => m === v.lead)) && (v.classes === undefined || typeof v.classes === "boolean"));
  // Anything damaged or unexpected falls back to the default for that setting
  const settings = () => {
    const saved = store.get("notify", null);
    const s = App.isObject(saved) ? saved : {};
    return { on: typeof s.on === "boolean" ? s.on : DEFAULTS.on, lead: LEADS.some(([m]) => m === s.lead) ? s.lead : DEFAULTS.lead,
      classes: typeof s.classes === "boolean" ? s.classes : DEFAULTS.classes };
  };
  const taskList = () => { const all = store.get("tasks", []); return Array.isArray(all) ? all.filter((t) => App.isObject(t)) : []; };
  const saveSettings = (changes) => store.set("notify", { ...settings(), ...changes });

  /* ---------- What is coming up ---------- */
  const moment = (day, time) => {
    const d = parseDate(day);
    if (!d || !isTime(time)) return null;
    d.setHours(+time.slice(0, 2), +time.slice(3), 0, 0);
    return d.getTime();
  };
  const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  // Each item: when to remind (at), what it is about (target), and a key that stays the same for the same reminder
  function upcoming() {
    const { lead, classes } = settings();
    const gap = lead * 60000;
    const list = [];
    const add = (id, title, start, end) => {
      if (start) list.push({ key: `${id}|start|${lead}|${start}`, title, kind: "start", at: start - gap, target: start });
      // A short event has no separate "ends soon" reminder: it would arrive before the event even begins
      if (end && end > (start || 0) && (!start || end - gap > start)) list.push({ key: `${id}|end|${lead}|${end}`, title, kind: "end", at: end - gap, target: end });
    };
    for (const t of taskList()) {
      if (t.done || !t.due) continue;
      add(`task:${t.id}`, t.text, moment(t.due, t.start), moment(t.due, t.end));
    }
    if (classes && App.classesOn) {
      for (let ahead = 0; ahead < 2; ahead++) {
        const day = new Date();
        day.setDate(day.getDate() + ahead);
        const key = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
        for (const c of App.classesOn(day.getDay())) {
          const name = App.byId.get(c.subject)?.name || c.title || "Class";
          add(`class:${c.id || `${c.day}-${c.subject}`}:${c.time}`, c.room ? `${name} (${c.room})` : name, moment(key, c.time), moment(key, c.end));
        }
      }
    }
    return list;
  }

  /* ---------- Showing a reminder ---------- */
  const tray = $("tray");
  const inMinutes = (m) => m >= 60 && m % 60 === 0 ? `in ${m / 60} hour${m === 60 ? "" : "s"}`
    : m > 60 ? `in ${Math.floor(m / 60)} hour${m < 120 ? "" : "s"} ${m % 60} min` : `in ${m} minute${m === 1 ? "" : "s"}`;
  const watching = () => !document.hidden && document.hasFocus();

  async function system(title, body, tag) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const options = { body, tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: "./#planner" } };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.showNotification) return await reg.showNotification(title, options);
      new Notification(title, options);
    } catch { /* the in-app card still shows */ }
  }

  function card(title, body, expires) {
    const item = el("div", { class: "tray-card", role: "group", "aria-label": "Reminder", "data-expires": expires || "" },
      icon("bell"), el("div", {}, el("b", {}, title), el("span", {}, body)),
      el("button", { type: "button", class: "icon-btn small", "aria-label": "Dismiss reminder", onclick: () => item.remove() }, icon("close")));
    tray.prepend(item);
    while (tray.children.length > 4) tray.lastChild.remove();
  }

  function announce(item, now) {
    const left = Math.max(1, Math.round((item.target - now) / 60000));
    const body = `${item.kind === "start" ? "Starts" : "Ends"} ${inMinutes(left)}, at ${clock(hhmm(item.target))}.`;
    card(item.title, body, item.target);
    if (!watching()) system(item.title, body, item.key);
  }

  const sentList = () => { const v = store.get("notify-sent", {}); return App.isObject(v) ? v : {}; };
  function check() {
    // Cards for events that are over are removed
    tray.querySelectorAll("[data-expires]").forEach((c) => { if (c.dataset.expires && Number(c.dataset.expires) < Date.now()) c.remove(); });
    if (!settings().on) return;
    const now = Date.now();
    const sent = sentList();
    const fresh = upcoming().filter((x) => x.at <= now && now < x.target && !sent[x.key]);
    if (!fresh.length) return;
    const next = { ...sent };
    for (const x of fresh) next[x.key] = now;
    for (const [key, when] of Object.entries(next)) if (now - when > 3 * 864e5) delete next[key]; // forget old ones
    store.set("notify-sent", next);
    fresh.sort((a, b) => a.target - b.target).forEach((x) => announce(x, now));
  }

  // Saving a to-do must not fire reminders that were already due when you typed it
  function afterSave(task) {
    const now = Date.now();
    const stale = upcoming().filter((x) => x.key.startsWith(`task:${task.id}|`) && x.at <= now);
    if (stale.length) store.set("notify-sent", { ...sentList(), ...Object.fromEntries(stale.map((x) => [x.key, now])) });
    check();
  }

  /* ---------- Calendar file: reminders that work when the app is closed ---------- */
  const esc = (t) => String(t).replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const fold = (line) => line.match(/.{1,70}/gu).join("\r\n ");
  const stamp = (ms) => { const d = new Date(ms); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`; };
  function calendarFile() {
    const { lead } = settings();
    const now = Date.now();
    const events = taskList().filter((t) => !t.done && t.due && (t.start || t.end)).map((t) => {
      const start = moment(t.due, t.start), end = moment(t.due, t.end);
      return { t, start, end, from: start || end - 15 * 60000, to: end || start + 60 * 60000 };
    }).filter((e) => e.to > now);
    if (!events.length) return null;
    const alarm = (text, related) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(text)}`,
      `TRIGGER${related ? ";RELATED=END" : ""}:-PT${lead}M`, "END:VALARM"];
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MSc Shelf//Reminders//EN", "CALSCALE:GREGORIAN"];
    for (const e of events) {
      lines.push("BEGIN:VEVENT", `UID:${e.t.id}@msc-shelf`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(e.from)}`, `DTEND:${stamp(e.to)}`, `SUMMARY:${esc(e.t.text)}`);
      if (e.start) lines.push(...alarm(`Starts in ${leadName(lead)}: ${e.t.text}`, false));
      if (e.end && (!e.start || e.end - lead * 60000 > e.start)) lines.push(...alarm(`Ends in ${leadName(lead)}: ${e.t.text}`, true));
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    return { text: lines.map(fold).join("\r\n") + "\r\n", count: events.length };
  }

  /* ---------- The Reminders box in the Planner ---------- */
  const permission = () => {
    if (!("Notification" in window)) return App.device.ios && !App.device.standalone() ? "ios" : "none";
    return Notification.permission; // granted, denied or default
  };

  async function ask() {
    try { await Notification.requestPermission(); } catch { /* old browsers use a callback */ }
    paint();
    if (Notification.permission === "granted") toast("Notifications are on");
  }

  function paint() {
    const body = $("remindBody");
    if (!body) return;
    const cfg = settings();
    const perm = permission();
    const status = {
      granted: "System notifications are allowed on this device.",
      default: "Allow notifications so a reminder can reach you when you are in another app or tab.",
      denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload.",
      ios: "On iPhone, add this app to your Home Screen first. Notifications work from there (iOS 16.4 or newer).",
      none: "This browser can't show system notifications. Reminders still appear inside the app."
    }[perm];
    body.replaceChildren(
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: cfg.on, "data-fk": "remind-on", onchange: (e) => {
        saveSettings({ on: e.target.checked });
        if (e.target.checked && permission() === "default") ask(); else paint();
      } }), el("span", {}, "Remind me before my to-dos")),
      el("label", { class: "inline-field" }, "Remind me",
        el("select", { "aria-label": "How long before", "data-fk": "remind-lead", disabled: !cfg.on, onchange: (e) => { saveSettings({ lead: Number(e.target.value) }); App.render(); } },
          LEADS.map(([m, name]) => el("option", { value: m, selected: m === cfg.lead }, name))),
        "before a to-do starts, and before it ends."),
      el("p", { class: "note" }, "Add a start or end time to a to-do to get its reminders. A short event only gets the start reminder."),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: cfg.classes, disabled: !cfg.on, "data-fk": "remind-classes",
        onchange: (e) => { saveSettings({ classes: e.target.checked }); check(); } }), el("span", {}, "Also remind me about my classes and timetable")),
      el("p", { class: "note remind-status" }, status),
      el("div", { class: "form-row" },
        perm === "default" && el("button", { type: "button", class: "btn btn-solid", "data-fk": "remind-allow", onclick: ask }, icon("bell"), "Allow notifications"),
        el("button", { type: "button", class: "btn btn-quiet", "data-fk": "remind-test", onclick: () => {
          card("This is a test reminder", `Your reminders will look like this.`);
          if (perm === "granted") system("This is a test reminder", "Your reminders will look like this.", "test");
        } }, "Send a test"),
        el("button", { type: "button", class: "btn btn-quiet", "data-fk": "remind-ics", onclick: () => {
          const file = calendarFile();
          if (!file) return toast("Add a to-do with a time first.");
          App.saveFile("study-reminders.ics", file.text, "text/calendar", false);
          toast(`${file.count} to-do${file.count === 1 ? "" : "s"} saved for your calendar app`);
        } }, icon("calendar"), "Add to-dos to my calendar")),
      el("p", { class: "note" }, "Reminders show while the app is open, including in the background. A website can't wake a closed app, so for that, add your to-dos to your calendar app and it will remind you."));
  }

  App.paintReminders = paint;
  App.notify = { check, afterSave, settings, leadName, upcoming };

  setInterval(check, 15000);
  ["visibilitychange", "focus", "online"].forEach((name) => window.addEventListener(name, () => setTimeout(check, 300)));
  window.addEventListener("storage", (e) => { if (e.key === "shelf:notify" || e.key === "shelf:tasks") { App.render(); } });
  setTimeout(check, 1500);
})();
