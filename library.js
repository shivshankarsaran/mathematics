/* Library: racks, courses, sort and filters, file preview and Google Drive loading */
"use strict";
(() => {
  const { $, el, icon, subjects, byId, tint, store, toast } = App;
  const state = { type: "all", subject: null };
  let coursesOpen = false; // the My courses panel is tucked away until the gear is tapped
  const missing = () => toast("No link added yet. Paste it in data.js.");
  const subjectHref = (id) => `#subject=${encodeURIComponent(id)}`;

  /* ---------- The topic you are on right now, one per paper ---------- */
  const readTopics = () => { const v = store.get("current-topic", {}); return App.isObject(v) ? v : {}; };
  const currentTopic = (s) => { const t = readTopics()[s?.id]; return App.isObject(t) && App.isText(t.title) && t.title ? t : null; };
  function setCurrentTopic(s, title) {
    const clean = String(title).replace(/\s+/g, " ").trim().slice(0, 80);
    if (!clean) return false;
    store.set("current-topic", { ...readTopics(), [s.id]: { title: clean, at: Date.now() } });
    return true;
  }
  function clearCurrentTopic(s) { store.set("current-topic", Object.fromEntries(Object.entries(readTopics()).filter(([id]) => id !== s.id))); }
  App.registerStore("current-topic", (v) => App.isObject(v) && Object.values(v).every((t) => App.isObject(t) && App.isText(t.title)));
  const since = (at) => {
    const days = Math.floor((Date.now() - at) / 86400000);
    return !Number.isFinite(days) || days <= 0 ? "since today" : days === 1 ? "since yesterday" : `for ${days} days`;
  };
  let choosing = false; // the topic chooser is open while you change the current topic

  /* ---------- Preview window ---------- */
  // The link someone else can open: a page of this app that shows one file, with no profile needed
  const pageUrl = () => `${location.origin}${location.pathname}${location.search}`;
  const fileLink = (item) => `${pageUrl()}#file=${encodeURIComponent(item.key)}`;
  // Your own links and notes live only on your device, so those share the original link instead
  const shareLink = (item) => (item.mine ? item.drive?.open : fileLink(item));
  let viewerLink = "";
  let viewerSaves = null; // the Drive file the preview's Download button saves under the suffixed name

  // Saves a Drive file as "Name-SHIv.ext" when the API key lets this page fetch it; otherwise Google's own download opens
  async function saveDriveFile(item) {
    App.addRecent(item);
    if (!(await App.files.saveDrive(item))) window.open(item.drive.download, "_blank", "noopener");
  }

  function openViewer(title, drive, link = "") {
    if (!drive) return missing();
    if (!drive.preview) return void window.open(drive.open, "_blank", "noopener");
    viewerLink = link;
    viewerSaves = drive.download && App.files.canRename(drive) ? { drive, title } : null;
    $("viewerShare").hidden = !link;
    $("viewerTitle").textContent = title;
    $("viewer").classList.remove("is-note");
    $("viewerOpen").hidden = false;
    $("viewerOpen").textContent = drive.kind === "video" ? "Open in YouTube" : /^(file|folder|document|spreadsheets|presentation)$/.test(drive.kind) ? "Open in Drive" : "Open link";
    $("viewerOpen").href = drive.open;
    $("viewerDownload").hidden = !drive.download;
    if (drive.download) $("viewerDownload").href = drive.download;
    // A fresh frame each time keeps the browser's back button clean
    $("viewerBody").replaceChildren(el("iframe", { src: drive.preview, title: `Preview of ${title}`, allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true }));
    history.pushState({ viewer: true }, "");
    $("viewer").showModal();
  }
  $("viewerClose").addEventListener("click", () => $("viewer").close());
  $("viewerDownload").addEventListener("click", (e) => {
    if (!viewerSaves) return;
    e.preventDefault();
    const saved = viewerSaves;
    App.files.saveDrive(saved).then((ok) => { if (!ok) window.open(saved.drive.download, "_blank", "noopener"); });
  });
  $("viewerShare").addEventListener("click", () => App.share(`${$("viewerTitle").textContent} on ${SITE.name}`, viewerLink));
  $("viewer").addEventListener("click", (e) => { if (e.target === $("viewer")) $("viewer").close(); });
  $("viewer").addEventListener("close", () => {
    $("viewerBody").replaceChildren();
    App.files?.release();
    $("viewerDownload").removeAttribute("download");
    if (history.state?.viewer) history.back();
  });
  // The phone's back button closes the preview
  window.addEventListener("popstate", () => { if ($("viewer").open && !history.state?.viewer) $("viewer").close(); });

  // A note you typed yourself opens in the same window
  function openNote(item) {
    viewerSaves = null;
    $("viewerShare").hidden = true;
    $("viewerTitle").textContent = item.title;
    $("viewer").classList.add("is-note");
    $("viewerOpen").hidden = true;
    $("viewerDownload").hidden = true;
    $("viewerBody").replaceChildren(el("article", { class: "note-view" },
      el("p", { class: "note-meta" }, `${item.type} in ${item.subject.name}`), el("div", { class: "note-text" }, item.note)));
    history.pushState({ viewer: true }, "");
    $("viewer").showModal();
  }

  // A PDF kept on this device. url is a temporary link to the stored file.
  function showPdf(item, url) {
    viewerLink = "";
    viewerSaves = null;
    $("viewerShare").hidden = true;
    $("viewerTitle").textContent = item.title;
    $("viewer").classList.remove("is-note");
    $("viewerOpen").hidden = false;
    $("viewerOpen").textContent = "Open full screen";
    $("viewerOpen").href = url;
    $("viewerDownload").hidden = false;
    $("viewerDownload").href = url;
    $("viewerDownload").setAttribute("download", App.files.named(/\.pdf$/i.test(item.pdf?.name || "") ? item.pdf.name : `${item.title}.pdf`));
    $("viewerBody").replaceChildren(el("iframe", { src: url, title: `Preview of ${item.title}` }));
    history.pushState({ viewer: true }, "");
    $("viewer").showModal();
  }

  function openFile(item) {
    if (item.pdf) { App.addRecent(item); App.files.open(item); return App.render(); }
    if (item.drive || item.note) App.addRecent(item);
    if (item.note) openNote(item);
    else openViewer(item.title, item.drive, item.drive && !item.mine ? shareLink(item) : "");
    App.render();
  }
  // Someone arrived through a shared link to this file. Pages that can't be shown inside the app
  // would open in a new tab, which browsers block unless a button was tapped.
  function openShared(item) {
    if (item.drive && !item.drive.preview) return toast(`Tap Open to see ${item.title}`);
    openFile(item);
  }

  /* ---------- Rendering ---------- */
  function pressButtons(container, options, current, onPick, prefix) {
    container.replaceChildren(...options.map(([value, label]) =>
      el("button", { type: "button", "aria-pressed": String(value === current), "data-fk": `${prefix}:${value}`,
        onclick: () => onPick(value) }, label)));
  }

  // Subject first: nothing else shows until a subject (or Saved) is chosen
  const picking = () => !state.subject && state.type !== "saved";
  const fileCount = (s) => App.items.filter((f) => f.subject === s).length;

  function renderFilters() {
    const pick = picking();
    $("subjectPick").hidden = !pick;
    $("subjectOpen").hidden = pick;
    const scope = state.subject ? App.items.filter((f) => f.subject.id === state.subject) : App.items.filter((f) => App.isMine(f.subject));
    const types = [...new Set(scope.map((f) => f.type))].sort();
    pressButtons($("typeFilter"), [["all", "All types"], ["saved", "Saved"], ...types.map((t) => [`type:${t}`, t])], state.type,
      (value) => { state.type = value; App.render(); }, "type");
    $("typeFilter").hidden = !state.subject;
    const saved = App.items.filter((f) => App.isSaved(f)).length;
    $("savedBtn").hidden = !saved;
    $("savedLabel").textContent = `Starred (${saved})`;
    $("coursesBtn").hidden = !pick;
  }

  /* ---------- My courses: tick any, each one gets its own rack ---------- */
  function toggleCourse(c, on) {
    if (on) {
      App.unfollow(c.id);
      toast(c.mine ? `${c.name} hidden. Your exam and papers are kept.` : `${c.name} removed. Your progress is kept.`);
    } else {
      App.follow(c.id);
      toast(`${c.name} added`);
    }
    App.render();
  }

  function renderCourseBar() {
    const ids = new Set(App.myExams().map((c) => c.id));
    $("coursePanel").hidden = !coursesOpen;
    $("coursesBtn").setAttribute("aria-pressed", String(coursesOpen));
    $("coursesBtn").setAttribute("aria-expanded", String(coursesOpen));
    $("coursesBtn").title = coursesOpen ? "Close My courses" : "My courses";
    $("courseChips").replaceChildren(...App.allCourses().map((c) => {
      const on = ids.has(c.id);
      return el("button", { type: "button", class: "course-chip", style: App.examInfo.colour(c), "aria-pressed": String(on), "data-fk": `course:${c.id}`,
        onclick: () => toggleCourse(c, on) },
        el("span", { class: "cc-box", "aria-hidden": "true" }, on && icon("check")),
        el("span", { class: "cc-text" }, el("b", {}, c.name), el("small", {}, App.examInfo.meta(c))));
    }));
  }
  $("coursesBtn").addEventListener("click", () => { coursesOpen = !coursesOpen; App.render(); });

  // A small book for each paper. An elective you have not picked yet is an empty slot.
  const spineHeight = (id) => (0.86 + ([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 13) / 100).toFixed(2);
  // The spine is as wide as the lines the title needs when it runs down it (about 13 letters to a line)
  const spineWidth = (name) => {
    let lines = 1, run = 0;
    for (const word of name.split(/\s+/)) {
      const long = Math.floor((word.length - 1) / 13);
      if (run && run + 1 + word.length > 13) { lines++; run = word.length % 13 || 13; } else run = run ? run + 1 + word.length : word.length;
      lines += long;
    }
    return Math.max(62, Math.min(112, 26 + lines * 20));
  };
  const slotBook = (cls, key, label, name, meta, attrs, onclick) => el("button", { type: "button", class: `subject-card ${cls}`, "data-fk": key, style: `--w:72px;--k:.9`, ...attrs, onclick },
    el("span", { class: "book-body" }, el("span", { class: "sc-label" }, ...label), el("b", { class: "sc-name" }, name), el("span", { class: "sc-meta" }, meta)));

  function renderBook(c, sem, { slot, label, subject: s }) {
    if (!s) {
      return slotBook("is-empty", `subj:${c.id}:${sem}:${slot}`, [icon("plus"), slot], `Choose your ${slot}`, "Pick the elective you are studying",
        { "aria-label": `Choose ${slot} for ${App.termLabelIn(c.id, sem)}` }, () => App.openPicker(sem, slot, undefined, c.id));
    }
    const p = App.progressOf(s), n = fileCount(s), topic = currentTopic(s);
    const meta = [`${n} ${n === 1 ? "file" : "files"}`, p.total ? `${p.count} of ${p.total} ${s.mine ? "topics" : "units"} done` : ""].filter(Boolean).join(", ");
    return el("a", { class: "subject-card", href: subjectHref(s.id), style: `${tint(s)};--w:${spineWidth(s.name)}px;--k:${spineHeight(s.id)}`, "data-fk": `subj:${s.id}`, title: `${s.name}. ${meta}${topic ? `. Now studying ${topic.title}` : ""}` },
      el("span", { class: "book-body" },
        topic && el("span", { class: "book-mark", "aria-hidden": "true" }),
        el("span", { class: "sc-label" }, label, s.code && el("em", {}, s.code)),
        el("b", { class: "sc-name" }, s.name),
        p.total > 0 && el("i", { class: "sc-bar", style: `--p:${Math.round(p.ratio * 100)}`, "aria-hidden": "true" }),
        el("span", { class: "sc-meta" }, meta, topic && `. Now studying ${topic.title}`)));
  }

  function renderRack(c) {
    const sem = App.semesterOf(c.id);
    const terms = App.termsOfCourse(c.id);
    const shelf = App.papersIn(c.id, sem);
    const books = shelf.map((entry) => renderBook(c, sem, entry));
    if (c.mine) books.push(slotBook("is-empty", `add-paper:${c.id}`, [icon("plus"), "Paper"], "Add a paper", "Add another subject to this exam", {}, () => App.openCourseEditor(c.id)));
    const open = shelf.filter((x) => x.slot && !x.subject).length;
    const line = [App.examInfo.plural(shelf.filter((x) => x.subject).length, "paper"), open ? `${open} elective${open === 1 ? "" : "s"} to choose` : "",
      c.date && App.daysUntil(c.date) >= 0 ? `exam on ${App.niceDate(c.date)}` : ""].filter(Boolean).join(", ");
    const seg = terms.length > 1 ? el("div", { class: "segmented", role: "group", "aria-label": `Semester of ${c.name}` }) : null;
    if (seg) pressButtons(seg, terms.map((t) => [t, `Sem ${t}`]), sem, (value) => { App.setSemesterOf(c.id, value); App.render(); }, `sem:${c.id}`);
    return el("section", { class: "rack", style: App.examInfo.colour(c), "aria-labelledby": `rk-${c.id}`, "data-course": c.id },
      el("header", { class: "rack-head" },
        el("div", { class: "rack-title" }, el("h2", { id: `rk-${c.id}` }, c.name), el("p", {}, line)),
        el("div", { class: "rack-tools" }, seg,
          c.mine && el("button", { type: "button", class: "btn btn-quiet", "data-fk": `exam-edit:${c.id}`, onclick: () => App.openCourseEditor(c.id) }, "Edit papers"))),
      el("div", { class: "shelf" }, ...books));
  }

  function renderSubjects() {
    if (!picking()) return;
    const exams = App.myExams();
    $("subjectGrid").replaceChildren(...(exams.length ? exams.map(renderRack)
      : [empty("No courses ticked", "Open My courses with the gear at the top and tick the courses you study. Each one gets its own rack.", "Choose courses", () => { coursesOpen = true; App.render(); })]));
  }

  function ring(ratio, label) {
    return el("div", { class: "ring", style: `--p:${Math.round(ratio * 100)}`, role: "img", "aria-label": label },
      el("span", {}, `${Math.round(ratio * 100)}%`));
  }

  // "Add topic": the topic you are on right now. Pick it from the syllabus or type your own.
  function chooseTopic(s, title) {
    if (!setCurrentTopic(s, title)) return false;
    const clean = currentTopic(s).title;
    // On a paper you made yourself, a new topic joins its topic list too
    if (s.mine && !s.units.includes(clean)) App.addUnit(s.id, clean);
    choosing = false;
    App.render();
    toast(`Now studying ${clean}`);
    return true;
  }

  function nowCard(s) {
    const topic = currentTopic(s);
    if (!topic && !choosing) return null;
    const p = App.progressOf(s);
    const ideas = [...s.units.filter((u) => !p.done.includes(u)), ...s.units.filter((u) => p.done.includes(u))].filter((u) => u !== topic?.title).slice(0, 12);
    const finish = () => {
      const unit = s.units.find((u) => u === topic.title);
      const added = unit && !p.done.includes(unit) ? App.toggleUnit(s, unit) : false;
      clearCurrentTopic(s);
      choosing = false;
      App.render();
      toast(`Finished ${topic.title}`);
      if (added && App.progressOf(s).ratio === 1) toast(`${s.name} ${s.mine ? "topics" : "syllabus"} complete`);
    };
    return el("section", { class: `now${topic ? " has-topic" : ""}`, "aria-labelledby": "nowTitle" },
      el("div", { class: "now-head" }, el("span", { class: "now-mark", "aria-hidden": "true" }), el("h3", { id: "nowTitle" }, topic ? "Now studying" : "Add a topic")),
      topic && el("div", { class: "now-topic" },
        el("p", { class: "now-title" }, topic.title),
        el("p", { class: "now-since" }, `You have been on this ${since(topic.at)}.`),
        el("div", { class: "now-actions" },
          el("button", { type: "button", class: "btn", "data-fk": "now-done", onclick: finish }, icon("check"), "Finished it"),
          el("button", { type: "button", class: "btn", "data-fk": "now-clear", onclick: () => { clearCurrentTopic(s); choosing = false; App.render(); toast("Topic removed"); } }, "Remove"))),
      choosing && el("div", { class: "now-pick" },
        !topic && el("p", { class: "now-empty" }, s.units.length ? "Tap a topic from the syllabus, or type your own. It stays on the book, so you can pick up where you left off." : "Type the topic you are on right now. It stays on the book, so you can pick up where you left off."),
        ideas.length > 0 && el("div", { class: "now-chips", role: "group", "aria-label": "Topics" }, ideas.map((u) =>
          el("button", { type: "button", class: "now-chip", "data-fk": `now:${u}`, onclick: () => chooseTopic(s, u) }, u))),
        el("form", { class: "now-form", onsubmit: (e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.topic;
          if (!chooseTopic(s, input.value)) input.focus();
        } },
          el("input", { name: "topic", maxlength: "80", placeholder: "Type a topic", "aria-label": "Topic you are studying", autocomplete: "off", "data-fk": "now-new", enterkeyhint: "done" }),
          el("button", { class: "btn" }, icon("plus"), "Set as current"),
          el("button", { type: "button", class: "btn", "data-fk": "now-cancel", onclick: () => { choosing = false; App.render(); document.querySelector('[data-fk="add-topic"]')?.focus(); } }, "Cancel"))));
  }

  function renderSubjectPanel() {
    const s = byId.get(state.subject);
    if (!s) return $("subjectPanel").replaceChildren();
    const p = App.progressOf(s);
    const slot = s.slots.find((x) => App.chosenIn(s.course, s.semester, x) === s);
    const free = s.slots.find((x) => !App.chosenIn(s.course, s.semester, x)) || s.slots[0];
    const member = !!App.profile();
    const openPaper = (next) => { location.hash = subjectHref(next.id).slice(1); };
    const many = App.termsOfCourse(s.course).length > 1;
    const about = [s.code, many && `Semester ${s.semester}`].filter(Boolean).join(", ");
    const canChange = member && !!slot, canTake = member && !s.core && !slot && !!free;
    $("subjectPanel").replaceChildren(el("div", { class: "subject-panel", style: tint(s) },
      el("div", { class: "subject-top" },
        ring(p.ratio, `${p.count} of ${p.total} units done`),
        el("div", {},
          el("h2", {}, s.name),
          (about || canChange || canTake) && el("p", {}, about, about && (canChange || canTake) && " ",
            canChange && el("button", { type: "button", class: "link-btn", "data-fk": "change", onclick: () => App.openPicker(s.semester, slot, openPaper, s.course) }, `Change ${slot}`),
            canTake && el("button", { type: "button", class: "link-btn", "data-fk": "take", onclick: () => {
              App.setElectiveIn(s.course, s.semester, free, s.id);
              App.render();
              toast(`${s.name} is now your ${free}`);
            } }, `Make it my ${free}`))),
        el("div", { class: "actions" },
          el("button", { type: "button", class: "btn", "data-fk": "add-res", onclick: () => openResourceForm({ subject: s }) }, icon("plus"), "Add resource"),
          // A paper you made has its own "Add a topic" box below, so the button would only repeat it
          !s.mine && el("button", { type: "button", class: "btn", "data-fk": "add-topic", onclick: () => {
            choosing = true;
            App.render();
            document.querySelector('[data-fk="now-new"]')?.focus();
          } }, icon("plus"), "Add topic"))),
      nowCard(s),
      el("p", { class: "units-title" }, s.mine
        ? (p.total ? `Topics: ${p.count} of ${p.total} done. Tap a topic when you finish it.` : "Add the topics you want to cover. Tap one when you finish it.")
        : `Syllabus: ${p.count} of ${p.total} units done. Tap a unit when you finish it.`),
      el("div", { class: "units" }, s.units.map((unit) => {
        const done = p.done.includes(unit);
        const chip = el("button", { type: "button", class: "unit", "aria-pressed": String(done), "data-fk": `unit:${unit}`,
          onclick: (e) => {
            const spot = e.currentTarget.getBoundingClientRect();
            const added = App.toggleUnit(s, unit);
            App.render();
            if (added) App.celebrate({ getBoundingClientRect: () => spot });
            if (added && App.progressOf(s).ratio === 1) toast(`${s.name} ${s.mine ? "topics" : "syllabus"} complete`);
          } }, el("span", { class: "tick" }, icon("check")), unit);
        return s.mine ? el("span", { class: "unit-wrap" }, chip,
          el("button", { type: "button", class: "unit-x", "aria-label": `Remove topic ${unit}`, "data-fk": `unit-x:${unit}`,
            onclick: () => { App.removeUnit(s.id, unit); App.render(); } }, icon("close"))) : chip;
      }), s.mine && el("form", { class: "unit-add", onsubmit: (e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.topic;
        if (!input.value.trim()) return input.focus();
        if (!App.addUnit(s.id, input.value)) return toast(App.progressOf(s).total >= App.LIMITS.units ? "That is the most topics a paper can have." : "That topic is already there.");
        App.render();
        document.querySelector('[data-fk="unit-new"]')?.focus();
      } }, el("input", { name: "topic", maxlength: "60", placeholder: "Add a topic", "aria-label": "New topic", autocomplete: "off", "data-fk": "unit-new", enterkeyhint: "done" }),
        el("button", { class: "btn", "aria-label": "Add topic" }, icon("plus"))))));
  }

  function fileRow(item, showSubject) {
    const { drive, title } = item;
    const saved = App.isSaved(item);
    const pdf = !!item.pdf;
    const note = !pdf && (!!item.note || (item.mine && !item.link));
    const opens = !note && drive && !drive.preview;
    const verb = opens ? "Open" : "Preview";
    return el("li", { class: "row", style: tint(item.subject) },
      el("span", { class: "badge", "aria-hidden": "true" }, item.badge),
      el("div", { class: "row-text" }, el("p", { class: "row-title" }, title),
        el("p", { class: "row-meta" }, showSubject ? `${item.type} in ${item.subject.name}` : item.type, pdf && `, PDF, ${App.files.readable(item.pdf.size)}`, item.mine && el("span", { class: "tag" }, pdf ? "On this device" : "Mine")),
        item.mine && el("p", { class: "row-tools" },
          el("button", { type: "button", class: "link-btn", "data-fk": `edit:${item.key}`, "aria-label": `Edit ${title}`, onclick: () => openResourceForm({ item }) }, "Edit"),
          el("button", { type: "button", class: "link-btn danger", "data-fk": `del:${item.key}`, "aria-label": `Delete ${title}`, onclick: () => {
            if (!window.confirm(item.pdf ? `Delete "${title}"? The file is removed from this device.` : `Delete "${title}"?`)) return;
            App.deleteResource(item.id);
            App.render();
            toast("Deleted");
          } }, "Delete"))),
      el("div", { class: "row-actions" },
        el("button", { type: "button", class: "btn btn-solid", "aria-label": `${verb} ${title}`, "data-fk": `view:${item.key}`,
          onclick: () => openFile(item) }, icon(opens ? "share" : "eye"), verb),
        el("button", { type: "button", class: "icon-btn star", "aria-pressed": String(saved), title: saved ? "Remove from saved" : "Save",
          "aria-label": `Save ${title}`, "data-fk": `star:${item.key}`,
          onclick: () => { toast(App.toggleSaved(item) ? "Saved" : "Removed from saved"); App.render(); } }, icon("star")),
        pdf ? el("button", { type: "button", class: "icon-btn", title: "Save a copy", "aria-label": `Save a copy of ${title}`, "data-fk": `save:${item.key}`, onclick: () => App.files.save(item) }, icon("download"))
        : drive?.download && App.files.canRename(drive)
          ? el("button", { type: "button", class: "icon-btn", title: "Download", "aria-label": `Download ${title}`, "data-fk": `dl:${item.key}`, onclick: () => saveDriveFile(item) }, icon("download"))
        : drive?.download
          ? el("a", { class: "icon-btn", href: drive.download, target: "_blank", rel: "noopener", title: "Download",
              "aria-label": `Download ${title}`, onclick: () => App.addRecent(item) }, icon("download"))
          : !drive && !note && el("button", { type: "button", class: "icon-btn", title: "Download", "aria-label": `Download ${title}`, onclick: missing }, icon("download")),
        !note && !pdf && el("button", { type: "button", class: "icon-btn", title: "Share", "aria-label": `Share ${title}`,
          onclick: () => (drive ? App.share(`${title} on ${SITE.name}`, shareLink(item)) : missing()) }, icon("share"))));
  }

  const empty = (heading, text, label, action) => el("div", { class: "empty" }, el("h3", {}, heading), el("p", {}, text),
    label && el("button", { type: "button", class: "btn btn-solid", onclick: action }, label));

  function clearFilters() {
    state.type = "all";
    App.render();
  }

  /* ---------- Sort ---------- */
  const SORTS = [["type", "Type"], ["az", "Name, A to Z"], ["za", "Name, Z to A"], ["new", "Recently added"]];
  const byName = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" });
  const byType = (a, b) => a.subject.order - b.subject.order || a.type.localeCompare(b.type) || byName(a, b);
  const COMPARE = {
    type: byType,
    az: (a, b) => a.subject.order - b.subject.order || byName(a, b),
    za: (a, b) => a.subject.order - b.subject.order || byName(b, a),
    // Files you added come first, newest on top. Official files have no date, so they follow in the usual order.
    new: (a, b) => a.subject.order - b.subject.order || (b.added || 0) - (a.added || 0) || byType(a, b)
  };
  const readSort = () => { const v = store.get("sort", "type"); return COMPARE[v] ? v : "type"; };
  let sorting = readSort();
  function paintSort() {
    const name = SORTS.find(([id]) => id === sorting)[1];
    $("sortLabel").textContent = sorting === "type" ? "Sort" : `Sort: ${name}`;
    $("sortBtn").classList.toggle("is-set", sorting !== "type");
    $("sortMenu").replaceChildren(...SORTS.map(([id, label]) => el("button", { type: "button", role: "menuitemradio", "aria-checked": String(id === sorting),
      "data-fk": `sort:${id}`, onclick: () => { sorting = id; store.set("sort", id); closeSort(); App.render(); $("sortBtn").focus(); } }, el("span", { class: "sort-tick", "aria-hidden": "true" }, id === sorting && icon("check")), label)));
  }
  function closeSort() { $("sortMenu").hidden = true; $("sortBtn").setAttribute("aria-expanded", "false"); }
  $("sortBtn").addEventListener("click", () => {
    const open = $("sortMenu").hidden;
    $("sortMenu").hidden = !open;
    $("sortBtn").setAttribute("aria-expanded", String(open));
    if (open) $("sortMenu").querySelector('[aria-checked="true"]')?.focus();
  });
  document.addEventListener("click", (e) => { if (!$("sortMenu").hidden && !e.target.closest(".sort")) closeSort(); });
  $("sortMenu").addEventListener("keydown", (e) => {
    const items = [...$("sortMenu").querySelectorAll("button")];
    const at = items.indexOf(document.activeElement);
    if (e.key === "Escape") { e.stopPropagation(); closeSort(); $("sortBtn").focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(at + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(at - 1 + items.length) % items.length].focus(); }
    else if (e.key === "Tab") closeSort();
  });

  function renderList() {
    if (picking()) return;
    paintSort();
    const shown = App.items.filter((f) => {
      if (state.subject) {
        if (f.subject.id !== state.subject) return false;
      } else if (state.type !== "saved") { // saved files always show, whatever the filters
        if (!App.isMine(f.subject)) return false;
      }
      if (state.type === "saved" && !App.isSaved(f)) return false;
      if (state.type.startsWith("type:") && f.type !== state.type.slice(5)) return false;
      return true;
    }).sort(COMPARE[sorting]);

    $("count").textContent = shown.length ? `${shown.length} ${shown.length === 1 ? "file" : "files"}` : "";
    const list = $("list");

    if (!shown.length) {
      const s = byId.get(state.subject);
      const unfiltered = state.type === "all";
      // A subject with only a folder link: show the folder right on the page
      if (s?.drive?.preview && unfiltered && !App.items.some((f) => f.subject === s)) {
        if (list.firstElementChild?.getAttribute("src") !== s.drive.preview) {
          list.replaceChildren(el("iframe", { class: "folder-frame", src: s.drive.preview, title: `${s.name} folder` }));
        }
        return;
      }
      if (state.type === "saved") {
        return list.replaceChildren(empty("Nothing saved yet", "Tap the star on a file to keep it here.", "Show all files", clearFilters));
      }
      if (unfiltered) {
        return list.replaceChildren(s
          ? empty("Nothing here yet", s.mine ? "Add links, videos, notes and PDFs you want to study from for this paper."
            : "Official files will appear here once they are added. You can add your own links, notes and PDFs too.", "Add a resource", () => openResourceForm({ subject: s }))
          : empty("No files yet", "Open one of your papers, or add the first link or note you want to study from.", "Add a resource", () => openResourceForm()));
      }
      return list.replaceChildren(empty("No matching files", "Remove the filter to see every file.", "Clear filter", clearFilters));
    }

    const groups = new Map();
    shown.forEach((f) => groups.set(f.subject, [...(groups.get(f.subject) || []), f]));
    list.replaceChildren(...[...groups].map(([s, files]) => el("div", { class: "group", style: tint(s) },
      !state.subject && el("h3", {}, s.name),
      el("ul", { class: "rows" }, files.map((f) => fileRow(f, false))))));
  }

  /* ---------- Add your own resources: links, videos and notes ---------- */
  const resDlg = $("resDlg");
  const resForm = $("resForm");
  let resKind = "link";

  // link, note, pdf (add a PDF) or pdfedit (rename one you saved)
  function setKind(kind) {
    resKind = kind;
    $("resKind").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    $("resLinkBox").hidden = kind !== "link";
    $("resNoteBox").hidden = kind !== "note";
    $("resPdfBox").hidden = kind !== "pdf";
    resForm.elements.title.placeholder = kind === "pdf" ? "Leave empty to use each file's name" : kind === "link" ? "Leave empty to use the website's name" : "e.g. Lecture 3, Chapter 2 summary";
  }
  $("resPdf").addEventListener("change", () => {
    $("resPdfList").replaceChildren(...[...$("resPdf").files].map((file) => el("li", {}, el("b", {}, file.name), ` ${App.files.readable(file.size)}`)));
    $("resError").textContent = "";
  });
  $("resKind").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setKind(b.dataset.kind); });

  // item: edit this one. subject: add to this paper.
  function openResourceForm({ item, subject, kind } = {}) {
    const papers = App.mySubjects();
    if (item && !papers.includes(item.subject)) papers.push(item.subject);
    if (!papers.length) return toast("Choose your electives first, then add your resources.");
    const f = resForm.elements;
    resForm.reset();
    $("resError").textContent = "";
    $("resTitle").textContent = item ? "Edit resource" : "Add a resource";
    $("resKind").hidden = !!item;
    $("resKindPdf").hidden = !App.files.supported;
    $("resPdfList").replaceChildren();
    setKind(item ? (item.pdf ? "pdfedit" : item.note || !item.link ? "note" : "link") : kind === "link" || !App.files.supported ? "link" : "pdf");
    const several = App.myExams().length > 1;
    $("resSubject").replaceChildren(...papers.map((s) => new Option(several ? `${s.name} (${App.courseById(s.course)?.name})` : s.name, s.id)));
    f.id.value = item?.id || "";
    f.subject.value = (item?.subject || subject || byId.get(state.subject) || papers[0]).id;
    f.title.value = item?.title || "";
    f.link.value = item?.link || "";
    f.note.value = item?.note || "";
    f.type.value = item?.type || "";
    const types = new Set(["Notes", "Videos", "Practice questions", "Question papers", "Summary", "Formulas", ...App.items.filter((x) => App.isMine(x.subject)).map((x) => x.type)]);
    $("resTypes").replaceChildren(...[...types].sort().map((t) => el("option", { value: t })));
    resDlg.showModal();
    (item ? f.title : resKind === "link" ? f.link : resKind === "pdf" ? $("resPdf") : f.title).focus();
  }

  const WHY = {
    type: (n) => `"${n}" is not a PDF. Choose a file that ends in .pdf.`,
    big: (n) => `"${n}" is bigger than ${App.files.MAX / 1048576} MB.`,
    empty: (n) => `"${n}" is empty.`,
    space: () => "This device has no room left for the file. Free up some space and try again.",
    full: () => `You can keep up to ${App.LIMITS.pdfs} PDFs. Delete a few first.`,
    storage: () => "Your browser could not save the file. Check that saving is allowed. Private windows often block it."
  };

  // Saves each chosen PDF in this device's file storage
  async function savePdfs(entry, f, error) {
    const files = [...$("resPdf").files];
    if (!files.length) return error("Choose a PDF first.", $("resPdf"));
    const button = $("resSave");
    const label = button.lastChild.textContent;
    button.disabled = true;
    button.lastChild.textContent = "Saving";
    const done = [], failed = [];
    for (const file of files) {
      const result = await App.files.add(entry.subject, file, { title: files.length === 1 ? f.title.value.trim() : "", type: entry.type });
      (result.ok ? done : failed).push([file, result]);
      if (!result.ok && ["space", "full", "storage"].includes(result.why)) break;
    }
    button.disabled = false;
    button.lastChild.textContent = label;
    const problem = failed.length ? WHY[failed[0][1].why](failed[0][0].name) : "";
    if (!done.length) return error(problem, $("resPdf"));
    resDlg.close();
    state.type = "all";
    toast(`Added ${done.length === 1 ? "1 PDF" : `${done.length} PDFs`} to ${byId.get(entry.subject).name}${failed.length ? `. ${failed.length} not saved.` : ""}`);
    if (failed.length) setTimeout(() => toast(problem), 2600);
    const where = subjectHref(entry.subject).slice(1);
    if (location.hash.slice(1) === where) App.render();
    else location.hash = where;
  }

  resForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = resForm.elements;
    const error = (text, field) => { $("resError").textContent = text; field.focus(); };
    if (resKind === "pdfedit") {
      App.updatePdf(f.id.value, { title: f.title.value, type: f.type.value });
      resDlg.close();
      App.render();
      return void toast("Saved");
    }
    if (resKind === "pdf") return void savePdfs({ subject: f.subject.value, type: f.type.value.trim() }, f, error);
    let link = f.link.value.trim();
    let title = f.title.value.trim();
    const note = f.note.value.trim();
    const entry = { id: f.id.value || undefined, subject: f.subject.value, type: f.type.value.trim() };
    if (resKind === "link") {
      if (!link) return error("Paste a link first.", f.link);
      if (!/^[a-z][a-z0-9+.-]*:/i.test(link)) link = `https://${link}`;
      const drive = App.parseDrive(link);
      if (!drive) return error("That doesn't look like a web link. It should start with https://", f.link);
      title ||= drive.kind === "video" ? "Video" : new URL(link).hostname.replace(/^www\./, "");
      entry.type ||= drive.kind === "video" ? "Videos" : "";
      Object.assign(entry, { link, title });
    } else {
      if (!note) return error("Write something in your note first.", f.note);
      Object.assign(entry, { note, title: title || note.split("\n")[0].slice(0, 60) });
    }
    const saved = App.saveResource(entry);
    if (!saved.ok && saved.why === "full") return error(`You can keep up to ${App.LIMITS.resources} resources. Delete a few first.`, f.title);
    if (!saved.ok) toast("Your browser could not save this. Check that saving is allowed.");
    resDlg.close();
    // Show it straight away: its paper, with no filters hiding it
    state.type = "all";
    const where = subjectHref(entry.subject).slice(1);
    toast(entry.id ? "Saved" : `Added to ${byId.get(entry.subject).name}`);
    if (location.hash.slice(1) === where) App.render();
    else location.hash = where;
  });
  $("resClose").addEventListener("click", () => resDlg.close());
  $("resCancel").addEventListener("click", () => resDlg.close());
  resDlg.addEventListener("click", (e) => { if (e.target === resDlg) resDlg.close(); });

  App.views.library = () => {
    renderCourseBar(); renderFilters(); renderSubjects(); renderSubjectPanel(); renderList();
  };
  $("savedBtn").addEventListener("click", () => { state.type = "saved"; App.render(); window.scrollTo({ top: 0 }); });
  $("makeExam").addEventListener("click", () => App.openCourseEditor());
  $("importExam").addEventListener("change", (e) => App.importExamFile(e));
  $("backToSubjects").addEventListener("click", (e) => {
    e.preventDefault();
    state.type = "all";
    if (state.subject) location.hash = "library"; else App.render();
  });
  App.library = {
    openFile, openShared, showPdf, currentTopic,
    reset() { Object.assign(state, { type: "all" }); },
    setSubject(id) {
      coursesOpen = false; // the My courses panel starts tucked away every time the Library is opened
      if (state.subject === id) return;
      state.subject = id;
      state.type = "all";
    }
  };

  /* ---------- Optional: list files automatically with a Drive API key ---------- */
  function typeFromName(name) {
    const n = name.replace(/[_-]+/g, " ");
    if (/syllabus/i.test(n)) return "Syllabus";
    if (/\bpyqs?\b|previous|question|\bexam/i.test(n)) return "Question papers";
    if (/assign/i.test(n)) return "Assignments";
    if (/\blabs?\b|practical/i.test(n)) return "Practicals";
    if (/\bnotes?\b|lecture|\bunit\b/i.test(n)) return "Notes";
    return null;
  }

  async function listFolder(id, resourceKey) {
    const files = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({
        q: `'${id}' in parents and trashed = false`, key: SITE.apiKey, pageSize: "1000",
        fields: "nextPageToken,files(id,name,mimeType,resourceKey,shortcutDetails)",
        supportsAllDrives: "true", includeItemsFromAllDrives: "true"
      });
      if (pageToken) params.set("pageToken", pageToken);
      const headers = resourceKey ? { "X-Goog-Drive-Resource-Keys": `${id}/${resourceKey}` } : {};
      const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, { headers });
      if (!response.ok) throw new Error(`Google Drive replied with error ${response.status}`);
      const data = await response.json();
      files.push(...(data.files || []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return files;
  }

  async function walk(subject, folderId, resourceKey, folderType, depth, seen) {
    if (seen.has(folderId)) return [];
    seen.add(folderId);
    const found = [];
    for (let file of await listFolder(folderId, resourceKey)) {
      const shortcut = file.shortcutDetails;
      if (shortcut) file = { ...file, id: shortcut.targetId, mimeType: shortcut.targetMimeType, resourceKey: shortcut.targetResourceKey };
      if (file.mimeType === "application/vnd.google-apps.folder") {
        if (depth < 3) found.push(...await walk(subject, file.id, file.resourceKey, typeFromName(file.name) || folderType || file.name, depth + 1, seen));
        continue;
      }
      const app = { "application/vnd.google-apps.document": "document", "application/vnd.google-apps.spreadsheet": "spreadsheets",
        "application/vnd.google-apps.presentation": "presentation" }[file.mimeType];
      let link = app ? `https://docs.google.com/${app}/d/${file.id}/edit` : `https://drive.google.com/file/d/${file.id}/view`;
      if (file.resourceKey) link += `?resourcekey=${encodeURIComponent(file.resourceKey)}`;
      found.push({ subject: subject.id, name: file.name, link, mime: file.mimeType,
        type: folderType || typeFromName(file.name) || "Other" });
    }
    return found;
  }

  App.loadDrive = async () => {
    const targets = subjects.filter((s) => s.drive?.kind === "folder");
    if (!SITE.apiKey || !targets.length) return;
    // Show the last known list straight away (useful with weak internet)
    const cache = store.get("drive-cache", {});
    const fromCache = () => targets.flatMap((s) => (cache[s.id]?.folder === s.drive.id ? cache[s.id].files : []));
    App.setDriveFiles(fromCache());
    App.render();

    const notice = $("notice");
    notice.textContent = "Checking Google Drive for files…";
    notice.hidden = false;
    const results = await Promise.allSettled(targets.map((s) => walk(s, s.drive.id, s.drive.resourceKey, null, 0, new Set())));
    const failed = [];
    results.forEach((result, i) => {
      const s = targets[i];
      if (result.status === "fulfilled") cache[s.id] = { folder: s.drive.id, files: result.value };
      else { console.warn(s.name, result.reason); failed.push(s.name); }
    });
    store.set("drive-cache", cache);
    App.setDriveFiles(fromCache());
    notice.hidden = !failed.length;
    notice.textContent = failed.length
      ? `Couldn't refresh ${failed.join(", ")}. Check your internet, the folder sharing and the API key.` : "";
    App.render();
  };
})();
