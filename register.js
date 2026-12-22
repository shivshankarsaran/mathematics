/* Sends a new student's details to the site owner. Optional: it does nothing until
   SITE.registration.form in data.js holds a link (see the README, "Get your students' details"). */
"use strict";
(() => {
  const { $, store } = App;
  const cfg = (typeof SITE !== "undefined" && SITE.registration) || {};

  // The extra questions an owner can switch on, and how each answer is checked
  const FIELDS = {
    email: { label: "Email", test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), empty: "Enter your email address.", bad: "That email address doesn't look right." },
    phone: { label: "Phone or WhatsApp number", test: (v) => /^[\d\s()+-]+$/.test(v) && (v.match(/\d/g) || []).length >= 7 && (v.match(/\d/g) || []).length <= 15,
      empty: "Enter your phone number.", bad: "That phone number doesn't look right." },
    college: { label: "College", test: () => true, empty: "Enter your college.", bad: "" }
  };
  // The words the owner types into the pre-filled Google Form link, one per question
  const KEYS = ["name", "email", "phone", "college", "exam", "semester", "electives"];

  const ask = (Array.isArray(cfg.ask) ? cfg.ask : []).filter((k) => Object.hasOwn(FIELDS, k));
  const required = new Set((Array.isArray(cfg.required) ? cfg.required : []).filter((k) => ask.includes(k)));
  const extra = cfg.extra && typeof cfg.extra === "object" && !Array.isArray(cfg.extra) ? cfg.extra : {};

  /* ---------- Where the details go ---------- */
  const warn = (why) => { console.warn(`Adhyayan sign-up form is off: ${why}`); return null; };
  function readTarget() {
    const link = typeof cfg.form === "string" ? cfg.form.trim() : "";
    if (!link) return null;
    let u;
    try { u = new URL(link); } catch { return warn("SITE.registration.form is not a web link."); }
    if (u.protocol !== "https:") return warn("the link must start with https://");
    if (u.hostname === "forms.gle") return warn("this is a short Google Forms link. Use the pre-filled link instead (README, step 3).");
    if (u.hostname === "docs.google.com") {
      if (!/\/forms\//.test(u.pathname)) return warn("this Google link is not a form.");
      const map = {};
      u.searchParams.forEach((value, key) => {
        const word = value.trim().toLowerCase();
        if (/^entry\.\d+$/.test(key) && KEYS.includes(word) && !map[word]) map[word] = key;
      });
      if (!map.name) return warn("the pre-filled link has no answer called name. Fill every box with its word (README, step 3).");
      ask.filter((k) => !map[k]).forEach((k) => console.warn(`Adhyayan sign-up form: your Google Form has no question filled with "${k}", so it will not be sent.`));
      return { kind: "google", url: u.origin + u.pathname.replace(/\/[^/]*$/, "/formResponse"), map };
    }
    return { kind: "post", url: u.href };
  }
  const target = readTarget();

  /* ---------- Sending, with a retry for when the phone is offline ---------- */
  let memory = null; // used only if the browser will not save the waiting details
  let busy = false;
  const state = () => { const v = store.get("register", null); return v && typeof v === "object" ? v : {}; };

  async function post(payload) {
    if (target.kind === "google") {
      const body = new URLSearchParams();
      Object.entries(target.map).forEach(([key, entry]) => { if (payload[key] !== undefined) body.set(entry, String(payload[key])); });
      // Google does not let a web page read its answer, so reaching the network counts as sent
      await fetch(target.url, { method: "POST", mode: "no-cors", body, keepalive: true });
      return "sent";
    }
    const res = await fetch(target.url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ ...extra, ...payload }), keepalive: true });
    if (res.ok) return "sent";
    return res.status >= 500 || res.status === 429 ? "retry" : "refused";
  }

  async function flush() {
    const pending = state().pending || memory;
    if (!target || !pending || busy || navigator.onLine === false) return;
    busy = true;
    try {
      const result = await post(pending);
      if (result === "retry") return;
      if (result === "refused") console.warn("Adhyayan sign-up form: the form service refused the details. Check the link in data.js.");
      memory = null;
      store.set("register", { done: Date.now(), result }); // the student's details are not kept
    } catch { /* offline or blocked: it is tried again next time the app opens */ } finally { busy = false; }
  }
  function submit(payload) {
    if (!target) return;
    memory = payload;
    store.set("register", { pending: payload });
    flush();
  }

  /* ---------- The extra questions in the sign-up ---------- */
  const consentText = () => (typeof cfg.consent === "string" && cfg.consent.trim()) ||
    `I agree to share my name, exam and the details above with ${(typeof SITE !== "undefined" && SITE.sharedBy) || "the owner of this site"}.`;
  const label = (key) => FIELDS[key].label + (required.has(key) ? "" : " (optional)");

  function paint() {
    const box = $("setupExtra");
    box.hidden = !target;
    $("setupNote").textContent = target ? "Your progress stays on this device. No account or password. Your sign-up details are sent once, when you finish."
      : "Your profile is saved only on this device. No account or password.";
    if (!target) return;
    Object.keys(FIELDS).forEach((key) => {
      const row = box.querySelector(`[data-ask="${key}"]`);
      row.hidden = !ask.includes(key);
      row.firstChild.textContent = label(key) + " ";
    });
    $("consentText").textContent = consentText();
  }

  // Checks the sign-up answers. Returns { error, field } to show, or { details } to keep.
  function check(form) {
    if (!target) return { details: {} };
    const details = {};
    for (const key of ask) {
      const input = form.elements[key];
      const value = input.value.trim().replace(/\s+/g, " ");
      if (!value && required.has(key)) return { error: FIELDS[key].empty, field: input };
      if (value && !FIELDS[key].test(value)) return { error: FIELDS[key].bad, field: input };
      details[key] = value;
    }
    if (!form.elements.consent.checked) return { error: "Tick the box to agree before you continue.", field: form.elements.consent };
    return { details };
  }

  window.addEventListener("online", flush);
  flush();

  App.register = { get enabled() { return !!target; }, paint, check, submit, flush };
})();
