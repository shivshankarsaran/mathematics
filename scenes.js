/* Live backgrounds for the focus room, drawn by the graphics chip.
   Each scene is a small program, so there are no video files to download
   and the loop never repeats. */
"use strict";
const Scenes = (() => {
  /* ---------- Shared by every scene ---------- */
  const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform float u_flash;
uniform float u_gust;
uniform float u_drift;
uniform sampler2D u_noise;

vec4 rnd(vec2 id) { return texture2D(u_noise, (mod(id, 256.0) + 0.5) / 256.0); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture2D(u_noise, (mod(i, 256.0) + f + 0.5) / 256.0).r;
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; }
  return v;
}
vec2 screen() { return (gl_FragCoord.xy - 0.5 * u_res) / u_res.y; }
float aspect() { return u_res.x / u_res.y; }
/* The subject of a scene sits right of centre, leaving room for the timer */
float focusX() { return clamp(aspect() - 1.0, 0.0, 1.2) * 0.30; }

float starField(vec2 uv, float scale, float rare) {
  vec2 g = uv * scale;
  vec2 id = floor(g), f = fract(g) - 0.5;
  vec4 r = rnd(id);
  if (r.x < rare) return 0.0;
  vec2 p = f - (r.yz - 0.5) * 0.7;
  float twinkle = 0.72 + 0.28 * sin(u_time * (0.5 + r.w * 2.2) + r.y * 40.0);
  return smoothstep(0.11, 0.0, length(p)) * twinkle * (0.3 + 0.7 * r.w);
}

/* A row of ragged pine trees; returns how much of the pixel they cover */
float pines(vec2 uv, float scale, float base, float height, float seed, float sway) {
  if (uv.y > base + height * 1.25) return 0.0;
  if (uv.y < base) return 1.0;
  float x = uv.x * scale + seed;
  float cover = 0.0;
  for (int i = -1; i <= 1; i++) {
    float id = floor(x) + float(i);
    vec4 r = rnd(vec2(id, seed + 5.0));
    float h = height * (0.55 + 0.7 * r.y);
    float up = (uv.y - base) / h;
    if (up > 1.0) continue;
    float cx = id + 0.5 + (r.x - 0.5) * 0.6 + sway * up * up * (0.6 + r.z);
    float tier = fract(up * 8.0 + r.z);
    float w = (1.0 - up) * (0.34 + 0.46 * (1.0 - tier));
    w *= 0.72 + 0.56 * noise(vec2(uv.y * 190.0 + x * 9.0, id));
    w = max(w, 0.045 * (1.0 - up));
    float soft = 1.5 * scale / u_res.y;
    cover = max(cover, smoothstep(soft, -soft, abs(x - cx) - w));
  }
  return cover;
}

vec3 finish(vec3 c, vec2 uv) {
  vec2 q = uv / vec2(max(aspect(), 1.0), 1.0);
  c *= 1.0 - 0.5 * dot(q, q);
  float grain = fract(sin(dot(gl_FragCoord.xy + fract(u_time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
  return c + (grain - 0.5) / 120.0;
}
`;

  /* ---------- Rain on a window, city lights behind ---------- */
  const RAIN = `
vec3 city(vec2 uv, float blur) {
  vec3 col = mix(vec3(0.12, 0.15, 0.25), vec3(0.022, 0.044, 0.1), smoothstep(-0.22, 0.45, uv.y));
  col += vec3(0.38, 0.2, 0.15) * exp(-6.0 * abs(uv.y + 0.14));
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float x = uv.x * (6.0 + fk * 5.0) + fk * 7.3;
    vec4 r = rnd(vec2(floor(x), 40.0 + fk));
    float top = -0.17 + 0.36 * r.x * (1.0 - 0.4 * fk) - 0.1 * fk;
    float edge = 0.004 + blur * 0.03;
    float gap = smoothstep(0.0, 0.05 + blur * 0.2, min(fract(x), 1.0 - fract(x)));
    float inside = smoothstep(edge, -edge, uv.y - top) * gap;
    col = mix(col, vec3(0.024, 0.032, 0.062) + 0.018 * fk, inside * (0.7 + 0.25 * fk));
    vec2 w = vec2(uv.x * (52.0 + fk * 20.0), uv.y * (44.0 + fk * 18.0));
    float lit = step(0.8, rnd(floor(w) + 77.0 * fk).g) * smoothstep(0.5, 0.12 - blur * 0.1, length(fract(w) - 0.5));
    col += vec3(1.0, 0.74, 0.42) * lit * inside * (0.34 - 0.24 * blur);
  }
  for (int layer = 0; layer < 3; layer++) {
    float fl = float(layer);
    float scale = 5.0 + fl * 3.4;
    vec2 g = uv * scale + vec2(13.7, 5.3) * fl;
    vec2 id = floor(g), f = fract(g) - 0.5;
    vec2 side = vec2(f.x < 0.0 ? -1.0 : 1.0, f.y < 0.0 ? -1.0 : 1.0);
    for (int n = 0; n < 4; n++) {
      vec2 o = vec2(mod(float(n), 2.0), floor(float(n) / 2.0)) * side;
      vec2 cid = id + o;
      vec4 r = rnd(cid + vec2(31.0, 17.0) * fl);
      float cy = (cid.y + 0.5 - 5.3 * fl) / scale;
      if (r.x > 0.8 * smoothstep(0.34, -0.2, cy) + 0.06) continue;
      vec4 s = rnd(cid * 3.0 + 11.0 + fl);
      vec2 c = o + (r.yz - 0.5) * 0.8;
      float radius = (0.09 + 0.22 * r.w) * (0.42 + 0.58 * blur);
      float soft = 0.025 + 0.12 * blur;
      float d = length(f - c);
      float disk = smoothstep(radius, radius - soft, d);
      disk *= 0.7 + 0.3 * smoothstep(radius * 0.4, radius * 0.95, d);
      vec3 tint = s.x < 0.42 ? vec3(1.0, 0.63, 0.28) : s.x < 0.58 ? vec3(1.0, 0.28, 0.24)
                : s.x < 0.78 ? vec3(0.34, 0.74, 1.0) : s.x < 0.88 ? vec3(0.42, 1.0, 0.74) : vec3(1.0, 0.93, 0.82);
      float pulse = 0.86 + 0.14 * sin(u_time * (0.25 + s.y) + s.z * 6.283);
      col += tint * disk * pulse * (0.3 + 0.7 * s.w * s.w) * (1.0 - 0.2 * fl);
    }
  }
  return col;
}

/* Small drops resting on the glass: xy = shape, z = coverage */
vec3 beads(vec2 uv, float scale, float seed, float t) {
  vec2 g = uv * scale + seed;
  vec2 id = floor(g), f = fract(g) - 0.5;
  vec4 r = rnd(id + seed * 7.0);
  if (r.x < 0.45) return vec3(0.0);
  float life = fract(t * (0.02 + 0.045 * r.y) + r.z);
  float grow = smoothstep(0.0, 0.035, life) * smoothstep(1.0, 0.72, life);
  float radius = (0.09 + 0.25 * r.w * r.w) * grow;
  if (radius < 0.02) return vec3(0.0);
  vec2 p = f - (r.yz - 0.5) * 0.42;
  p.x *= 1.07;
  p += (vec2(noise(g * 2.3), noise(g * 2.3 + 19.0)) - 0.5) * 0.11;
  float m = smoothstep(radius, radius * 0.76, length(p));
  return vec3(p / radius, m);
}

/* One drop sliding down each column, wiping the mist as it goes */
vec3 runner(vec2 uv, float cols, float seed, float t, out float trail) {
  float gx = uv.x * cols + seed;
  float id = floor(gx);
  vec4 r = rnd(vec2(id, 90.0 + seed));
  float phase = t * (0.05 + 0.1 * r.x) + r.y;
  float k = floor(phase), c = fract(phase);
  vec4 q = rnd(vec2(id + k * 17.0, 91.0 + seed));
  float y = 0.72 - 1.5 * (c + 0.019 * sin(c * 46.0 + q.x * 6.0));
  float path = (q.y - 0.5) * 0.44 + 0.085 * sin(uv.y * 17.0 + q.z * 6.0) + 0.045 * sin(uv.y * 41.0 + q.w * 6.0);
  vec2 p = vec2((fract(gx) - 0.5 - path) / cols, uv.y - y);
  float radius = 0.024 + 0.018 * q.w;
  vec2 s = vec2(p.x, p.y * (p.y > 0.0 ? 0.6 : 0.95));
  float m = smoothstep(radius, radius * 0.74, length(s));
  float above = smoothstep(0.0, 0.025, p.y) * smoothstep(0.46, 0.03, p.y);
  trail = above * smoothstep(radius * 0.85, radius * 0.25, abs(p.x));
  float by = fract(uv.y * 31.0 + q.x) - 0.5;
  vec2 bp = vec2(p.x, by / 31.0);
  float br = radius * 0.36 * above;
  float bm = br > 0.002 ? smoothstep(br, br * 0.6, length(bp)) : 0.0;
  if (bm > m) return vec3(bp / br, bm);
  return vec3(s / radius, m);
}

void main() {
  vec2 uv = screen();
  float t = u_time;
  float tr1, tr2;
  vec3 s1 = runner(uv, 6.5, 0.0, t, tr1);
  vec3 s2 = runner(uv * 1.4 + vec2(0.31, 0.02), 7.5, 5.0, t * 0.9, tr2);
  float wiped = clamp(tr1 + tr2, 0.0, 1.0);
  vec3 drop = beads(uv, 52.0, 11.0, t * 1.3);
  vec3 big = beads(uv, 23.0, 3.0, t);
  drop.z *= 1.0 - wiped;
  big.z *= 1.0 - wiped;
  if (big.z > drop.z) drop = big;
  if (s2.z > drop.z) drop = s2;
  if (s1.z > drop.z) drop = s1;

  vec3 col = mix(city(uv, 1.0 - 0.55 * wiped), vec3(0.14, 0.18, 0.27), 0.17 * (1.0 - wiped));
  float streak = noise(vec2(uv.x * 90.0 + uv.y * 9.0, uv.y * 4.0 + t * 14.0));
  col += vec3(0.5, 0.62, 0.85) * smoothstep(0.76, 1.0, streak) * 0.075;

  if (drop.z > 0.001) {
    vec2 n = drop.xy;
    float len = clamp(length(n), 0.0, 1.0);
    vec3 through = city(uv - n * 0.1, 0.12) * 1.45 + 0.025;
    through *= 1.0 - 0.7 * smoothstep(0.5, 1.0, len) * (0.62 + 0.38 * n.y);
    vec3 normal = normalize(vec3(n, sqrt(max(0.06, 1.0 - len * len))));
    float glint = pow(max(dot(normal, normalize(vec3(-0.5, 0.66, 0.55))), 0.0), 36.0);
    through += vec3(0.78, 0.88, 1.0) * glint * 0.95;
    through += vec3(0.55, 0.66, 0.9) * smoothstep(0.45, 0.92, len) * max(-n.y, 0.0) * 0.36;
    col = mix(col, through, drop.z);
  }
  col += vec3(0.36, 0.46, 0.74) * u_flash * (0.22 + 0.78 * smoothstep(-0.18, 0.45, uv.y)) * (1.0 - 0.45 * drop.z);
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  /* ---------- Campfire in a pine clearing ---------- */
  const FIRE = `
vec4 flame(vec2 p, float t, float seed) {
  if (abs(p.x) > 2.2 || p.y < -0.25 || p.y > 1.45) return vec4(0.0);
  float n1 = fbm3(vec2(p.x * 1.6 + seed, p.y * 1.45 - t * 1.75));
  float n2 = fbm(vec2(p.x * 3.4 - seed, p.y * 2.3 - t * 3.1));
  float x = p.x + (n1 - 0.5) * 1.35 * (0.12 + p.y) + (n2 - 0.5) * 0.42;
  float width = 0.74 * (1.0 - smoothstep(-0.1, 1.05, p.y)) + 0.035;
  float body = 1.0 - abs(x) / width;
  body -= (n2 - 0.43) * 1.9 * smoothstep(0.05, 0.85, p.y);
  body *= smoothstep(-0.14, 0.13, p.y) * smoothstep(1.2, 0.42, p.y + (n1 - 0.5) * 0.65);
  float heat = clamp(body * 1.08, 0.0, 1.0);
  vec3 c = vec3(0.86, 0.16, 0.012) * smoothstep(0.0, 0.34, heat)
         + vec3(0.16, 0.36, 0.025) * smoothstep(0.22, 0.7, heat)
         + vec3(0.0, 0.42, 0.34) * smoothstep(0.58, 1.0, heat) * (1.0 - 0.75 * clamp(p.y, 0.0, 1.0));
  float a = smoothstep(0.0, 0.3, heat);
  return vec4(c * a, a);
}

vec3 drawLog(vec3 col, vec2 p, vec2 a, vec2 b, float radius, float seed, float glow) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  vec2 dir = normalize(ba);
  float along = dot(pa, dir);
  float across = dot(pa, vec2(-dir.y, dir.x)) * sign(dir.x) / radius;
  float dist = length(pa - ba * h) - radius * (0.86 + 0.28 * noise(vec2(along * 42.0 + seed, 1.0)));
  float m = smoothstep(0.0025, -0.0025, dist);
  if (m <= 0.0) return col;
  float bark = fbm(vec2(along * 34.0 + seed, across * 3.2 + seed));
  float ridges = smoothstep(0.3, 0.75, noise(vec2(along * 11.0 + seed, across * 5.5 + bark * 2.0)));
  vec3 wood = vec3(0.062, 0.032, 0.02) * (0.35 + 1.25 * bark) * (0.55 + 0.65 * ridges);
  float top = clamp(0.5 + 0.55 * across, 0.0, 1.0);
  float near = exp(-pow2(p.x - focusX()) * 26.0);
  wood += vec3(0.46, 0.15, 0.03) * top * top * top * near * glow * (0.4 + bark);
  float under = clamp(0.2 - across, 0.0, 1.0);
  float cracks = smoothstep(0.57, 0.73, fbm(vec2(along * 46.0 + seed * 3.0, across * 4.2 + seed)));
  float breathe = 0.62 + 0.38 * noise(vec2(along * 20.0 + u_time * 1.1, seed + u_time * 0.4));
  wood += vec3(1.5, 0.43, 0.035) * cracks * breathe * near * (0.35 + under);
  float endCap = smoothstep(radius * 0.95, radius * 0.6, length(p - b));
  float rings = 0.65 + 0.35 * sin(length(p - b) * 560.0 + bark * 5.0);
  wood = mix(wood, vec3(0.24, 0.1, 0.035) * rings * (0.45 + glow * 0.6), endCap);
  return mix(col, wood, m);
}

vec3 stone(vec3 col, vec2 p, vec2 c, vec2 size, float seed, float glow) {
  vec2 q = (p - c) / size;
  float d = length(q) - 1.0 - 0.34 * (noise(q * 2.2 + seed) - 0.5);
  float m = smoothstep(0.07, -0.07, d);
  if (m <= 0.0) return col;
  float grain = fbm(p * 70.0 + seed);
  vec3 rock = vec3(0.04, 0.036, 0.038) * (0.5 + grain);
  vec2 toFire = normalize(vec2(focusX(), -0.2) - c + vec2(0.0, 0.03));
  float lit = clamp(dot(normalize(q + 0.001), toFire) * 0.8 + 0.25, 0.0, 1.0);
  rock += vec3(0.5, 0.18, 0.045) * lit * lit * glow * (0.35 + 0.9 * grain);
  return mix(col, rock, m);
}

vec3 embers(vec2 uv, vec2 base, float t) {
  vec3 sum = vec3(0.0);
  float rise = uv.y - base.y;
  if (rise < 0.0) return sum;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float scale = 12.0 + fi * 7.0;
    vec2 q = uv - base;
    q.x += 0.05 * sin(q.y * 8.0 - t * (1.3 + fi * 0.45) + fi * 2.0) + 0.018 * sin(q.y * 25.0 + t * 2.1 + fi);
    vec2 g = vec2(q.x, q.y - t * (0.14 + 0.06 * fi)) * scale;
    vec2 id = floor(g), f = fract(g) - 0.5;
    vec4 r = rnd(id + vec2(50.0 * fi, 9.0));
    if (r.x < 0.8) continue;
    vec2 p = f - (r.yz - 0.5) * 0.55;
    p.y *= 0.5;
    float spark = smoothstep(0.085, 0.0, length(p)) * (0.65 + 0.35 * sin(t * (6.0 + 14.0 * r.w) + r.y * 30.0));
    float spread = (uv.x - base.x) / (0.09 + 0.3 * rise);
    float reach = smoothstep(0.82, 0.2, rise) * smoothstep(0.03, 0.14, rise) * exp(-spread * spread);
    sum += vec3(1.8, 0.75, 0.16) * spark * reach;
  }
  return sum;
}

void main() {
  vec2 uv = screen();
  float t = u_time;
  float fx = focusX();
  vec2 base = vec2(fx, -0.255);
  float glow = 0.8 + 0.28 * noise(vec2(t * 5.5, 3.0)) + 0.16 * (noise(vec2(t * 13.0, 7.0)) - 0.5);

  vec3 col = mix(vec3(0.035, 0.055, 0.105), vec3(0.006, 0.01, 0.028), smoothstep(-0.1, 0.5, uv.y));
  col += vec3(0.8, 0.86, 1.0) * (starField(uv, 48.0, 0.88) + 0.55 * starField(uv + 4.0, 90.0, 0.9)) * smoothstep(-0.05, 0.2, uv.y);
  float far = pines(uv, 11.0, -0.13, 0.2, 3.0, 0.0);
  col = mix(col, vec3(0.012, 0.022, 0.038), far);
  float near = pines(uv, 4.6, -0.2, 0.52, 17.0, 0.0);
  float sideways = smoothstep(0.12, 0.5, abs(uv.x - fx));
  col = mix(col, vec3(0.004, 0.007, 0.011) + vec3(0.03, 0.011, 0.003) * glow * (1.0 - sideways), near * (0.25 + 0.75 * sideways));

  float floorLine = -0.17 + 0.025 * fbm3(vec2(uv.x * 4.0, 2.0));
  if (uv.y < floorLine) {
    float soil = fbm(vec2(uv.x * 17.0, uv.y * 46.0));
    vec3 ground = vec3(0.012, 0.009, 0.008) * (0.4 + 1.3 * soil);
    float pool = exp(-length((uv - base) * vec2(1.0, 2.7)) * 4.3);
    ground += vec3(0.62, 0.23, 0.055) * pool * glow * (0.25 + 1.2 * soil * soil);
    col = mix(col, ground, smoothstep(floorLine, floorLine - 0.012, uv.y));
  }
  vec2 around = (uv - base - vec2(0.0, 0.12)) * vec2(1.0, 0.9);
  col += vec3(1.0, 0.36, 0.07) * glow * 0.23 / (1.0 + 17.0 * dot(around, around));

  /* ring of stones: the back half first */
  for (int i = 0; i < 6; i++) {
    float a = 0.35 + float(i) * 0.49;
    vec2 c = base + vec2(cos(a) * 0.255, sin(a) * 0.052 - 0.045);
    col = stone(col, uv, c, vec2(0.043, 0.027), float(i) * 5.0, glow);
  }
  /* bed of coals */
  vec2 bed = (uv - base - vec2(0.0, -0.045)) / vec2(0.18, 0.045);
  float coals = smoothstep(1.0, 0.35, length(bed));
  float lumps = smoothstep(0.38, 0.8, fbm(uv * 52.0 + vec2(0.0, sin(t * 0.3))));
  col = mix(col, vec3(0.05, 0.012, 0.004) + vec3(1.25, 0.34, 0.025) * lumps * (0.7 + 0.5 * noise(uv * 30.0 + t * 0.9)), coals * 0.92);

  col = drawLog(col, uv, base + vec2(-0.235, -0.06), base + vec2(0.085, 0.045), 0.031, 4.0, glow);
  col = drawLog(col, uv, base + vec2(0.235, -0.057), base + vec2(-0.08, 0.058), 0.029, 23.0, glow);

  vec2 p = (uv - base - vec2(0.0, -0.025)) / vec2(0.17, 0.43);
  vec4 f1 = flame(p, t, 0.0);
  col = col * (1.0 - f1.a * 0.8) + f1.rgb;
  vec4 f2 = flame((uv - base - vec2(-0.085, -0.04)) / vec2(0.095, 0.27), t * 1.15, 8.0);
  col = col * (1.0 - f2.a * 0.45) + f2.rgb * 0.75;
  vec4 f3 = flame((uv - base - vec2(0.09, -0.035)) / vec2(0.085, 0.23), t * 1.25, 21.0);
  col = col * (1.0 - f3.a * 0.45) + f3.rgb * 0.75;

  col = drawLog(col, uv, base + vec2(-0.185, -0.078), base + vec2(0.17, -0.062), 0.027, 41.0, glow);
  vec4 f4 = flame((uv - base - vec2(0.02, -0.062)) / vec2(0.085, 0.12), t * 1.4, 33.0);
  col = col * (1.0 - f4.a * 0.35) + f4.rgb * 0.55;

  for (int i = 0; i < 7; i++) {
    float a = 3.35 + float(i) * 0.455;
    vec2 c = base + vec2(cos(a) * 0.262, sin(a) * 0.062 - 0.052);
    col = stone(col, uv, c, vec2(0.05, 0.03), 40.0 + float(i) * 3.0, glow * 0.8);
  }
  col += embers(uv, base, t);
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  /* ---------- Sea at sunset ---------- */
  const OCEAN = `
const float HOR = 0.015;
vec3 sky(vec2 uv, float t) {
  float e = max(uv.y - HOR, 0.0);
  vec2 sun = vec2(focusX(), HOR + 0.082);
  vec3 c = mix(vec3(1.0, 0.56, 0.29), vec3(0.74, 0.31, 0.41), smoothstep(0.0, 0.14, e));
  c = mix(c, vec3(0.25, 0.18, 0.43), smoothstep(0.1, 0.29, e));
  c = mix(c, vec3(0.045, 0.065, 0.18), smoothstep(0.24, 0.56, e));
  float d = length(uv - sun);
  c += vec3(1.0, 0.55, 0.22) * exp(-d * 7.0) * 0.6;
  c = mix(c, vec3(1.0, 0.89, 0.66), smoothstep(0.053, 0.048, d));
  float n = fbm(vec2(uv.x * 2.1 + t * 0.006, e * 15.0));
  float n2 = fbm3(vec2(uv.x * 5.2 - t * 0.004, e * 31.0 + 4.0));
  float band = smoothstep(0.025, 0.1, e) * smoothstep(0.43, 0.17, e);
  float cloud = smoothstep(0.52, 0.8, n * 0.72 + n2 * 0.42) * band;
  vec3 lit = mix(vec3(0.17, 0.095, 0.23), vec3(1.0, 0.49, 0.31), exp(-d * 3.3));
  lit += vec3(0.5, 0.2, 0.08) * smoothstep(0.62, 0.52, n * 0.72 + n2 * 0.42) * exp(-d * 2.0);
  c = mix(c, lit, cloud * 0.92);
  c += vec3(0.8, 0.84, 1.0) * starField(uv, 55.0, 0.9) * smoothstep(0.27, 0.46, e);
  return c;
}
float swell(vec2 p, float t, float detail) {
  mat2 turn = mat2(0.86, 0.5, -0.5, 0.86);
  float h = noise(p * vec2(0.45, 0.9) + vec2(t * 0.14, t * 0.36)) * 0.55;
  p = turn * p;
  h += noise(p * vec2(1.15, 1.9) + vec2(-t * 0.26, t * 0.5)) * 0.25;
  p = turn * p;
  h += noise(p * 4.0 + vec2(t * 0.55, t * 0.28)) * 0.085 * detail;
  p = turn * p;
  h += noise(p * 8.6 - vec2(t * 0.75, -t * 0.4)) * 0.032 * detail * detail;
  return h;
}
void main() {
  vec2 uv = screen();
  float t = u_time;
  vec3 col;
  if (uv.y >= HOR) {
    col = sky(uv, t);
    float hill = HOR + 0.075 * smoothstep(-0.18, -0.75, uv.x - focusX() * 0.5) * (0.55 + 0.75 * fbm(vec2(uv.x * 5.0, 8.0)));
    col = mix(col, vec3(0.085, 0.045, 0.12), smoothstep(0.0025, -0.0025, uv.y - hill) * step(HOR + 0.001, hill));
  } else {
    float down = HOR - uv.y;
    float dist = 0.34 / max(down, 0.002);
    vec2 p = vec2(uv.x * dist, dist) * 3.2;
    float detail = clamp(1.55 - dist * 0.3, 0.0, 1.0);
    float eps = 0.055;
    float h = swell(p, t, detail);
    float hx = swell(p + vec2(eps, 0.0), t, detail);
    float hz = swell(p + vec2(0.0, eps), t, detail);
    float flatten = 0.62 / (1.0 + dist * 0.2);
    vec3 n = normalize(vec3(-(hx - h) / eps * flatten, 1.0, -(hz - h) / eps * flatten));
    vec3 v = normalize(vec3(uv.x, -down, 1.0));
    vec3 r = reflect(v, n);
    r.y = max(r.y, 0.006);
    float rz = max(r.z, 0.35);
    vec3 refl = sky(vec2(r.x / rz, r.y / rz + HOR), t);
    float fres = 0.06 + 0.94 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 3.4);
    col = mix(vec3(0.022, 0.042, 0.085) + vec3(0.02, 0.025, 0.035) * h, refl, clamp(fres, 0.0, 1.0));
    vec3 sunDir = normalize(vec3(focusX(), 0.08, 1.0));
    float s = max(dot(r, sunDir), 0.0);
    col += vec3(1.0, 0.64, 0.32) * (pow(s, 420.0) * 2.6 + pow(s, 40.0) * 0.16);
    float path = exp(-pow2((uv.x - focusX()) / (0.025 + down * 0.42)));
    float sparkle = smoothstep(0.68, 0.92, noise(vec2(uv.x * 140.0, p.y * 7.0 - t * 2.4)));
    col += vec3(1.0, 0.72, 0.42) * path * sparkle * 0.55 * smoothstep(0.42, 0.0, down);
    col = mix(col, sky(vec2(uv.x, HOR + 0.006), t) * 0.82, smoothstep(0.035, 0.0, down));
  }
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  /* ---------- Northern lights over a mountain lake ---------- */
  const AURORA = `
const float WATER = -0.215;
vec3 curtains(vec2 uv, float t) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = uv.x * (0.85 + 0.35 * fi) + fi * 3.1;
    float wave = fbm(vec2(x * 1.25 + t * 0.017 * (fi + 1.0), fi * 9.0));
    float base = -0.02 + 0.095 * fi + (wave - 0.5) * 0.52;
    float h = uv.y - base;
    if (h < -0.05) continue;
    float fold = fbm3(vec2(x * 3.6 - t * 0.03, fi * 3.0 + t * 0.02));
    float rays = noise(vec2(x * 25.0 + fold * 11.0, t * 0.2 + fi * 5.0));
    float curtain = smoothstep(-0.018, 0.028, h) * exp(-max(h, 0.0) * (5.0 + 6.0 * (1.0 - rays)));
    float strength = smoothstep(0.3, 0.74, fbm3(vec2(x * 0.95 - t * 0.024, fi * 4.0 + 2.0)));
    vec3 tint = mix(vec3(0.1, 0.96, 0.56), vec3(0.45, 0.24, 0.96), smoothstep(0.0, 0.27, h));
    sum += tint * curtain * strength * (0.4 + 0.95 * rays) * (0.9 - 0.17 * fi);
  }
  return sum;
}
float ridge(float x, float seed) {
  float v = 0.0, a = 0.56;
  for (int i = 0; i < 5; i++) {
    float n = noise(vec2(x, seed + float(i) * 7.0));
    v += a * (1.0 - abs(2.0 * n - 1.0));
    x = x * 2.15 + 1.7;
    a *= 0.46;
  }
  return v;
}
vec3 land(vec2 uv, float t) {
  vec3 c = mix(vec3(0.05, 0.135, 0.2), vec3(0.007, 0.015, 0.048), smoothstep(-0.18, 0.5, uv.y));
  c += vec3(0.82, 0.9, 1.0) * (starField(uv, 52.0, 0.85) + 0.5 * starField(uv + 3.0, 95.0, 0.88));
  vec3 lights = curtains(uv, t);
  c += lights;
  float h1 = -0.2 + 0.23 * ridge(uv.x * 1.5 + 4.0, 11.0);
  float m1 = smoothstep(0.0022, -0.0022, uv.y - h1);
  if (m1 > 0.0) {
    float depth = h1 - uv.y;
    /* spurs run down from the peaks at an angle instead of straight down */
    float warp = fbm(uv * 11.0) - 0.5;
    float sx = uv.x + 0.11 * warp + depth * 1.3 * (noise(vec2(uv.x * 2.3, 31.0)) - 0.5);
    float slope = ridge(sx * 1.5 + 4.035, 11.0) - ridge(sx * 1.5 + 3.965, 11.0);
    float streaks = fbm(vec2(sx * 24.0 + depth * 14.0, uv.y * 21.0 + warp * 5.0));
    float snow = smoothstep(0.12, 0.0, depth - 0.1 * (streaks - 0.35)) * smoothstep(0.38, 0.62, streaks);
    float face = smoothstep(-0.035, 0.035, slope);
    vec3 rock = vec3(0.022, 0.052, 0.085) + vec3(0.01, 0.03, 0.035) * face;
    vec3 white = mix(vec3(0.1, 0.18, 0.28), vec3(0.34, 0.55, 0.6), face);
    c = mix(c, mix(rock, white, snow), m1);
    c = mix(c, vec3(0.045, 0.13, 0.17), m1 * smoothstep(-0.07, -0.2, uv.y) * 0.65);
  }
  float h2 = -0.222 + 0.085 * ridge(uv.x * 2.7 + 19.0, 23.0);
  c = mix(c, vec3(0.012, 0.032, 0.05), smoothstep(0.002, -0.002, uv.y - h2));
  float trees = pines(uv, 24.0, -0.214, 0.045, 51.0, 0.0);
  c = mix(c, vec3(0.004, 0.014, 0.02), trees * step(WATER, uv.y));
  return c;
}
void main() {
  vec2 uv = screen();
  float t = u_time;
  vec3 col;
  if (uv.y > WATER) col = land(uv, t);
  else {
    float depth = WATER - uv.y;
    float calm = 0.35 + u_gust;
    float rip = noise(vec2(uv.x * 9.0 + u_drift * 0.4, depth * 150.0 / (1.0 + depth * 3.0) - t * 0.9)) - 0.5;
    float rip2 = noise(vec2(uv.x * 30.0 - u_drift, depth * 260.0 / (1.0 + depth * 4.0) + t * 1.4)) - 0.5;
    vec2 m = vec2(uv.x + rip2 * 0.012 * calm, WATER + depth + (rip * 0.022 + rip2 * 0.008) * calm * smoothstep(0.0, 0.08, depth));
    col = land(m, t) * vec3(0.5, 0.6, 0.68) * (1.0 - depth * 0.7);
    float gustPatch = smoothstep(0.55, 0.85, fbm(vec2(uv.x * 2.5 - u_drift * 0.5, depth * 18.0))) * u_gust;
    col += vec3(0.02, 0.07, 0.07) * gustPatch;
    col += vec3(0.018, 0.04, 0.048) * smoothstep(0.008, 0.0, depth);
  }
  /* pines on both banks, bending with the wind */
  float edge = smoothstep(aspect() * 0.26, aspect() * 0.47, abs(uv.x));
  float bend = 0.18 * u_gust * (0.6 + 0.4 * sin(t * 1.7 + uv.x * 4.0)) + 0.025 * sin(t * 0.9 + uv.x * 9.0);
  float bank = -0.52 + 0.14 * edge;
  float front = pines(uv, 7.0, bank, 0.5 * edge + 0.001, 81.0, bend) * step(0.02, edge);
  col = mix(col, vec3(0.002, 0.007, 0.011), front);
  /* snow carried on the wind */
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float scale = 9.0 + fi * 8.0;
    vec2 g = vec2(uv.x - u_drift * (0.2 - 0.045 * fi), uv.y + t * (0.045 - 0.01 * fi) + 0.03 * sin(uv.x * 5.0 + t + fi)) * scale;
    vec2 id = floor(g), f = fract(g) - 0.5;
    vec4 r = rnd(id + 30.0 * fi);
    if (r.x < 0.82) continue;
    vec2 p = f - (r.yz - 0.5) * 0.6;
    p.x /= 1.0 + 2.6 * u_gust;
    col += vec3(0.7, 0.86, 0.95) * smoothstep(0.07 - 0.012 * fi, 0.0, length(p)) * (0.42 - 0.1 * fi);
  }
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  /* ---------- Fireflies in a moonlit forest ---------- */
  const FOREST = `
float trunks(vec2 uv, float scale, float seed, float thick, float ground, float clearing) {
  float x = uv.x * scale + seed;
  float cover = 0.0;
  for (int i = -1; i <= 1; i++) {
    float id = floor(x) + float(i);
    vec4 r = rnd(vec2(id, seed + 60.0));
    if (r.x < 0.22) continue;
    /* no near trunk grows in front of the moon */
    if (abs(id + 0.5 + (r.y - 0.5) * 0.66 - clearing) < 0.13 * scale) continue;
    float up = uv.y - ground;
    float cx = id + 0.5 + (r.y - 0.5) * 0.66 + (r.w - 0.5) * 0.55 * up * scale * 0.3
             + 0.09 * (noise(vec2(uv.y * 3.5, id + seed)) - 0.5);
    float w = (0.04 + 0.12 * r.z) * thick;
    w *= 1.0 + 1.5 * exp(-max(up, 0.0) * 22.0);
    w *= 1.0 - 0.28 * smoothstep(0.0, 0.8, up);
    float bark = (noise(vec2(uv.y * 60.0, x * 14.0)) - 0.5) * 0.028;
    float d = abs(x - cx) - w - bark;
    float soft = 1.5 * scale / u_res.y;
    cover = max(cover, smoothstep(soft, -soft, d));
    /* a couple of branches */
    float by = uv.y - (-0.02 + 0.3 * r.z);
    float bx = (x - cx) * (r.y > 0.5 ? 1.0 : -1.0);
    if (bx > 0.0 && bx < 0.55) {
      float line = abs(by - bx * (0.1 + 0.12 * r.w) / scale * 3.0 - 0.012 * sin(bx * 14.0 + id));
      cover = max(cover, smoothstep(0.0045 * thick, 0.0015 * thick, line - 0.0016 * (0.55 - bx)) * smoothstep(0.55, 0.3, bx));
    }
  }
  return cover;
}
void main() {
  vec2 uv = screen();
  float t = u_time;
  vec2 moon = vec2(focusX() + 0.06, 0.27);
  float d = length(uv - moon);
  vec3 col = mix(vec3(0.105, 0.255, 0.28), vec3(0.018, 0.055, 0.1), smoothstep(0.0, 0.85, d));
  col += vec3(0.42, 0.68, 0.66) * exp(-d * 4.5) * 0.7;
  col = mix(col, vec3(0.86, 0.95, 0.9), smoothstep(0.052, 0.047, d));
  col -= vec3(0.09, 0.07, 0.05) * smoothstep(0.052, 0.04, d) * smoothstep(0.45, 0.75, fbm(uv * 42.0));

  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float depth = fi / 3.0;
    float ground = -0.2 - 0.075 * fi + 0.05 * (fbm3(vec2(uv.x * 2.6 + fi * 5.0, fi)) - 0.5);
    float tuft = (noise(vec2(uv.x * (120.0 - fi * 18.0), fi * 3.0)) * noise(vec2(uv.x * 23.0, fi * 7.0 + 1.0))) * (0.02 + 0.026 * depth);
    float breeze = 0.0025 * sin(t * 1.4 + uv.x * 30.0 + fi) * (0.4 + u_gust);
    float scale = 8.5 - fi * 1.9;
    float seed = fi * 13.0 + 2.0;
    float clearing = i == 0 ? -999.0 : moon.x * scale + seed;
    float cover = trunks(uv + vec2(breeze * smoothstep(0.0, 0.5, uv.y), 0.0), scale, seed, 0.62 + 0.3 * fi, ground, clearing);
    cover = max(cover, smoothstep(0.003, -0.003, uv.y - ground - tuft));
    vec3 tone = mix(vec3(0.075, 0.19, 0.21), vec3(0.004, 0.017, 0.02), pow(depth, 0.6));
    col = mix(col, tone, cover);
    float mist = fbm(vec2(uv.x * 2.2 + t * (0.014 + 0.006 * fi) + fi * 4.0, uv.y * 7.0 - fi));
    float low = smoothstep(0.2, -0.02, uv.y - ground);
    col = mix(col, vec3(0.14, 0.33, 0.33), mist * low * (0.66 - 0.17 * fi));
    if (i == 1) {
      float slant = (uv.x - moon.x) - (uv.y - moon.y) * -0.42;
      float beam = fbm3(vec2(slant * 11.0 / (1.25 - uv.y), t * 0.035));
      float fade = smoothstep(1.0, 0.1, d) * smoothstep(moon.y, moon.y - 0.2, uv.y);
      col += vec3(0.3, 0.56, 0.52) * pow2(smoothstep(0.4, 0.82, beam)) * fade * 0.75;
    }
  }
  /* leaves overhead */
  float sway = 0.012 * sin(t * 0.8 + uv.x * 3.0) * (0.5 + u_gust);
  float leaves = fbm(vec2((uv.x + sway) * 9.0, uv.y * 12.0)) * 0.75 + 0.35 * noise(vec2((uv.x + sway) * 48.0, uv.y * 52.0));
  float roof = smoothstep(0.16, 0.52, uv.y + 0.2 * smoothstep(0.2, 0.9, abs(uv.x - moon.x)));
  float clearMoon = smoothstep(0.1, 0.24, d);
  col = mix(col, vec3(0.003, 0.012, 0.012), smoothstep(0.86, 0.94, leaves + roof * 0.52) * roof * clearMoon);

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float scale = 4.0 + fi * 3.0;
    vec2 g = uv * scale + vec2(fi * 7.7, fi * 2.3);
    vec2 id = floor(g), f = fract(g) - 0.5;
    vec4 r = rnd(id + 70.0 * fi + 5.0);
    if (r.x < 0.55) continue;
    float low = smoothstep(0.24, 0.04, (id.y + 0.5 - fi * 2.3) / scale);
    if (low <= 0.0) continue;
    vec2 c = vec2(sin(t * (0.22 + 0.3 * r.y) + r.z * 6.28), cos(t * (0.18 + 0.3 * r.w) + r.y * 6.28)) * 0.22;
    float dd = length(f - c) / scale;
    float blink = pow2(max(0.0, sin(t * (0.7 + 1.3 * r.z) + r.w * 30.0)));
    float size = 0.0062 - 0.0013 * fi;
    float core = smoothstep(size, size * 0.3, dd);
    float halo = size * size / (dd * dd + size * size * 2.0) * smoothstep(0.27, 0.08, length(f - c));
    col += vec3(0.86, 1.0, 0.4) * blink * low * (core * 1.1 + halo * 1.15) * (1.0 - 0.16 * fi);
    col += vec3(0.1, 0.14, 0.025) * blink * low * smoothstep(0.27, 0.0, length(f - c)) * (1.0 - 0.22 * fi);
  }
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  /* ---------- Drifting past a ringed planet ---------- */
  const SPACE = `
void main() {
  vec2 uv = screen();
  float t = u_time;
  vec3 col = vec3(0.006, 0.008, 0.024);
  vec2 p = uv * 1.55 + vec2(t * 0.0055, t * 0.0012);
  vec2 q = vec2(fbm(p), fbm(p + vec2(5.2, 1.3)));
  float r = fbm(p * 1.35 + 2.3 * q + vec2(t * 0.003, 0.0));
  float dens = smoothstep(0.34, 0.92, r);
  vec3 gas = mix(vec3(0.05, 0.1, 0.34), vec3(0.46, 0.1, 0.46), smoothstep(0.32, 0.68, q.x));
  col += gas * dens * 0.95;
  col += vec3(0.08, 0.48, 0.6) * pow2(smoothstep(0.34, 0.8, q.y * r * 1.55)) * 0.55;
  col += vec3(0.9, 0.45, 0.4) * pow2(pow2(smoothstep(0.55, 0.95, r))) * 0.5;
  float dust = smoothstep(0.48, 0.74, fbm(p * 2.9 + q * 3.2));
  col *= 1.0 - 0.6 * dust * smoothstep(0.1, 0.7, dens);

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 s = uv + vec2(t * (0.0028 + 0.0032 * fi), 0.0) + fi * 2.7;
    float star = starField(s, 24.0 + fi * 34.0, 0.86);
    vec3 hue = mix(vec3(0.65, 0.8, 1.0), vec3(1.0, 0.86, 0.68), noise(s * 7.0));
    col += hue * star * (1.0 - 0.2 * fi);
  }
  /* a few bright stars with rays */
  for (int i = 0; i < 5; i++) {
    vec4 k = rnd(vec2(float(i) * 11.0, 201.0));
    vec2 at = (k.xy - 0.5) * vec2(aspect(), 0.9);
    vec2 o = uv - at;
    float tw = 0.75 + 0.25 * sin(t * (0.6 + k.z) + k.w * 6.0);
    float glare = 0.00002 / (dot(o, o) + 0.00002);
    glare += 0.35 * exp(-abs(o.x) * 900.0) * exp(-abs(o.y) * 42.0) + 0.35 * exp(-abs(o.y) * 900.0) * exp(-abs(o.x) * 42.0);
    col += vec3(0.8, 0.88, 1.0) * glare * tw;
  }

  vec2 centre = vec2(focusX() + min(0.38, aspect() * 0.22), -0.34);
  float R = 0.36;
  vec2 o = uv - centre;
  float d = length(o) / R;
  vec3 L = normalize(vec3(-0.7, 0.55, 0.42));
  vec2 tilted = mat2(0.94, -0.342, 0.342, 0.94) * o;
  float e = length(tilted * vec2(1.0, 4.4)) / R;
  float band = smoothstep(1.38, 1.46, e) * smoothstep(2.05, 1.95, e);
  band *= 0.35 + 0.65 * noise(vec2(e * 34.0, 4.0));
  band *= 1.0 - 0.85 * smoothstep(0.03, 0.0, abs(e - 1.72));
  vec3 ringTone = mix(vec3(0.42, 0.36, 0.52), vec3(0.86, 0.72, 0.62), noise(vec2(e * 11.0, 9.0)));

  float side = smoothstep(-0.7, 0.7, dot(normalize(o + 0.0001), L.xy));
  col += vec3(0.22, 0.5, 1.0) * exp(-max(d - 1.0, 0.0) * 16.0) * step(1.0, d) * (0.1 + 0.55 * side);
  if (!(d < 1.0 && tilted.y > 0.0) && d >= 1.0) col = mix(col, ringTone * 0.78, band * 0.72);
  if (d < 1.01) {
    float z = sqrt(max(0.0, 1.0 - d * d));
    vec3 n = vec3(o / R, z);
    vec2 axis = mat2(0.94, -0.342, 0.342, 0.94) * n.xy;
    float lon = atan(axis.x, n.z + 0.0001) + t * 0.014;
    float lat = axis.y;
    float swirl = fbm(vec2(lon * 3.1, lat * 7.0));
    float bands = fbm(vec2(lon * 1.2 + swirl * 1.6, lat * 9.5 + swirl * 1.3));
    vec3 surf = mix(vec3(0.075, 0.13, 0.34), vec3(0.5, 0.36, 0.62), smoothstep(0.32, 0.62, bands));
    surf = mix(surf, vec3(0.85, 0.66, 0.62), smoothstep(0.58, 0.82, bands));
    float light = dot(n, L);
    vec3 body = surf * (smoothstep(-0.18, 0.85, light) * 1.1 + 0.025);
    float shadow = smoothstep(0.1, 0.02, abs(tilted.y / R + 0.2 + 0.1 * tilted.x / R));
    body *= 1.0 - 0.4 * shadow;
    body += vec3(0.3, 0.62, 1.0) * pow(1.0 - z, 2.4) * smoothstep(-0.25, 0.65, light) * 1.15;
    col = mix(col, body, smoothstep(1.006, 0.994, d));
  }
  if (tilted.y <= 0.0 && d < 1.0) col = mix(col, ringTone * (0.5 + 0.4 * smoothstep(-0.2, 0.7, -o.x / R)), band * 0.82);

  float cycle = t / 9.0;
  vec4 k = rnd(vec2(floor(cycle), 177.0));
  float life = fract(cycle) * 7.0;
  if (life < 1.0) {
    vec2 from = vec2((k.x - 0.5) * aspect(), 0.2 + 0.25 * k.y);
    vec2 dir = normalize(vec2(k.z > 0.5 ? 1.0 : -1.0, -0.38 - 0.3 * k.w));
    vec2 head = from + dir * life * 0.6;
    vec2 back = uv - head;
    float along = clamp(dot(back, -dir), 0.0, 0.2);
    float dl = length(back + dir * along);
    col += vec3(0.8, 0.9, 1.0) * smoothstep(0.0028, 0.0, dl) * (1.0 - along / 0.2) * sin(life * 3.14159);
  }
  gl_FragColor = vec4(finish(col, uv), 1.0);
}
`;

  const list = [
    { id: "rain", name: "Rainy night", accent: "#8fd0ff", mix: { rain: .75, thunder: .6 }, code: RAIN },
    { id: "fire", name: "Campfire", accent: "#ffb866", mix: { fire: .85, crickets: .2 }, code: FIRE },
    { id: "ocean", name: "Sunset sea", accent: "#ffb09a", mix: { waves: .85, wind: .14 }, code: OCEAN },
    { id: "aurora", name: "Northern lights", accent: "#8ff0c8", mix: { wind: .75, hum: .16 }, code: AURORA },
    { id: "forest", name: "Firefly forest", accent: "#d9f27e", mix: { crickets: .75, wind: .22 }, code: FOREST },
    { id: "space", name: "Deep space", accent: "#c4b3ff", mix: { hum: .75, brown: .22 }, code: SPACE }
  ];

  /* ---------- Drawing ---------- */
  const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

  // The same random picture every time, so scenes look the same on every device
  function noisePixels() {
    const data = new Uint8Array(256 * 256 * 4);
    let seed = 20261130;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed >>> 24;
    }
    return data;
  }

  function create(canvas, options = {}) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false,
      preserveDrawingBuffer: !!options.keepFrame });
    if (!gl) return null;
    let programs = new Map(), current = null, frame = 0, last = 0, quality = 1, slowFrames = 0, counted = 0, lost = false;
    let time = 40 + Math.random() * 200, drift = 0;
    const env = { flash: 0, gust: .45 };

    function setup() {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePixels());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    function build(scene) {
      if (programs.has(scene.id)) return programs.get(scene.id);
      const shader = (type, source) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      let built = null;
      try {
        const program = gl.createProgram();
        // pow2 is declared before the shared code so every scene can use it
        const source = HEAD.replace("uniform vec2 u_res;", "uniform vec2 u_res;\nfloat pow2(float v) { return v * v; }") + scene.code;
        gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, shader(gl.FRAGMENT_SHADER, source));
        gl.bindAttribLocation(program, 0, "a");
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        const at = (name) => gl.getUniformLocation(program, name);
        built = { program, res: at("u_res"), time: at("u_time"), flash: at("u_flash"), gust: at("u_gust"), drift: at("u_drift"), noise: at("u_noise") };
      } catch (error) {
        if (!gl.isContextLost()) console.warn(`Scene "${scene.id}" could not start:`, error.message);
        return null;
      }
      programs.set(scene.id, built);
      return built;
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      let w = canvas.clientWidth * dpr * quality, h = canvas.clientHeight * dpr * quality;
      const limit = 1500000 * quality;
      if (w * h > limit) { const k = Math.sqrt(limit / (w * h)); w *= k; h *= k; }
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }

    function draw() {
      if (!current || lost) return;
      const p = build(current);
      if (!p) return;
      if (!options.fixedSize) resize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(p.program);
      gl.uniform2f(p.res, canvas.width, canvas.height);
      gl.uniform1f(p.time, time % 3600);
      gl.uniform1f(p.flash, env.flash);
      gl.uniform1f(p.gust, env.gust);
      gl.uniform1f(p.drift, drift % 512);
      gl.uniform1i(p.noise, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function loop(now) {
      frame = requestAnimationFrame(loop);
      if (now - last < 31) return; // about 30 pictures a second saves battery
      const gap = last ? now - last : 33;
      last = now;
      const dt = Math.min(gap / 1000, .1);
      options.beforeFrame?.(env, dt);
      time += dt;
      drift += dt * (.12 + env.gust * .75);
      // Lower the sharpness on slower devices until movement is smooth
      counted++;
      if (gap > 55) slowFrames++;
      if (counted >= 45) {
        if (slowFrames > 22 && quality > .42) quality *= .78;
        counted = slowFrames = 0;
      }
      draw();
    }

    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { lost = false; programs = new Map(); setup(); draw(); });
    setup();

    return {
      env,
      show(id) {
        current = list.find((s) => s.id === id) || list[0];
        const ok = !!build(current);
        if (ok) draw();
        return ok;
      },
      play() { if (!frame) { last = 0; frame = requestAnimationFrame(loop); } },
      pause() { cancelAnimationFrame(frame); frame = 0; },
      draw,
      at(seconds, travelled = 0) { time = seconds; drift = travelled; draw(); } // used to make the still pictures
    };
  }

  return { list, create };
})();
