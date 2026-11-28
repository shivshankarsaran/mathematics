/* Library: search, filters, file preview and Google Drive loading */
"use strict";
(() => {
  const { $, el, icon, subjects, byId, semesters, tint, store, toast } = App;
  // semester null means "follow the profile"
  const state = { semester: null, type: "all", subject: null, query: "" };
  const shownSemester = () => state.semester ?? App.semester();
  const missing = () => toast("No link added yet. Paste it in data.js.");
  const subjectHref = (id) => `#subject=${encodeURIComponent(id)}`;

  /* ---------- Preview window ---------- */
  function openViewer(title, drive) {
    if (!drive) return missing();
    if (!drive.preview) return void window.open(drive.open, "_blank", "noopener");
    $("viewerTitle").textContent = title;
    $("viewerOpen").href = drive.open;
    $("viewerDownload").hidden = !drive.download;
    if (drive.download) $("viewerDownload").href = drive.download;
    // A fresh frame each time keeps the browser's back button clean
    $("viewerBody").replaceChildren(el("iframe", { src: drive.preview, title: `Preview of ${title}`, allow: "autoplay; fullscreen", allowfullscreen: true }));
    history.pushState({ viewer: true }, "");
    $("viewer").showModal();
  }
  $("viewerClose").addEventListener("click", () => $("viewer").close());
  $("viewer").addEventListener("click", (e) => { if (e.target === $("viewer")) $("viewer").close(); });
  $("viewer").addEventListener("close", () => {
    $("viewerBody").replaceChildren();
    if (history.state?.viewer) history.back();
  });
  // The phone's back button closes the preview
  window.addEventListener("popstate", () => { if ($("viewer").open && !history.state?.viewer) $("viewer").close(); });

  function openFile(item) {
    if (item.drive) App.addRecent(item);
    openViewer(item.title, item.drive);
    App.render();
  }

  /* ---------- Rendering ---------- */
  function pressButtons(container, options, current, onPick, prefix) {
    container.replaceChildren(...options.map(([value, label]) =>
      el("button", { type: "button", "aria-pressed": String(value === current), "data-fk": `${prefix}:${value}`,
        onclick: () => onPick(value) }, label)));
  }

  function renderFilters() {
    const active = byId.get(state.subject);
    pressButtons($("semFilter"), [["all", "Both"], ...semesters.map((s) => [s, `Sem ${s}`])],
      active ? active.semester : shownSemester(), (value) => {
        state.semester = value;
        if (state.subject) location.hash = "library";
        else App.render();
      }, "sem");

    const types = [...new Set(App.items.filter((f) => App.isMine(f.subject)).map((f) => f.type))].sort();
    pressButtons($("typeFilter"), [["all", "All types"], ["saved", "Saved"], ...types.map((t) => [`type:${t}`, t])], state.type,
      (value) => { state.type = value; App.render(); }, "type");

    // Your papers only; an elective you haven't picked shows as DSE1, DSE2 or DSE3
    const shown = active ? [active.semester] : shownSemester() === "all" ? semesters : [shownSemester()];
    $("subjectRail").replaceChildren(...shown.flatMap((sem) => App.papers(sem).map(({ slot, subject: s }) => {
      if (!s) {
        return el("button", { type: "button", class: "empty-slot", "data-fk": `rail:${sem}:${slot}`,
          "aria-label": `Choose ${slot} for Semester ${sem}`, onclick: () => App.openPicker(sem, slot) },
          shown.length > 1 ? `Sem ${sem} ${slot}` : slot);
      }
      return el("button", { type: "button", style: tint(s), "aria-pressed": String(s.id === state.subject), "data-fk": `rail:${s.id}`,
        onclick: () => { location.hash = s.id === state.subject ? "library" : subjectHref(s.id).slice(1); } }, s.name);
    })));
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
    const paper = s.core ? "Core paper" : slot ? `Your ${slot}` : "Elective you haven't picked";
    const openPaper = (next) => { location.hash = subjectHref(next.id).slice(1); };
    $("subjectPanel").replaceChildren(el("div", { class: "subject-panel", style: tint(s) },
      el("div", { class: "subject-top" },
        ring(p.ratio, `${p.count} of ${p.total} units done`),
        el("div", {}, el("h2", {}, s.name), el("p", {}, [s.code, `Semester ${s.semester}`, paper].filter(Boolean).join(", "))),
        el("div", { class: "actions" },
          slot && el("button", { type: "button", class: "btn", "data-fk": "change", onclick: () => App.openPicker(s.semester, slot, openPaper) }, `Change ${slot}`),
          !s.core && !slot && free && el("button", { type: "button", class: "btn", "data-fk": "take", onclick: (e) => {
            App.setElective(s.semester, free, s.id);
            App.render();
            toast(`${s.name} is now your ${free}`);
          } }, `Make this my ${free}`),
          el("button", { type: "button", class: "btn", onclick: () => openViewer(s.name, s.drive) }, "Browse folder"),
          el("button", { type: "button", class: "btn", onclick: () => App.share(`${s.name} on ${SITE.name}`, location.href) }, icon("share"), "Share"),
          el("a", { class: "btn", href: "#library" }, "Show all"))),
      el("p", { class: "units-title" }, `Syllabus: ${p.count} of ${p.total} units done. Tap a unit when you finish it.`),
      el("div", { class: "units" }, s.units.map((unit) => {
        const done = p.done.includes(unit);
        return el("button", { type: "button", class: "unit", "aria-pressed": String(done), "data-fk": `unit:${unit}`,
          onclick: (e) => {
            const spot = e.currentTarget.getBoundingClientRect();
            const added = App.toggleUnit(s, unit);
            App.render();
            if (added) App.celebrate({ getBoundingClientRect: () => spot });
            if (added && App.progressOf(s).ratio === 1) toast(`${s.name} syllabus complete`);
          } }, el("span", { class: "tick" }, icon("check")), unit);
      }))));
  }

  function fileRow(item, showSubject) {
    const { drive, title } = item;
    const saved = App.isSaved(item);
    return el("li", { class: "row", style: tint(item.subject) },
      el("span", { class: "badge", "aria-hidden": "true" }, item.badge),
      el("div", { class: "row-text" }, el("p", { class: "row-title" }, title),
        el("p", { class: "row-meta" }, showSubject ? `${item.type} in ${item.subject.name}` : item.type)),
      el("div", { class: "row-actions" },
        el("button", { type: "button", class: "btn btn-solid", "aria-label": `Preview ${title}`, "data-fk": `view:${item.key}`,
          onclick: () => openFile(item) }, icon("eye"), "Preview"),
        el("button", { type: "button", class: "icon-btn star", "aria-pressed": String(saved), title: saved ? "Remove from saved" : "Save",
          "aria-label": `Save ${title}`, "data-fk": `star:${item.key}`,
          onclick: () => { toast(App.toggleSaved(item) ? "Saved" : "Removed from saved"); App.render(); } }, icon("star")),
        drive?.download
          ? el("a", { class: "icon-btn", href: drive.download, target: "_blank", rel: "noopener", title: "Download",
              "aria-label": `Download ${title}`, onclick: () => App.addRecent(item) }, icon("download"))
          : !drive && el("button", { type: "button", class: "icon-btn", title: "Download", "aria-label": `Download ${title}`, onclick: missing }, icon("download")),
        el("button", { type: "button", class: "icon-btn", title: "Share", "aria-label": `Share ${title}`,
          onclick: () => (drive ? App.share(title, drive.open) : missing()) }, icon("share"))));
  }

  const empty = (heading, text, label, action) => el("div", { class: "empty" }, el("h3", {}, heading), el("p", {}, text),
    label && el("button", { type: "button", class: "btn btn-solid", onclick: action }, label));

  function clearFilters() {
    Object.assign(state, { semester: null, type: "all", query: "" });
    $("search").value = "";
    if (state.subject) location.hash = "library";
    else App.render();
  }

  function renderList() {
    const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = App.items.filter((f) => {
      if (state.subject) {
        if (f.subject.id !== state.subject) return false;
      } else if (state.type !== "saved") { // saved files always show, whatever the filters
        if (!App.isMine(f.subject)) return false;
        if (shownSemester() !== "all" && f.subject.semester !== shownSemester()) return false;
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
        return list.replaceChildren(empty("No files listed here yet",
          s ? "Files for this subject will appear here once they are added." : "Open one of your papers to see its folder."));
      }
      return list.replaceChildren(empty("No matching files", "Try a shorter search or remove the filters.", "Clear filters", clearFilters));
    }

    const groups = new Map();
    shown.forEach((f) => groups.set(f.subject, [...(groups.get(f.subject) || []), f]));
    list.replaceChildren(...[...groups].map(([s, files]) => el("div", { class: "group", style: tint(s) },
      !state.subject && el("h3", {}, s.name),
      el("ul", { class: "rows" }, files.map((f) => fileRow(f, false))))));
  }

  App.views.library = () => { renderFilters(); renderSubjectPanel(); renderList(); };
  App.library = {
    openFile,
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
