/* First-visit setup, the profile page and the elective chooser */
"use strict";
(() => {
  const { $, el, icon, store, tint, toast } = App;
  const semesterName = (sem) => `Semester ${sem}`;
  // Which other box (if any) already holds this subject
  const takenBy = (s, slot, electives) => App.electiveSlots.find((x) => x !== slot && App.chosen(s.semester, x, electives) === s);

  App.profileChanged = () => { App.library.reset(); App.render(); };

  /* ---------- First visit: just a name. Courses are chosen later, in the Library ---------- */
  const setup = $("setupForm").closest("dialog");
  let draft;

  App.openSetup = () => {
    if (App.profile() || setup.open) return;
    draft = { name: "" };
    $("setupLater").hidden = !App.guestHash;
    $("setupForm").reset();
    App.register.paint();
    $("setupForm").elements.name.value = store.get("name", ""); // name from the earlier version
    $("setupError").textContent = App.storageWorks() ? ""
      : "This browser is blocking saved data, so your profile will be lost when you close it. Try a normal (not private) window.";
    $("iosTip").hidden = !(App.device.ios && App.device.secure && !App.device.standalone());
    $("iosSteps").replaceChildren(...App.device.installSteps().map((text) => el("li", {}, text)));
    $("setupTitle").textContent = "Welcome";
    $("setupStep").textContent = "It takes a few seconds. You choose your courses in the Library.";
    setup.showModal();
    // The iPhone tip must be read first; elsewhere start typing straight away
    ($("iosTip").hidden ? $("setupForm").elements.name : $("setupTitle")).focus({ preventScroll: true });
  };

  function finishSetup(message) {
    App.lookAt(null);
    App.guestHash = null;
    setup.close();
    App.courseChanged();
    toast(message);
    App.celebrate();
    window.dispatchEvent(new Event("shelf:ready"));
  }

  // The sign-up details the owner receives: what the student typed plus the first exam (the default)
  function createProfile() {
    // Someone who came through a shared paper starts with that paper's exam
    const seen = App.guestHash ? App.course : null;
    const first = App.officialCourses.find((c) => c.id === seen?.id) || App.officialCourses[0];
    App.lookAt(null);
    App.saveProfile({ name: draft.name, course: first.id, courses: [first.id], electives: {}, createdAt: Date.now() });
    App.askToKeepData();
    App.register.submit({ ...draft.details, name: draft.name, exam: first.name, semester: "", electives: "" });
    finishSetup(`Welcome, ${draft.name}. Your profile is saved. Choose your courses in the Library.`);
  }

  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const error = $("setupError");
    draft.name = new FormData(e.target).get("name").trim();
    if (!draft.name) {
      error.textContent = "Enter your name to continue.";
      return e.target.elements.name.focus();
    }
    const extra = App.register.check(e.target);
    if (extra.error) {
      error.textContent = extra.error;
      return extra.field.focus();
    }
    draft.details = extra.details;
    error.textContent = "";
    createProfile();
  });
  $("setupForm").addEventListener("input", () => { $("setupError").textContent = ""; });
  // The profile is needed to use the app, so the setup stays until it is done.
  // Someone who only came to read a shared link can leave it and go back to that link.
  let leaving = false;
  setup.addEventListener("cancel", (e) => { if (App.guestHash) leaving = true; else e.preventDefault(); });
  $("setupLater").addEventListener("click", () => { leaving = true; setup.close(); });
  setup.addEventListener("close", () => {
    if (leaving) {
      leaving = false;
      return App.backToShared();
    }
    setTimeout(() => { if (!App.profile() && !setup.open) setup.showModal(); });
  });

  /* ---------- Profile page ---------- */
  async function paintStorageNote() {
    let text = "Saved in this browser on this device. Clearing browsing data removes it, so keep a backup.";
    if (!App.storageWorks()) {
      text = "This browser is not saving data. Your profile will be lost when you close it. Try a normal (not private) window.";
    } else if (App.device.ios && !App.device.standalone()) {
      text = "Safari can delete this data after 7 days of Safari use without a visit here. A Home Screen app is safer, but it starts empty: save a backup first, then restore it inside the app.";
    } else {
      try {
        if (await navigator.storage?.persisted?.()) text = "Saved on this device, and the browser has agreed to keep it. Clearing site data still removes it.";
      } catch { /* keep the general message */ }
    }
    $("storageNote").textContent = text;
  }

  /* ---------- Student card ---------- */
  const TONES = [["neela", "Neela"], ["genda", "Genda"], ["mor", "Mor"], ["gulabi", "Gulabi"]];
  App.registerStore("card-tone", (v) => TONES.some(([id]) => id === v));
  const cardTone = () => { const t = store.get("card-tone", "neela"); return TONES.some(([id]) => id === t) ? t : "neela"; };
  App.cardTone = cardTone;
  const hash = (text) => { let h = 2166136261; for (const ch of text) { h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; } return h; };
  const svgSpan = (cls, markup) => { const node = el("span", { class: cls }); node.innerHTML = markup; return node; };
  const sessionLabel = () => { const d = new Date(); const y = d.getMonth() < 5 ? d.getFullYear() - 1 : d.getFullYear(); return `${y}-${String(y + 1).slice(2)}`; };

  // A pattern of small stars, like the carved stone screens (jaali) of old palaces
  const jaali = (id) => `<svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>
    <pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M7 1.2 8.9 5.1 12.8 7 8.9 8.9 7 12.8 5.1 8.9 1.2 7 5.1 5.1Z" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".45"/><circle cx="7" cy="7" r=".9" fill="#fff" fill-opacity=".16"/><circle cx="0" cy="0" r="1.1" fill="#fff" fill-opacity=".1"/><circle cx="14" cy="14" r="1.1" fill="#fff" fill-opacity=".1"/></pattern></defs>
    <rect width="100" height="160" fill="url(#${id})"/>
    <g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".6"><circle cx="100" cy="160" r="26"/><circle cx="100" cy="160" r="36"/><circle cx="100" cy="160" r="46"/><circle cx="0" cy="0" r="22"/><circle cx="0" cy="0" r="30"/></g></svg>`;
  const rosette = (fill, core) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="${fill}">${Array.from({ length: 8 }, (_, i) =>
    `<ellipse cx="20" cy="9.5" rx="3.3" ry="7.2" transform="rotate(${i * 45} 20 20)"/>`).join("")}</g><circle cx="20" cy="20" r="4.6" fill="#fff"/><circle cx="20" cy="20" r="2" fill="${core}"/></svg>`;
  // Bars from a number, so every card gets its own pattern
  const barcode = (seed) => {
    let n = seed || 1, x = 0, bars = "";
    for (let i = 0; i < 50; i++) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const w = 1 + ((n >>> 27) % 3);
      if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="30"/>`;
      x += w;
    }
    return `<svg viewBox="0 0 ${x} 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">${bars}</svg>`;
  };

  const flip = $("idCard");
  let cardWords = { front: "", back: "" };
  const describe = () => {
    const turned = flip.getAttribute("aria-pressed") === "true";
    flip.setAttribute("aria-label", turned ? `${cardWords.back} Press to see the front of the card.` : `${cardWords.front} Press to see the back of the card.`);
  };
  let settling = 0;
  flip.addEventListener("click", () => {
    flip.setAttribute("aria-pressed", String(flip.getAttribute("aria-pressed") !== "true"));
    flip.classList.remove("tilting");
    ["--tx", "--ty"].forEach((p) => flip.style.setProperty(p, "0deg"));
    settling = Date.now() + 850;
    describe();
  });
  // A little tilt and shine with a mouse. Touch screens and "reduce motion" skip it.
  if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
    flip.addEventListener("pointermove", (e) => {
      if (Date.now() < settling) return;
      const r = flip.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      flip.classList.add("tilting");
      flip.style.setProperty("--tx", `${(x * 14).toFixed(2)}deg`);
      flip.style.setProperty("--ty", `${(-y * 12).toFixed(2)}deg`);
      flip.style.setProperty("--hx", `${((x + .5) * 100).toFixed(1)}%`);
      flip.style.setProperty("--hy", `${((y + .5) * 100).toFixed(1)}%`);
    });
    flip.addEventListener("pointerleave", () => {
      flip.classList.remove("tilting");
      ["--tx", "--ty"].forEach((p) => flip.style.setProperty(p, "0deg"));
    });
  }

  /* ---------- Roll number (this device's own) and photo ---------- */
  App.registerStore("photo", (v) => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 600000);
  const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let deviceMemo = "";
  // A random number made once on this device and kept here. It is not in backups, so every device has its own.
  const deviceId = () => {
    let id = store.get("device", "");
    if (!/^[0-9A-Z]{8}$/.test(id)) {
      id = deviceMemo;
      if (!id) {
        const bytes = new Uint8Array(8);
        (globalThis.crypto || { getRandomValues: (a) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(bytes);
        id = [...bytes].map((b) => ALPHABET[b % 32]).join("");
      }
      deviceMemo = id;
      store.set("device", id);
    }
    return id;
  };
  App.rollNumber = () => { const id = deviceId(); return `ADH-${id.slice(0, 4)}-${id.slice(4)}`; };
  const photo = () => { const p = store.get("photo", ""); return typeof p === "string" && p.startsWith("data:image/") ? p : ""; };
  const initialsOf = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");

  // A square from the middle of the picture, a little above centre so faces stay in
  async function squarePhoto(file) {
    const size = 360;
    let source;
    try { source = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch {
      source = await new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
        img.src = url;
      });
    }
    const w = source.width || source.naturalWidth, h = source.height || source.naturalHeight;
    const side = Math.min(w, h);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(source, (w - side) / 2, (h - side) * .3, side, side, 0, 0, size, size);
    source.close?.();
    return canvas.toDataURL("image/jpeg", .86);
  }
  $("photoInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Choose a photo (JPG or PNG).");
    try {
      const data = await squarePhoto(file);
      store.set("photo", data);
      if (store.get("photo", "") !== data) return toast("This device could not save the photo. Free some space and try again.");
      App.render();
      toast("Photo added to your card");
    } catch { toast("Couldn't read that photo. Try a JPG or PNG."); }
  });
  $("photoRemove").addEventListener("click", () => { store.remove("photo"); App.render(); toast("Photo removed"); });

  // The round button at the top right on phones: your picture, or your initials
  App.paintAvatar = () => {
    const me = App.profile(), link = $("topbarMe");
    link.replaceChildren(photo() ? el("img", { src: photo(), alt: "" }) : me ? el("b", {}, initialsOf(me.name)) : icon("user"));
    link.classList.toggle("has-photo", !!photo());
    if (document.body.dataset.page === "profile") link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
  };

  /* ---------- IP address on the card (this device, shown only to you) ---------- */
  // Asked from the student's own browser and kept on the device (not in backups). Offline, the last one found is shown.
  const IP_FORMAT = /^[0-9a-fA-F:.]{3,45}$/;
  const savedIp = () => { const c = store.get("ip", null); return c && typeof c.v === "string" && IP_FORMAT.test(c.v) ? c.v : ""; };
  let ipAsked = 0, ipBusy = false;
  function refreshIp() {
    if (ipBusy || Date.now() - ipAsked < 60000 || navigator.onLine === false || typeof fetch !== "function") return;
    ipAsked = Date.now(); ipBusy = true;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 7000);
    fetch("https://api64.ipify.org?format=json", { signal: stop.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("no"))))
      .then((j) => {
        if (typeof j?.ip !== "string" || !IP_FORMAT.test(j.ip)) return;
        const changed = j.ip !== savedIp();
        store.set("ip", { v: j.ip, t: Date.now() });
        if (changed && document.body.dataset.page === "profile") App.render();
      })
      .catch(() => { /* offline or blocked: the card says so */ })
      .finally(() => { clearTimeout(timer); ipBusy = false; if (!savedIp() && document.body.dataset.page === "profile") App.render(); });
  }
  window.addEventListener("online", () => { ipAsked = 0; if (document.body.dataset.page === "profile") refreshIp(); });

  function paintCard(me) {
    const tone = cardTone();
    const roll = App.rollNumber();
    const seed = hash(roll);
    const mine = photo();
    const fact = (label, value, cls = "") => el("span", { class: cls }, el("small", {}, label), el("b", {}, value));
    // Attendance is the only number on the back: the overall figure and each subject
    let held = 0, present = 0, rows = [], need = 75;
    try { ({ all: { held, present }, list: rows } = App.attendance.tally()); need = App.attendance.goal(); } catch { /* attendance not ready */ }
    const percent = held ? Math.round((present * 100) / held) : null;
    const counted = rows.filter((r) => r.held > 0);
    const shown = counted.slice(0, 5), more = counted.length - shown.length;
    const pct = (r) => Math.round((r.present * 100) / r.held);
    const ip = savedIp();
    const ipText = ip || (navigator.onLine === false ? "Not available offline" : ipBusy || !ipAsked ? "Checking…" : "Not available");

    const front = el("span", { class: "idc-face idc-front" },
      svgSpan("idc-jaali", jaali("idJaali")),
      el("span", { class: "idc-slot" }),
      el("span", { class: "idc-brand" }, svgSpan("idc-mark", rosette("#f6b73c", "#15174a")), el("span", {}, el("b", {}, "Adhyayan"))),
      el("span", { class: "idc-photo" }, el("span", { class: "idc-arch" }, mine ? el("img", { src: mine, alt: "" }) : el("b", {}, initialsOf(me.name))), svgSpan("idc-holo", rosette("#fff", "#fff"))),
      el("span", { class: "idc-name" }, me.name),
      el("span", { class: "idc-facts" },
        fact("Roll no.", roll), fact("Session", sessionLabel(), "r"),
        fact("IP address", ipText, "wide ip"),
        fact("Country", "India"), fact("Generation", "Gen-Z", "r")),
      svgSpan("idc-code", barcode(seed)));
    const back = el("span", { class: "idc-face idc-back" },
      el("span", { class: "idc-slot" }),
      el("span", { class: "idc-strip" }),
      el("span", { class: "idc-attend" },
        el("b", {}, percent === null ? "None yet" : `${percent}%`),
        el("small", {}, "Attendance"),
        el("i", { class: "idc-meter", "aria-hidden": "true" }, el("u", { style: `width:${percent ?? 0}%` })),
        el("em", {}, held ? `${present} of ${held} classes` : "Mark a class to begin")),
      shown.length ? el("ul", { class: "idc-subs", "aria-label": "Attendance by subject" },
        ...shown.map((r) => el("li", { class: pct(r) < need ? "low" : "" },
          el("span", { class: "idc-sub-name" }, r.name), el("b", {}, `${pct(r)}%`),
          el("i", { class: "idc-meter", "aria-hidden": "true" }, el("u", { style: `width:${pct(r)}%` })))),
        more > 0 && el("li", { class: "idc-more" }, `+${more} more ${more === 1 ? "subject" : "subjects"}`)) : null,
      el("span", { class: "idc-saying" }, el("span", { lang: "sa" }, "विद्या ददाति विनयम्"), el("small", {}, "Knowledge gives humility")));
    flip.dataset.tone = tone;
    flip.replaceChildren(el("span", { class: "idc", "aria-hidden": "true" }, front, back));
    cardWords = {
      front: `Student card of ${me.name}. Roll number ${roll}. IP address ${ipText}. Country India. Generation Gen-Z.`,
      back: `Back of the card. Attendance ${percent === null ? "not marked yet" : `${percent}%`}${shown.length ? `. ${shown.map((r) => `${r.name} ${pct(r)}%`).join(", ")}` : ""}.`
    };
    describe();

    $("idTones").replaceChildren(...TONES.map(([id, name]) => el("button", { type: "button", role: "radio", class: `tone tone-${id}`,
      "aria-checked": String(id === tone), "data-fk": `tone:${id}`, onclick: () => { store.set("card-tone", id); App.render(); } }, el("i", { "aria-hidden": "true" }), el("span", {}, name))));
  }

  const THEMES = [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]];
  function paintThemeChoice() {
    const mode = App.theme.mode();
    $("themeRadios").replaceChildren(...THEMES.map(([id, name]) => el("label", {},
      el("input", { type: "radio", name: "theme", value: id, checked: id === mode, "data-fk": `theme:${id}`, onchange: () => { App.theme.set(id); paintThemeChoice(); } }),
      el("span", {}, name))));
    $("themeNote").textContent = mode === "auto" ? "Auto switches to dark at 7 pm and back to light at 6 am." : `Always ${mode}. Choose Auto to follow day and night.`;
  }

  App.views.profile = () => {
    const me = App.profile();
    if (!me) return;
    paintThemeChoice();
    const form = $("profileForm");
    if (document.activeElement !== form.elements.name) form.elements.name.value = me.name;
    refreshIp();
    paintCard(me);
    $("photoLabel").textContent = photo() ? "Change photo" : "Add photo";
    $("photoRemove").hidden = !photo();
    $("namasteName").textContent = me.name;
    paintStorageNote();
  };

  $("profileForm").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement.blur(); });
  $("profileForm").addEventListener("change", (e) => {
    if (e.target.name !== "name") return;
    const name = e.target.value.trim();
    if (!name) {
      e.target.value = App.profile().name;
      return toast("Your name can't be empty.");
    }
    App.saveProfile({ name });
    App.render();
    toast("Profile saved");
  });

  /* ---------- Backup, restore, erase ---------- */
  $("backupBtn").addEventListener("click", () => App.saveFile(`adhyayan-backup-${App.dateKey()}.json`, JSON.stringify(App.backup(), null, 2)));

  document.querySelectorAll("[data-restore]").forEach((input) => input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const text = await file.text();
    input.value = "";
    if (App.profile() && !window.confirm("Replace the data on this device with this backup?")) return;
    if (!App.restore(text)) {
      const message = "That file isn't a backup from this app.";
      if (setup.open) $("setupError").textContent = message;
      else toast(message);
      return;
    }
    App.askToKeepData();
    if (setup.open) finishSetup("Backup restored");
    else { App.courseChanged(); toast("Backup restored"); }
  }));

  $("eraseBtn").addEventListener("click", () => {
    if (!window.confirm("Erase your profile, progress, attendance and study time from this device? This can't be undone.")) return;
    App.erase();
    history.replaceState(null, "", location.pathname);
    location.reload();
  });

  /* ---------- Elective chooser (one exam, one semester, one box) ---------- */
  const picker = $("picker");
  App.openPicker = (sem, slot, then, course = App.courseId) => {
    const current = App.chosenIn(course, sem, slot);
    const options = App.optionsIn(course, sem, slot);
    const apply = (id, message) => {
      App.setElectiveIn(course, sem, slot, id);
      picker.close();
      App.render();
      toast(message);
    };
    $("pickerTitle").textContent = `Choose ${slot}`;
    $("pickerSem").textContent = App.termLabelIn(course, sem);
    $("pickerList").replaceChildren(...(options.length ? options.map((s) => {
      const other = App.electiveSlots.find((x) => x !== slot && App.chosenIn(course, sem, x) === s);
      return el("button", { type: "button", class: "option", style: tint(s), "aria-pressed": String(s === current), disabled: !!other,
        onclick: () => {
          apply(s.id, `${s.name} is now your ${slot}`);
          App.celebrate();
          then?.(s);
        } }, el("b", {}, s.name), el("span", {}, other ? `Already your ${other}` : s.code || ""));
    }) : [el("p", {}, `No ${slot} options have been added for this semester yet.`)]));
    $("pickerClear").hidden = !current;
    $("pickerClear").onclick = () => apply("", `${slot} removed`);
    picker.showModal();
  };
  $("pickerClose").addEventListener("click", () => picker.close());
  picker.addEventListener("click", (e) => { if (e.target === picker) picker.close(); });
})();
