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

  /* ---------- First visit ---------- */
  const setup = $("setup");
  let draft, step, openSemesters;

  function paintSetup() {
    setup.querySelectorAll("[data-step]").forEach((n) => (n.hidden = Number(n.dataset.step) !== step));
    $("setupTitle").textContent = step === 2 ? "Pick your electives" : `Welcome to ${SITE.name}`;
    $("setupStep").textContent = App.hasElectives ? `Step ${step} of 2` : "Set up your profile";
    $("setupBack").hidden = step === 1;
    $("setupNext").textContent = step === 2 || !App.hasElectives ? "Create profile" : "Continue";
    if (step === 2) paintSetupElectives();
  }

  function paintSetupElectives() {
    const pick = (sem, slot, id) => {
      draft.electives = App.withElective(draft.electives, sem, slot, id);
      paintSetupElectives();
      setup.querySelector(`[data-fk="setup:${sem}:${slot}"]`)?.focus();
    };
    const fields = (sem) => electiveFields(sem, draft.electives, pick, "setup");
    $("setupElectives").replaceChildren(
      el("h3", {}, semesterName(draft.semester)), fields(draft.semester),
      ...semesters.filter((s) => s !== draft.semester).map((sem) => el("details",
        { open: openSemesters.has(sem), ontoggle: (e) => (e.target.open ? openSemesters.add(sem) : openSemesters.delete(sem)) },
        el("summary", {}, `${semesterName(sem)} electives (optional)`), fields(sem))));
  }

  App.openSetup = () => {
    if (App.profile() || setup.open) return;
    draft = { name: "", semester: null, electives: {} };
    step = 1;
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
    setup.close();
    App.profileChanged();
    toast(message);
    App.celebrate();
    window.dispatchEvent(new Event("shelf:ready"));
  }

  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (step === 1) {
      const data = new FormData(e.target);
      draft.name = data.get("name").trim();
      draft.semester = Number(data.get("semester"));
      if (!draft.name) {
        $("setupError").textContent = "Enter your name to continue.";
        return e.target.elements.name.focus();
      }
      if (!draft.semester) return ($("setupError").textContent = "Choose your current semester.");
      $("setupError").textContent = "";
      if (App.hasElectives) {
        step = 2;
        paintSetup();
        return $("setupElectives").querySelector("select")?.focus();
      }
    }
    App.saveProfile({ ...draft, createdAt: Date.now() });
    App.askToKeepData();
    finishSetup(`Welcome, ${draft.name}. Your profile is saved.`);
  });
  $("setupBack").addEventListener("click", () => { step = 1; paintSetup(); });
  // The profile is needed once, so the setup stays until it is done
  setup.addEventListener("cancel", (e) => e.preventDefault());
  setup.addEventListener("close", () => setTimeout(() => { if (!App.profile() && !setup.open) setup.showModal(); }));

  /* ---------- Profile page ---------- */
  document.querySelectorAll("[data-semesters]").forEach((box) => box.replaceChildren(...semesters.map((sem) =>
    el("label", {}, el("input", { type: "radio", name: "semester", value: sem, "data-fk": `radio:${sem}` }), el("span", {}, semesterName(sem))))));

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
    const form = $("profileForm");
    if (document.activeElement !== form.elements.name) form.elements.name.value = me.name;
    form.querySelectorAll('[name="semester"]').forEach((r) => (r.checked = Number(r.value) === current));

    const picked = App.papers(current).filter((p) => p.subject).length;
    const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
    $("idCard").replaceChildren(el("span", { class: "avatar", "aria-hidden": "true" }, initials),
      el("div", {}, el("h2", {}, me.name), el("p", {}, `${semesterName(current)} student`), el("p", {}, SITE.college),
        el("p", {}, `${picked} of ${App.papers(current).length} papers on your shelf`)));

    const pick = (sem, slot, id) => {
      App.setElective(sem, slot, id);
      App.render();
      toast(id ? `${slot} saved` : `${slot} removed`);
    };
    $("profilePapers").replaceChildren(...semesters.map((sem) => el("div", { class: "paper-card" },
      el("h3", {}, semesterName(sem), sem === current && el("em", {}, "Current")),
      el("ul", { class: "core-list" }, App.papers(sem).filter((p) => !p.slot).map(({ subject: s }) =>
        el("li", { style: tint(s) }, el("b", {}, s.name), el("span", {}, "Core")))),
      App.hasElectives && electiveFields(sem, me.electives, pick, "profile"))));
    paintStorageNote();
  };

  $("profileForm").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement.blur(); });
  $("profileForm").addEventListener("change", (e) => {
    if (e.target.name === "name") {
      const name = e.target.value.trim();
      if (!name) {
        e.target.value = App.profile().name;
        return toast("Your name can't be empty.");
      }
      App.saveProfile({ name });
      App.render();
    } else {
      App.saveProfile({ semester: Number(e.target.value) });
      App.profileChanged();
    }
    toast("Profile saved");
  });

  /* ---------- Backup, restore, erase ---------- */
  $("backupBtn").addEventListener("click", async () => {
    const name = `msc-shelf-backup-${App.dateKey()}.json`;
    const file = new File([JSON.stringify(App.backup(), null, 2)], name, { type: "application/json" });
    // Phones that can share files offer "Save to Files", chat apps and so on
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    const link = el("a", { href: URL.createObjectURL(file), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast("Backup downloaded");
  });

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
    else { App.profileChanged(); toast("Backup restored"); }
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
    $("pickerSem").textContent = semesterName(sem);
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
