/* Study sounds built from scratch on the student's device, so there is nothing
   to download. Each sound is a long loop with no audible join.
   The focus room runs this file in a background worker. */
"use strict";
const SoundLab = (() => {
  const RATE = 44100, LOW = 22050, TAU = Math.PI * 2;
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const between = (a, b) => a + rand() * (b - a);
  const white = () => rand() * 2 - 1;

  /* ---------- Filters ---------- */
  const lowpass = (hz, rate) => { let y = 0; const a = 1 - Math.exp(-TAU * hz / rate); return (x) => (y += a * (x - y)); };
  const highpass = (hz, rate) => { const low = lowpass(hz, rate); return (x) => x - low(x); };
  // Band-pass whose pitch can move while it runs
  function bandpass(rate) {
    let s1 = 0, s2 = 0, a1 = 0, a2 = 0, a3 = 0, k = 1;
    const run = (x) => {
      const v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      return k * v1;
    };
    run.tune = (hz, q) => {
      const g = Math.tan(Math.PI * Math.min(hz, rate * .45) / rate);
      k = 1 / q; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
      return run;
    };
    return run;
  }
  const brown = () => { let b = 0; return () => { b = (b + .02 * white()) / 1.02; return b * 3.5; }; };
  const pink = () => {
    let b0 = 0, b1 = 0, b2 = 0;
    return () => {
      const w = white();
      b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913;
      return (b0 + b1 + b2 + w * .1848) * .2;
    };
  };

  // A slow random movement between 0 and 1 that repeats exactly once per loop
  function wander(seconds, cycles) {
    const waves = cycles.map((c) => ({ c, phase: rand() * TAU, size: 1 / Math.sqrt(c) }));
    const total = waves.reduce((sum, w) => sum + w.size, 0);
    return (t) => .5 + .5 * waves.reduce((sum, w) => sum + w.size * Math.sin(TAU * w.c * t / seconds + w.phase), 0) / total;
  }
  // Continuous noise: the end is blended into the start so the loop has no click
  function bed(out, rate, make) {
    const n = out.length, blend = Math.floor(rate * .8);
    const first = new Float32Array(blend);
    for (let i = -rate; i < 0; i++) make(i / rate); // let the filters settle
    for (let i = 0; i < n + blend; i++) {
      const v = make(i / rate);
      if (i < blend) first[i] = v;
      else if (i < n) out[i] += v;
      else {
        const j = i - n, w = (j / blend) * Math.PI / 2;
        out[j] += first[j] * Math.sin(w) + v * Math.cos(w);
      }
    }
  }
  // A short sound placed anywhere; anything past the end carries on at the start
  function place(out, start, length, voice) {
    const n = out.length;
    for (let i = 0; i < length; i++) out[(start + i) % n] += voice(i);
  }
  const stereo = (seconds, rate) => [new Float32Array(Math.round(seconds * rate)), new Float32Array(Math.round(seconds * rate))];
  const pan = (p) => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)];

  // Sets the loudness and rounds off any sharp peaks
  function level(channels, target, peakOnly) {
    let sum = 0, peak = 0, count = 0;
    for (const c of channels) for (let i = 0; i < c.length; i++) { sum += c[i] * c[i]; peak = Math.max(peak, Math.abs(c[i])); count++; }
    const gain = peakOnly ? target / (peak || 1) : target / (Math.sqrt(sum / count) || 1);
    for (const c of channels) {
      for (let i = 0; i < c.length; i++) {
        let v = c[i] * gain;
        const size = Math.abs(v);
        if (size > .6) v = Math.sign(v) * (.6 + .35 * Math.tanh((size - .6) / .35));
        c[i] = v;
      }
    }
  }

  /* ---------- The sounds ---------- */
  const recipes = {
    rain() {
      const S = 24, out = stereo(S, RATE);
      const swell = wander(S, [2, 3, 5, 9]);
      out.forEach((c) => {
        const hiss = pink(), hp = highpass(450, RATE), lp = lowpass(6500, RATE), roof = brown(), roofLp = lowpass(520, RATE);
        bed(c, RATE, (t) => lp(hp(hiss())) * (.62 + .22 * swell(t)) + roofLp(roof()) * .13);
      });
      // thousands of single drops
      for (let d = 0; d < S * 260; d++) {
        const start = Math.floor(rand() * out[0].length), [l, r] = pan(white()), hz = between(1700, 7200);
        const tau = between(.0006, .0026) * RATE, size = Math.pow(rand(), 3.2) * .62, noisy = rand() < .5;
        const length = Math.floor(tau * 5);
        const wave = new Float32Array(length);
        for (let i = 0; i < length; i++) wave[i] = (noisy ? white() * .8 : Math.sin(TAU * hz * i / RATE)) * Math.exp(-i / tau) * size * Math.min(1, i / 8);
        place(out[0], start, length, (i) => wave[i] * l);
        place(out[1], start, length, (i) => wave[i] * r);
      }
      // heavier drops tapping the glass
      for (let d = 0; d < S * 7; d++) {
        const start = Math.floor(rand() * out[0].length), [l, r] = pan(white() * .9), hz = between(420, 1500);
        const tau = between(.004, .012) * RATE, size = between(.07, .34) * rand(), length = Math.floor(tau * 5);
        const wave = new Float32Array(length);
        let phase = 0;
        for (let i = 0; i < length; i++) {
          phase += TAU * hz * (1 + .7 * Math.exp(-i / (tau * .4))) / RATE;
          wave[i] = (Math.sin(phase) * .75 + white() * .25 * Math.exp(-i / (tau * .25))) * Math.exp(-i / tau) * size * Math.min(1, i / 20);
        }
        place(out[0], start, length, (i) => wave[i] * l);
        place(out[1], start, length, (i) => wave[i] * r);
      }
      level(out, .13);
      return { rate: RATE, channels: out };
    },

    fire() {
      const S = 29, out = stereo(S, RATE);
      const strength = wander(S, [3, 4, 7, 11]);
      out.forEach((c) => {
        const rumble = brown(), rumbleLp = lowpass(260, RATE), flutter = lowpass(7, RATE), hiss = bandpass(RATE).tune(3100, .8), roar = pink(), roarBp = bandpass(RATE).tune(420, .7);
        bed(c, RATE, (t) => {
          const f = 1 + 11 * flutter(white());
          return rumbleLp(rumble()) * .55 * (.7 + .3 * strength(t)) * Math.max(.35, f) + roarBp(roar()) * .12 * strength(t) + hiss(white()) * .016 * (.4 + strength(t));
        });
      });
      // crackles arrive in little bunches
      for (let b = 0; b < S * 4.2; b++) {
        let start = Math.floor(rand() * out[0].length);
        const [l, r] = pan(white() * .6), snaps = 1 + Math.floor(Math.pow(rand(), 2) * 7), loud = Math.pow(rand(), 2.2);
        for (let k = 0; k < snaps; k++) {
          const tau = between(.00012, .0013) * RATE, size = (.06 + .9 * loud) * between(.3, 1), length = Math.floor(tau * 6) + 4;
          const hp = highpass(between(900, 3800), RATE), wave = new Float32Array(length);
          for (let i = 0; i < length; i++) wave[i] = hp(white()) * Math.exp(-i / tau) * size;
          place(out[0], start, length, (i) => wave[i] * l);
          place(out[1], start, length, (i) => wave[i] * r);
          start += Math.floor(between(.002, .05) * RATE);
        }
      }
      // the odd loud pop from a log
      for (let p = 0; p < S * .45; p++) {
        const start = Math.floor(rand() * out[0].length), [l, r] = pan(white() * .5), hz = between(520, 1900);
        const tau = between(.005, .017) * RATE, size = between(.35, .85), length = Math.floor(tau * 6);
        const wave = new Float32Array(length);
        for (let i = 0; i < length; i++) wave[i] = (Math.sin(TAU * hz * i / RATE) * .55 * Math.exp(-i / tau) + white() * Math.exp(-i / (tau * .16))) * size;
        place(out[0], start, length, (i) => wave[i] * l);
        place(out[1], start, length, (i) => wave[i] * r);
      }
      level(out, .085);
      return { rate: RATE, channels: out };
    },

    waves() {
      const S = 56, out = stereo(S, RATE);
      const waves = [];
      for (let t = between(0, 2); t < S - 5.5; t += between(6.8, 9.6)) waves.push({ t, size: between(.6, 1), rise: between(2.6, 3.8), fall: between(2.1, 3.1) });
      const shape = (t, wave, delay, rise, fall) => {
        const x = (((t - wave.t - delay) % S) + S) % S;
        return x < rise ? Math.pow(x / rise, 2.4) * wave.size : Math.exp(-(x - rise) / fall) * wave.size;
      };
      out.forEach((c, side) => {
        const water = pink(), deep = brown(), deepLp = lowpass(180, RATE);
        const foam = highpass(1800, RATE), foamTop = lowpass(7800, RATE), shift = side * .22;
        let body = 0, spray = 0, a = .03, k = .03, low1 = 0, low2 = 0, count = 0;
        bed(c, RATE, (t) => {
          if (count++ % 32 === 0) {
            body = 0; spray = 0;
            for (const w of waves) {
              body += shape(t - shift, w, 0, w.rise, w.fall);
              const late = shape(t - shift, w, .55, w.rise, w.fall * 1.5);
              spray += late * late;
            }
            // the sound opens up as a wave breaks and closes as it drains away
            a = 1 - Math.exp(-TAU * (230 + 2600 * body * body) / RATE);
          }
          k += (a - k) * .02;
          low1 += k * (water() - low1);
          low2 += k * (low1 - low2);
          return low2 * (.5 + 1.3 * body) + water() * Math.min(1, body * body) * .45 + foamTop(foam(white())) * spray * .2 + deepLp(deep()) * (.2 + .3 * body);
        });
      });
      level(out, .13);
      return { rate: RATE, channels: out };
    },

    wind() {
      const S = 47, out = stereo(S, LOW);
      const gust = wander(S, [2, 3, 5, 8, 13]), second = wander(S, [3, 4, 7, 11]);
      const strength = (t) => Math.min(1, Math.max(0, (gust(t) - .5) * 1.75 + .5));
      out.forEach((c, side) => {
        const air = pink(), body = bandpass(LOW), whistle = bandpass(LOW), howl = bandpass(LOW), low = brown(), lowLp = lowpass(130, LOW);
        let count = 0, g = 0, h = 0;
        bed(c, LOW, (t) => {
          if (count++ % 64 === 0) {
            g = strength(t + side * .6); h = second(t + side * 1.3);
            body.tune(170 + 560 * g, .85); whistle.tune(620 + 760 * h, 11); howl.tune(330 + 300 * g, 6);
          }
          return body(air()) * (.3 + 1.5 * Math.pow(g, 1.6)) + howl(white()) * .12 * g * g + whistle(white()) * .075 * Math.pow(g * h, 2) * 2 + lowLp(low()) * .35 * (.4 + g);
        });
      });
      level(out, .11);
      const gusts = Array.from({ length: S * 10 }, (_, i) => strength(i / 10));
      return { rate: LOW, channels: out, gusts };
    },

    crickets() {
      const S = 31, out = stereo(S, RATE), n = out[0].length;
      out.forEach((c) => { const air = brown(), lp = lowpass(420, RATE); bed(c, RATE, () => lp(air()) * .022); });
      const singers = [[4350, .62, -.65, .2], [4780, .81, .55, .13], [3920, 1.07, .15, .085], [5150, .55, -.2, .045], [4560, .93, .85, .06]];
      for (const [hz, every, where, size] of singers) {
        const [l, r] = pan(where), chirps = Math.round(S / every), period = n / chirps, offset = rand() * period;
        let resting = 0;
        for (let k = 0; k < chirps; k++) {
          if (resting > 0) { resting--; continue; }
          if (rand() < .04) resting = 2 + Math.floor(rand() * 5);
          const pulses = rand() < .75 ? 4 : 3, pitch = hz * between(.992, 1.008);
          for (let p = 0; p < pulses; p++) {
            const length = Math.floor(.016 * RATE), start = Math.floor(offset + k * period + p * .029 * RATE);
            const loud = size * (p === 0 ? .7 : 1) * between(.85, 1);
            const wave = new Float32Array(length);
            for (let i = 0; i < length; i++) {
              const edge = Math.sin(Math.PI * i / length);
              wave[i] = (Math.sin(TAU * pitch * i / RATE) + .18 * Math.sin(TAU * pitch * 2 * i / RATE)) * edge * edge * loud;
            }
            place(out[0], start, length, (i) => wave[i] * l);
            place(out[1], start, length, (i) => wave[i] * r);
          }
        }
      }
      // a high, faint trill far away
      const far = wander(S, [2, 5, 7]);
      out.forEach((c, side) => {
        const hz = Math.round((2960 + side * 14) * S) / S, beat = Math.round(38 * S) / S;
        for (let i = 0; i < n; i++) {
          const t = i / RATE;
          c[i] += Math.sin(TAU * hz * t) * Math.pow(.5 + .5 * Math.sin(TAU * beat * t), 3) * .007 * far(t + side);
        }
      });
      // an owl, twice a loop, with an echo off the trees
      for (const [at, where] of [[6.5, -.45], [21.8, .35]]) {
        const [l, r] = pan(where);
        for (const [delay, seconds, echo] of [[0, .34, 1], [.62, .2, 1], [.9, .52, 1]].flatMap((h) => [h, [h[0] + .27, h[1], .3]])) {
          const length = Math.floor((seconds + .08) * RATE), wave = new Float32Array(length), soft = lowpass(900, RATE);
          let phase = 0;
          for (let i = 0; i < length; i++) {
            const x = i / length, t = i / RATE;
            phase += TAU * (392 - 34 * x * x + 3 * Math.sin(TAU * 5.5 * t)) / RATE;
            const envelope = Math.min(1, x / .18) * Math.min(1, (1 - x) / .35);
            wave[i] = soft(Math.sin(phase) + .12 * Math.sin(phase * 2) + white() * .05) * envelope * envelope * .13 * echo;
          }
          const start = Math.floor((at + delay) * RATE);
          place(out[0], start, length, (i) => wave[i] * l);
          place(out[1], start, length, (i) => wave[i] * r);
        }
      }
      level(out, .048);
      return { rate: RATE, channels: out };
    },

    thunder() {
      const S = 67, out = stereo(S, LOW);
      const strikes = [{ t: 9, size: 1, near: .8 }, { t: 33.5, size: .55, near: .15 }, { t: 52, size: .75, near: .4 }];
      for (const strike of strikes) {
        out.forEach((c, side) => {
          const deep = brown(), lp1 = lowpass(150, LOW), lp2 = lowpass(260, LOW), mid = lowpass(1500, LOW), midHp = highpass(160, LOW), roll = lowpass(5, LOW);
          const length = Math.floor(11 * LOW);
          const start = Math.floor((strike.t + side * .04) * LOW);
          let wobble = 0;
          place(c, start, length, (i) => {
            const t = i / LOW;
            wobble = roll(white());
            const rolling = Math.max(.15, 1 + 17 * wobble);
            const swell = Math.min(1, t / .35) * Math.exp(-t / 2.6) + .45 * Math.exp(-Math.pow((t - 2.4) / .7, 2));
            const crack = strike.near * (Math.exp(-t / .11) + .7 * Math.exp(-Math.pow((t - .27) / .08, 2)) + .5 * Math.exp(-Math.pow((t - .55) / .13, 2)));
            const tail = Math.min(1, (11 - t) / 2);
            return (lp2(lp1(deep())) * swell * rolling * 2.4 + midHp(mid(white())) * crack * .55 * Math.min(1, t / .006)) * strike.size * tail;
          });
        });
      }
      level(out, .8, true);
      return { rate: LOW, channels: out, strikes: strikes.map((s) => ({ t: s.t, size: s.size })) };
    },

    hum() {
      const S = 40, out = stereo(S, LOW), n = out[0].length;
      const exact = (hz) => Math.round(hz * S) / S; // whole number of cycles, so the loop is seamless
      const tones = [[55, .5], [82.5, .3], [110.2, .24], [164.8, .1], [220.4, .06], [277.2, .028]];
      const high = [[880, .018, 3], [1318.5, .012, 2], [1760, .008, 5]];
      out.forEach((c, side) => {
        const slow = tones.map(([, size], i) => ({ move: wander(S, [1 + (i % 3), 3 + i]), size }));
        const shimmer = high.map(([, , cycles]) => ({ cycles, phase: rand() * TAU }));
        const hz = tones.map(([f], i) => exact(f + side * (.1 + .05 * i))), top = high.map(([f]) => exact(f + side * .3));
        const start = tones.map(() => rand() * TAU);
        let levels = [];
        for (let i = 0; i < n; i++) {
          const t = i / LOW;
          if (i % 128 === 0) levels = slow.map((s) => s.size * (.45 + .55 * s.move(t)));
          let v = 0;
          for (let k = 0; k < tones.length; k++) v += Math.sin(TAU * hz[k] * t + start[k]) * levels[k];
          for (let k = 0; k < high.length; k++) {
            const rise = Math.pow(.5 + .5 * Math.sin(TAU * shimmer[k].cycles * t / S + shimmer[k].phase), 4);
            v += Math.sin(TAU * top[k] * t) * high[k][1] * rise;
          }
          c[i] = v;
        }
        const air = brown(), lp = lowpass(360, LOW);
        bed(c, LOW, () => lp(air()) * .3);
      });
      level(out, .11);
      return { rate: LOW, channels: out };
    },

    // A tanpura: the drone under Indian classical music. Four strings plucked one after another, again and again.
    // Each string rings for several seconds, and its upper notes swell and fade (the "jawari" shimmer).
    tanpura() {
      const S = 24, CYCLE = 6, out = stereo(S, LOW), n = out[0].length;
      const sa = 146.83; // D, a common tuning for the drone
      // Pa (the fifth), Sa, Sa, and the low Sa. The two middle strings are a hair apart, so they shimmer together.
      const strings = [[sa * .75, -.3], [sa, .12], [sa * 1.0025, -.12], [sa * .5, .32]];
      const ring = 9; // seconds a string keeps sounding
      for (let cycle = 0; cycle < S / CYCLE; cycle++) {
        strings.forEach(([hz, at], k) => {
          const start = cycle * CYCLE + k * 1.45 + (rand() - .5) * .06;
          const [left, right] = pan(at + (rand() - .5) * .08);
          const harmonics = Math.floor(Math.min(34, 5200 / hz));
          const body = Array.from({ length: harmonics }, (_, h) => ({
            f: hz * (h + 1) * (1 + (rand() - .5) * .0006),
            a: Math.pow(1 / (h + 1), .8) * (h % 2 ? .8 : 1),
            peak: .35 + .12 * h + rand() * .25,        // when this note swells
            width: .35 + .05 * h,
            life: ring / (1 + .12 * h),
            phase: rand() * TAU
          }));
          const length = Math.round(ring * 1.4 * LOW), from = Math.round(start * LOW);
          // Each note is a spinning pair (sine and cosine) that is rotated a little for every sample: much cheaper than calling sin()
          const spin = body.map((h) => ({ s: Math.sin(h.phase), c: Math.cos(h.phase), ds: Math.sin(TAU * h.f / LOW), dc: Math.cos(TAU * h.f / LOW) }));
          const BLOCK = 32;
          const loudness = (t, h, b) => b.a * Math.exp(-t / b.life) * (.5 + 1.1 * Math.exp(-((t - b.peak) ** 2) / (2 * b.width * b.width)) * Math.min(1, h / 4));
          let now = body.map((b, h) => loudness(0, h, b));
          for (let i = 0; i < length; i += BLOCK) {
            const t1 = (i + BLOCK) / LOW;
            const next = body.map((b, h) => loudness(t1, h, b));
            const steps = Math.min(BLOCK, length - i);
            for (let j = 0; j < steps; j++) {
              const t = (i + j) / LOW, mix = j / BLOCK;
              let v = 0;
              for (let h = 0; h < body.length; h++) {
                const r = spin[h];
                v += r.s * (now[h] + (next[h] - now[h]) * mix);
                const ns = r.s * r.dc + r.c * r.ds;
                r.c = r.c * r.dc - r.s * r.ds;
                r.s = ns;
              }
              v *= Math.min(1, t / .012);                       // a soft start, no click
              v *= Math.min(1, (length - i - j) / (LOW * .5));  // and a soft finish
              const at = (from + i + j) % n;
              out[0][at] += v * left; out[1][at] += v * right;
            }
            now = next;
          }
        });
      }
      out.forEach((c) => { const air = brown(), lp = lowpass(300, LOW); bed(c, LOW, () => lp(air()) * .12); });
      level(out, .1);
      return { rate: LOW, channels: out };
    },

    brown() {
      const out = stereo(20, LOW);
      out.forEach((c) => { const b = brown(), hp = highpass(24, LOW); bed(c, LOW, () => hp(b())); });
      level(out, .14);
      return { rate: LOW, channels: out };
    }
  };

  const names = { rain: "Rain", thunder: "Thunder", fire: "Fire", waves: "Sea waves", wind: "Wind", crickets: "Night forest", hum: "Deep hum", brown: "Brown noise", tanpura: "Tanpura" };
  function make(name) {
    seed = 1000 + Object.keys(names).indexOf(name) * 7919;
    return recipes[name]();
  }
  return { make, names };
})();

// Inside a worker: build the sound that was asked for and hand it back
if (typeof window === "undefined" && typeof self !== "undefined") {
  self.onmessage = ({ data }) => {
    try {
      const sound = SoundLab.make(data.name);
      self.postMessage({ name: data.name, ...sound }, sound.channels.map((c) => c.buffer));
    } catch (error) {
      self.postMessage({ name: data.name, error: String(error) });
    }
  };
}
if (typeof module !== "undefined") module.exports = SoundLab;
