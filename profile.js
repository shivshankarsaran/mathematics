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
    $("setupTitle").textContent = step === 1 ? `Welcome to ${SITE.name}` : step === 2 ? "What are you studying for?"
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
    draft = { name: "", pick: App.officialCourses[0].id, semester: null, electives: {} };
    step = 1;
    editor = null;
    openSemesters = new Set();
    $("setupForm").reset();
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
    setup.close();
    App.courseChanged();
    toast(message);
    App.celebrate();
    window.dispatchEvent(new Event("shelf:ready"));
  }

  function createProfile() {
    const own = draft.pick === OWN;
    const id = own ? App.createCourse(draft.exam).id : draft.pick;
    App.lookAt(null);
    App.saveProfile({ name: draft.name, course: id, courses: own ? [] : [id], electives: draft.electives,
      ...(!own && draft.semester ? { sems: { [id]: draft.semester } } : {}), createdAt: Date.now() });
    App.askToKeepData();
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
  // The profile is needed once, so the setup stays until it is done
  setup.addEventListener("cancel", (e) => e.preventDefault());
  setup.addEventListener("close", () => setTimeout(() => { if (!App.profile() && !setup.open) setup.showModal(); }));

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

  App.views.profile = () => {
    const me = App.profile();
    if (!me) return;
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
    const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
    $("idCard").replaceChildren(el("span", { class: "avatar", "aria-hidden": "true" }, initials),
      el("div", {}, el("h2", {}, me.name), el("p", {}, many ? `${semesterName(current)} student` : `Studying ${App.course.name}`), el("p", {}, SITE.college),
        el("p", {}, `${picked} of ${shelf.length} papers on your shelf`)));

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
  $("backupBtn").addEventListener("click", () => App.saveFile(`msc-shelf-backup-${App.dateKey()}.json`, JSON.stringify(App.backup(), null, 2)));

  document.querySelectorAll("[data-restore]").forEach((input) => input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const text = await file.text();
    input.value = "";
    if (App.profile() && !window.confirm("Replace the data on this device with this backup?")) return;
    if (!App.restore(text)) {
      const message = "That file isn't an MSc Shelf backup.";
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
