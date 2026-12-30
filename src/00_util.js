'use strict';
const TAU = Math.PI * 2, DEG = Math.PI / 180, GOLDEN = 137.50776405 * DEG;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = new THREE.Vector3(0, 1, 0);

function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.jit = (amp) => (r() - 0.5) * 2 * amp;
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.unit = () => {
    const z = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - z * z);
    return V3(s * Math.cos(t), z, s * Math.sin(t));
  };
  return r;
}

/* ---------- value noise (periodic 2D for tileable textures, 3D for geometry) ---------- */
const PERM = (() => {
  const r = makeRng(9137), p = new Uint16Array(512);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[256 + i] = p[i];
  return p;
})();
const hash2 = (x, y) => PERM[PERM[x & 255] + (y & 255)] / 255;
function pnoise(x, y, px, py) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((iy % py) + py) % py, y1 = (y0 + 1) % py;
  const a = hash2(x0, y0), b = hash2(x1, y0), c = hash2(x0, y1), d = hash2(x1, y1);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function pfbm(u, v, px, py, oct = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let o = 0; o < oct; o++) {
    const m = 1 << o;
    s += a * pnoise(u * px * m, v * py * m, px * m, py * m);
    t += a; a *= 0.5;
  }
  return s / t;
}
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const h = (i, j, k) => PERM[PERM[PERM[i & 255] + (j & 255)] + (k & 255)] / 255;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  return lerp(
    lerp(lerp(h(ix, iy, iz), h(ix + 1, iy, iz), u), lerp(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v),
    lerp(lerp(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), lerp(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v),
    w);
}

/* sRGB hex -> linear THREE.Color */
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
