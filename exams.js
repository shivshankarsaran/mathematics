/* Exams: switch between them, make your own, edit their papers */
"use strict";
(() => {
  const { $, el, icon, tint, toast } = App;

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const papersIn = (c) => c.mine ? App.rawCourse(c.id)?.papers.length || 0 : App.subjects.filter((s) => s.course === c.id).length;
  const about = (c) => c.mine ? "Made by you" : c.about || "Official course";
  const meta = (c) => [plural(papersIn(c), "paper"), c.date && App.daysUntil(c.date) >= 0 ? `exam on ${App.niceDate(c.date)}` : ""].filter(Boolean).join(", ");
  const colour = (c) => tint(App.shade(App.allCourses().findIndex((x) => x.id === c.id) + 2));

  // After switching exams everything on screen belongs to another set of papers
  // A shared link to a paper or file of the exam that is now open stays where it is
  const linkedPaper = () => {
    let hash = "";
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { /* damaged link */ }
    return hash.startsWith("subject=") ? hash.slice(8) : hash.startsWith("file=") ? hash.slice(5).split("/")[0] : null;
  };
  App.courseChanged = () => {
    const linked = linkedPaper();
    const stay = !!linked && App.byId.get(linked)?.course === App.courseId;
    if (linked && !stay) history.replaceState(null, "", "#library");
    if (!stay) App.library.setSubject(null);
    App.library.reset();
    App.render();
  };

  // Saves a text file, or offers it to Files and chat apps on a phone
  App.saveFile = async (name, text, type = "application/json", share = true) => {
    const file = new File([text], name, { type });
    if (share && window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    const link = el("a", { href: URL.createObjectURL(file), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast("File saved");
  };

  /* ---------- Exam editor: name, optional date, papers ---------- */
  // Used in the first-visit setup and in the edit window. read() checks the form and returns the exam.
  App.courseEditor = (box, initial = {}) => {
    const max = App.LIMITS.papers;
    const name = el("input", { maxlength: "80", placeholder: "e.g. CSIR NET, GATE 2027, Semester 3 finals", autocomplete: "off", enterkeyhint: "next", "aria-label": "Exam name" });
    const date = el("input", { type: "date", "aria-label": "Exam date (optional)" });
    const list = el("div", { class: "paper-rows" });
    const add = el("button", { type: "button", class: "btn btn-quiet", onclick: () => addRow({}, true) }, icon("plus"), "Add a paper");
    name.value = initial.name || "";
    date.value = initial.date || "";

    function addRow(paper, focus) {
      if (list.children.length >= max) return toast(`You can add up to ${max} papers.`);
      const input = el("input", { maxlength: "80", placeholder: "Paper name", "aria-label": "Paper name", autocomplete: "off", enterkeyhint: "next" });
      input.value = paper.name || "";
      const row = el("div", { class: "paper-row", "data-id": paper.id || "" }, input,
        el("button", { type: "button", class: "icon-btn small", "aria-label": "Remove this paper", onclick: () => {
          const next = row.nextElementSibling?.querySelector("input") || row.previousElementSibling?.querySelector("input");
          if (list.children.length > 1) row.remove(); else input.value = "";
          (next || input).focus();
          fit();
        } }, icon("trash")));
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const following = row.nextElementSibling?.querySelector("input");
        if (following) following.focus(); else addRow({}, true);
      });
      list.append(row);
      fit();
      if (focus) input.focus();
    }
    const fit = () => { add.disabled = list.children.length >= max; };
    (initial.papers?.length ? initial.papers : [{}]).forEach((p) => addRow(p, false));

    name.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      list.querySelector("input")?.focus();
    });

    box.replaceChildren(
      el("label", { class: "field" }, "Exam name", name),
      el("label", { class: "field" }, "Exam date (optional, starts a countdown)", date),
      el("fieldset", { class: "paper-set" }, el("legend", {}, "Papers"), list, add));

    return {
      focus: (field) => (field === "papers" ? list.querySelector("input") : name).focus(),
      read() {
        const title = name.value.trim();
        if (!title) return { error: "Give your exam a name.", field: "name" };
        const papers = [...list.children].map((row) => ({ id: row.dataset.id || undefined, name: row.querySelector("input").value.trim() }))
          .filter((p) => p.name);
        if (!papers.length) return { error: "Add at least one paper.", field: "papers" };
        if (date.value && App.daysUntil(date.value) === null) return { error: "That date doesn't look right.", field: "name" };
        return { name: title, date: date.value, papers };
      }
    };
  };

  /* ---------- Switch, add or import an exam ---------- */
  const dlg = $("examDlg");

  function choose(c, added) {
    if (c.id !== App.courseId || added) {
      App.setCourse(c.id);
      App.courseChanged();
      toast(added ? `${c.name} added` : `Now studying ${c.name}`);
    }
    dlg.close();
  }

  async function importFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const id = file.size < 3e6 ? App.importCourse(await file.text()) : null;
    if (!id) return toast("That isn't an exam file from this app.");
    App.setCourse(id);
    dlg.close();
    App.courseChanged();
    toast("Exam imported");
  }

  function paintExamDialog() {
    const mine = App.myExams();
    const option = (c, onclick, pressed) => el("button", { type: "button", class: "option", style: colour(c), "aria-pressed": pressed, "data-fk": `exam:${c.id}`, onclick },
      el("b", {}, c.name), el("span", {}, about(c)), el("span", {}, meta(c)));
    $("examList").replaceChildren(...mine.map((c) => option(c, () => choose(c), String(c.id === App.courseId))));
    const spare = App.officialCourses.filter((c) => !mine.some((m) => m.id === c.id));
    $("examAdd").replaceChildren(
      ...spare.map((c) => option(c, () => choose(c, true), "false")),
      el("button", { type: "button", class: "option make", onclick: () => { dlg.close(); App.openCourseEditor(); } },
        el("b", {}, "Make my own exam"), el("span", {}, "Add your own papers, topics, links and notes.")),
      el("label", { class: "option make" }, el("b", {}, "Import an exam file"),
        el("span", {}, "Open an exam a friend shared with you."),
        el("input", { class: "sr-only", type: "file", accept: ".json,application/json", onchange: importFile })));
  }

  App.openExams = () => {
    paintExamDialog();
    dlg.showModal();
  };
  $("examClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("addExam").addEventListener("click", App.openExams);

  /* ---------- Make or edit your own exam ---------- */
  const cdlg = $("courseDlg");
  let editing = null;
  let editor = null;

  App.openCourseEditor = (id) => {
    editing = id ? App.rawCourse(id) : null;
    $("courseTitle").textContent = editing ? "Edit exam" : "Make my exam";
    $("courseDelete").hidden = !editing || App.myExams().length < 2;
    $("courseShare").hidden = !editing;
    $("courseError").textContent = "";
    editor = App.courseEditor($("courseEditor"), editing || {});
    cdlg.showModal();
    editor.focus();
  };

  $("courseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const exam = editor.read();
    if (exam.error) {
      $("courseError").textContent = exam.error;
      return editor.focus(exam.field);
    }
    const made = editing ? App.updateCourse(editing.id, exam) : App.createCourse(exam);
    if (made.why === "full") return ($("courseError").textContent = `You can keep up to ${App.LIMITS.courses} exams. Delete one first.`);
    if (!made.ok) toast("Your browser could not save this. Check that saving is allowed.");
    cdlg.close();
    if (editing) {
      App.render();
      toast("Exam saved");
    } else {
      App.setCourse(made.id);
      App.courseChanged();
      toast(`${exam.name} is ready. Add your first resource in the Library.`);
    }
  });
  $("courseClose").addEventListener("click", () => cdlg.close());
  cdlg.addEventListener("click", (e) => { if (e.target === cdlg) cdlg.close(); });
  $("courseDelete").addEventListener("click", () => {
    if (!editing || !window.confirm(`Delete "${editing.name}" with its papers, notes and links? This can't be undone.`)) return;
    App.deleteCourse(editing.id);
    cdlg.close();
    App.courseChanged();
    toast("Exam deleted");
  });
  $("courseShare").addEventListener("click", () => {
    if (!editing) return;
    const data = App.exportCourse(editing.id);
    const base = editing.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 40) || "exam";
    App.saveFile(`${base}.exam.json`, JSON.stringify(data, null, 2));
  });

  /* ---------- "My exams" on the profile page ---------- */
  App.paintMyExams = () => {
    const mine = App.myExams();
    $("myExams").replaceChildren(...mine.map((c) => el("article", { class: "exam-card", style: colour(c) },
      el("div", { class: "exam-text" },
        el("h3", {}, c.name, c.id === App.courseId && el("em", {}, "Open now")),
        el("p", {}, about(c)), el("p", { class: "exam-meta" }, meta(c))),
      el("div", { class: "exam-actions" },
        c.id !== App.courseId && el("button", { type: "button", class: "btn btn-solid", "data-fk": `exam-open:${c.id}`, onclick: () => choose(c) }, "Open"),
        c.mine && el("button", { type: "button", class: "btn btn-quiet", "data-fk": `exam-edit:${c.id}`, onclick: () => App.openCourseEditor(c.id) }, "Edit papers"),
        !c.mine && mine.length > 1 && el("button", { type: "button", class: "btn btn-quiet", "data-fk": `exam-remove:${c.id}`, onclick: () => {
          if (!window.confirm(`Remove "${c.name}" from your exams? Your progress stays saved.`)) return;
          App.unfollow(c.id);
          App.courseChanged();
          toast("Removed from your exams");
        } }, "Remove")))));
  };
})();
