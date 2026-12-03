/* The focus room: a full-screen study space with a moving scene, real recorded sound and a timer */
"use strict";
(() => {
  const { $, el, icon, store, byId, pad } = App;
  const room = $("room"), canvas = $("roomCanvas"), video = $("roomVideo"), root = document.documentElement;
  const MEDIA = typeof FOCUS_MEDIA === "object" && FOCUS_MEDIA ? FOCUS_MEDIA : {}; // your own clips, see data.js
  const broken = new Set(); // clips that failed to load
  const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const unit = (v, fallback) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
  let isOpen = false;

  /* ---------- What the room is made of ---------- */
  // Recorded sounds live in the sounds folder. "synth" is the drawn-by-code sound used if a file can't be loaded.
  const SOUNDS = {
    rainWindow: { label: "Rain on glass", file: "rain_window", synth: "rain" },
    rainRoof: { label: "Rain on a roof", file: "rain_roof", synth: "rain" },
    rainLeaves: { label: "Rain on leaves", file: "rain_leaves", synth: "rain" },
    thunder: { label: "Distant thunder", file: "thunder", shot: true },
    fireCamp: { label: "Campfire", file: "fire_camp", synth: "fire" },
    fireplace: { label: "Fireplace", file: "fireplace_indoor", synth: "fire" },
    ocean: { label: "Ocean shore", file: "ocean_shore", synth: "waves" },
    wind: { label: "Wind in trees", file: "wind_trees", synth: "wind" },
    crickets: { label: "Night crickets", file: "crickets_night", synth: "crickets" },
    birds: { label: "Morning birds", file: "birds_morning" },
    stream: { label: "Small stream", file: "stream_small" },
    cafe: { label: "Café murmur", file: "cafe_murmur" },
    hum: { label: "Deep hum", synth: "hum" },
    brown: { label: "Brown noise", synth: "brown" }
  };
  const VIDEO_SCENES = [
    { id: "tokyo", name: "Neon rain", note: "A rainy Tokyo street, from a window", accent: "#86e4ff", video: "scenes/tokyo.mp4", mix: { rainWindow: .8, thunder: .25 } },
    { id: "nyc", name: "Skyline rain", note: "Rain over the city, lamp on", accent: "#ffc674", video: "scenes/nyc.mp4", mix: { rainRoof: .72, thunder: .3 } },
    { id: "autumn", name: "Autumn porch", note: "A lantern on a log cabin porch", accent: "#ffb45e", video: "scenes/autumn.mp4", mix: { rainLeaves: .78, wind: .2 } },
    { id: "garden", name: "Zen garden", note: "Cherry blossom and a koi pond", accent: "#ffb8d2", video: "scenes/garden.mp4", mix: { rainLeaves: .5, stream: .35, birds: .14 } },
    { id: "winter", name: "Snowy cabin", note: "A quiet winter night by the lake", accent: "#bcd9ff", video: "scenes/winter.mp4", mix: { fireplace: .55, wind: .45 } }
  ];
  const LIVE_MIX = {
    fire: { fireCamp: .85, crickets: .3 },
    ocean: { ocean: .85, wind: .12 },
    aurora: { wind: .6, hum: .2 },
    space: { hum: .75, brown: .22 }
  };
  const SCENES = [...VIDEO_SCENES, ...Scenes.list.map((s) => ({ ...s, note: "Drawn live on your screen", live: true, mix: LIVE_MIX[s.id] || {} }))];
  const sceneOf = (id) => SCENES.find((s) => s.id === id) || SCENES[0];
  const clipOf = (scene) => { const v = MEDIA[scene.id]?.video || scene.video; return v && !broken.has(v) ? v : null; };

  /* ---------- Your choices, kept on this device ---------- */
  function prefs() {
    const saved = store.get("room", {});
    const p = isObject(saved) ? saved : {};
    return {
      scene: sceneOf(p.scene).id,
      volume: unit(p.volume, .8),
      muted: p.muted === true,
      motion: typeof p.motion === "boolean" ? p.motion : !App.calm(),
      small: p.small === true,
      dim: unit(p.dim, .18),
      sounds: isObject(p.sounds) ? p.sounds : {}
    };
  }
  const save = (changes) => store.set("room", { ...prefs(), ...changes });
  const ownSound = (id) => { const src = MEDIA[id]?.sound; return src && !broken.has(src) ? src : null; };
  // The sounds playing in a scene: your own mix if you changed it, otherwise the scene's usual one
  function mixFor(id) {
    const saved = prefs().sounds[id];
    if (isObject(saved)) {
      const mix = {};
      for (const [name, level] of Object.entries(saved)) if ((SOUNDS[name] || name === "own") && Number.isFinite(level)) mix[name] = unit(level, 0);
      if (ownSound(id) || !("own" in mix)) return mix;
      delete mix.own;
      return mix;
    }
    return ownSound(id) ? { own: .8 } : { ...sceneOf(id).mix };
  }
  const labelOf = (name) => name === "own" ? "Your recording" : SOUNDS[name]?.label || name;

  /* ---------- Sound ---------- */
  const Sound = (() => {
    let ctx = null, master = null, worker = null, noWorker = false, active = false, wanted = {}, own = null;
    let volume = .8, muted = false, restTimer, strikeTimer, onStrike = null;
    const buffers = new Map(), waiting = new Map(), playing = new Map(), tracks = new Map(), shots = new Set();
    const loudness = (v) => Math.pow(v, 1.6);
    function glide(param, value, seconds) {
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(value, ctx.currentTime, seconds / 3);
    }
    // "playback" lets iPhones play even with the silent switch on; muted leaves other apps' music alone
    const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older phone */ } };

    function wake() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      session(muted ? "ambient" : "playback");
      if (!ctx) {
        ctx = new Context();
        master = ctx.createGain();
        master.gain.value = 0;
        const guard = ctx.createDynamicsCompressor(); // stops layered sounds from distorting
        guard.threshold.value = -9; guard.knee.value = 8; guard.ratio.value = 8;
        master.connect(guard);
        guard.connect(ctx.destination);
      }
      clearTimeout(restTimer);
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      return true;
    }

    // Recordings are downloaded once, decoded, and kept for the rest of the visit
    const decode = (bytes) => new Promise((resolve, reject) => {
      const started = ctx.decodeAudioData(bytes, resolve, reject); // older Safari wants callbacks
      if (started?.then) started.then(resolve, reject);
    });
    async function recording(file) {
      const response = await fetch(`sounds/${file}.m4a`);
      if (!response.ok) throw new Error(`Could not load ${file}`);
      return decode(await response.arrayBuffer());
    }
    // The built-in made-up version, built in the background so the screen never stutters
    function buildHere(name) {
      setTimeout(() => {
        const job = waiting.get(name);
        if (!job) return;
        try { job.resolve(SoundLab.make(name)); } catch (error) { job.reject(error); }
        waiting.delete(name);
      }, 60);
    }
    function synth(name) {
      return new Promise((resolve, reject) => {
        waiting.set(name, { resolve, reject });
        if (!worker && !noWorker) {
          try {
            worker = new Worker("soundlab.js");
            worker.onmessage = ({ data }) => {
              const asked = waiting.get(data.name);
              waiting.delete(data.name);
              if (data.error) asked?.reject(new Error(data.error));
              else asked?.resolve(data);
            };
            worker.onerror = () => { noWorker = true; worker = null; [...waiting.keys()].forEach(buildHere); };
          } catch { noWorker = true; } // happens when the page is opened straight from a folder
        }
        if (worker) worker.postMessage({ name });
        else buildHere(name);
      }).then((data) => {
        const buffer = ctx.createBuffer(2, data.channels[0].length, data.rate);
        data.channels.forEach((samples, i) => buffer.getChannelData(i).set(samples));
        return buffer;
      });
    }
    function buffer(name) {
      if (!buffers.has(name)) {
        const info = SOUNDS[name];
        const job = (info.file ? recording(info.file) : Promise.reject(new Error("no file")))
          .catch((error) => {
            if (!info.synth) throw error;
            console.warn(`${info.label}: using the built-in sound instead`, error);
            return synth(info.synth);
          });
        job.catch(() => buffers.delete(name));
        buffers.set(name, job);
      }
      return buffers.get(name);
    }
    const busy = (name, on) => $("faders").querySelector(`[data-layer="${name}"]`)?.classList.toggle("busy", on);

    // Your own recording from the media folder (plays from the file, so long ones are fine)
    function updateOwn() {
      const level = active ? wanted.own || 0 : 0;
      tracks.forEach((track, src) => { if (src !== own || !level) track.audio.pause(); });
      if (!own || !level) return;
      let track = tracks.get(own);
      if (!track) {
        const src = own, audio = new Audio(src), gain = ctx.createGain();
        audio.loop = true;
        ctx.createMediaElementSource(audio).connect(gain);
        gain.connect(master);
        audio.addEventListener("error", () => { broken.add(src); if (isOpen) playScene(); });
        track = { audio, gain };
        tracks.set(src, track);
      }
      glide(track.gain.gain, loudness(level), .3);
      track.audio.play().catch(() => {});
    }

    // Thunder is not a loop: it rolls in now and then, a moment after the lightning
    function planStrike(first) {
      clearTimeout(strikeTimer);
      strikeTimer = 0;
      if (!active || !(wanted.thunder > 0)) return;
      strikeTimer = setTimeout(() => strike(), first ? 5000 + Math.random() * 6000 : 28000 + Math.random() * 45000);
    }
    async function strike() {
      strikeTimer = 0;
      const level = active ? wanted.thunder || 0 : 0;
      if (!level) return;
      let sound;
      try { sound = await buffer("thunder"); }
      catch (error) { console.warn("Thunder could not be loaded", error); return planStrike(false); }
      if (!active || !wanted.thunder) return;
      const size = .65 + Math.random() * .35, delay = 1.3 + Math.random() * 2.2;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = sound;
      source.playbackRate.value = .93 + Math.random() * .14;
      gain.gain.value = loudness(Math.min(1, level * size));
      source.connect(gain);
      gain.connect(master);
      source.start(ctx.currentTime + delay);
      shots.add(source);
      source.onended = () => shots.delete(source);
      onStrike?.(size); // the lightning comes first
      planStrike(false);
    }

    async function update(name) {
      if (name === "own") return updateOwn();
      if (name === "thunder") {
        const level = active ? wanted.thunder || 0 : 0;
        if (level > 0 && !strikeTimer) planStrike(true);
        if (level <= 0) { clearTimeout(strikeTimer); strikeTimer = 0; }
        if (level > 0) buffer("thunder").catch(() => {}); // ready before the first rumble
        return;
      }
      const level = active ? wanted[name] || 0 : 0;
      const now = playing.get(name);
      if (now) {
        if (level > 0) return glide(now.gain.gain, loudness(level), .3);
        playing.delete(name);
        glide(now.gain.gain, 0, .4);
        now.source.stop(ctx.currentTime + .7);
        return;
      }
      if (level <= 0 || !SOUNDS[name]) return;
      let sound;
      busy(name, true);
      try { sound = await buffer(name); }
      catch (error) { console.warn(`${labelOf(name)} could not be loaded`, error); return; }
      finally { busy(name, false); }
      const latest = active ? wanted[name] || 0 : 0;
      if (!latest || playing.has(name)) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = sound;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(master);
      source.start(0, Math.random() * sound.duration); // a different starting point each visit
      glide(gain.gain, loudness(latest), 1.5);
      playing.set(name, { source, gain });
    }

    function applyVolume() {
      if (!ctx) return;
      session(muted ? "ambient" : "playback");
      if (active) glide(master.gain, muted ? 0 : loudness(volume), .35);
    }

    return {
      play(mix, recording) {
        if (!wake()) return;
        active = true;
        wanted = { ...mix };
        own = recording;
        applyVolume();
        new Set([...Object.keys(wanted), ...playing.keys(), "own", "thunder"]).forEach(update);
      },
      layer(name, level) { wanted[name] = level; if (active) update(name); },
      volume(level, quiet) { volume = level; muted = quiet; applyVolume(); },
      resume() { if (active) wake(); },
      stop() {
        if (!ctx) return;
        active = false;
        glide(master.gain, 0, .4);
        clearTimeout(restTimer);
        clearTimeout(strikeTimer);
        strikeTimer = 0;
        restTimer = setTimeout(() => {
          playing.forEach((p) => p.source.stop());
          playing.clear();
          shots.forEach((s) => { try { s.stop(); } catch { /* already finished */ } });
          shots.clear();
          tracks.forEach((t) => t.audio.pause());
          ctx.suspend().catch(() => {});
          session("auto");
        }, 600);
      },
      // A soft three-note bell at the end of a round
      chime() {
        if (!ctx || prefs().muted) return;
        ctx.resume().then(() => {
          [[523.25, 0], [783.99, .32], [1046.5, .64]].forEach(([note, delay]) => {
            [[1, .15], [2.01, .05], [3.02, .018]].forEach(([multiple, size]) => {
              const osc = ctx.createOscillator(), gain = ctx.createGain(), at = ctx.currentTime + delay;
              osc.frequency.value = note * multiple;
              gain.gain.setValueAtTime(0, at);
              gain.gain.linearRampToValueAtTime(size, at + .015);
              gain.gain.exponentialRampToValueAtTime(.0001, at + 2.2 / multiple);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(at);
              osc.stop(at + 2.3);
            });
          });
          if (!active) setTimeout(() => !active && ctx.suspend().catch(() => {}), 3200);
        }).catch(() => {});
      },
      strike,
      set onStrike(fn) { onStrike = fn; },
      status: () => ({ context: ctx?.state || "none", active, layers: [...playing.keys()], thunder: strikeTimer !== 0 || shots.size > 0,
        volume: master?.gain.value ?? 0, loaded: [...buffers.keys()] })
    };
  })();

  /* ---------- The moving picture ---------- */
  let renderer = null, tried = false, breeze = 0, switchTimer;
  function beforeFrame(env, dt) {
    breeze += dt;
    env.flash = 0;
    const target = .45 + .3 * Math.sin(breeze * .31) * Math.sin(breeze * .13 + 1);
    env.gust += (target - env.gust) * Math.min(1, dt * 2);
  }
  function painter() {
    if (!tried) {
      tried = true;
      try { renderer = Scenes.create(canvas, { beforeFrame }); } catch (error) { console.warn("Moving scenes unavailable", error); }
    }
    return renderer;
  }
  function showScene() {
    if (!isOpen) return;
    const { scene: id, motion } = prefs();
    const scene = sceneOf(id), clip = clipOf(scene);
    video.hidden = !clip;
    if (clip) {
      if (video.getAttribute("src") !== clip) { video.classList.remove("live"); video.src = clip; }
      if (motion) video.play().catch(() => {});
      else { video.pause(); video.classList.remove("live"); }
    } else if (video.hasAttribute("src")) {
      video.pause();
      video.classList.remove("live");
      video.removeAttribute("src");
      video.load();
    }
    const draw = !clip && scene.live ? painter() : null;
    canvas.hidden = !draw;
    if (!draw) return renderer?.pause(); // the still picture underneath stays visible
    if (!draw.show(id)) { canvas.hidden = true; return draw.pause(); }
    if (motion && !document.hidden) draw.play();
    else draw.pause();
  }
  video.addEventListener("playing", () => video.classList.add("live"));
  video.addEventListener("error", () => { const src = video.getAttribute("src"); if (src) { broken.add(src); showScene(); } });
  function playScene() {
    const { scene } = prefs();
    Sound.play(mixFor(scene), ownSound(scene));
    if (isOpen && !$("soundPanel").hidden) paintSound();
  }
  function dressRoom() {
    const scene = sceneOf(prefs().scene);
    room.style.setProperty("--accent", scene.accent);
    room.dataset.scene = scene.id;
    $("roomPoster").src = `scenes/${scene.id}.jpg`;
    $("roomCaption").replaceChildren(el("b", {}, scene.name), el("span", {}, scene.note));
    $("sceneTiles").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scene === scene.id)));
  }
  function setScene(id) {
    save({ scene: id });
    if (isOpen) {
      playScene(); // straight from the tap, so phones allow the sound
      room.classList.add("switching");
      clearTimeout(switchTimer);
      switchTimer = setTimeout(() => {
        dressRoom();
        showScene();
        room.classList.remove("switching");
      }, 320);
    }
    App.render();
  }
  // Lightning: a quick pale flash over the picture, matched to the thunder that follows
  Sound.onStrike = (size) => {
    if (!isOpen || App.calm() || prefs().muted || !$("roomBolt").animate) return;
    $("roomBolt").animate([
      { opacity: 0 }, { opacity: .5 * size, offset: .05 }, { opacity: .08, offset: .14 },
      { opacity: .38 * size, offset: .22 }, { opacity: 0 }
    ], { duration: 900, easing: "ease-out" });
  };

  /* ---------- Full screen, landscape and staying awake ---------- */
  const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const askFull = root.requestFullscreen || root.webkitRequestFullscreen;
  const isPhone = () => window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
  let side = 1, leftFullAt = 0, wakeLock = null, hintTimer;

  async function enterFull() {
    try {
      if (askFull && !fullElement()) await askFull.call(root, { navigationUI: "hide" });
      if (isPhone()) await screen.orientation?.lock?.("landscape"); // Android; iPhone is turned by fit()
    } catch { /* not allowed here: the room still fills the page */ }
  }
  function exitFull() {
    try { screen.orientation?.unlock?.(); } catch { /* nothing was locked */ }
    if (!fullElement()) return;
    const leave = document.exitFullscreen || document.webkitExitFullscreen;
    Promise.resolve(leave.call(document)).catch(() => {});
  }
  // A phone held upright gets the room turned on its side
  function fit() {
    if (!isOpen) return;
    const turned = isPhone() && window.innerHeight > window.innerWidth;
    room.classList.toggle("turned", turned);
    room.classList.toggle("turn-left", turned && side < 0);
    if (turned) {
      room.style.setProperty("--long", `${window.innerHeight}px`);
      room.style.setProperty("--short", `${window.innerWidth}px`);
    }
    $("roomFlip").hidden = !turned;
    if (renderer && !prefs().motion) renderer.draw();
  }
  function hint(text) {
    $("roomHint").textContent = text;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => ($("roomHint").textContent = ""), 4200);
  }
  function paintFull() {
    const on = !!fullElement();
    $("roomFull").hidden = !askFull;
    $("roomFull").setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
    $("roomFull").replaceChildren(icon(on ? "shrink" : "expand"));
  }
  async function stayAwake() {
    try {
      const lock = await navigator.wakeLock?.request("screen");
      if (!isOpen) return lock?.release();
      wakeLock = lock;
    } catch { /* battery saver or old browser */ }
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach((type) => document.addEventListener(type, () => {
    paintFull();
    if (!fullElement()) {
      leftFullAt = Date.now();
      try { screen.orientation?.unlock?.(); } catch { /* nothing was locked */ }
      if (isOpen) wakeHud();
    }
    fit();
  }));
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 250));
  document.addEventListener("visibilitychange", () => {
    if (!isOpen) return;
    if (document.hidden) { renderer?.pause(); video.pause(); return; }
    Sound.resume();
    showScene();
    stayAwake();
  });

  /* ---------- Controls that fade away ---------- */
  let idleTimer, tabbing = false; // someone moving around with the Tab key keeps the controls
  function wakeHud() {
    room.classList.remove("idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      const needed = !App.timer.read().endsAt || panelOpen() || !$("roomDone").hidden || tabbing;
      if (needed) wakeHud();
      else room.classList.add("idle");
    }, 4000);
  }
  ["pointermove", "pointerdown", "focusin"].forEach((type) => room.addEventListener(type, wakeHud));
  ["pointerdown", "pointermove"].forEach((type) => room.addEventListener(type, () => (tabbing = false)));
  // On a touch screen, the first tap on a faded screen only brings the controls back
  let wakingTap = false;
  room.addEventListener("pointerdown", (e) => { wakingTap = e.pointerType !== "mouse" && room.classList.contains("idle"); }, true);
  room.addEventListener("keydown", () => { wakingTap = false; }, true);
  room.addEventListener("click", (e) => { if (wakingTap) { wakingTap = false; e.preventDefault(); e.stopPropagation(); } }, true);
  room.addEventListener("keydown", (e) => { if (e.key === "Tab") tabbing = true; });

  /* ---------- The timer face ---------- */
  // Digits drawn for the room, so they look the same on every device, even offline
  const GLYPHS = [
    "M20 6H40Q54 6 54 20V80Q54 94 40 94H20Q6 94 6 80V20Q6 6 20 6Z",
    "M15 22L34 6V94",
    "M6 22Q6 6 22 6H39Q54 6 54 21V31Q54 41 45 47L17 66Q6 73 6 83V94H54",
    "M7 14Q12 6 23 6H39Q54 6 54 21V36Q54 50 39 50H24M39 50Q54 50 54 64V79Q54 94 39 94H23Q12 94 7 86",
    "M43 94V6L6 68H56",
    "M51 6H10L8 48Q15 41 27 41H39Q54 41 54 56V79Q54 94 39 94H23Q12 94 7 86",
    "M50 13Q45 6 35 6H23Q6 6 6 23V79Q6 94 21 94H39Q54 94 54 79V63Q54 48 39 48H21Q6 48 6 63",
    "M6 6H54L22 94",
    "M21 6H39Q52 6 52 19V35Q52 48 39 48H21Q8 48 8 35V19Q8 6 21 6ZM21 48H39Q54 48 54 62V80Q54 94 39 94H21Q6 94 6 80V62Q6 48 21 48Z",
    "M10 87Q15 94 25 94H37Q54 94 54 77V21Q54 6 39 6H21Q6 6 6 21V37Q6 52 21 52H39Q54 52 54 37"
  ];
  function glyph(character) {
    const span = el("span", { "aria-hidden": "true", class: character === ":" ? "colon" : "digit" });
    span.innerHTML = character === ":"
      ? '<svg viewBox="0 0 24 100"><path d="M12 33v.1M12 69v.1"/></svg>'
      : `<svg viewBox="0 0 60 100"><path d="${GLYPHS[character]}"/></svg>`;
    return span;
  }
  function paintDigits(text) {
    const box = $("roomDigits");
    const before = box.dataset.text || "";
    if (before === text) return;
    if (before.length !== text.length) box.replaceChildren(...[...text].map(glyph));
    else [...text].forEach((c, i) => { if (before[i] !== c) box.children[i].replaceWith(glyph(c)); });
    box.dataset.text = text;
  }

  const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  function paint(t, left, text) {
    if (!isOpen) return;
    const total = App.timer.length(t), done = 1 - left / total, running = !!t.endsAt;
    paintDigits(text);
    $("roomDigits").setAttribute("aria-label", `${count(Math.floor(left / 60), "minute")} ${count(left % 60, "second")} left`);
    $("roomArc").style.strokeDashoffset = String(100 - done * 100);
    $("roomHead").style.transform = `rotate(${done * 360}deg)`;
    room.dataset.mode = t.mode;
    room.classList.toggle("running", running);

    // during a break the ring swells and settles every five seconds, to breathe along with
    const breath = t.mode === "break" && running ? (Math.floor((total - left) / 5) % 2 ? "out" : "in") : "";
    if (breath) room.dataset.breath = breath; else delete room.dataset.breath;
    const mode = t.mode === "break" ? (running ? `Breathe ${breath}` : "Break") : running ? "Focus" : left < total ? "Paused" : "Ready";
    if ($("roomMode").textContent !== mode) $("roomMode").textContent = mode;
    const subject = byId.get(t.subject)?.name || "";
    $("roomSubject").textContent = t.mode === "break" ? "Rest your eyes" : subject;
    $("roomGoal").textContent = t.mode === "break" ? "Stand up, stretch and drink some water." : t.goal || "";

    const label = running ? "Pause" : left < total ? "Resume" : t.mode === "focus" ? "Start" : "Start break";
    const play = $("roomPlay");
    if (play.dataset.label !== label) {
      play.dataset.label = label;
      play.replaceChildren(icon(running ? "pause" : "play"), el("span", {}, label));
    }
    const now = new Date();
    $("roomClock").textContent = `${now.getHours() % 12 || 12}:${pad(now.getMinutes())} ${now.getHours() < 12 ? "am" : "pm"}`;
    const today = App.timer.today();
    $("roomToday").textContent = today.sessions ? `${count(today.sessions, "round")}, ${count(today.min, "minute")} today` : "First round of the day";
    const dots = Math.max(4, Math.min(12, today.sessions + 1));
    if ($("roomDots").children.length !== dots) $("roomDots").replaceChildren(...Array.from({ length: dots }, () => el("i")));
    [...$("roomDots").children].forEach((dot, i) => dot.classList.toggle("on", i < today.sessions));
  }

  /* ---------- The drawer: scenes and sound ---------- */
  // A slider that still works when the room is turned on its side
  function fader(name, label, value, change) {
    const bar = el("div", { class: "fader", role: "slider", tabindex: "0", "aria-label": label, "aria-valuemin": "0", "aria-valuemax": "100" },
      el("i", { class: "fill" }), el("i", { class: "knob" }));
    const set = (next, tell) => {
      value = Math.min(1, Math.max(0, Math.round(next * 100) / 100));
      bar.style.setProperty("--v", value);
      bar.setAttribute("aria-valuenow", String(Math.round(value * 100)));
      bar.setAttribute("aria-valuetext", `${Math.round(value * 100)}%`);
      if (tell) change(value);
    };
    const follow = (e) => {
      const box = bar.getBoundingClientRect();
      const turned = room.classList.contains("turned");
      const along = !turned ? (e.clientX - box.left) / box.width
        : side > 0 ? (e.clientY - box.top) / box.height : (box.bottom - e.clientY) / box.height;
      set(along, true);
    };
    bar.addEventListener("pointerdown", (e) => { e.preventDefault(); bar.setPointerCapture(e.pointerId); follow(e); });
    bar.addEventListener("pointermove", (e) => { if (bar.hasPointerCapture(e.pointerId)) follow(e); });
    bar.addEventListener("keydown", (e) => {
      const step = { ArrowRight: .05, ArrowUp: .05, ArrowLeft: -.05, ArrowDown: -.05, Home: -1, End: 1 }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      set(value + step, true);
    });
    set(value, false);
    return el("div", { class: "fader-row", "data-layer": name }, el("span", { "aria-hidden": "true" }, label), bar);
  }

  function paintScenes() {
    const { scene, motion, dim } = prefs();
    $("sceneTiles").replaceChildren(...SCENES.map((s) => el("button", { type: "button", class: "tile", "data-scene": s.id,
      "aria-pressed": String(s.id === scene), onclick: () => setScene(s.id) },
      el("img", { src: `scenes/${s.id}.jpg`, alt: "", loading: "lazy" }),
      el("span", {}, s.name, el("small", {}, clipOf(s) ? "Video" : "Live")))));
    $("motionToggle").checked = motion;
    $("dimBox").replaceChildren(fader("dim", "Dim the scene", dim / .7, (v) => { save({ dim: v * .7 }); paintDim(); }));
  }
  const paintDim = () => { $("roomDim").style.opacity = String(prefs().dim); };

  const setMix = (scene, mix) => { const p = prefs(); save({ sounds: { ...p.sounds, [scene]: mix } }); };
  function setLayer(name, level) {
    const { scene } = prefs();
    setMix(scene, { ...mixFor(scene), [name]: level });
    Sound.layer(name, level);
  }
  function addLayer(name) {
    const { scene } = prefs();
    setMix(scene, { ...mixFor(scene), [name]: .55 });
    Sound.layer(name, .55);
    paintSound();
    $("faders").querySelector(`[data-layer="${name}"] .fader`)?.focus({ preventScroll: true });
  }
  function removeLayer(name) {
    const { scene } = prefs(), mix = mixFor(scene);
    delete mix[name];
    setMix(scene, mix);
    Sound.layer(name, 0);
    paintSound();
    ($("faders").querySelector(".fader-row:not([data-layer=master]) .fader") || $("faders").querySelector(".fader"))?.focus({ preventScroll: true });
  }
  function paintSound() {
    const p = prefs(), mix = mixFor(p.scene);
    const rows = Object.entries(mix).map(([name, level]) => {
      const row = fader(name, labelOf(name), level, (v) => setLayer(name, v));
      row.append(el("button", { type: "button", class: "x", "aria-label": `Remove ${labelOf(name)}`, onclick: () => removeLayer(name) }, icon("close")));
      return row;
    });
    $("faders").replaceChildren(fader("master", "Volume", p.volume, (v) => { save({ volume: v, muted: false }); Sound.volume(v, false); paintMute(); }), ...rows);
    if (!rows.length) $("faders").append(el("p", { class: "empty" }, "Silent. Add a sound below."));
    const free = Object.keys(SOUNDS).filter((n) => !(n in mix));
    $("soundAdd").replaceChildren(...free.map((n) => el("button", { type: "button", class: "chip", onclick: () => addLayer(n) }, icon("plus"), SOUNDS[n].label)));
    $("soundAddHead").hidden = !free.length;
  }
  function paintMute() {
    const { muted } = prefs();
    $("roomMute").setAttribute("aria-pressed", String(muted));
    $("roomMute").replaceChildren(icon(muted ? "mute" : "sound"), el("span", {}, muted ? "Unmute" : "Mute"));
  }
  function toggleMute() {
    const { volume, muted } = prefs();
    save({ muted: !muted });
    Sound.volume(volume, !muted);
    Sound.resume();
    paintMute();
  }
  const panelOpen = () => !$("roomDrawer").hidden;
  function showPanel(id) {
    const open = !!id;
    $("roomDrawer").hidden = !open;
    room.classList.toggle("has-drawer", open);
    for (const [panel, button, tab] of [["scenePanel", "roomScenesBtn", "tabScenes"], ["soundPanel", "roomSoundBtn", "tabSound"]]) {
      $(panel).hidden = panel !== id;
      $(button).setAttribute("aria-expanded", String(panel === id));
      $(tab).setAttribute("aria-pressed", String(panel === id));
    }
    if (id === "scenePanel") paintScenes();
    if (id === "soundPanel") paintSound();
    wakeHud();
  }
  const togglePanel = (id) => showPanel($(id).hidden || !panelOpen() ? id : null);

  /* ---------- End of a round ---------- */
  function roundDone(finished) {
    Sound.chime();
    navigator.vibrate?.([200, 100, 200]);
    if (!isOpen) return;
    showPanel(null);
    const focus = finished.mode === "focus";
    const [minutes, rest] = App.timer.PRESETS[finished.preset];
    const subject = byId.get(finished.subject)?.name;
    $("doneTitle").textContent = focus ? "Round complete" : "Break over";
    $("doneText").textContent = focus
      ? `${minutes} minutes added${subject ? ` for ${subject}` : ""}. You have focused for ${count(App.timer.today().min, "minute")} today.`
      : "Ready for the next round?";
    $("doneNext").textContent = focus ? `Start ${rest} min break` : "Start next round";
    $("doneOther").textContent = focus ? "Skip the break" : "Leave room";
    $("roomDone").dataset.mode = finished.mode;
    $("roomDone").hidden = false;
    wakeHud();
    $("doneNext").focus({ preventScroll: true });
  }
  const closeDone = () => { $("roomDone").hidden = true; $("roomPlay").focus({ preventScroll: true }); };
  $("doneNext").addEventListener("click", () => { closeDone(); App.timer.start(); });
  $("doneOther").addEventListener("click", () => {
    if ($("roomDone").dataset.mode !== "focus") return close();
    closeDone();
    App.timer.skip();
    App.timer.start();
  });

  /* ---------- In and out ---------- */
  let opener = null, usualTint = null;
  // the phone's status bar goes dark with the room
  function tint(colour) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    if (colour) { usualTint = meta.content; meta.content = colour; }
    else if (usualTint) meta.content = usualTint;
  }
  const behind = () => [...document.body.children].filter((n) => n !== room && n.tagName !== "SCRIPT");
  function open({ start = false } = {}) {
    if (isOpen) return;
    isOpen = true;
    opener = document.activeElement;
    const p = prefs();
    // Sound and full screen are asked for first, while the tap still counts
    Sound.volume(p.volume, p.muted);
    playScene();
    $("lobbyVideo")?.pause();
    room.hidden = false;
    room.classList.add("arriving");
    room.classList.toggle("small", p.small);
    root.classList.add("in-room");
    tint("#05060f");
    behind().forEach((n) => (n.inert = true));
    let arrived = false;
    const arrive = () => {
      if (arrived || !isOpen) return;
      arrived = true;
      fit();
      room.classList.remove("arriving");
      if (room.classList.contains("turned")) hint("Turn your phone sideways");
    };
    enterFull().then(() => setTimeout(arrive, 120));
    setTimeout(arrive, 900);
    history.pushState({ ...history.state, room: true }, "");
    dressRoom();
    paintDim();
    paintFull();
    paintMute();
    showPanel(null);
    $("roomDone").hidden = true;
    fit();
    if (start) App.timer.start();
    else App.timer.paint();
    // one frame later, so the room appears at once while the scene gets ready
    requestAnimationFrame(() => setTimeout(showScene, 0));
    stayAwake();
    $("roomPlay").focus({ preventScroll: true });
    wakeHud();
  }
  function close({ fromBack = false } = {}) {
    if (!isOpen) return;
    isOpen = false;
    exitFull();
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    clearTimeout(idleTimer);
    clearTimeout(switchTimer);
    Sound.stop();
    renderer?.pause();
    video.pause();
    room.hidden = true;
    room.classList.remove("idle", "switching", "turned", "turn-left", "has-drawer");
    root.classList.remove("in-room");
    tint();
    behind().forEach((n) => (n.inert = false));
    if (!fromBack && history.state?.room) history.back();
    App.render();
    opener?.focus?.({ preventScroll: true });
  }
  window.addEventListener("popstate", () => close({ fromBack: true })); // the phone's back button

  $("roomExit").addEventListener("click", () => close());
  $("roomFull").addEventListener("click", () => (fullElement() ? exitFull() : enterFull()));
  $("roomFlip").addEventListener("click", () => { side = -side; fit(); });
  $("roomPlay").addEventListener("click", () => { Sound.resume(); App.timer.toggle(); wakeHud(); });
  $("roomReset").addEventListener("click", () => App.timer.reset());
  $("roomSkip").addEventListener("click", () => { $("roomDone").hidden = true; App.timer.skip(); });
  $("roomScenesBtn").addEventListener("click", () => togglePanel("scenePanel"));
  $("roomSoundBtn").addEventListener("click", () => togglePanel("soundPanel"));
  $("tabScenes").addEventListener("click", () => showPanel("scenePanel"));
  $("tabSound").addEventListener("click", () => showPanel("soundPanel"));
  $("drawerClose").addEventListener("click", () => { showPanel(null); $("roomPlay").focus({ preventScroll: true }); });
  $("roomMute").addEventListener("click", toggleMute);
  $("motionToggle").addEventListener("change", (e) => { save({ motion: e.target.checked }); showScene(); });
  $("soundReset").addEventListener("click", () => {
    const p = prefs(), sounds = { ...p.sounds };
    delete sounds[p.scene];
    save({ sounds });
    playScene();
    paintSound();
  });
  $("roomChrono").addEventListener("click", () => {
    const small = !prefs().small;
    save({ small });
    room.classList.toggle("small", small);
    $("roomChrono").setAttribute("aria-label", small ? "Make the timer bigger" : "Make the timer smaller");
  });
  // Tapping the scenery closes the drawer
  room.addEventListener("click", (e) => { if (e.target.isConnected && panelOpen() && !e.target.closest(".drawer, .dock, .chrono, .room-top")) showPanel(null); }); // a button the drawer just replaced still counts as inside it

  document.addEventListener("keydown", (e) => {
    if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    wakeHud();
    const onControl = e.target.closest?.("button, input, [role=slider]");
    const key = e.key.toLowerCase();
    if (key === "escape") {
      e.preventDefault();
      if (panelOpen()) showPanel(null);
      else if (fullElement()) exitFull();
      else if (Date.now() - leftFullAt > 700) close();
    } else if (key === " " && !onControl) { e.preventDefault(); App.timer.toggle(); }
    else if (key === "f") (fullElement() ? exitFull() : enterFull());
    else if (key === "m") toggleMute();
    else if (key === "s") togglePanel("scenePanel");
    else if (key === "a") togglePanel("soundPanel");
    else if ((key === "arrowright" || key === "arrowleft") && !e.target.closest?.("[role=slider]")) {
      e.preventDefault();
      const at = SCENES.findIndex((s) => s.id === prefs().scene);
      setScene(SCENES[(at + (key === "arrowright" ? 1 : SCENES.length - 1)) % SCENES.length].id);
    }
  });

  App.timer.watch(paint);
  $("heroFocus").addEventListener("click", () => open({ start: true }));
  $("startBtn").addEventListener("click", () => open({ start: true }));
  App.room = { open, close, roundDone, setScene, mixFor, prefs, sound: Sound.status, strike: Sound.strike, scenes: SCENES, sounds: SOUNDS,
    clipOf, get isOpen() { return isOpen; } };
})();
