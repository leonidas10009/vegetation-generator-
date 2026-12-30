/* Geometry builder: every part (tube, leaf, petal, fruit) appends into one buffer. */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.birth = []; this.pivot = []; this.hasGrowth = false; }
  get count() { return this.p.length / 3; }
  vert(v, u, w, col, birth = 0, piv = null) {
    this.p.push(v.x, v.y, v.z); this.n.push(0, 0, 0); this.uv.push(u, w);
    this.c.push(col[0], col[1], col[2]);
    this.birth.push(birth);
    const pv = piv || v;
    this.pivot.push(pv.x, pv.y, pv.z);
    return this.count - 1;
  }
  /* mark vertices [v0..count-1] as static substrate (always visible at 0% growth) */
  tagStatic(v0 = 0) {
    this.hasGrowth = true;
    for (let k = v0; k < this.birth.length; k++) {
      this.birth[k] = -1.0;
      const o = k * 3;
      this.pivot[o] = this.p[o]; this.pivot[o + 1] = this.p[o + 1]; this.pivot[o + 2] = this.p[o + 2];
    }
  }
  /* mark vertices [v0..count-1] to sprout & inflate smoothly out of anchor point `piv` */
  tagSprout(v0, birth, piv) {
    this.hasGrowth = true;
    for (let k = v0; k < this.birth.length; k++) {
      this.birth[k] = birth;
      const o = k * 3;
      this.pivot[o] = piv.x; this.pivot[o + 1] = piv.y; this.pivot[o + 2] = piv.z;
    }
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  /* area-weighted normals for the triangles added since index position i0 */
  normals(i0) {
    const { p, n, i } = this;
    for (let k = i0; k < i.length; k += 3) {
      const A = i[k] * 3, B = i[k + 1] * 3, C = i[k + 2] * 3;
      const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2];
      const vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const o of [A, B, C]) { n[o] += nx; n[o + 1] += ny; n[o + 2] += nz; }
    }
  }
  build() {
    const { n } = this;
    for (let k = 0; k < n.length; k += 3) {
      const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
      n[k] /= l; n[k + 1] /= l; n[k + 2] /= l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
const WHITE = [1, 1, 1];
const rgb = (hex) => { const c = lin(hex); return [c.r, c.g, c.b]; };

/* Sweep a ring along a path using parallel transport frames. */
function tube(B, pts, radii, sides, o = {}) {
  const n = pts.length, start = B.count, i0 = B.i.length;
  const tang = [];
  for (let i = 0; i < n; i++) tang.push(V3().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize());
  let nrm = Math.abs(tang[0].y) < 0.95 ? V3(0, 1, 0).cross(tang[0]).normalize() : V3(1, 0, 0).cross(tang[0]).normalize();
  const q = new THREE.Quaternion();
  let len = 0;
  const uRep = o.uRep || 1, vScale = o.vScale || 1, v0 = o.vOffset || 0, uTwist = o.uTwist || 0;
  const hasB = Array.isArray(o.birth);
  if (hasB) B.hasGrowth = true;
  for (let i = 0; i < n; i++) {
    if (i > 0) { q.setFromUnitVectors(tang[i - 1], tang[i]); nrm.applyQuaternion(q); len += pts[i].distanceTo(pts[i - 1]); }
    const bin = V3().crossVectors(tang[i], nrm).normalize();
    const frac = i / (n - 1);
    const col = o.color ? o.color(frac, pts[i]) : WHITE;
    const bt = hasB ? lerp(o.birth[0], o.birth[1], frac) : 0;
    const piv = hasB && i > 0 ? pts[Math.max(0, i - 1)] : pts[i];
    for (let j = 0; j <= sides; j++) {
      const a = (j % sides) / sides * TAU;
      let r = radii[i];
      if (o.shape) r *= o.shape(a, frac, len, pts[i]);
      _a.copy(nrm).multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
      _b.copy(pts[i]).addScaledVector(_a, r);
      B.vert(_b, j / sides * uRep + len * uTwist, v0 + len / vScale, col, bt, piv);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
    const a = start + i * row + j, b = a + 1, c = a + row, d = c + 1;
    B.tri(a, b, c); B.tri(b, d, c);
  }
  B.normals(i0);
  for (let i = 0; i < n; i++) { /* weld the UV seam normals */
    const a = (start + i * row) * 3, b = (start + i * row + sides) * 3;
    for (let k = 0; k < 3; k++) { const s = B.n[a + k] + B.n[b + k]; B.n[a + k] = s; B.n[b + k] = s; }
  }
  if (o.cap) {
    const c0 = B.i.length, tip = V3().copy(pts[n - 1]).addScaledVector(tang[n - 1], radii[n - 1] * (o.capLen || 0.8));
    const t = B.vert(tip, 0.5 * uRep, v0 + len / vScale, o.color ? o.color(1, pts[n - 1]) : WHITE, hasB ? o.birth[1] : 0, pts[n - 1]);
    const base = start + (n - 1) * row;
    for (let j = 0; j < sides; j++) B.tri(base + j, base + j + 1, t);
    B.normals(c0);
  }
}

/* width profiles, t: 0 = petiole, 1 = tip */
const PROFILE = {
  ovate: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.72))), 0.95),
  elliptic: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.92))), 0.78),
  lance: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.78))), 1.15),
  strap: (t) => Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.8) * (0.55 + 0.45 * smooth(0, 0.25, t)),
  oak: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.18))), 0.62) * (0.58 + 0.42 * Math.pow(Math.abs(Math.sin(t * Math.PI * 4.3 + 0.35)), 0.55)),
  serrate: (t) => PROFILE.ovate(t) * (1 + (t > 0.08 && t < 0.92 ? ((t * 16) % 1) * 0.12 - 0.06 : 0)),
  heart: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.56))), 0.82) * (1 + 0.04 * Math.sin(t * 46)),
  obovate: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.55))), 0.6),
  pinna: (t) => Math.max(0, 1 - Math.pow(t, 1.7)) * smooth(0, 0.08, t + 0.03) * (0.72 + 0.28 * Math.abs(Math.sin(t * Math.PI * 8))),
  sinuate: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.85))), 0.72) * (0.82 + 0.18 * Math.sin(t * Math.PI * 6.5 - 0.5)),
  pinnatifid: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.92))), 0.62) * (0.56 + 0.44 * Math.pow(Math.abs(Math.sin(t * Math.PI * 5.2 + 0.2)), 0.75)),
};

/* A blade from the origin along +Y, upper face +Z, transformed by matrix M. */
function blade(B, M, o) {
  const seg = o.seg || 6, half = o.cross || 1, start = B.count, i0 = B.i.length;
  const col = o.color || WHITE, tipCol = o.tipColor || col;
  const phase = o.phase || 0;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = Math.max(o.prof(t) * o.wid * 0.5, o.wid * 0.012);
    const ang = (o.curl || 0) * t;
    /* integrate the longitudinal curl so the blade keeps its length */
    const yy = Math.abs(o.curl || 0) < 1e-3 ? t * o.len : Math.sin(ang) / o.curl * o.len;
    const zz = Math.abs(o.curl || 0) < 1e-3 ? 0 : (1 - Math.cos(ang)) / o.curl * o.len;
    for (let s = -half; s <= half; s++) {
      const f = s / half, x = f * w;
      let z = zz + Math.abs(f) * w * (o.fold || 0) + f * f * w * (o.cup || 0);
      if (o.wave) z += Math.sin(t * (o.waveF || 3) * TAU + phase + (f > 0 ? 1.7 : 0)) * o.wave * w * Math.abs(f);
      const y = yy - (o.notch || 0) * o.len * Math.pow(1 - t, 3) * Math.abs(f);
      _d.set(x, y, z);
      if (o.twist) _d.applyAxisAngle(UP, o.twist * t);
      _d.applyMatrix4(M);
      B.vert(_d, 0.5 + 0.5 * f * (w / (o.wid * 0.5)), t, t > 0.7 ? [lerp(col[0], tipCol[0], (t - 0.7) / 0.3), lerp(col[1], tipCol[1], (t - 0.7) / 0.3), lerp(col[2], tipCol[2], (t - 0.7) / 0.3)] : col);
    }
  }
  const row = half * 2 + 1;
  for (let i = 0; i < seg; i++) for (let j = 0; j < row - 1; j++) {
    const a = start + i * row + j, b = a + 1, c = a + row, d = c + 1;
    B.tri(a, b, c); B.tri(b, d, c);
  }
  B.normals(i0);
}

/* five-lobed maple blade */
function palmate(B, M, o) {
  const L = o.len, start = B.count, i0 = B.i.length, col = o.color || WHITE;
  const pts = o.pts || [[-180, 0.34], [-146, 0.38], [-112, 0.72], [-92, 0.4], [-74, 0.54], [-52, 0.92], [-38, 0.66], [-28, 0.42], [-17, 0.66], [-9, 0.7], [0, 1], [9, 0.7], [17, 0.66], [28, 0.42], [38, 0.66], [52, 0.92], [74, 0.54], [92, 0.4], [112, 0.72], [146, 0.38], [180, 0.34]];
  const cy = L * 0.38, R = L * 0.62;
  const emit = (x, y) => {
    const d = Math.hypot(x, y - cy) / R;
    _d.set(x, y, d * d * L * (o.droop ?? -0.16) + Math.abs(x) * (o.fold ?? 0.14)).applyMatrix4(M);
    return B.vert(_d, 0.5 + x / (R * 2), clamp(y / L), col);
  };
  const c = emit(0, cy);
  const ring = pts.map(([a, r]) => emit(Math.sin(a * DEG) * r * R, cy + Math.cos(a * DEG) * r * R));
  const inner = pts.map(([a, r]) => emit(Math.sin(a * DEG) * r * R * 0.5, cy + Math.cos(a * DEG) * r * R * 0.5));
  for (let k = 0; k < pts.length - 1; k++) {
    B.tri(c, inner[k + 1], inner[k]);
    B.tri(inner[k], inner[k + 1], ring[k]);
    B.tri(inner[k + 1], ring[k + 1], ring[k]);
  }
  B.normals(i0);
}

/* matrix that places +Y along dir with +Z leaning towards `face` */
function orient(pos, dir, face = UP, roll = 0, scale = 1) {
  const y = V3().copy(dir).normalize();
  let z = V3().copy(face).addScaledVector(y, -face.dot(y));
  if (z.lengthSq() < 1e-5) z = V3(1, 0, 0).addScaledVector(y, -y.x);
  z.normalize();
  if (roll) z.applyAxisAngle(y, roll);
  const x = V3().crossVectors(y, z);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  if (scale !== 1) m.scale(V3(scale, scale, scale));
  m.setPosition(pos);
  return m;
}

/* surface of revolution along +Y, used for fruit, buds and capsules */
function lathe(B, M, profile, sides, col, uvScale = 1) {
  const start = B.count, i0 = B.i.length, row = sides + 1;
  profile.forEach(([r, y], k) => {
    for (let j = 0; j <= sides; j++) {
      const a = (j % sides) / sides * TAU;
      _d.set(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(M);
      B.vert(_d, j / sides * uvScale, k / (profile.length - 1), col);
    }
  });
  for (let k = 0; k < profile.length - 1; k++) for (let j = 0; j < sides; j++) {
    const a = start + k * row + j, b = a + 1, c = a + row, d = c + 1;
    B.tri(a, c, b); B.tri(b, c, d);
  }
  B.normals(i0);
  /* weld UV seam normals so specular highlights wrap seamlessly */
  for (let k = 0; k < profile.length; k++) {
    const a = (start + k * row) * 3, b = (start + k * row + sides) * 3;
    for (let q = 0; q < 3; q++) { const s = B.n[a + q] + B.n[b + q]; B.n[a + q] = s; B.n[b + q] = s; }
  }
}

/* Sculpted organic lathe with per-vertex radial/height/color deformation for fruits, veggies & mushrooms */
function sculptLathe(B, M, profile, sides, o = {}) {
  const start = B.count, i0 = B.i.length, row = sides + 1;
  const uvU = o.uvU ?? 1, uvV = o.uvV ?? 1;
  const flip = !!o.flip;
  profile.forEach(([r0, y0], k) => {
    const v = k / (profile.length - 1);
    for (let j = 0; j <= sides; j++) {
      const u = j / sides, a = (j % sides) / sides * TAU;
      let r = r0, y = y0, dx = 0, dz = 0;
      if (o.rFn) r *= o.rFn(a, v, r0, y0);
      if (o.yFn) y += o.yFn(a, v, r0, y0);
      if (o.offFn) { const off = o.offFn(a, v, r0, y0); dx = off[0]; dz = off[1]; }
      const col = o.color ? o.color(a, v, r, y) : (o.col || WHITE);
      _d.set(Math.cos(a) * r + dx, y, Math.sin(a) * r + dz).applyMatrix4(M);
      const tu = o.planarUV ? _d.x * o.planarUV : u * uvU;
      const tv = o.planarUV ? _d.z * o.planarUV : v * uvV;
      B.vert(_d, tu, tv, col);
    }
  });
  for (let k = 0; k < profile.length - 1; k++) for (let j = 0; j < sides; j++) {
    const a = start + k * row + j, b = a + 1, c = a + row, d = c + 1;
    if (flip) { B.tri(a, b, c); B.tri(b, d, c); } else { B.tri(a, c, b); B.tri(b, c, d); }
  }
  B.normals(i0);
  for (let k = 0; k < profile.length; k++) {
    const a = (start + k * row) * 3, b = (start + k * row + sides) * 3;
    for (let q = 0; q < 3; q++) { const s = B.n[a + q] + B.n[b + q]; B.n[a + q] = s; B.n[b + q] = s; }
  }
}

function bezier3(p0, p1, p2, p3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(V3().addScaledVector(p0, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(p3, t * t * t));
  }
  return out;
}
function alongPath(pts, t) {
  const f = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i;
  return { p: V3().lerpVectors(pts[i], pts[i + 1], k), d: V3().subVectors(pts[i + 1], pts[i]).normalize(), i, k };
}
