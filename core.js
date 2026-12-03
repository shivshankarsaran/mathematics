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
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17.5 5-4.5 4 3.5 3-2.5 4 3.5"/>',
    sliders: '<path d="M5 4v6m0 4v6M12 4v10m0 4v2M19 4v3m0 4v9M2.8 12h4.4M9.8 16h4.4M16.8 9h4.4"/>',
    sound: '<path d="M4 9.5v5h3.5L13 19V5L7.500 9.500ZM16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>',
    mute: '<path d="M4 9.5v5h3.5L13 19V5L7.500 9.500ZM17 9.500l5 5m0-5-5 5"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/>',
    skip: '<path d="m6 5.5 9 6.5-9 6.5ZM18 5v14"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>'
  };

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
      } catch { unsaved.set(key, value); }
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

  /* ---------- Google Drive links ---------- */
  function parseDrive(link) {
    let url;
    try { url = new URL(String(link || "").trim()); } catch { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;

    const plain = { kind: "link", id: null, open: url.href, preview: null, download: null };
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
    if (/^video\//.test(mime) || /^(mp4|mkv|mov)$/.test(ext)) return "VID";
    return "FILE";
  }

  /* ---------- Content from data.js ---------- */
  const electiveSlots = typeof ELECTIVE_SLOTS !== "undefined" ? ELECTIVE_SLOTS : ["DSE1", "DSE2", "DSE3"];
  const semesters = [...new Set(SUBJECTS.map((s) => s.semester))].sort((a, b) => a - b);
  const subjects = SUBJECTS.map((s, i) => {
    // Colours differ within a semester, so one shelf never repeats a colour
    const place = SUBJECTS.slice(0, i).filter((x) => x.semester === s.semester).length;
    const [color, on] = PALETTE[(place + semesters.indexOf(s.semester) * 3) % PALETTE.length];
    const count = typeof s.units === "number" ? s.units : 5;
    const units = Array.isArray(s.units) ? s.units : Array.from({ length: count }, (_, n) => `Unit ${n + 1}`);
    const slots = !s.slot ? [] : s.slot === "any" ? electiveSlots : [].concat(s.slot).filter((x) => electiveSlots.includes(x));
    if (s.slot && !slots.length) console.warn(`data.js: "${s.name}" has an unknown slot`);
    return { ...s, units, slots, core: !s.slot, color: s.color || color, on: s.color ? "#fff" : on, order: i, drive: parseDrive(s.folder) };
  });
  const byId = new Map(subjects.map((s) => [s.id, s]));
  // Older data.js files have no electives: every subject counts as a core paper
  const hasElectives = subjects.some((s) => !s.core);

  const tint = (s) => `--c:${s?.color || "#555a84"};--on:${s?.on || "#fff"}`;
  // These lists are optional, so older data.js files keep working
  const timetable = typeof TIMETABLE !== "undefined" ? TIMETABLE : [];
  const sharedExams = typeof EXAMS !== "undefined" ? EXAMS : [];
  const notices = typeof NOTICES !== "undefined" ? NOTICES : [];

  /* ---------- Profile and electives ---------- */
  const profile = () => {
    const p = store.get("profile", null);
    return p && typeof p.name === "string" ? p : null;
  };
  const saveProfile = (changes) => store.set("profile", { electives: {}, semester: semesters[0], ...profile(), ...changes });
  const semester = () => {
    const chosenOne = profile()?.semester;
    return semesters.includes(chosenOne) ? chosenOne : semesters[0];
  };
  const optionsFor = (sem, slot) => subjects.filter((s) => s.semester === sem && s.slots.includes(slot));
  // The subject sitting in one elective box, or null
  function chosen(sem, slot, electives = profile()?.electives) {
    const s = byId.get(electives?.[sem]?.[slot]);
    return s && s.semester === sem && s.slots.includes(slot) ? s : null;
  }
  // Puts a subject in a box (an empty id clears it). A subject can fill only one box.
  function withElective(electives, sem, slot, id) {
    const picks = { ...electives?.[sem] };
    for (const key of Object.keys(picks)) if (picks[key] === id) delete picks[key];
    if (id) picks[slot] = id;
    else delete picks[slot];
    return { ...electives, [sem]: picks };
  }
  const setElective = (sem, slot, id) => saveProfile({ electives: withElective(profile()?.electives, sem, slot, id) });
  // One semester's shelf: the fixed core papers, then the elective boxes
  const papers = (sem) => [
    ...subjects.filter((s) => s.semester === sem && s.core).map((subject) => ({ sem, label: "Core", subject })),
    ...(hasElectives ? electiveSlots.map((slot) => ({ sem, slot, label: slot, subject: chosen(sem, slot) })) : [])
  ];
  const mySubjects = () => [semester(), ...semesters.filter((s) => s !== semester())]
    .flatMap((sem) => papers(sem).map((p) => p.subject).filter(Boolean));
  const isMine = (s) => !!s && (s.core || s.slots.some((slot) => chosen(s.semester, slot) === s));
  // Classes and exams follow the current semester and the chosen electives
  const concernsMe = (id) => {
    const s = byId.get(id);
    return !s || (s.semester === semester() && isMine(s));
  };
  const classes = () => timetable.filter((c) => concernsMe(c.subject));

  /* ---------- Backup, restore and erase ---------- */
  const isText = (v) => typeof v === "string";
  const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const textList = (v) => Array.isArray(v) && v.every(isText);
  const SHAPES = {
    profile: (v) => isObject(v) && isText(v.name) && isObject(v.electives) && Object.values(v.electives).every(isObject),
    progress: (v) => isObject(v) && Object.values(v).every(textList),
    tasks: (v) => Array.isArray(v) && v.every((t) => isObject(t) && isText(t.id) && isText(t.text) && isText(t.due ?? "")),
    exams: (v) => Array.isArray(v) && v.every((e) => isObject(e) && isText(e.id) && isText(e.title) && isText(e.date)),
    saved: textList,
    recent: textList,
    "focus-log": (v) => isObject(v) && Object.values(v).every((d) => isObject(d) && Number.isFinite(d.min) && Number.isFinite(d.sessions)),
    mytable: (v) => Array.isArray(v) && v.length <= 300 && v.every((x) => isObject(x) && isText(x.id) && isText(x.day) && isText(x.time) && isText(x.title)),
    room: (v) => isObject(v) // focus room scene and sound choices, checked again when read
  };
  const backup = () => ({ app: "msc-shelf", version: 1, savedAt: new Date().toISOString(),
    data: Object.fromEntries(Object.keys(SHAPES).map((k) => [k, store.get(k, null)]).filter(([, v]) => v !== null)) });
  function restore(text) {
    let file;
    try { file = JSON.parse(text); } catch { return false; }
    if (file?.app !== "msc-shelf" || !isObject(file.data)) return false;
    const good = Object.entries(file.data).filter(([k, v]) => Object.hasOwn(SHAPES, k) && SHAPES[k](v));
    if (!good.some(([k]) => k === "profile")) return false;
    Object.keys(SHAPES).forEach(store.remove);
    good.forEach(([k, v]) => store.set(k, v));
    return true;
  }
  function erase() {
    unsaved.clear();
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("shelf:") || k === "shelf-theme").forEach((k) => localStorage.removeItem(k));
    } catch { /* storage blocked */ }
  }

  function makeItem(subjectId, type, title, link, mime) {
    const drive = parseDrive(link);
    const clean = title.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, "");
    return { subject: byId.get(subjectId), type: type || "Other", badge: badgeFor(title, drive, mime), title: clean, drive,
      key: `${subjectId}/${drive?.id || clean}` };
  }
  const listed = FILES.filter((f) => {
    if (byId.has(f.subject)) return true;
    console.warn(`data.js: "${f.title}" uses unknown subject id "${f.subject}"`);
    return false;
  }).map((f) => makeItem(f.subject, f.type, f.title || "Untitled", f.link));

  let items = listed;
  // Adds files found automatically in Drive, skipping ones already listed by hand
  function setDriveFiles(found) {
    const keys = new Set(listed.map((f) => f.key));
    const extra = [];
    for (const f of found) {
      if (!byId.has(f.subject)) continue;
      const item = makeItem(f.subject, f.type, f.name, f.link, f.mime);
      if (!keys.has(item.key)) { keys.add(item.key); extra.push(item); }
    }
    items = [...listed, ...extra];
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
  const recentItems = () => store.get("recent", []).map((k) => items.find((f) => f.key === k)).filter(Boolean);

  function allExams() {
    const mine = store.get("exams", []).map((e) => ({ ...e, mine: true }));
    return [...sharedExams.filter((e) => concernsMe(e.subject)), ...mine]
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

  return { $, el, icon, store, storageWorks, askToKeepData, device, dateKey, parseDate, daysUntil, niceDate, inDays, pad, parseDrive,
    subjects, byId, semesters, tint, electiveSlots, hasElectives, profile, saveProfile, semester, optionsFor, chosen, withElective,
    setElective, papers, mySubjects, isMine, classes, backup, restore, erase, notices, get items() { return items; }, setDriveFiles,
    progressOf, toggleUnit, isSaved, toggleSaved, addRecent, recentItems, allExams, toast, celebrate, share, calm, views: {} };
})();
