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
  // group: music plays one track at a time. lp softens the top end so nothing hisses. g trims a recording that is louder than the rest.
  // loop: where a music track repeats (every track is built so the repeat cannot be heard).
  const SOUNDS = {
    piano: { group: "music", label: "Soft piano", note: "Slow and gentle", file: "music_piano", loop: [.12, 80.12] },
    lofi: { group: "music", label: "Lo-fi chords", note: "Warm, with a soft beat", file: "music_lofi", loop: [.12, 80.12] },
    pad: { group: "music", label: "Warm pad", note: "Slow, floating chords", file: "music_pad", loop: [.12, 80.12] },
    bowls: { group: "music", label: "Singing bowls", note: "Calm and spacious", file: "music_bowls", loop: [.12, 80.12] },
    bansuri: { group: "music", label: "Bansuri", note: "Flute over a tanpura", file: "music_bansuri", loop: [.12, 76.92] },
    kalimba: { group: "music", label: "Kalimba", note: "Soft plucks with an echo", file: "music_kalimba", loop: [.12, 76.92] },
    drone: { group: "music", label: "Space drone", note: "A low, wide drone", file: "music_drone", loop: [.12, 80.12] },
    rainWindow: { label: "Rain on glass", file: "rain_window", synth: "rain", lp: 4500, g: .9 },
    thunder: { label: "Distant thunder", file: "thunder", shot: true, g: .7 },
    fireplace: { label: "Fireplace", file: "fireplace_indoor", synth: "fire", lp: 3500 },
    ocean: { label: "Ocean shore", file: "ocean_shore", synth: "waves", lp: 3000, g: .85 },
    wind: { label: "Wind in trees", file: "wind_trees", synth: "wind", lp: 2200, g: .8 },
    crickets: { label: "Night crickets", file: "crickets_night", synth: "crickets", lp: 3500, g: .9 },
    birds: { label: "Morning birds", file: "birds_morning", lp: 6000, g: .55 },
    stream: { label: "Small stream", file: "stream_small", lp: 3200, g: .7 },
    brown: { label: "Brown noise", synth: "brown", g: .8 }
  };
  const isMusic = (name) => SOUNDS[name]?.group === "music";
  const MUSIC = Object.keys(SOUNDS).filter(isMusic);
  /* Four places, each made for one kind of work. Each starts with a sound mix chosen for it. */
  const VIDEO_SCENES = [
    { id: "tokyo", name: "Rainy window", note: "For study: lo-fi chords and rain on the glass", accent: "#86e4ff", video: "scenes/tokyo.mp4", mix: { lofi: .6, rainWindow: .4 } },
    { id: "garden", name: "Zen garden", note: "For calm: a bansuri over a tanpura, with a stream", accent: "#ffb8d2", video: "scenes/garden.mp4", mix: { bansuri: .65, stream: .18, birds: .06 } },
    { id: "winter", name: "Snowy cabin", note: "For reading: soft piano and a quiet fireplace", accent: "#bcd9ff", video: "scenes/winter.mp4", mix: { piano: .6, fireplace: .3, wind: .08 } }
  ];
  const LIVE_SCENES = { space: { note: "For deep focus: a slow, wide drone", mix: { drone: .7 } } };
  const LIVE = Scenes.list.filter((s) => LIVE_SCENES[s.id]).map((s) => ({ ...s, ...LIVE_SCENES[s.id], live: true }));
  const SCENES = [VIDEO_SCENES[0], ...LIVE, ...VIDEO_SCENES.slice(1)];
  const sceneOf = (id) => SCENES.find((s) => s.id === id) || SCENES[0];
  const clipOf = (scene) => { const v = MEDIA[scene.id]?.video || scene.video; return v && !broken.has(v) ? v : null; };

  /* ---------- Your choices, kept on this device ---------- */
  const ORBITS = [{ secs: 28, label: "Slow" }, { secs: 16, label: "Medium" }, { secs: 9, label: "Fast" }]; // seconds for one lap around your head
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
      eight: p.eight === true,
      orbit: ORBITS.some((o) => o.secs === p.orbit) ? p.orbit : 16,
      sounds: isObject(p.sounds) ? p.sounds : {}
    };
  }
  const save = (changes) => store.set("room", { ...prefs(), ...changes });
  const ownSound = (id) => { const src = MEDIA[id]?.sound; return src && !broken.has(src) ? src : null; };
  // The sounds playing in a scene: your own mix if you changed it, otherwise the scene's usual one
  function mixFor(id) {
    const saved = prefs().sounds[id];
    // a mix saved by an older version (with sounds that no longer exist) is dropped, and the scene's own mix is used
    if (isObject(saved) && Object.keys(saved).every((name) => SOUNDS[name] || name === "own")) {
      const mix = {};
      let music = false;
      for (const [name, level] of Object.entries(saved)) {
        if (!(SOUNDS[name] || name === "own") || !Number.isFinite(level)) continue;
        if (isMusic(name)) { if (music) continue; music = true; } // one music track at a time
        mix[name] = unit(level, 0);
      }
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
    let guard = null, dry = null, send = null, pan = null, spin = null, spinTimer = 0, circling = false, lap = 16;
    const buffers = new Map(), waiting = new Map(), playing = new Map(), tracks = new Map(), shots = new Set();
    const loudness = (v, name) => Math.pow(v, 1.6) * (SOUNDS[name]?.g ?? 1);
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
        guard = ctx.createDynamicsCompressor(); // stops layered sounds from distorting
        guard.threshold.value = -9; guard.knee.value = 8; guard.ratio.value = 8;
        dry = ctx.createGain(); // the plain sound; 8D blends it with the circling copy
        master.connect(dry);
        dry.connect(guard);
        guard.connect(ctx.destination);
      }
      clearTimeout(restTimer);
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      return true;
    }

    /* 8D: the sound is placed in a circle around your head, and the circle turns slowly.
       The browser's own head model (HRTF) does the placing, so it needs headphones to work. The turning is done by two
       oscillators inside the audio engine, so it carries on smoothly even when this tab is in the background. */
    function circle() {
      if (pan) return true;
      try {
        send = ctx.createGain();
        send.gain.value = 0;
        pan = ctx.createPanner();
        pan.panningModel = "HRTF";
        pan.distanceModel = "inverse";
        pan.refDistance = 1; pan.maxDistance = 100; pan.rolloffFactor = 0; // same loudness all the way round
        master.connect(send);
        send.connect(pan);
        pan.connect(guard);
        if (pan.positionX) {
          pan.positionX.value = 0; pan.positionY.value = 0; pan.positionZ.value = 0;
          const wave = (real, imag) => ctx.createPeriodicWave(new Float32Array(real), new Float32Array(imag));
          const sweep = (shape, size, target) => {
            const osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.setPeriodicWave(shape);
            osc.frequency.value = 1 / lap;
            gain.gain.value = size;
            osc.connect(gain);
            gain.connect(target);
            osc.start();
            return osc;
          };
          // x follows sin, z follows -cos: one full lap per cycle, starting straight ahead
          spin = [sweep(wave([0, 0], [0, 1]), 1, pan.positionX), sweep(wave([0, 1], [0, 0]), -1, pan.positionZ)];
        } else { // older Safari: move it by hand
          pan.setPosition(0, 0, -1);
        }
        return true;
      } catch (error) {
        console.warn("8D sound is not available here", error);
        pan = null; send = null; spin = null;
        return false;
      }
    }
    function applyCircle() {
      if (!ctx) return;
      if (circling && circle()) {
        send.connect(pan);
        if (!pan.positionX && !spinTimer) spinTimer = setInterval(() => { const a = ctx.currentTime * 2 * Math.PI / lap; pan.setPosition(Math.sin(a), 0, -Math.cos(a)); }, 40);
        spin?.forEach((osc) => glide(osc.frequency, 1 / lap, .6));
        glide(send.gain, 1, .6);
        glide(dry.gain, .15, .6); // a little of the plain sound stays, so music keeps its width
      } else if (send) {
        glide(send.gain, 0, .5);
        glide(dry.gain, 1, .5);
        setTimeout(() => { if (!circling) try { send.disconnect(pan); } catch { /* already apart */ } }, 700); // rest the head model while it is off
      }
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
    const busy = (name, on) => $("soundPanel").querySelector(`[data-layer="${name}"]`)?.classList.toggle("busy", on);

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
      gain.gain.value = loudness(Math.min(1, level * size), "thunder");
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
        if (level > 0) return glide(now.gain.gain, loudness(level, name), .3);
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
      const info = SOUNDS[name], source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = sound;
      source.loop = true;
      gain.gain.value = 0;
      if (info.lp) { // softens the top end of a recording
        const soft = ctx.createBiquadFilter();
        soft.type = "lowpass"; soft.frequency.value = info.lp; soft.Q.value = .5;
        source.connect(soft);
        soft.connect(gain);
      } else source.connect(gain);
      gain.connect(master);
      if (info.loop) { // a music track repeats between two points, so the join cannot be heard
        source.loopStart = info.loop[0];
        source.loopEnd = Math.min(info.loop[1], sound.duration);
        source.start(0, info.loop[0] + Math.random() * (source.loopEnd - info.loop[0]));
      } else source.start(0, Math.random() * sound.duration); // a different starting point each visit
      glide(gain.gain, loudness(latest, name), 1.5);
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
        applyCircle();
        new Set([...Object.keys(wanted), ...playing.keys(), "own", "thunder"]).forEach(update);
      },
      layer(name, level) { wanted[name] = level; if (active) update(name); },
      // 8D on or off, and how many seconds one lap takes
      circle(on, seconds) { circling = !!on; lap = seconds || 16; applyCircle(); },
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
          clearInterval(spinTimer);
          spinTimer = 0;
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
      status: () => ({ context: ctx?.state || "none", active, circling: circling && !!pan, layers: [...playing.keys()], thunder: strikeTimer !== 0 || shots.size > 0,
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
    $("roomFlip2").hidden = !turned;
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
    $("roomFull2").hidden = !askFull;
    $("roomFull2").setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
    $("roomFull2").replaceChildren(icon(on ? "shrink" : "expand"), el("span", {}, on ? "Window" : "Full"));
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
  // On a touch screen only one settings button shows. It fades after 2 seconds and comes back when the screen is touched.
  // Tapping it opens the controls, which close again after 5 seconds without a touch.
  const touchUI = () => !!window.matchMedia?.("(pointer: coarse)").matches;
  let idleTimer, tabbing = false; // someone moving around with the Tab key keeps the controls
  function setMenu(open) {
    room.classList.toggle("menu", open);
    $("roomGear").setAttribute("aria-expanded", String(open));
    $("roomGear").setAttribute("aria-label", open ? "Hide the controls" : "Settings");
    $("roomGear").replaceChildren(icon(open ? "close" : "settings"));
  }
  function fade() {
    room.classList.add("idle");
    setMenu(false);
  }
  function wakeHud() {
    room.classList.remove("idle");
    clearTimeout(idleTimer);
    const touch = room.classList.contains("touch-ui");
    const menu = room.classList.contains("menu");
    idleTimer = setTimeout(() => {
      if (panelOpen() || targetOpen() || tabbing || (!touch && !App.timer.running)) return wakeHud();
      if (touch && menu) { setMenu(false); idleTimer = setTimeout(fade, 2000); return; } // the controls close first, then the button
      fade();
    }, touch ? (menu ? 5000 : 2000) : 4000);
  }
  ["pointermove", "pointerdown", "focusin"].forEach((type) => room.addEventListener(type, wakeHud));
  ["pointerdown", "pointermove"].forEach((type) => room.addEventListener(type, () => (tabbing = false)));
  // On a touch screen, the first tap on a faded screen only brings the button back
  let wakingTap = false;
  room.addEventListener("pointerdown", (e) => { wakingTap = e.pointerType !== "mouse" && room.classList.contains("idle"); }, true);
  room.addEventListener("keydown", () => { wakingTap = false; }, true);
  room.addEventListener("click", (e) => { if (wakingTap) { wakingTap = false; e.preventDefault(); e.stopPropagation(); } }, true);
  room.addEventListener("keydown", (e) => { if (e.key === "Tab") tabbing = true; });

  /* ---------- The timer face ---------- */
  const flip = App.flipClock($("roomDigits"));

  const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const spoken = (secs) => {
    const h = Math.floor(secs / 3600), m = Math.floor(secs / 60) % 60, s = secs % 60;
    return [h && count(h, "hour"), (h || m) && count(m, "minute"), count(s, "second")].filter(Boolean).join(" ");
  };
  function paint(t, secs, text) {
    ringState.t = t;
    if (!isOpen) return;
    const running = !!t.startedAt;
    flip.set(text);
    $("roomDigits").setAttribute("aria-label", `${spoken(secs)} on the timer`);
    room.classList.toggle("running", running);
    const mode = running ? "Studying" : secs > 0 ? "Paused" : "Ready";
    if ($("roomMode").textContent !== mode) $("roomMode").textContent = mode;
    $("roomSubject").textContent = byId.get(t.subject)?.name || "";
    $("roomGoal").textContent = t.goal || "";

    const label = running ? "Pause" : secs > 0 ? "Resume" : "Start";
    const play = $("roomPlay");
    if (play.dataset.label !== label) {
      play.dataset.label = label;
      play.replaceChildren(icon(running ? "pause" : "play"), el("span", {}, label));
    }
    const now = new Date();
    $("roomClock").textContent = `${now.getHours() % 12 || 12}:${pad(now.getMinutes())} ${now.getHours() < 12 ? "am" : "pm"}`;
    paintLeft(secs, running);
    drawRing();
    ringKick();
    const today = App.timer.today();
    $("roomToday").textContent = today >= 60 ? `${App.timer.lasting(today)} studied today` : "Nothing counted yet today";
  }

  /* ---------- A study target, and the ring around the clock ---------- */
  // The ring is drawn around the clock: a faint track with a tick for every second, a bright stroke that fills as the
  // clock counts up to your target, and a small light that goes once around in a minute, like the second hand of a real clock.
  App.registerStore("room-target", (v) => isObject(v) && Number.isInteger(v.min) && v.min >= 0 && v.min <= 1440);
  const targetNow = () => { const v = store.get("room-target", null); return isObject(v) && Number.isInteger(v.min) && v.min >= 0 && v.min <= 1440 ? v : null; };
  const targetSecs = () => (targetNow()?.min || 0) * 60;
  const targetWords = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)}h`, min % 60 && `${min % 60}m`].filter(Boolean).join(" ");
  const PRESETS = [[30, "30 min"], [45, "45 min"], [60, "1 hour"], [90, "1½ hours"], [120, "2 hours"], [180, "3 hours"]];

  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (name, attrs = {}) => { const n = document.createElementNS(SVGNS, name); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };
  const ring = { svg: $("roomRing"), path: null, prog: null, tail: null, dot: null, len: 0 };
  const ringState = { t: null };
  function buildRing() {
    const chrono = $("roomChrono"), w = chrono.offsetWidth, h = chrono.offsetHeight; // layout size: not changed by the room being turned
    if (!w || !h) return;
    const sw = Math.max(4, Math.round(Math.min(w, h) * .016)), pad = Math.max(16, sw * 3 + 4);
    const x = pad, y = pad, bw = w - pad * 2, bh = h - pad * 2, r = Math.max(8, Math.min(bh / 2 - 1, Math.max(26, bh * .2))), cx = x + bw / 2;
    const d = `M${cx} ${y}H${x + bw - r}A${r} ${r} 0 0 1 ${x + bw} ${y + r}V${y + bh - r}A${r} ${r} 0 0 1 ${x + bw - r} ${y + bh}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + bh - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}H${cx}`;
    ring.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const track = svgEl("path", { d, class: "ring-track", "stroke-width": sw });
    ring.svg.replaceChildren(track);
    ring.path = track;
    ring.len = track.getTotalLength();
    // a tick for every second, a longer one every five
    let small = "", big = "";
    for (let i = 0; i < 60; i++) {
      const at = (ring.len * i) / 60, p = track.getPointAtLength(at), a = track.getPointAtLength((at + ring.len - .6) % ring.len), b = track.getPointAtLength((at + .6) % ring.len);
      const tx = b.x - a.x, ty = b.y - a.y, k = Math.hypot(tx, ty) || 1, nx = ty / k, ny = -tx / k;
      const from = sw / 2 + 3, to = from + (i % 5 === 0 ? 8 : 4);
      const seg = `M${(p.x + nx * from).toFixed(1)} ${(p.y + ny * from).toFixed(1)}L${(p.x + nx * to).toFixed(1)} ${(p.y + ny * to).toFixed(1)}`;
      if (i % 5 === 0) big += seg; else small += seg;
    }
    const tail = ring.len * .09;
    ring.prog = svgEl("path", { d, class: "ring-prog", "stroke-width": sw, pathLength: 1000, "stroke-dasharray": "0 1000" });
    ring.tail = svgEl("path", { d, class: "ring-tail", "stroke-width": sw * .8, "stroke-dasharray": `${tail} ${ring.len - tail}` });
    ring.dot = svgEl("circle", { class: "ring-dot", r: sw * 1.5, cx: cx, cy: y });
    ring.svg.append(svgEl("path", { d: small, class: "ring-tick", "stroke-width": 1.4 }), svgEl("path", { d: big, class: "ring-tick is-big", "stroke-width": 2 }), ring.prog, ring.tail, ring.dot);
    ring.tailLen = tail;
    drawRing();
  }
  const elapsedNow = () => { const t = ringState.t; return t ? t.elapsed + (t.startedAt ? Math.max(0, (Date.now() - t.startedAt) / 1000) : 0) : 0; };
  function drawRing() {
    if (!ring.len || !ring.path) return;
    const secs = elapsedNow(), pos = ((secs % 60) / 60) * ring.len, p = ring.path.getPointAtLength(pos);
    ring.dot.setAttribute("cx", p.x.toFixed(2));
    ring.dot.setAttribute("cy", p.y.toFixed(2));
    ring.tail.setAttribute("stroke-dashoffset", (ring.tailLen - pos).toFixed(2));
    ring.tail.style.opacity = secs > 0 ? "" : "0";
    const target = targetSecs(), frac = target ? Math.min(1, secs / target) : 0;
    ring.prog.setAttribute("stroke-dasharray", `${(frac * 1000).toFixed(1)} 1000`);
    ring.prog.style.opacity = frac > 0 ? "1" : "0"; // a zero-length stroke with round ends would show as a dot
    ring.prog.classList.toggle("done", target > 0 && secs >= target);
  }
  let ringRaf = 0;
  const ringLoop = () => {
    ringRaf = 0;
    if (!isOpen || document.hidden) return;
    drawRing();
    if (ringState.t?.startedAt && !App.calm()) ringRaf = requestAnimationFrame(ringLoop);
  };
  const ringKick = () => { if (!ringRaf && isOpen) ringRaf = requestAnimationFrame(ringLoop); };
  if (window.ResizeObserver) new ResizeObserver(buildRing).observe($("roomChrono"));

  // "1h 12m left of 2h", then "Target reached"
  let below = null;
  function paintLeft(secs, running) {
    const target = targetSecs(), box = $("roomLeft");
    let text = "", done = false;
    if (target) {
      done = secs >= target;
      const left = Math.max(0, target - secs), over = secs - target;
      text = !done ? `${App.timer.lasting(Math.ceil(left / 60) * 60)} left of ${targetWords(target / 60)}` : over < 60 ? "Target reached" : `${App.timer.lasting(over)} past your target`;
      if (below === true && done && running) { Sound.chime(); hint("Target reached. Well done!"); }
      below = !done;
    } else below = null;
    if (box.textContent !== text) box.textContent = text;
    box.classList.toggle("done", done);
    const btn = target ? `Target ${targetWords(target / 60)}` : "Set a target";
    if ($("roomTargetText").textContent !== btn) $("roomTargetText").textContent = btn;
  }

  const dlg = $("roomTarget");
  let askThen = null, askFirst = false;
  const targetOpen = () => !dlg.hidden;
  const minutesIn = () => (parseInt($("targetH").value || "0", 10) || 0) * 60 + (parseInt($("targetM").value || "0", 10) || 0);
  function markPresets() {
    const now = minutesIn();
    $("targetPresets").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.min) === now)));
  }
  function askTarget({ first = false, then = null } = {}) {
    askFirst = first;
    askThen = then;
    const current = targetNow()?.min || 0;
    $("targetPresets").replaceChildren(...PRESETS.map(([min, label]) => el("button", { type: "button", "data-min": min, onclick: () => {
      $("targetH").value = String(Math.floor(min / 60)); $("targetM").value = String(min % 60); $("targetError").textContent = ""; markPresets();
    } }, label)));
    $("targetH").value = current ? String(Math.floor(current / 60)) : "";
    $("targetM").value = current ? String(current % 60) : "";
    $("targetError").textContent = "";
    $("targetTitle").textContent = first ? "How long will you study?" : "Change your target";
    $("targetLead").textContent = first
      ? "Set a target. A ring around the clock fills as you study and shows how much is left. You can change it any time."
      : "The ring around the clock fills towards this time.";
    $("targetSet").textContent = first && then ? "Set target and start" : "Set target";
    $("targetNone").textContent = first ? "No target" : current ? "Remove target" : "Cancel";
    markPresets();
    dlg.hidden = false;
    room.classList.add("asking");
    clearTimeout(idleTimer);
    ($("targetPresets").querySelector('[aria-pressed="true"]') || $("targetPresets").firstElementChild)?.focus({ preventScroll: true });
  }
  // minutes: a number saves it (0 means no target), null leaves things as they were
  function closeTarget(minutes) {
    dlg.hidden = true;
    room.classList.remove("asking");
    if (minutes !== null) store.set("room-target", { min: minutes });
    else if (askFirst && !targetNow()) store.set("room-target", { min: 0 }); // a first visit that is skipped is not asked again
    askFirst = false;
    const after = askThen;
    askThen = null;
    below = null;
    paintLeft(elapsedNow(), !!ringState.t?.startedAt);
    drawRing();
    after?.();
    wakeHud();
    if (isOpen && !room.classList.contains("touch-ui")) $("roomPlay").focus({ preventScroll: true });
  }
  $("targetForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const h = $("targetH").value.trim(), m = $("targetM").value.trim();
    if ((h && !/^\d+$/.test(h)) || (m && !/^\d+$/.test(m))) return ($("targetError").textContent = "Use whole numbers for hours and minutes.");
    const total = minutesIn();
    if (total < 1) return ($("targetError").textContent = "Pick a time above, or choose No target.");
    if (total > 12 * 60) return ($("targetError").textContent = "That is more than 12 hours. Try a shorter target.");
    closeTarget(total);
  });
  $("targetNone").addEventListener("click", () => closeTarget(askFirst || targetNow()?.min ? 0 : null));
  ["targetH", "targetM"].forEach((id) => $(id).addEventListener("input", () => { $("targetError").textContent = ""; markPresets(); }));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeTarget(null); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const stops = [...dlg.querySelectorAll("button, input")].filter((n) => !n.disabled);
    const first = stops[0], last = stops.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $("roomTargetBtn").addEventListener("click", () => askTarget());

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

  const moodOf = (scene) => scene.note.split(":")[0]; // "For study"
  function paintScenes() {
    const { scene, motion, dim } = prefs();
    $("sceneTiles").replaceChildren(...SCENES.map((s) => {
      const heard = Object.entries(mixFor(s.id)).filter(([, level]) => level > 0).map(([name]) => labelOf(name));
      const heardText = heard.length ? heard.slice(0, 3).join(" · ") : "Silent";
      return el("button", { type: "button", class: "scene", "data-scene": s.id, "aria-pressed": String(s.id === scene),
        "aria-label": `${s.name}. ${moodOf(s)}. Sound: ${heardText}`, style: `--sc:${s.accent}`, onclick: () => setScene(s.id) },
        el("img", { src: `scenes/${s.id}.jpg`, alt: "", loading: "lazy" }),
        el("span", { class: "scene-badge", "aria-hidden": "true" }, clipOf(s) ? "Video" : "Live"),
        el("span", { class: "scene-check", "aria-hidden": "true" }, icon("check")),
        el("span", { class: "scene-text", "aria-hidden": "true" },
          el("b", {}, s.name),
          el("em", {}, moodOf(s)),
          el("small", {}, icon("sound"), heardText)));
    }));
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
    setMix(scene, { ...mixFor(scene), [name]: .5 });
    Sound.layer(name, .5);
    paintSound();
    $("faders").querySelector(`[data-layer="${name}"] .fader`)?.focus({ preventScroll: true });
  }
  function removeLayer(name) {
    const { scene } = prefs(), mix = mixFor(scene);
    delete mix[name];
    setMix(scene, mix);
    Sound.layer(name, 0);
    paintSound();
    ($("faders").querySelector(".fader") || $("masterBox").querySelector(".fader"))?.focus({ preventScroll: true });
  }
  // Music is one track at a time: choosing one fades the last one out
  function pickMusic(name) {
    const { scene } = prefs(), mix = mixFor(scene);
    for (const other of Object.keys(mix)) if (isMusic(other) && other !== name) { delete mix[other]; Sound.layer(other, 0); }
    if (name && !(name in mix)) mix[name] = .6;
    setMix(scene, mix);
    if (name) Sound.layer(name, mix[name]);
    paintSound();
    $("musicGrid").querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    if (isOpen) paintScenesSoon();
  }
  // the scene cards say which sound goes with each scene
  const paintScenesSoon = () => { if (!$("scenePanel").hidden) paintScenes(); };
  const applyEight = () => { const p = prefs(); Sound.circle(p.eight, p.orbit); };
  function paintEight() {
    const { eight, orbit } = prefs();
    $("eightToggle").checked = eight;
    $("orbitSeg").replaceChildren(...ORBITS.map((o) => el("button", { type: "button", "aria-pressed": String(o.secs === orbit), disabled: !eight,
      onclick: () => { save({ orbit: o.secs }); applyEight(); paintEight(); } }, o.label)));
  }
  function paintSound() {
    const p = prefs(), mix = mixFor(p.scene), music = Object.keys(mix).find(isMusic);
    $("masterBox").replaceChildren(fader("master", "Volume", p.volume, (v) => { save({ volume: v, muted: false }); Sound.volume(v, false); paintMute(); }));
    $("musicGrid").replaceChildren(
      el("button", { type: "button", class: "music-opt", "aria-pressed": String(!music), onclick: () => pickMusic(null) }, el("b", {}, "No music"), el("small", {}, "Only ambience")),
      ...MUSIC.map((name) => el("button", { type: "button", class: "music-opt", "data-music": name, "aria-pressed": String(name === music), onclick: () => pickMusic(name) },
        el("b", {}, SOUNDS[name].label), el("small", {}, SOUNDS[name].note))));
    $("musicLevel").replaceChildren(...(music ? [fader(music, "Music level", mix[music], (v) => setLayer(music, v))] : []));
    const rows = Object.entries(mix).filter(([name]) => !isMusic(name)).map(([name, level]) => {
      const row = fader(name, labelOf(name), level, (v) => setLayer(name, v));
      row.append(el("button", { type: "button", class: "x", "aria-label": `Remove ${labelOf(name)}`, onclick: () => removeLayer(name) }, icon("close")));
      return row;
    });
    $("faders").replaceChildren(...rows);
    if (!rows.length) $("faders").append(el("p", { class: "empty" }, "No ambience. Add one below."));
    const free = Object.keys(SOUNDS).filter((n) => !isMusic(n) && !(n in mix));
    $("soundAdd").replaceChildren(...free.map((n) => el("button", { type: "button", class: "chip", onclick: () => addLayer(n) }, icon("plus"), SOUNDS[n].label)));
    paintEight();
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
    Sound.circle(p.eight, p.orbit);
    playScene();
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
    room.classList.toggle("touch-ui", touchUI());
    setMenu(false);
    fit();
    below = null;
    if (!targetNow()) askTarget({ first: true, then: () => { if (start) App.timer.start(); } }); // the clock waits until you choose
    else if (start) App.timer.start();
    App.timer.paint();
    requestAnimationFrame(buildRing);
    // one frame later, so the room appears at once while the scene gets ready
    requestAnimationFrame(() => setTimeout(showScene, 0));
    stayAwake();
    if (!room.classList.contains("touch-ui") && !targetOpen()) $("roomPlay").focus({ preventScroll: true });
    wakeHud();
  }
  function close({ fromBack = false } = {}) {
    if (!isOpen) return;
    isOpen = false;
    dlg.hidden = true; askThen = null; askFirst = false;
    room.classList.remove("asking");
    App.timer.pause(); // leaving the room stops the timer, and the time so far is counted
    exitFull();
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    clearTimeout(idleTimer);
    clearTimeout(switchTimer);
    Sound.stop();
    renderer?.pause();
    video.pause();
    room.hidden = true;
    room.classList.remove("idle", "switching", "turned", "turn-left", "has-drawer", "menu", "touch-ui");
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
  $("roomGear").addEventListener("click", () => { setMenu(!room.classList.contains("menu")); wakeHud(); });
  $("roomExit2").addEventListener("click", () => close());
  $("roomFull2").addEventListener("click", () => (fullElement() ? exitFull() : enterFull()));
  $("roomFlip2").addEventListener("click", () => { side = -side; fit(); });
  $("roomScenesBtn").addEventListener("click", () => togglePanel("scenePanel"));
  $("roomSoundBtn").addEventListener("click", () => togglePanel("soundPanel"));
  $("tabScenes").addEventListener("click", () => showPanel("scenePanel"));
  $("tabSound").addEventListener("click", () => showPanel("soundPanel"));
  $("drawerClose").addEventListener("click", () => { showPanel(null); $("roomPlay").focus({ preventScroll: true }); });
  $("roomMute").addEventListener("click", toggleMute);
  $("motionToggle").addEventListener("change", (e) => { save({ motion: e.target.checked }); showScene(); });
  $("eightToggle").addEventListener("change", (e) => {
    save({ eight: e.target.checked });
    Sound.resume();
    applyEight();
    paintEight();
    hint(e.target.checked ? "8D is on. Use headphones" : "8D is off");
  });
  $("soundReset").addEventListener("click", () => {
    const p = prefs(), sounds = { ...p.sounds };
    delete sounds[p.scene];
    save({ sounds });
    playScene();
    paintSound();
    paintScenesSoon();
  });
  $("roomChrono").addEventListener("click", () => {
    const small = !prefs().small;
    save({ small });
    room.classList.toggle("small", small);
    $("roomChrono").setAttribute("aria-label", small ? "Make the timer bigger" : "Make the timer smaller");
  });
  // Tapping the scenery closes the drawer
  room.addEventListener("click", (e) => { if (e.target.isConnected && panelOpen() && !e.target.closest(".drawer, .dock, .chrono, .room-top, .gear, .target-btn, .target")) showPanel(null); }); // a button the drawer just replaced still counts as inside it

  document.addEventListener("keydown", (e) => {
    if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    wakeHud();
    const onControl = e.target.closest?.("button, input, [role=slider]");
    const key = e.key.toLowerCase();
    if (targetOpen()) { if (key === "escape") { e.preventDefault(); closeTarget(null); } return; }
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
  App.room = { open, close, setScene, mixFor, prefs, sound: Sound.status, strike: Sound.strike, scenes: SCENES, sounds: SOUNDS,
    clipOf, get isOpen() { return isOpen; } };
})();
