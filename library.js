/* Library: search, filters, file preview and Google Drive loading */
"use strict";
(() => {
  const { $, el, icon, subjects, byId, semesters, tint, store, toast } = App;
  // semester null means "follow the profile"
  const state = { semester: null, type: "all", subject: null, query: "" };
  const shownSemester = () => (semesters.includes(state.semester) ? state.semester : App.semester());
  const missing = () => toast("No link added yet. Paste it in data.js.");
  const subjectHref = (id) => `#subject=${encodeURIComponent(id)}`;

  /* ---------- Preview window ---------- */
  // The link someone else can open: a page of this app that shows one file, with no profile needed
  const pageUrl = () => `${location.origin}${location.pathname}${location.search}`;
  const fileLink = (item) => `${pageUrl()}#file=${encodeURIComponent(item.key)}`;
  // Your own links and notes live only on your device, so those share the original link instead
  const shareLink = (item) => (item.mine ? item.drive?.open : fileLink(item));
  let viewerLink = "";

  function openViewer(title, drive, link = "") {
    if (!drive) return missing();
    if (!drive.preview) return void window.open(drive.open, "_blank", "noopener");
    viewerLink = link;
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
  $("viewerShare").addEventListener("click", () => App.share(`${$("viewerTitle").textContent} on ${SITE.name}`, viewerLink));
  $("viewer").addEventListener("click", (e) => { if (e.target === $("viewer")) $("viewer").close(); });
  $("viewer").addEventListener("close", () => {
    $("viewerBody").replaceChildren();
    if (history.state?.viewer) history.back();
  });
  // The phone's back button closes the preview
  window.addEventListener("popstate", () => { if ($("viewer").open && !history.state?.viewer) $("viewer").close(); });

  // A note you typed yourself opens in the same window
  function openNote(item) {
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

  function openFile(item) {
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
    $("semFilter").hidden = semesters.length < 2;
    pressButtons($("semFilter"), semesters.map((s) => [s, `Sem ${s}`]), shownSemester(), (value) => {
      state.semester = value;
      App.render();
    }, "sem");

    const scope = state.subject ? App.items.filter((f) => f.subject.id === state.subject) : App.items.filter((f) => App.isMine(f.subject));
    const types = [...new Set(scope.map((f) => f.type))].sort();
    pressButtons($("typeFilter"), [["all", "All types"], ["saved", "Saved"], ...types.map((t) => [`type:${t}`, t])], state.type,
      (value) => { state.type = value; App.render(); }, "type");
    $("typeFilter").hidden = !state.subject;
  }

  function renderSubjects() {
    if (!picking()) return;
    const sem = shownSemester();
    const cards = App.papers(sem).map(({ slot, label, subject: s }) => {
      if (!s) {
        return el("button", { type: "button", class: "subject-card is-empty", "data-fk": `subj:${sem}:${slot}`,
          "aria-label": `Choose ${slot} for ${App.termLabel(sem)}`, onclick: () => App.openPicker(sem, slot) },
          el("span", { class: "sc-label" }, slot), el("b", { class: "sc-name" }, `Choose your ${slot}`),
          el("span", { class: "sc-meta" }, "Pick the elective you are studying"));
      }
      const p = App.progressOf(s), n = fileCount(s);
      const meta = [`${n} ${n === 1 ? "file" : "files"}`, p.total ? `${p.count} of ${p.total} ${s.mine ? "topics" : "units"} done` : ""].filter(Boolean).join(", ");
      return el("a", { class: "subject-card", href: subjectHref(s.id), style: tint(s), "data-fk": `subj:${s.id}` },
        el("span", { class: "sc-label" }, label, s.code && el("em", {}, s.code)),
        el("b", { class: "sc-name" }, s.name),
        el("span", { class: "sc-meta" }, meta),
        p.total > 0 && el("i", { class: "sc-bar", style: `--p:${Math.round(p.ratio * 100)}`, "aria-hidden": "true" }));
    });
    const saved = App.items.filter((f) => App.isSaved(f)).length;
    if (saved) {
      cards.push(el("button", { type: "button", class: "subject-card is-saved", "data-fk": "subj:saved", onclick: () => { state.type = "saved"; App.render(); } },
        el("span", { class: "sc-label" }, icon("star"), "Saved"), el("b", { class: "sc-name" }, "Starred files"),
        el("span", { class: "sc-meta" }, `${saved} ${saved === 1 ? "file" : "files"} from all subjects`)));
    }
    if (App.course.mine) {
      cards.push(el("button", { type: "button", class: "subject-card is-empty", "data-fk": "add-paper", onclick: () => App.openCourseEditor(App.courseId) },
        el("span", { class: "sc-label" }, icon("plus"), "Paper"), el("b", { class: "sc-name" }, "Add a paper"), el("span", { class: "sc-meta" }, "Add another subject to this exam")));
    }
    $("subjectGrid").replaceChildren(...cards);
    $("pickTitle").textContent = semesters.length > 1 ? `Choose a subject for ${App.termLabel(sem)}` : "Choose a subject";
  }

  function ring(ratio, label) {
    return el("div", { class: "ring", style: `--p:${Math.round(ratio * 100)}`, role: "img", "aria-label": label },
      el("span", {}, `${Math.round(ratio * 100)}%`));
  }

  function renderSubjectPanel() {
    const s = byId.get(state.subject);
    if (!s) return $("subjectPanel").replaceChildren();
    const p = App.progressOf(s);
    const slot = s.slots.find((x) => App.chosen(s.semester, x) === s);
    const free = s.slots.find((x) => !App.chosen(s.semester, x)) || s.slots[0];
    const paper = s.mine ? "Your paper" : s.core ? "Core paper" : !App.profile() ? "Elective paper" : slot ? `Your ${slot}` : "Elective you haven't picked";
    const openPaper = (next) => { location.hash = subjectHref(next.id).slice(1); };
    $("subjectPanel").replaceChildren(el("div", { class: "subject-panel", style: tint(s) },
      el("div", { class: "subject-top" },
        ring(p.ratio, `${p.count} of ${p.total} units done`),
        el("div", {}, el("h2", {}, s.name), el("p", {}, [s.code, semesters.length > 1 && `Semester ${s.semester}`, paper].filter(Boolean).join(", "))),
        el("div", { class: "actions" },
          slot && el("button", { type: "button", class: "btn", "data-fk": "change", onclick: () => App.openPicker(s.semester, slot, openPaper) }, `Change ${slot}`),
          !s.core && !slot && free && el("button", { type: "button", class: "btn", "data-fk": "take", onclick: (e) => {
            App.setElective(s.semester, free, s.id);
            App.render();
            toast(`${s.name} is now your ${free}`);
          } }, `Make this my ${free}`),
          el("button", { type: "button", class: "btn", "data-fk": "add-res", onclick: () => openResourceForm({ subject: s }) }, icon("plus"), "Add resource"),
          !s.mine && el("button", { type: "button", class: "btn", onclick: () => openViewer(s.name, s.drive) }, "Browse folder"),
          el("button", { type: "button", class: "btn", onclick: () => App.share(`${s.name} on ${SITE.name}`, location.href) }, icon("share"), "Share"),
          el("a", { class: "btn", href: "#library" }, "Show all"))),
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
    const note = !!item.note || (item.mine && !item.link);
    const opens = !note && drive && !drive.preview;
    const verb = opens ? "Open" : "Preview";
    return el("li", { class: "row", style: tint(item.subject) },
      el("span", { class: "badge", "aria-hidden": "true" }, item.badge),
      el("div", { class: "row-text" }, el("p", { class: "row-title" }, title),
        el("p", { class: "row-meta" }, showSubject ? `${item.type} in ${item.subject.name}` : item.type, item.mine && el("span", { class: "tag" }, "Mine")),
        item.mine && el("p", { class: "row-tools" },
          el("button", { type: "button", class: "link-btn", "data-fk": `edit:${item.key}`, "aria-label": `Edit ${title}`, onclick: () => openResourceForm({ item }) }, "Edit"),
          el("button", { type: "button", class: "link-btn danger", "data-fk": `del:${item.key}`, "aria-label": `Delete ${title}`, onclick: () => {
            if (!window.confirm(`Delete "${title}"?`)) return;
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
        drive?.download
          ? el("a", { class: "icon-btn", href: drive.download, target: "_blank", rel: "noopener", title: "Download",
              "aria-label": `Download ${title}`, onclick: () => App.addRecent(item) }, icon("download"))
          : !drive && !note && el("button", { type: "button", class: "icon-btn", title: "Download", "aria-label": `Download ${title}`, onclick: missing }, icon("download")),
        !note && el("button", { type: "button", class: "icon-btn", title: "Share", "aria-label": `Share ${title}`,
          onclick: () => (drive ? App.share(`${title} on ${SITE.name}`, shareLink(item)) : missing()) }, icon("share"))));
  }

  const empty = (heading, text, label, action) => el("div", { class: "empty" }, el("h3", {}, heading), el("p", {}, text),
    label && el("button", { type: "button", class: "btn btn-solid", onclick: action }, label));

  function clearFilters() {
    Object.assign(state, { semester: null, type: "all", query: "" });
    $("search").value = "";
    App.render();
  }

  function renderList() {
    if (picking()) return;
    const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = App.items.filter((f) => {
      if (state.subject) {
        if (f.subject.id !== state.subject) return false;
      } else if (state.type !== "saved") { // saved files always show, whatever the filters
        if (!App.isMine(f.subject)) return false;

      }
      if (state.type === "saved" && !App.isSaved(f)) return false;
      if (state.type.startsWith("type:") && f.type !== state.type.slice(5)) return false;
      const text = `${f.title} ${f.type} ${f.subject.name} ${f.subject.code || ""}`.toLowerCase();
      return words.every((w) => text.includes(w));
    }).sort((a, b) => a.subject.order - b.subject.order || a.type.localeCompare(b.type) ||
      a.title.localeCompare(b.title, undefined, { numeric: true }));

    $("count").textContent = shown.length ? `${shown.length} ${shown.length === 1 ? "file" : "files"}` : "";
    const list = $("list");

    if (!shown.length) {
      const s = byId.get(state.subject);
      const unfiltered = !words.length && state.type === "all";
      // A subject with only a folder link: show the folder right on the page
      if (s?.drive?.preview && unfiltered && !App.items.some((f) => f.subject === s)) {
        if (list.firstElementChild?.getAttribute("src") !== s.drive.preview) {
          list.replaceChildren(el("iframe", { class: "folder-frame", src: s.drive.preview, title: `${s.name} folder` }));
        }
        return;
      }
      if (state.type === "saved" && !words.length) {
        return list.replaceChildren(empty("Nothing saved yet", "Tap the star on a file to keep it here.", "Show all files", clearFilters));
      }
      if (unfiltered) {
        return list.replaceChildren(s
          ? empty("Nothing here yet", s.mine ? "Add links, videos and notes you want to study from for this paper."
            : "Official files will appear here once they are added. You can add your own links and notes too.", "Add a resource", () => openResourceForm({ subject: s }))
          : empty("No files yet", "Open one of your papers, or add the first link or note you want to study from.", "Add a resource", () => openResourceForm()));
      }
      return list.replaceChildren(empty("No matching files", "Try a shorter search or remove the filters.", "Clear filters", clearFilters));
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

  function setKind(kind) {
    resKind = kind;
    $("resKind").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    $("resLinkBox").hidden = kind !== "link";
    $("resNoteBox").hidden = kind !== "note";
  }
  $("resKind").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setKind(b.dataset.kind); });

  // item: edit this one. subject: add to this paper.
  function openResourceForm({ item, subject } = {}) {
    const papers = App.mySubjects();
    if (item && !papers.includes(item.subject)) papers.push(item.subject);
    if (!papers.length) return toast("Choose a paper first, then add your resources.");
    const f = resForm.elements;
    resForm.reset();
    $("resError").textContent = "";
    $("resTitle").textContent = item ? "Edit resource" : "Add a resource";
    $("resKind").hidden = !!item;
    setKind(item ? (item.note || !item.link ? "note" : "link") : "link");
    $("resSubject").replaceChildren(...papers.map((s) => new Option(s.name, s.id)));
    f.id.value = item?.id || "";
    f.subject.value = (item?.subject || subject || byId.get(state.subject) || papers[0]).id;
    f.title.value = item?.title || "";
    f.link.value = item?.link || "";
    f.note.value = item?.note || "";
    f.type.value = item?.type || "";
    const types = new Set(["Notes", "Videos", "Practice questions", "Question papers", "Summary", "Formulas", ...App.items.filter((x) => App.isMine(x.subject)).map((x) => x.type)]);
    $("resTypes").replaceChildren(...[...types].sort().map((t) => el("option", { value: t })));
    resDlg.showModal();
    (item ? f.title : resKind === "link" ? f.link : f.title).focus();
  }

  resForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = resForm.elements;
    const error = (text, field) => { $("resError").textContent = text; field.focus(); };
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
    state.query = $("search").value = "";
    const where = subjectHref(entry.subject).slice(1);
    toast(entry.id ? "Saved" : `Added to ${byId.get(entry.subject).name}`);
    if (location.hash.slice(1) === where) App.render();
    else location.hash = where;
  });
  $("resClose").addEventListener("click", () => resDlg.close());
  $("resCancel").addEventListener("click", () => resDlg.close());
  resDlg.addEventListener("click", (e) => { if (e.target === resDlg) resDlg.close(); });
  $("addResource").addEventListener("click", () => openResourceForm());

  App.views.library = () => {
    $("libraryCourse").textContent = App.course.name;
    renderFilters(); renderSubjects(); renderSubjectPanel(); renderList();
  };
  $("backToSubjects").addEventListener("click", (e) => {
    e.preventDefault();
    state.type = "all"; state.query = $("search").value = "";
    if (state.subject) location.hash = "library"; else App.render();
  });
  App.library = {
    openFile, openShared,
    reset() { Object.assign(state, { semester: null, type: "all" }); },
    setSubject(id) {
      if (state.subject === id) return;
      state.subject = id;
      state.type = "all";
      state.query = $("search").value = "";
    },
    focusSearch() {
      const focus = () => $("search").focus();
      if (!$("search").closest("[data-view]").hidden) return focus();
      App.afterShow = focus; // runs once the library is on screen
      location.hash = "library";
    }
  };
  $("search").addEventListener("input", (e) => { state.query = e.target.value; renderList(); });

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
