/* Shared helpers, content and everything saved on the device. You don't need to edit this file. */
"use strict";
const App = (() => {
  // [background, text] pairs for the books
  const PALETTE = [
    ["#4a45d6", "#fff"], ["#0e7066", "#fff"], ["#93397d", "#fff"], ["#eaaa22", "#231a03"],
    ["#c2403a", "#fff"], ["#2d5d86", "#fff"], ["#52702a", "#fff"], ["#6d42b5", "#fff"]
  ];

  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.2 5.2l3.6-.9 3 15.4-3.7.8z" transform="translate(-1.2)"/>',
    planner: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4m8-4v4M3.5 10h17M8.5 15l2.5 2 4.5-4"/>',
    focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2.5h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sort: '<path d="M7 4v16m0 0-3-3.2M7 20l3-3.2M17 20V4m0 0-3 3.2M17 4l3 3.2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.6 6.6-4.1m-6.6 6.9 6.6 4.1"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8Z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    install: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7v7m0 0 3-3m-3 3-3-3M10.5 18h3"/>',
    play: '<path d="M8 5.5v13l10-6.5Z"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
    expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    shrink: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
    flip: '<path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4"/>',
    settings: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17.5 5-4.5 4 3.5 3-2.5 4 3.5"/>',
    sliders: '<path d="M5 4v6m0 4v6M12 4v10m0 4v2M19 4v3m0 4v9M2.8 12h4.4M9.8 16h4.4M16.8 9h4.4"/>',
    sound: '<path d="M4 9.5v5h3.5L13 19V5L7.500 9.500ZM16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>',
    mute: '<path d="M4 9.5v5h3.5L13 19V5L7.500 9.500ZM17 9.500l5 5m0-5-5 5"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/>',
    skip: '<path d="m6 5.5 9 6.5-9 6.5ZM18 5v14"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>',
    camera: '<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.500 7.500 2.500 7.500h-17S6 15 6 9ZM10 20a2.200 2.200 0 0 0 4 0"/>',
    attendance: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4V3h6v1M9 13.500l2.200 2.200 4.300-4.400"/>',
    edit: '<path d="m4 20 1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19ZM14.500 6.500l3 3"/>',
    calendar: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M8 3v4m8-4v4M3.500 10h17"/>',
    left: '<path d="m14.500 6-6 6 6 6"/>',
    right: '<path d="m9.500 6 6 6-6 6"/>'
  };

  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const FULL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const $ = (id) => document.getElementById(id);
  const icon = (name) => {
    const holder = document.createElement("span");
    holder.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
    return holder.firstChild;
  };
  // Builds elements safely: names and titles are always inserted as plain text
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key === "class") node.className = value;
      else if (key === "style") node.style.cssText = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  };

  /* ---------- Saved on this device ---------- */
  const unsaved = new Map(); // used only if the browser refuses to save
  const store = {
    get(key, fallback) {
      if (unsaved.has(key)) return unsaved.get(key);
      try {
        const raw = localStorage.getItem(`shelf:${key}`);
        return raw === null ? fallback : JSON.parse(raw);
      } catch { return fallback; } // storage blocked or damaged
    },
    set(key, value) {
      try {
        localStorage.setItem(`shelf:${key}`, JSON.stringify(value));
        unsaved.delete(key);
        return true;
      } catch { unsaved.set(key, value); return false; }
    },
    remove(key) {
      unsaved.delete(key);
      try { localStorage.removeItem(`shelf:${key}`); } catch { /* storage blocked */ }
    }
  };
  function storageWorks() {
    try {
      localStorage.setItem("shelf:check", "1");
      localStorage.removeItem("shelf:check");
      return true;
    } catch { return false; }
  }
  // Asks the browser not to clear this data when the device runs low on space
  const askToKeepData = () => { navigator.storage?.persist?.().catch(() => {}); };

  /* ---------- This device ---------- */
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const device = {
    ios,
    mobile: ios || /Android/i.test(ua),
    secure: /^https?:$/.test(location.protocol) && window.isSecureContext,
    standalone: () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
    installSteps() {
      // Browsers inside other apps (Instagram, Facebook etc.) cannot install
      if (/FBAN|FBAV|Instagram|Line\/|Snapchat|LinkedInApp|; wv\)/.test(ua)) {
        return ["Open the menu of this in-app browser.", `Choose "Open in ${ios ? "Safari" : "Chrome"}".`, "Install the app from there."];
      }
      if (ios) return ["Tap the Share button. In Safari you may need to tap ••• first.", 'Choose "Add to Home Screen".', 'Keep "Open as Web App" on if you see it, then tap Add.'];
      if (!/Android/i.test(ua)) return ["In Chrome or Edge, click the install icon at the right end of the address bar.", 'Or open the browser menu (⋮) and choose "Install Adhyayan" or "Cast, save and share" then "Install page as app".', "Firefox on a computer cannot install web apps. Use Chrome or Edge."];
      return ["Open the browser menu (⋮ or ☰).", 'Choose "Install app" or "Add to Home screen".', "Confirm to add it."];
    }
  };

  /* ---------- Dates ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
  };
  const daysUntil = (iso) => {
    const d = parseDate(iso);
    if (!d) return null;
    const now = new Date();
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  };
  const niceDate = (iso, options = { day: "numeric", month: "short" }) =>
    parseDate(iso)?.toLocaleDateString("en-IN", options) ?? iso;
  const inDays = (n) => n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
  // "HH:MM" to minutes after midnight, and back to "10:30 am"
  const minutes = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
  const clock = (t) => { const m = minutes(t); return `${(Math.floor(m / 60) % 12) || 12}:${pad(m % 60)} ${m < 720 ? "am" : "pm"}`; };
  const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const isDay = (k) => { const d = parseDate(k); return !!d && dateKey(d) === k; }; // a real calendar date like 2026-12-04

  /* ---------- Google Drive links ---------- */
  function parseDrive(link) {
    let url;
    try { url = new URL(String(link || "").trim()); } catch { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;

    const plain = { kind: "link", id: null, open: url.href, preview: null, download: null };

    // YouTube videos and playlists play right inside the preview window
    const host = url.hostname.replace(/^(www|m)\./, "");
    if (["youtu.be", "youtube.com", "youtube-nocookie.com"].includes(host)) {
      const path = url.pathname;
      const raw = host === "youtu.be" ? path.slice(1).split("/")[0]
        : path === "/watch" ? url.searchParams.get("v") : (path.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/) || [])[1];
      const video = /^[\w-]{11}$/.test(raw || "") ? raw : null;
      const list = /^[\w-]{10,60}$/.test(url.searchParams.get("list") || "") ? url.searchParams.get("list") : null;
      if (video || list) {
        const base = "https://www.youtube-nocookie.com/embed/";
        return { ...plain, kind: "video", id: video || list,
          preview: video ? `${base}${video}${list ? `?list=${list}` : ""}` : `${base}videoseries?list=${list}` };
      }
    }
    if (!["drive.google.com", "docs.google.com"].includes(url.hostname)) return plain;

    const rk = url.searchParams.get("resourcekey");
    const withKey = (u) => rk ? `${u}${u.includes("?") ? "&" : "?"}resourcekey=${encodeURIComponent(rk)}` : u;
    let m;

    if ((m = url.pathname.match(/\/folders\/([\w-]+)/))) {
      return { ...plain, kind: "folder", id: m[1], resourceKey: rk,
        preview: withKey(`https://drive.google.com/embeddedfolderview?id=${m[1]}`) + "#list" };
    }
    if ((m = url.pathname.match(/\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([\w-]{10,})/))) {
      const [, app, id] = m;
      const base = `https://docs.google.com/${app}/d/${id}`;
      const exportPath = { document: "/export?format=pdf", spreadsheets: "/export?format=xlsx", presentation: "/export/pdf" }[app];
      return { ...plain, kind: app, id, preview: withKey(`${base}/preview`), download: withKey(base + exportPath) };
    }
    m = url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]+)/);
    const id = m ? m[1] : url.searchParams.get("id");
    if (!id || !/^[\w-]+$/.test(id)) return plain;
    return { ...plain, kind: "file", id,
      preview: withKey(`https://drive.google.com/file/d/${id}/preview`),
      download: withKey(`https://drive.google.com/uc?export=download&id=${id}`) };
  }

  function badgeFor(title, drive, mime = "") {
    const ext = (title.match(/\.(\w{2,5})$/) || [])[1]?.toLowerCase();
    if (drive?.kind === "folder") return "DIR";
    if (/pdf/.test(mime) || ext === "pdf") return "PDF";
    if (drive?.kind === "presentation" || /presentation|powerpoint/.test(mime) || /^pptx?$/.test(ext)) return "PPT";
    if (drive?.kind === "spreadsheets" || /spreadsheet|excel/.test(mime) || /^(xlsx?|csv)$/.test(ext)) return "XLS";
    if (drive?.kind === "document" || /document|msword/.test(mime) || /^docx?$/.test(ext)) return "DOC";
    if (/^image\//.test(mime) || /^(png|jpe?g)$/.test(ext)) return "IMG";
    if (drive?.kind === "video" || /^video\//.test(mime) || /^(mp4|mkv|mov)$/.test(ext)) return "VID";
    return drive?.kind === "link" ? "WEB" : "FILE";
  }

  /* ---------- Courses (exams) and papers ---------- */
  const electiveSlots = typeof ELECTIVE_SLOTS !== "undefined" ? ELECTIVE_SLOTS : ["DSE1", "DSE2", "DSE3"];
  const clip = (v, max) => String(v ?? "").trim().slice(0, max);
  const uid = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const LIMITS = { courses: 20, papers: 30, units: 80, resources: 1500, pdfs: 300 };

  // The courses listed in data.js. The first one is the default.
  const official = (typeof COURSES !== "undefined" && Array.isArray(COURSES) ? COURSES : [])
    .filter((c) => c && typeof c.id === "string" && c.id)
    .map((c) => ({ id: c.id, name: clip(c.name, 80) || c.id, about: clip(c.about, 200), date: c.date || "", mine: false }));
  if (!official.length) official.push({ id: "main", name: SITE.name, about: "", date: "", mine: false });
  const defaultId = official[0].id;

  // Exams a student made on this device
  const rawCourses = () => {
    const v = store.get("mycourses", []);
    return (Array.isArray(v) ? v : [])
      .filter((c) => c && typeof c.id === "string" && typeof c.name === "string" && Array.isArray(c.papers))
      .map((c) => ({ ...c, papers: c.papers.filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
        .map((p) => ({ ...p, units: Array.isArray(p.units) ? p.units.filter((u) => typeof u === "string") : [] })) }));
  };
  const allCourses = () => [...official, ...rawCourses().map((c) => ({ id: c.id, name: c.name, about: "", date: c.date || "", mine: true }))];
  const courseById = (id) => allCourses().find((c) => c.id === id);
  // "My exams": the official ones a student added, then the ones they made
  const followed = () => {
    const ids = profile()?.courses;
    return Array.isArray(ids) ? ids.filter((id) => official.some((c) => c.id === id)) : [defaultId];
  };
  // An exam a student made can be switched off like any other course; it stays saved and can be ticked again
  const hiddenOwn = () => { const h = profile()?.hidden; return Array.isArray(h) ? h.filter((id) => typeof id === "string") : []; };
  const myExams = () => [...followed().map(courseById), ...rawCourses().filter((c) => !hiddenOwn().includes(c.id)).map((c) => courseById(c.id))];
  let preview = null; // an exam shown while someone is still setting up
  function pickActive() {
    if (preview && courseById(preview)) return preview;
    const ids = myExams().map((c) => c.id);
    const saved = profile()?.course;
    return ids.includes(saved) ? saved : ids[0] || defaultId;
  }

  /* ---------- Content: everything the app knows, rebuilt when something changes ---------- */
  // These lists are changed in place, so other files can keep a reference to them
  const semesters = [];
  const subjects = [];
  const byId = new Map();
  let active = defaultId;
  let electivesOn = false;
  let warned = false;
  let followedNow = new Set(); // ids of the exams the student follows, refreshed with every rebuild

  function rebuild() {
    active = pickActive();
    const fromData = SUBJECTS.map((s) => {
      let course = s.course || defaultId;
      if (!official.some((c) => c.id === course)) {
        if (!warned) console.warn(`data.js: "${s.name}" uses unknown course "${course}"`);
        course = defaultId;
      }
      return { ...s, course, semester: s.semester ?? 1 };
    });
    const madeHere = rawCourses().flatMap((c) => c.papers.map((p) =>
      ({ id: p.id, course: c.id, semester: 1, code: p.code || "", name: p.name, units: p.units, mine: true })));
    const all = [...fromData, ...madeHere];
    const termsOf = (course) => [...new Set(all.filter((x) => x.course === course).map((x) => x.semester))].sort((a, b) => a - b);
    const built = all.map((s, i) => {
      // Colours differ within a semester, so one shelf never repeats a colour
      const place = all.slice(0, i).filter((x) => x.course === s.course && x.semester === s.semester).length;
      const [color, on] = PALETTE[(place + termsOf(s.course).indexOf(s.semester) * 3) % PALETTE.length];
      const count = typeof s.units === "number" ? s.units : 5;
      const units = Array.isArray(s.units) ? s.units : Array.from({ length: count }, (_, n) => `Unit ${n + 1}`);
      const slots = !s.slot ? [] : s.slot === "any" ? electiveSlots : [].concat(s.slot).filter((x) => electiveSlots.includes(x));
      if (s.slot && !slots.length && !warned) console.warn(`data.js: "${s.name}" has an unknown slot`);
      return { ...s, units, slots, core: !s.slot, color: s.color || color, on: s.color ? "#fff" : on, order: i, drive: s.mine ? null : parseDrive(s.folder) };
    });
    subjects.splice(0, subjects.length, ...built);
    byId.clear();
    built.forEach((s) => byId.set(s.id, s));
    const terms = termsOf(active);
    semesters.splice(0, semesters.length, ...(terms.length ? terms : [1]));
    // Older data.js files have no electives: every subject counts as a core paper
    electivesOn = built.some((s) => s.course === active && !s.core);
    followedNow = new Set(myExams().map((c) => c.id));
    refreshItems();
    warned = true;
  }

  const tint = (s) => `--c:${s?.color || "#555a84"};--on:${s?.on || "#fff"}`;
  const shade = (i) => { const [color, on] = PALETTE[((i % PALETTE.length) + PALETTE.length) % PALETTE.length]; return { color, on }; };
  // These lists are optional, so older data.js files keep working
  const timetable = typeof TIMETABLE !== "undefined" ? TIMETABLE : [];
  const sharedExams = typeof EXAMS !== "undefined" ? EXAMS : [];
  const allNotices = typeof NOTICES !== "undefined" ? NOTICES : [];
  const noticesNow = () => allNotices.filter((n) => !n.course || followedNow.has(n.course));

  /* ---------- Profile and electives ---------- */
  const profile = () => {
    const p = store.get("profile", null);
    return p && typeof p.name === "string" ? p : null;
  };
  function saveProfile(changes) {
    const ok = store.set("profile", { electives: {}, semester: semesters[0], ...profile(), ...changes });
    rebuild();
    return ok;
  }
  /* A student can follow several exams at once, so everything below takes the exam as an argument.
     The versions without "In" use the exam that is open (active). */
  const termsOfCourse = (course) => {
    const terms = [...new Set(subjects.filter((x) => x.course === course).map((x) => x.semester))].sort((a, b) => a - b);
    return terms.length ? terms : [1];
  };
  // The semester is remembered per exam
  const semesterOf = (course) => {
    const p = profile();
    const terms = termsOfCourse(course);
    const pick = p?.sems?.[course] ?? (course === defaultId ? p?.semester : undefined);
    return terms.includes(pick) ? pick : terms[0];
  };
  const setSemesterOf = (course, n) => saveProfile({ ...(course === defaultId && { semester: n }), sems: { ...profile()?.sems, [course]: n } });
  const semester = () => semesterOf(active);
  const setSemester = (n) => setSemesterOf(active, n);
  const termLabelIn = (course, sem) => termsOfCourse(course).length > 1 ? `Semester ${sem}` : courseById(course)?.name || "Your papers";
  const termLabel = (sem) => termLabelIn(active, sem);
  const optionsIn = (course, sem, slot) => subjects.filter((s) => s.course === course && s.semester === sem && s.slots.includes(slot));
  const optionsFor = (sem, slot) => optionsIn(active, sem, slot);
  // Electives are saved under the semester. Exams after the first one add their id, so two exams never share a box.
  const boxKey = (course, sem) => (course === defaultId ? String(sem) : `${course}:${sem}`);
  // The subject sitting in one elective box, or null
  function chosenIn(course, sem, slot, electives = profile()?.electives) {
    const s = byId.get(electives?.[boxKey(course, sem)]?.[slot]);
    return s && s.course === course && s.semester === sem && s.slots.includes(slot) ? s : null;
  }
  const chosen = (sem, slot, electives) => chosenIn(active, sem, slot, electives);
  // Puts a subject in a box (an empty id clears it). A subject can fill only one box.
  function withElectiveIn(electives, course, sem, slot, id) {
    const key = boxKey(course, sem);
    const picks = { ...electives?.[key] };
    for (const box of Object.keys(picks)) if (picks[box] === id) delete picks[box];
    if (id) picks[slot] = id;
    else delete picks[slot];
    return { ...electives, [key]: picks };
  }
  const withElective = (electives, sem, slot, id) => withElectiveIn(electives, active, sem, slot, id);
  const setElectiveIn = (course, sem, slot, id) => saveProfile({ electives: withElectiveIn(profile()?.electives, course, sem, slot, id) });
  const setElective = (sem, slot, id) => setElectiveIn(active, sem, slot, id);
  const hasElectivesIn = (course) => subjects.some((s) => s.course === course && !s.core);
  // One semester's shelf: the fixed core papers, then the elective boxes
  const papersIn = (course, sem) => [
    ...subjects.filter((s) => s.course === course && s.semester === sem && s.core)
      .map((subject) => ({ sem, label: subject.mine ? "Paper" : "Core", subject })),
    ...(hasElectivesIn(course) ? electiveSlots.map((slot) => ({ sem, slot, label: slot, subject: chosenIn(course, sem, slot) })) : [])
  ];
  const papers = (sem) => papersIn(active, sem);
  // Papers a student follows in one exam: core papers and the electives they picked
  const papersOfExam = (id) => {
    const picked = new Set(Object.values(profile()?.electives || {}).flatMap((boxes) => Object.values(boxes || {})));
    return subjects.filter((s) => s.course === id && (s.core || picked.has(s.id)));
  };
  // Every paper of every exam the student follows: the current semester first
  const mySubjects = () => myExams().flatMap((c) => {
    const now = semesterOf(c.id);
    return [now, ...termsOfCourse(c.id).filter((t) => t !== now)].flatMap((sem) => papersIn(c.id, sem).map((p) => p.subject).filter(Boolean));
  });
  const isMine = (s) => !!s && followedNow.has(s.course) && (s.core || s.slots.some((slot) => chosenIn(s.course, s.semester, slot) === s));
  // Classes and exams follow the exams you follow, their current semester and the electives you chose
  const concernsMe = (id) => {
    const s = byId.get(id);
    return !s || (followedNow.has(s.course) && s.semester === semesterOf(s.course) && isMine(s));
  };
  const classes = () => timetable.filter((c) => concernsMe(c.subject));

  // Choosing which exam is open (official exams are added to "My exams" on the way)
  function setCourse(id) {
    const c = courseById(id);
    if (!c) return false;
    const list = followed();
    saveProfile({ course: id, courses: !c.mine && !list.includes(id) ? [...list, id] : list,
      ...(c.mine && hiddenOwn().includes(id) && { hidden: hiddenOwn().filter((x) => x !== id) }) });
    return true;
  }
  // Any course can be ticked or unticked, down to none at all
  function follow(id) {
    if (rawCourses().some((c) => c.id === id)) {
      if (hiddenOwn().includes(id)) saveProfile({ hidden: hiddenOwn().filter((x) => x !== id) });
      return;
    }
    if (!official.some((c) => c.id === id)) return;
    const list = followed();
    if (!list.includes(id)) saveProfile({ courses: [...list, id] });
  }
  function unfollow(id) {
    if (rawCourses().some((c) => c.id === id)) {
      if (!hiddenOwn().includes(id)) saveProfile({ hidden: [...hiddenOwn(), id] });
      return true;
    }
    if (!followed().includes(id)) return false;
    saveProfile({ courses: followed().filter((x) => x !== id) });
    return true;
  }
  const lookAt = (id) => { preview = id; rebuild(); };

  /* ---------- Backup, restore and erase ---------- */
  const isText = (v) => typeof v === "string";
  const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const textList = (v) => Array.isArray(v) && v.every(isText);
  const SHAPES = {
    profile: (v) => isObject(v) && isText(v.name) && isObject(v.electives) && Object.values(v.electives).every(isObject) &&
      (v.course === undefined || isText(v.course)) && (v.courses === undefined || textList(v.courses)) && (v.hidden === undefined || textList(v.hidden)) && (v.sems === undefined || isObject(v.sems)),
    progress: (v) => isObject(v) && Object.values(v).every(textList),
    tasks: (v) => Array.isArray(v) && v.every((t) => isObject(t) && isText(t.id) && isText(t.text) && isText(t.due ?? "") && isText(t.start ?? "") && isText(t.end ?? "")),
    exams: (v) => Array.isArray(v) && v.every((e) => isObject(e) && isText(e.id) && isText(e.title) && isText(e.date)),
    saved: textList,
    recent: textList,
    // One entry per day. Older backups have {min, sessions}; newer ones also hold exact seconds and seconds per paper.
    "focus-log": (v) => isObject(v) && Object.values(v).every((d) => isObject(d) && Number.isFinite(d.min) && d.min >= 0 &&
      (d.sessions === undefined || Number.isFinite(d.sessions)) && (d.sec === undefined || (Number.isFinite(d.sec) && d.sec >= 0)) &&
      (d.subjects === undefined || (isObject(d.subjects) && Object.values(d.subjects).every((n) => Number.isFinite(n) && n >= 0)))),
    mytable: (v) => Array.isArray(v) && v.length <= 300 && v.every((x) => isObject(x) && isText(x.id) && isText(x.day) && isText(x.time) && isText(x.title)),
    mycourses: (v) => Array.isArray(v) && v.length <= 50 && v.every((c) => isObject(c) && isText(c.id) && isText(c.name) && isText(c.date ?? "") &&
      Array.isArray(c.papers) && c.papers.length <= 60 && c.papers.every((p) => isObject(p) && isText(p.id) && isText(p.name) && textList(p.units ?? []))),
    resources: (v) => Array.isArray(v) && v.length <= 3000 && v.every((r) => isObject(r) && isText(r.id) && isText(r.subject) && isText(r.title) &&
      isText(r.type ?? "") && isText(r.link ?? "") && isText(r.note ?? "")),
    room: (v) => isObject(v) // focus room scene and sound choices, checked again when read
  };
  // Other files add what they save here, so it is included in backups and checked on restore
  const registerStore = (key, check) => { SHAPES[key] = check; };
  const backup = () => ({ app: "adhyayan", version: 1, savedAt: new Date().toISOString(),
    data: Object.fromEntries(Object.keys(SHAPES).map((k) => [k, store.get(k, null)]).filter(([, v]) => v !== null)) });
  function restore(text) {
    let file;
    try { file = JSON.parse(text); } catch { return false; }
    if (!["adhyayan", "msc-shelf"].includes(file?.app) || !isObject(file.data)) return false;
    const good = Object.entries(file.data).filter(([k, v]) => Object.hasOwn(SHAPES, k) && SHAPES[k](v));
    if (!good.some(([k]) => k === "profile")) return false;
    Object.keys(SHAPES).forEach(store.remove);
    good.forEach(([k, v]) => store.set(k, v));
    preview = null;
    rebuild();
    return true;
  }
  function erase() {
    unsaved.clear();
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("shelf:") || k === "shelf-theme" || k === "shelf-theme-v2").forEach((k) => localStorage.removeItem(k));
    } catch { /* storage blocked */ }
    try { window.indexedDB?.deleteDatabase("adhyayan-files"); } catch { /* storage blocked */ }
  }

  /* ---------- Files and resources ---------- */
  function makeItem(subjectId, type, title, link, mime) {
    const drive = parseDrive(link);
    const clean = title.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, "");
    return { subject: byId.get(subjectId), type: type || "Other", badge: badgeFor(title, drive, mime), title: clean, drive,
      key: `${subjectId}/${drive?.id || clean}` };
  }
  const resourceList = () => { const v = store.get("resources", []); return Array.isArray(v) ? v : []; };
  // PDFs a student uploaded. Only the details are kept here; the file itself sits in this device's own file storage (files.js).
  const pdfList = () => { const v = store.get("pdfs", []); return Array.isArray(v) ? v.filter((p) => isObject(p) && isText(p.id) && isText(p.subject)) : []; };
  // What a student added themselves: links (Drive, YouTube, any web page), typed notes and PDFs
  function ownItems() {
    const pdfs = pdfList().filter((p) => byId.has(p.subject)).map((p) => ({ subject: byId.get(p.subject), type: clip(p.type, 30) || "My PDFs", badge: "PDF",
      title: clip(p.title, 120) || "Untitled PDF", drive: null, note: "", link: "", pdf: { name: clip(p.name, 160), size: Number(p.size) || 0 }, mine: true, id: p.id, key: `${p.subject}/${p.id}`, added: Number(p.added) || 0 }));
    return [...ownLinks(), ...pdfs];
  }
  function ownLinks() {
    return resourceList().filter((r) => r && typeof r.id === "string" && byId.has(r.subject)).map((r) => {
      const isNote = !r.link;
      const drive = isNote ? null : parseDrive(r.link);
      const title = clip(r.title, 120) || (isNote ? "Untitled note" : "Untitled link");
      return { subject: byId.get(r.subject), type: clip(r.type, 30) || (isNote ? "My notes" : "My links"), badge: isNote ? "NOTE" : badgeFor(title, drive),
        title, drive, note: isNote ? String(r.note || "") : "", link: r.link || "", mine: true, id: r.id, key: `${r.subject}/${r.id}`, added: Number(r.added) || 0 };
    });
  }

  let driveFound = [], listed = [], extra = [], items = [];
  let warnedFiles = false;
  function refreshItems() {
    listed = FILES.filter((f) => {
      if (byId.has(f.subject)) return true;
      if (!warnedFiles) console.warn(`data.js: "${f.title}" uses unknown subject id "${f.subject}"`);
      return false;
    }).map((f) => makeItem(f.subject, f.type, f.title || "Untitled", f.link));
    warnedFiles = true;
    // Adds files found automatically in Drive, skipping ones already listed by hand
    const keys = new Set(listed.map((f) => f.key));
    extra = [];
    for (const f of driveFound) {
      if (!byId.has(f.subject)) continue;
      const item = makeItem(f.subject, f.type, f.name, f.link, f.mime);
      if (!keys.has(item.key)) { keys.add(item.key); extra.push(item); }
    }
    items = [...listed, ...extra, ...ownItems()];
  }
  const setDriveFiles = (found) => { driveFound = found; refreshItems(); };

  /* ---------- Exams and papers students make themselves ---------- */
  const cleanName = (v) => clip(v, 80).replace(/\s+/g, " ");
  const cleanDate = (v) => (parseDate(v) ? v : "");
  const saveCourses = (list) => { const ok = store.set("mycourses", list); rebuild(); return ok; };

  // Removes what was stored for papers that no longer exist
  function dropPaperData(ids) {
    const gone = new Set(ids);
    const progress = store.get("progress", {});
    if (ids.some((id) => id in progress)) store.set("progress", Object.fromEntries(Object.entries(progress).filter(([k]) => !gone.has(k))));
    const stale = (key) => gone.has(String(key).split("/")[0]);
    if (resourceList().some((r) => gone.has(r.subject))) store.set("resources", resourceList().filter((r) => !gone.has(r.subject)));
    const lostPdfs = pdfList().filter((p) => gone.has(p.subject));
    if (lostPdfs.length) { store.set("pdfs", pdfList().filter((p) => !gone.has(p.subject))); lostPdfs.forEach((p) => App.files?.remove(p.id)); }
    const topics = store.get("current-topic", {});
    if (isObject(topics) && ids.some((id) => id in topics)) store.set("current-topic", Object.fromEntries(Object.entries(topics).filter(([k]) => !gone.has(k))));
    store.set("saved", store.get("saved", []).filter((k) => !stale(k)));
    store.set("recent", store.get("recent", []).filter((k) => !stale(k)));
  }

  // papers: [{ id?, name, units? }]. A paper that keeps its id keeps its topics, progress and resources.
  function writeCourse(id, { name, date, papers: given }) {
    const list = rawCourses();
    const old = list.find((c) => c.id === id);
    if (!old && list.length >= LIMITS.courses) return { ok: false, why: "full" };
    const keep = new Map((old?.papers || []).map((p) => [p.id, p]));
    const fresh = (p) => Array.isArray(p.units) ? [...new Set(p.units.map((u) => clip(u, 60)).filter(Boolean))].slice(0, LIMITS.units) : [];
    const next = given.map((p) => keep.has(p.id)
      ? { ...keep.get(p.id), name: cleanName(p.name) }
      : { id: uid("p"), name: cleanName(p.name), units: fresh(p) })
      .filter((p) => p.name).slice(0, LIMITS.papers);
    dropPaperData([...keep.keys()].filter((pid) => !next.some((p) => p.id === pid)));
    const entry = { id, name: cleanName(name) || "My exam", date: cleanDate(date), papers: next };
    const ok = saveCourses(old ? list.map((c) => (c.id === id ? entry : c)) : [...list, entry]);
    return { ok, id };
  }
  const createCourse = (data) => writeCourse(uid("c"), data);
  const updateCourse = (id, data) => writeCourse(id, data);
  function deleteCourse(id) {
    const old = rawCourses().find((c) => c.id === id);
    if (!old) return;
    dropPaperData(old.papers.map((p) => p.id));
    saveCourses(rawCourses().filter((c) => c.id !== id));
  }
  const rawCourse = (id) => rawCourses().find((c) => c.id === id) || null;

  // Topics of a paper you made (you tick them off as you study)
  function addUnit(paperId, unit) {
    const topic = clip(unit, 60);
    let added = false;
    if (!topic) return false;
    saveCourses(rawCourses().map((c) => ({ ...c, papers: c.papers.map((p) => {
      if (p.id !== paperId || p.units.includes(topic) || p.units.length >= LIMITS.units) return p;
      added = true;
      return { ...p, units: [...p.units, topic] };
    }) })));
    return added;
  }
  function removeUnit(paperId, unit) {
    saveCourses(rawCourses().map((c) => ({ ...c, papers: c.papers.map((p) => (p.id === paperId ? { ...p, units: p.units.filter((u) => u !== unit) } : p)) })));
    const all = store.get("progress", {});
    if (all[paperId]) store.set("progress", { ...all, [paperId]: all[paperId].filter((u) => u !== unit) });
  }

  // Resources: { id?, subject, type, title, link } for a link or { ..., note } for a typed note
  function saveResource({ id, subject, type, title, link, note }) {
    const list = resourceList();
    const old = list.find((r) => r.id === id);
    if (!byId.has(subject)) return { ok: false, why: "paper" };
    if (!old && list.length >= LIMITS.resources) return { ok: false, why: "full" };
    const entry = { id: old?.id || uid("r"), subject, type: clip(type, 30), title: clip(title, 120),
      ...(link ? { link: clip(link, 1000) } : { note: String(note || "").slice(0, 20000) }), added: old?.added || Date.now() };
    const ok = store.set("resources", old ? list.map((r) => (r.id === entry.id ? entry : r)) : [...list, entry]);
    refreshItems();
    return { ok, id: entry.id };
  }
  // A PDF: its details here, the file in files.js. Returns false when the browser could not save.
  function addPdf({ id, subject, type, title, name, size }) {
    const list = pdfList();
    if (!byId.has(subject)) return { ok: false, why: "paper" };
    if (list.length >= LIMITS.pdfs) return { ok: false, why: "full" };
    const entry = { id, subject, type: clip(type, 30), title: clip(title, 120), name: clip(name, 160), size: Number(size) || 0, added: Date.now() };
    const ok = store.set("pdfs", [...list, entry]);
    if (ok) refreshItems();
    return { ok, id };
  }
  function updatePdf(id, { title, type }) {
    const ok = store.set("pdfs", pdfList().map((p) => (p.id === id ? { ...p, title: clip(title, 120) || p.title, type: clip(type, 30) } : p)));
    refreshItems();
    return ok;
  }
  function deleteResource(id) {
    const pdf = pdfList().find((p) => p.id === id);
    if (pdf) {
      const key = `${pdf.subject}/${pdf.id}`;
      store.set("pdfs", pdfList().filter((p) => p.id !== id));
      store.set("saved", store.get("saved", []).filter((k) => k !== key));
      store.set("recent", store.get("recent", []).filter((k) => k !== key));
      App.files?.remove(id);
      refreshItems();
      return;
    }
    const gone = resourceList().find((r) => r.id === id);
    if (!gone) return;
    const key = `${gone.subject}/${gone.id}`;
    store.set("resources", resourceList().filter((r) => r.id !== id));
    store.set("saved", store.get("saved", []).filter((k) => k !== key));
    store.set("recent", store.get("recent", []).filter((k) => k !== key));
    refreshItems();
  }

  // Share one exam you made, with its resources, as a small file
  function exportCourse(id) {
    const c = rawCourse(id);
    if (!c) return null;
    const index = new Map(c.papers.map((p, i) => [p.id, i]));
    return { app: "adhyayan-exam", version: 1,
      exam: { name: c.name, date: c.date || "", papers: c.papers.map((p) => ({ name: p.name, units: p.units })) },
      resources: resourceList().filter((r) => index.has(r.subject)).map((r) =>
        ({ paper: index.get(r.subject), type: r.type || "", title: r.title, ...(r.link ? { link: r.link } : { note: r.note || "" }) })) };
  }
  function importCourse(raw) {
    let file;
    try { file = JSON.parse(raw); } catch { return null; }
    const e = file?.exam;
    if (!["adhyayan-exam", "msc-shelf-exam"].includes(file?.app) || !isObject(e) || !isText(e.name) || !Array.isArray(e.papers)) return null;
    if (!e.papers.length || e.papers.length > LIMITS.papers) return null;
    if (!e.papers.every((p) => isObject(p) && isText(p.name) && textList(p.units ?? []))) return null;
    const wanted = (Array.isArray(file.resources) ? file.resources : []).filter((r) => isObject(r) && Number.isInteger(r.paper) &&
      r.paper >= 0 && r.paper < e.papers.length && isText(r.title) && isText(r.type ?? "") &&
      (isText(r.link) ? !!parseDrive(r.link) : isText(r.note))).slice(0, 500);
    const made = createCourse({ name: e.name, date: isText(e.date) ? e.date : "", papers: e.papers.map((p) => ({ name: p.name, units: p.units })) });
    if (!made.ok && made.why) return null;
    const ids = rawCourse(made.id)?.papers.map((p) => p.id) || [];
    const added = wanted.filter((r) => ids[r.paper]).map((r) => ({ id: uid("r"), subject: ids[r.paper], type: clip(r.type, 30), title: clip(r.title, 120),
      ...(r.link ? { link: clip(r.link, 1000) } : { note: String(r.note).slice(0, 20000) }), added: Date.now() }));
    if (added.length) { store.set("resources", [...resourceList(), ...added].slice(0, LIMITS.resources)); refreshItems(); }
    return made.id;
  }

  /* ---------- Progress, saved and recent files ---------- */
  const progressOf = (s) => {
    const done = store.get("progress", {})[s.id] || [];
    const count = s.units.filter((u) => done.includes(u)).length;
    return { done, count, total: s.units.length, ratio: s.units.length ? count / s.units.length : 0 };
  };
  function toggleUnit(s, unit) {
    const all = store.get("progress", {});
    const done = new Set(all[s.id] || []);
    done.has(unit) ? done.delete(unit) : done.add(unit);
    store.set("progress", { ...all, [s.id]: [...done] });
    return done.has(unit);
  }
  const isSaved = (item) => store.get("saved", []).includes(item.key);
  function toggleSaved(item) {
    const saved = store.get("saved", []);
    const on = !saved.includes(item.key);
    store.set("saved", on ? [...saved, item.key] : saved.filter((k) => k !== item.key));
    return on;
  }
  const addRecent = (item) => store.set("recent", [item.key, ...store.get("recent", []).filter((k) => k !== item.key)].slice(0, 6));
  const recentItems = () => store.get("recent", []).map((k) => items.find((f) => f.key === k)).filter((f) => f && followedNow.has(f.subject.course));

  function allExams() {
    const mine = store.get("exams", []).map((e) => ({ ...e, mine: true }));
    const examDay = myExams().filter((c) => c?.date).map((c) => ({ id: `course:${c.id}`, title: `${c.name} exam`, headline: c.name, sub: "Exam day", date: c.date }));
    return [...examDay, ...sharedExams.filter((e) => (!e.course || followedNow.has(e.course)) && concernsMe(e.subject)), ...mine]
      .map((e) => ({ ...e, days: daysUntil(e.date), info: byId.get(e.subject) }))
      .filter((e) => e.days !== null && e.days >= 0)
      .sort((a, b) => a.days - b.days);
  }

  /* ---------- Small effects ---------- */
  let toastTimer;
  function toast(message) {
    const box = $("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 2800);
  }
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // A little confetti when you finish something
  function celebrate(from) {
    if (calm()) return;
    const box = from?.getBoundingClientRect?.();
    const x = box ? box.left + box.width / 2 : innerWidth / 2;
    const y = box ? box.top + box.height / 2 : innerHeight / 2;
    for (let i = 0; i < 26; i++) {
      const angle = (Math.PI * 2 * i) / 26;
      const reach = 50 + Math.random() * 80;
      const bit = el("i", { class: "confetti", style:
        `left:${x}px;top:${y}px;background:${PALETTE[i % PALETTE.length][0]};--dx:${Math.cos(angle) * reach}px;--dy:${Math.sin(angle) * reach}px` });
      document.body.append(bit);
      setTimeout(() => bit.remove(), 900);
    }
  }

  async function share(title, url) {
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, url }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  rebuild();

  return { $, el, icon, store, storageWorks, askToKeepData, device, dateKey, parseDate, daysUntil, niceDate, inDays, pad, parseDrive,
    DAYS, FULL_DAYS, minutes, clock, isTime, isDay, registerStore, isText, isObject, textList,
    subjects, byId, semesters, tint, shade, electiveSlots, get hasElectives() { return electivesOn; }, profile, saveProfile, semester, setSemester,
    termLabel, papersOfExam, optionsFor, chosen, withElective, setElective, papers, mySubjects, isMine, classes, backup, restore, erase,
    termsOfCourse, semesterOf, setSemesterOf, termLabelIn, optionsIn, chosenIn, withElectiveIn, setElectiveIn, hasElectivesIn, papersIn,
    follows: (id) => followedNow.has(id),
    get notices() { return noticesNow(); }, get items() { return items; }, setDriveFiles, progressOf, toggleUnit, isSaved, toggleSaved,
    addRecent, recentItems, allExams, toast, celebrate, share, calm, views: {},
    // exams (courses)
    sync: rebuild, officialCourses: official, allCourses, courseById, myExams, get course() { return courseById(active); }, get courseId() { return active; },
    setCourse, follow, unfollow, lookAt, createCourse, updateCourse, deleteCourse, rawCourse, addUnit, removeUnit,
    saveResource, deleteResource, addPdf, updatePdf, exportCourse, importCourse, LIMITS };
})();
