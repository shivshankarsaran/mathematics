/* Flip clock: cards that turn over like the pages of a desk calendar, one card for each digit */
"use strict";
(() => {
  const { el } = App;
  // Digits drawn for the clock, so they look the same on every device, even offline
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
  const picture = (digit) => `<svg viewBox="0 0 60 100" aria-hidden="true" focusable="false"><path d="${GLYPHS[digit]}"/></svg>`;
  const still = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // One card: a top half and a bottom half that stay put, and two flaps that turn over between them
  function card(digit) {
    const half = (cls) => el("span", { class: cls }, el("i"));
    const parts = { top: half("fl-top"), bottom: half("fl-bottom"), flapTop: half("fl-flap-top"), flapBottom: half("fl-flap-bottom") };
    const root = el("span", { class: "flip", "aria-hidden": "true" }, parts.top, parts.bottom, parts.flapTop, parts.flapBottom);
    const paint = (part, d) => { part.firstChild.innerHTML = picture(d); };
    Object.values(parts).forEach((p) => paint(p, digit));
    let shown = digit, timer = 0;
    const settle = () => {
      clearTimeout(timer);
      root.classList.remove("go");
      paint(parts.bottom, shown);
      paint(parts.flapTop, shown);
      paint(parts.top, shown);
    };
    return {
      root,
      set(next, animate) {
        if (next === shown) return;
        if (root.classList.contains("go")) settle(); // a quick change: finish the last turn first
        const before = shown;
        shown = next;
        if (!animate || still()) return settle();
        paint(parts.top, next); paint(parts.flapBottom, next); // under and behind the turning page
        paint(parts.bottom, before); paint(parts.flapTop, before);
        void root.offsetWidth; // lets the browser restart the turn
        root.classList.add("go");
        timer = setTimeout(settle, 640);
      }
    };
  }

  // host: any element. text: "HH:MM:SS". Returns { set(text) }.
  App.flipClock = (host) => {
    host.classList.add("flip-clock");
    let layout = "", cards = [], first = true;
    return {
      set(text) {
        if (layout !== text.replace(/\d/g, "0")) { // the shape changed (for example 59:59 became 1:00:00)
          layout = text.replace(/\d/g, "0");
          cards = [];
          host.replaceChildren(...[...text].map((ch) => {
            if (ch === ":") return el("span", { class: "flip-sep", "aria-hidden": "true" }, el("i"), el("i"));
            const c = card(+ch);
            cards.push(c);
            return c.root;
          }));
          first = true;
        }
        const digits = [...text].filter((ch) => ch !== ":").map(Number);
        cards.forEach((c, i) => c.set(digits[i], !first));
        first = false;
      }
    };
  };
})();
