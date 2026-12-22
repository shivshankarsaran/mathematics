/* First-visit setup, the profile page and the elective chooser */
"use strict";
(() => {
  const { $, el, store, semesters, tint, toast } = App;
  const semesterName = (sem) => `Semester ${sem}`;
  // Which other box (if any) already holds this subject
  const takenBy = (s, slot, electives) => App.electiveSlots.find((x) => x !== slot && App.chosen(s.semester, x, electives) === s);

  // One drop-down for each elective box of a semester
  function electiveFields(sem, electives, onPick, prefix) {
    return el("div", { class: "electives" }, App.electiveSlots.map((slot) => {
      const options = App.optionsFor(sem, slot);
      const current = App.chosen(sem, slot, electives);
      const select = el("select", { "data-fk": `${prefix}:${sem}:${slot}`, "aria-label": `${slot}, ${semesterName(sem)}`,
          disabled: !options.length, onchange: (e) => onPick(sem, slot, e.target.value) },
        new Option(options.length ? "Choose later" : "Options not added yet", ""),
        options.map((s) => {
          const other = takenBy(s, slot, electives);
          const option = new Option(other ? `${s.name} (your ${other})` : s.name, s.id);
          option.disabled = !!other;
          return option;
        }));
      select.value = current?.id || "";
      return el("label", { class: "elective", style: current && tint(current) }, el("b", {}, slot), select);
    }));
  }

  App.profileChanged = () => { App.library.reset(); App.render(); };

  /* ---------- First visit: name, exam, papers ---------- */
  const setup = $("setup");
  const OWN = "own"; // the "make my own exam" choice
  let draft, step, openSemesters, editor;

  // Official exams that ask for more than "all papers included": semesters or electives
  const needsPapers = (pick) => {
    if (pick === OWN) return true;
    App.lookAt(pick);
    return semesters.length > 1 || App.hasElectives;
  };
  const stepsLeft = () => (draft.pick && !needsPapers(draft.pick) ? 2 : 3);

  function paintSetup() {
    setup.querySelectorAll("[data-step]").forEach((n) => (n.hidden = Number(n.dataset.step) !== step));
    const own = draft.pick === OWN;
    $("setupTitle").textContent = step === 1 ? "Welcome" : step === 2 ? "What are you studying for?"
      : own ? "Make your exam" : App.hasElectives ? "Pick your papers" : "Your papers";
    $("setupStep").textContent = `Step ${step} of ${step === 3 ? 3 : stepsLeft()}`;
    $("setupBack").hidden = step === 1;
    $("setupNext").textContent = step === 1 ? "Continue" : step === 2 && needsPapers(draft.pick) ? "Continue" : "Start studying";
    if (step === 2) paintSetupExams();
    if (step === 3) paintSetupPapers();
  }

  function paintSetupExams() {
    const options = [...App.officialCourses.map((c, i) => ({ id: c.id, name: c.name, text: c.about || "Official course", tone: i })),
      { id: OWN, name: "Make my own exam", text: "Add your own papers, topics, links and notes.", tone: App.officialCourses.length }];
    $("setupExams").replaceChildren(...options.map((o) => el("button", { type: "button", class: `option${o.id === OWN ? " make" : ""}`,
      style: o.id === OWN ? "" : tint(App.shade(o.tone + 2)), "aria-pressed": String(draft.pick === o.id), "data-fk": `setup-exam:${o.id}`,
      onclick: () => {
        draft.pick = o.id;
        draft.electives = {};
        paintSetup();
        setup.querySelector(`[data-fk="setup-exam:${o.id}"]`)?.focus();
      } }, el("b", {}, o.name), el("span", {}, o.text))));
  }

  function paintSetupPapers() {
    const own = draft.pick === OWN;
    $("setupOwn").hidden = !own;
    $("setupOfficial").hidden = own;
    if (own) {
      App.lookAt(null);
      if (!editor) editor = App.courseEditor($("setupEditor"), {});
      return;
    }
    App.lookAt(draft.pick);
    if (!semesters.includes(draft.semester)) draft.semester = semesters[0];
    $("setupSemBox").hidden = semesters.length < 2;
    paintSemesterRadios($("setupSemesters"), draft.semester, (sem) => { draft.semester = sem; paintSetupPapers(); });
    $("setupPapersNote").textContent = App.hasElectives ? "Your core papers are already added. Pick your electives now, or later."
      : `All ${App.subjects.filter((x) => x.course === draft.pick).length} papers are on your shelf.`;
    paintSetupElectives();
  }

  function paintSetupElectives() {
    if (!App.hasElectives) return $("setupElectives").replaceChildren();
    const pick = (sem, slot, id) => {
      draft.electives = App.withElective(draft.electives, sem, slot, id);
      paintSetupElectives();
      setup.querySelector(`[data-fk="setup:${sem}:${slot}"]`)?.focus();
    };
    const fields = (sem) => electiveFields(sem, draft.electives, pick, "setup");
    $("setupElectives").replaceChildren(
      semesters.length > 1 && el("h3", {}, semesterName(draft.semester)), fields(draft.semester),
      ...semesters.filter((s) => s !== draft.semester).map((sem) => el("details",
        { open: openSemesters.has(sem), ontoggle: (e) => (e.target.open ? openSemesters.add(sem) : openSemesters.delete(sem)) },
        el("summary", {}, `${semesterName(sem)} electives (optional)`), fields(sem))));
  }

  App.openSetup = () => {
    if (App.profile() || setup.open) return;
    // Someone who came through a shared link starts with that link's exam selected
    draft = { name: "", pick: App.officialCourses.some((c) => c.id === App.courseId) ? App.courseId : App.officialCourses[0].id, semester: null, electives: {} };
    $("setupLater").hidden = !App.guestHash;
    step = 1;
    editor = null;
    openSemesters = new Set();
    $("setupForm").reset();
    App.register.paint();
    $("setupForm").elements.name.value = store.get("name", ""); // name from the earlier version
    $("setupError").textContent = App.storageWorks() ? ""
      : "This browser is blocking saved data, so your profile will be lost when you close it. Try a normal (not private) window.";
    $("iosTip").hidden = !(App.device.ios && App.device.secure && !App.device.standalone());
    $("iosSteps").replaceChildren(...App.device.installSteps().map((text) => el("li", {}, text)));
    paintSetup();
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

  // The sign-up details the owner receives: what the student typed plus the exam and papers they chose
  function signUpDetails(examName) {
    const subject = (id) => App.subjects.find((s) => s.id === id)?.name;
    const electives = Object.entries(draft.electives || {}).flatMap(([sem, slots]) => Object.entries(slots || {})
      .filter(([, id]) => subject(id)).map(([slot, id]) => `${semesters.length > 1 ? `Sem ${sem} ` : ""}${slot}: ${subject(id)}`));
    return { ...draft.details, name: draft.name, exam: examName, semester: draft.pick === OWN || !draft.semester ? "" : `Semester ${draft.semester}`,
      electives: electives.join("; ") };
  }

  function createProfile() {
    const own = draft.pick === OWN;
    const made = own ? App.createCourse(draft.exam) : null;
    const id = own ? made.id : draft.pick;
    const details = signUpDetails(own ? `Own exam: ${draft.exam.name || "My exam"}` : App.officialCourses.find((c) => c.id === draft.pick)?.name || draft.pick);
    App.lookAt(null);
    App.saveProfile({ name: draft.name, course: id, courses: own ? [] : [id], electives: draft.electives,
      ...(!own && draft.semester ? { sems: { [id]: draft.semester } } : {}), createdAt: Date.now() });
    App.askToKeepData();
    App.register.submit(details);
    finishSetup(`Welcome, ${draft.name}. Your profile is saved.`);
  }

  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const error = $("setupError");
    if (step === 1) {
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
      step = 2;
      paintSetup();
      return $("setupExams").querySelector('[aria-pressed="true"]')?.focus();
    }
    if (step === 2) {
      if (needsPapers(draft.pick)) {
        step = 3;
        paintSetup();
        return (draft.pick === OWN ? $("setupEditor").querySelector("input") : $("setupElectives").querySelector("select"))?.focus();
      }
      return createProfile();
    }
    if (draft.pick === OWN) {
      const exam = editor.read();
      if (exam.error) {
        error.textContent = exam.error;
        return editor.focus(exam.field);
      }
      draft.exam = exam;
    }
    error.textContent = "";
    createProfile();
  });
  $("setupForm").addEventListener("input", () => { $("setupError").textContent = ""; });
  $("setupBack").addEventListener("click", () => {
    step -= 1;
    $("setupError").textContent = "";
    paintSetup();
  });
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
  // Semester buttons for the exam that is open
  function paintSemesterRadios(box, current, onPick) {
    box.replaceChildren(...semesters.map((sem) => el("label", {},
      el("input", { type: "radio", name: "semester", value: sem, checked: sem === current, "data-fk": `radio:${sem}`, onchange: () => onPick(sem) }),
      el("span", {}, semesterName(sem)))));
  }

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

  const weekSeconds = () => {
    const log = store.get("focus-log", {});
    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const e = log[App.dateKey(d)];
      if (e) total += Number.isFinite(e.sec) ? e.sec : e.min * 60;
    }
    return total;
  };
  const attendanceText = () => {
    try {
      const { all } = App.attendance.tally();
      return all.held ? `${Math.round((all.present * 100) / all.held)}%` : "none yet";
    } catch { return "none yet"; }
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

  function paintCard(me, { current, many, picked, total }) {
    const tone = cardTone();
    const seed = hash(`${me.name}|${me.createdAt || 0}`);
    const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
    const idNo = `ADH-${sessionLabel().slice(2, 4)}-${String(seed % 10000).padStart(4, "0")}`;
    const course = many ? `${App.course.name}, ${semesterName(current)}` : App.course.name;
    const done = Object.values(store.get("progress", {})).reduce((n, list) => n + list.length, 0);
    const studied = App.timer.lasting(weekSeconds());
    const stats = [[`${picked}/${total}`, "papers on your shelf"], [studied === "<1m" ? "0m" : studied, "studied this week"], [String(done), "files finished"], [attendanceText(), "attendance"]];
    const fact = (label, value) => el("span", {}, el("small", {}, label), el("b", {}, value));

    const front = el("span", { class: "idc-face idc-front" },
      svgSpan("idc-jaali", jaali("idJaali")),
      el("span", { class: "idc-slot" }),
      el("span", { class: "idc-brand" }, svgSpan("idc-mark", rosette("#f6b73c", "#15174a")), el("span", {}, el("b", {}, "Adhyayan"), el("small", {}, SITE.college))),
      el("span", { class: "idc-photo" }, el("span", { class: "idc-arch" }, el("b", {}, initials)), svgSpan("idc-holo", rosette("#fff", "#fff"))),
      el("span", { class: "idc-name" }, me.name),
      el("span", { class: "idc-role" }, course),
      el("span", { class: "idc-facts" }, fact("ID no.", idNo), fact("Session", sessionLabel())),
      svgSpan("idc-code", barcode(seed)),
      el("span", { class: "idc-fine" }, "Student card. Not an official ID."));
    const back = el("span", { class: "idc-face idc-back" },
      el("span", { class: "idc-slot" }),
      el("span", { class: "idc-strip" }),
      el("span", { class: "idc-title" }, "Your study card"),
      el("span", { class: "idc-stats" }, stats.map(([value, label]) => el("span", {}, el("b", {}, value), el("small", {}, label)))),
      el("span", { class: "idc-sign" }, el("small", {}, "Signature"), el("i", {}, me.name)),
      el("span", { class: "idc-saying" }, el("span", { lang: "sa" }, "विद्या ददाति विनयम्"), el("small", {}, "Knowledge gives humility")),
      el("span", { class: "idc-fine" }, "Made inside Adhyayan. Not an official ID."));
    flip.dataset.tone = tone;
    flip.replaceChildren(el("span", { class: "idc", "aria-hidden": "true" }, front, back));
    cardWords = {
      front: `Student card of ${me.name}. ${course}. ID number ${idNo}.`,
      back: `Back of the card. ${stats.map(([value, label]) => `${value} ${label}`).join(", ")}.`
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
    const current = App.semester();
    const many = semesters.length > 1;
    const form = $("profileForm");
    if (document.activeElement !== form.elements.name) form.elements.name.value = me.name;
    $("semesterBox").hidden = !many;
    if (many) paintSemesterRadios($("semesterRadios"), current, (sem) => {
      App.setSemester(sem);
      App.profileChanged();
      toast("Profile saved");
    });

    const shelf = App.papers(current);
    const picked = shelf.filter((p) => p.subject).length;
    paintCard(me, { current, many, picked, total: shelf.length });
    $("namasteName").textContent = me.name;

    App.paintMyExams();
    const mine = !!App.course.mine;
    $("hPapers").textContent = mine ? `Papers in ${App.course.name}` : "Your papers";
    $("papersNote").textContent = mine ? "Add or rename papers from My exams. Add topics inside each paper in the Library."
      : App.hasElectives ? "Core papers are fixed. Changes save automatically." : "These papers come with the exam.";

    const pick = (sem, slot, id) => {
      App.setElective(sem, slot, id);
      App.render();
      toast(id ? `${slot} saved` : `${slot} removed`);
    };
    $("profilePapers").replaceChildren(...semesters.map((sem) => el("div", { class: "paper-card" },
      el("h3", {}, App.termLabel(sem), many && sem === current && el("em", {}, "Current")),
      el("ul", { class: "core-list" }, App.papers(sem).filter((p) => !p.slot).map(({ label, subject: s }) =>
        el("li", { style: tint(s) }, el("b", {}, s.name), el("span", {}, label)))),
      App.hasElectives && electiveFields(sem, me.electives, pick, "profile"))));
    paintStorageNote();
  };

  $("profileForm").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement.blur(); });
  $("profileForm").addEventListener("change", (e) => {
    if (e.target.name !== "name") return; // the semester buttons save themselves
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
    if (!window.confirm("Erase your profile, progress, tasks and study time from this device? This can't be undone.")) return;
    App.erase();
    history.replaceState(null, "", location.pathname);
    location.reload();
  });

  /* ---------- Elective chooser ---------- */
  const picker = $("picker");
  App.openPicker = (sem, slot, then) => {
    const current = App.chosen(sem, slot);
    const options = App.optionsFor(sem, slot);
    const apply = (id, message) => {
      App.setElective(sem, slot, id);
      picker.close();
      App.render();
      toast(message);
    };
    $("pickerTitle").textContent = `Choose ${slot}`;
    $("pickerSem").textContent = App.termLabel(sem);
    $("pickerList").replaceChildren(...(options.length ? options.map((s) => {
      const other = takenBy(s, slot, App.profile()?.electives);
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
