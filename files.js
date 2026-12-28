/* PDFs you add to a paper. The files live in this browser's own storage, so they stay on this device. */
"use strict";
(() => {
  const { toast } = App;
  const DB = "adhyayan-files", STORE = "pdfs";
  const MAX = 100 * 1024 * 1024; // one file
  const supported = (() => { try { return !!window.indexedDB; } catch { return false; } })();

  let opening = null;
  const db = () => opening ||= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); opening = null; };
      resolve(request.result);
    };
    request.onerror = () => { opening = null; reject(request.error); };
    request.onblocked = () => { opening = null; reject(new Error("blocked")); };
  });
  const run = async (mode, work) => {
    const base = await db();
    return new Promise((resolve, reject) => {
      const tx = base.transaction(STORE, mode);
      let result;
      Promise.resolve(work(tx.objectStore(STORE))).then((v) => { result = v; }, reject);
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("aborted"));
    });
  };
  const wrap = (request) => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });

  const newId = () => `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const isPdfName = (name) => /\.pdf$/i.test(name || "");
  const readable = (bytes) => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(bytes >= 10485760 ? 0 : 1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  // A real PDF starts with "%PDF-" (phones sometimes give no type at all, so the name and the first bytes decide)
  async function looksLikePdf(file) {
    if (file.type && file.type !== "application/pdf" && !isPdfName(file.name)) return false;
    if (!file.type && !isPdfName(file.name)) return false;
    try { return (await file.slice(0, 1024).text()).includes("%PDF-"); } catch { return false; }
  }

  // Saves one file. Resolves { ok, id } or { ok: false, why }.
  async function add(subject, file, { title = "", type = "" } = {}) {
    if (!supported) return { ok: false, why: "storage" };
    if (!(await looksLikePdf(file))) return { ok: false, why: "type" };
    if (file.size > MAX) return { ok: false, why: "big" };
    if (!file.size) return { ok: false, why: "empty" };
    const id = newId();
    try {
      await run("readwrite", (store) => wrap(store.put(file, id)));
    } catch (error) {
      return { ok: false, why: error?.name === "QuotaExceededError" ? "space" : "storage" };
    }
    const clean = (title || file.name.replace(/\.pdf$/i, "")).replace(/[_]+/g, " ").trim();
    const saved = App.addPdf({ id, subject, type: type || "My PDFs", title: clean, name: file.name, size: file.size });
    if (!saved.ok) { await remove(id); return { ok: false, why: saved.why === "full" ? "full" : "storage" }; }
    try { navigator.storage?.persist?.(); } catch { /* the browser decides */ }
    return { ok: true, id };
  }

  const blob = async (id) => {
    if (!supported) return null;
    try {
      const found = await run("readonly", (store) => wrap(store.get(id)));
      return found ? new Blob([found], { type: "application/pdf" }) : null;
    } catch { return null; }
  };
  async function remove(id) {
    if (!supported) return;
    try { await run("readwrite", (store) => wrap(store.delete(id))); } catch { /* nothing to remove */ }
  }
  // Which saved PDFs still have their file here
  async function present() {
    if (!supported) return new Set();
    try { return new Set(await run("readonly", (store) => wrap(store.getAllKeys()))); } catch { return new Set(); }
  }

  const gone = () => toast("This PDF is no longer stored on this device. Delete it and add it again.");

  /* ---------- The name a saved file gets: its own name plus the suffix from data.js, before the extension ---------- */
  function named(name) {
    const clean = String(name || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 150) || "File";
    const tag = typeof SITE.downloadSuffix === "string" ? SITE.downloadSuffix.trim() : "-SHIv";
    if (!tag) return clean;
    const ext = (clean.match(/\.(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{1,5}$/) || [""])[0];
    const base = clean.slice(0, clean.length - ext.length).trim();
    return base.toLowerCase().endsWith(tag.toLowerCase()) ? clean : `${base}${tag}${ext}`;
  }
  const keep = (blob, name) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 15000);
  };

  // A Drive file can only be saved under a new name when this page fetches it itself, which Google allows with the API key from data.js
  const canRename = (drive) => !!(SITE.apiKey && drive?.id && ["file", "document", "spreadsheets", "presentation"].includes(drive.kind));
  async function saveDrive({ drive, title }) {
    const key = encodeURIComponent(SITE.apiKey);
    const base = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(drive.id)}`;
    const headers = drive.resourceKey ? { "X-Goog-Drive-Resource-Keys": `${drive.id}/${drive.resourceKey}` } : {};
    const get = async (url) => { const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`Google Drive replied ${r.status}`); return r; };
    toast("Getting your file…");
    try {
      const meta = await (await get(`${base}?fields=name,mimeType&supportsAllDrives=true&key=${key}`)).json();
      const made = /^application\/vnd\.google-apps\.(document|spreadsheet|presentation)$/.exec(meta.mimeType || "");
      const asType = made && { document: "application/pdf", spreadsheet: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", presentation: "application/pdf" }[made[1]];
      const ext = made ? (made[1] === "spreadsheet" ? ".xlsx" : ".pdf") : "";
      const response = await get(made ? `${base}/export?mimeType=${encodeURIComponent(asType)}&key=${key}` : `${base}?alt=media&supportsAllDrives=true&key=${key}`);
      if (Number(response.headers.get("content-length")) > 150 * 1024 * 1024) throw new Error("too big");
      const name = (meta.name || title || "File") + (ext && !meta.name?.toLowerCase().endsWith(ext) ? ext : "");
      keep(await response.blob(), named(name));
      toast("File saved");
      return true;
    } catch (error) {
      console.warn(error);
      toast("Could not rename that file, so Google Drive is sending it with its own name.");
      return false;
    }
  }

  // Opens in the preview window with a link to open it on its own page
  let shown = "";
  async function open(item) {
    const file = await blob(item.id);
    if (!file) return gone();
    release();
    shown = URL.createObjectURL(file);
    App.library.showPdf(item, shown);
  }
  function release() { if (shown) { URL.revokeObjectURL(shown); shown = ""; } }

  async function save(item) {
    const file = await blob(item.id);
    if (!file) return gone();
    keep(file, named(/\.pdf$/i.test(item.pdf?.name || "") ? item.pdf.name : `${item.title}.pdf`));
    toast("PDF saved");
  }

  App.files = { supported, MAX, add, blob, remove, present, open, save, release, readable, named, canRename, saveDrive };
})();
