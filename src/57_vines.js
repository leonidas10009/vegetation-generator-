/* ---------- climbing plants: supports, surface index, growth and species ---------- */

/* ----- support textures ----- */
function surfaceTexture(kind) {
  return cached('sup-' + kind, () => {
    const S = 512, t = [0, 0, 0];
    let paint;
    if (kind === 'brick') {
      paint = (u, v, o) => {
        const rows = 12, cols = 4, row = Math.floor(v * rows), uu = u * cols + (row % 2) * 0.5;
        const fx = uu - Math.floor(uu), fy = v * rows - row;
        const n = pfbm(u, v, 8, 8, 4), g = pfbm(u + 0.3, v, 64, 64, 2);
        const brick = smooth(0.015, 0.05, Math.min(fx, 1 - fx)) * smooth(0.05, 0.14, Math.min(fy, 1 - fy) + (g - 0.5) * 0.08);
        const id = hash2((Math.floor(uu) % cols + cols) % cols, row);
        mix3([126, 62, 42], [176, 104, 70], clamp(id + (n - 0.5) * 1.2), t);
        mix3([176, 166, 148], t, brick, t);
        const k = 0.82 + g * 0.36;
        o[0] = t[0] * k; o[1] = t[1] * k; o[2] = t[2] * k; o[3] = brick * 0.8 + g * 0.3;
      };
    } else if (kind === 'wood') {
      paint = (u, v, o) => {
        const s = pfbm(u, v, 40, 3, 4), n = pfbm(u, v, 5, 5, 4);
        mix3([84, 58, 36], [156, 118, 80], clamp(s * 1.8 - 0.45 + (n - 0.5) * 0.6), t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = s;
      };
    } else { /* stone */
      paint = (u, v, o) => {
        const n = pfbm(u, v, 5, 5, 5), g = pfbm(u + 0.4, v + 0.2, 64, 64, 2);
        mix3([130, 120, 104], [196, 186, 166], clamp(n * 1.9 - 0.45), t);
        mix3(t, [110, 116, 84], smooth(0.6, 0.76, pfbm(u + 0.7, v, 4, 4, 4)) * 0.6, t);
        const k = 0.82 + g * 0.36;
        o[0] = t[0] * k; o[1] = t[1] * k; o[2] = t[2] * k; o[3] = n * 0.7 + g * 0.4;
      };
    }
    const { canvas, height } = paintPixels(S, S, paint);
    return { map: toTex(canvas, { repeat: true }), normal: toTex(normalFromHeight(height, S, S, kind === 'brick' ? 4 : 2.5), { srgb: false, repeat: true }) };
  });
}

/* world-scale box mapping */
function boxUV(geo, scale) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3).fill(1);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv[i * 2] = (ax > ay && ax > az ? z : x) / scale;
    uv[i * 2 + 1] = (ay > ax && ay > az ? z : y) / scale;
  }
  if (!geo.userData.keepUV) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/* keep a primitive's own cylindrical mapping */
function wrapUV(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); g.userData.keepUV = true; return g; }
function mergeGeos(list) {
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    const total = list.reduce((s, g) => s + g.attributes[name].count, 0);
    const a = new Float32Array(total * size);
    let o = 0;
    for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  out.setIndex([...Array(out.attributes.position.count).keys()]);
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
const box = (w, h, d, x, y, z, ry = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};
const cyl = (rt, rb, h, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, Math.max(1, Math.round(h * 4))); g.translate(x, y, z); return g; };

const SUPPORTS = {
  muro: { name: 'Muro', tex: 'brick', scale: 1, make: () => [box(4.4, 2.7, 0.34, 0, 1.35, 0), box(4.55, 0.12, 0.46, 0, 2.76, 0)] },
  arco: {
    name: 'Arco', tex: 'stone', scale: 1.2,
    make: () => {
      const out = [box(0.42, 1.9, 0.6, -1.3, 0.95, 0), box(0.42, 1.9, 0.6, 1.3, 0.95, 0)];
      const s = new THREE.Shape();
      s.absarc(0, 0, 1.51, 0, Math.PI, false);
      s.absarc(0, 0, 1.09, Math.PI, 0, true);
      const a = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 32 });
      a.translate(0, 1.9, -0.3);
      out.push(a);
      return out;
    },
  },
  pergola: {
    name: 'Pérgola', tex: 'wood', scale: 1,
    make: () => {
      const out = [];
      for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) out.push(box(0.16, 2.5, 0.16, x, 1.25, z));
      for (const z of [-1, 1]) out.push(box(3.7, 0.16, 0.12, 0, 2.56, z));
      for (let i = 0; i < 9; i++) out.push(box(0.08, 0.1, 2.5, -1.68 + i * 0.42, 2.69, 0));
      return out;
    },
  },
  columna: { name: 'Columna', tex: 'stone', scale: 1, make: () => [box(0.82, 0.05, 0.82, 0, 0.025, 0), wrapUV(cyl(0.29, 0.34, 2.9, 0, 1.47, 0, 40), 2, 3), cyl(0.4, 0.3, 0.16, 0, 3.0, 0), box(0.86, 0.16, 0.86, 0, 3.16, 0)] },
  celosia: {
    name: 'Celosía', tex: 'wood', scale: 0.7,
    make: () => {
      const out = [box(0.11, 2.6, 0.09, -1.5, 1.3, 0), box(0.11, 2.6, 0.09, 1.5, 1.3, 0), box(3.11, 0.09, 0.09, 0, 2.56, 0)];
      for (let i = 1; i < 8; i++) out.push(box(0.05, 2.5, 0.04, -1.5 + i * 0.375, 1.25, 0.01));
      for (let j = 1; j < 7; j++) out.push(box(3, 0.05, 0.04, 0, j * 0.37, -0.02));
      return out;
    },
  },
  roca: {
    name: 'Roca', tex: 'stone', scale: 1.4,
    make: () => {
      const g = new THREE.SphereGeometry(1, 72, 48), p = g.attributes.position, v = V3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const k = 1 + (noise3(v.x * 1.6 + 4, v.y * 1.6, v.z * 1.6) - 0.5) * 0.75 + (noise3(v.x * 5, v.y * 5 + 7, v.z * 5) - 0.5) * 0.18;
        v.multiplyScalar(k);
        p.setXYZ(i, v.x * 1.5, v.y * 1.25 + 0.8, v.z * 1.15);
      }
      g.computeVertexNormals();
      return [g];
    },
  },
};

/* a model the user loaded, already normalised (triangle soup in metres) */
let CUSTOM_SUPPORT = null;
function setCustomSupport(object) {
  object.updateMatrixWorld(true);
  const pos = [];
  const v = V3();
  object.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    const p = m.geometry.attributes.position, idx = m.geometry.index;
    const n = idx ? idx.count : p.count;
    if (pos.length / 9 + n / 3 > 250000) throw new Error('el modelo tiene más de 250.000 triángulos; simplifícalo antes');
    for (let i = 0; i < n - (n % 3); i++) { v.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); }
  });
  if (!pos.length) throw new Error('no contiene ninguna malla de triángulos');
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeBoundingBox();
  const b = g.boundingBox, size = b.getSize(V3()), c = b.getCenter(V3());
  const s = 3 / Math.max(size.x, size.y, size.z, 1e-6);
  g.translate(-c.x, -b.min.y, -c.z);
  g.scale(s, s, s);
  g.computeVertexNormals();
  CUSTOM_SUPPORT = g;
}

function supportGeometry(key) {
  if (key === 'modelo' && CUSTOM_SUPPORT) return { geo: mergeGeos([boxUV(CUSTOM_SUPPORT.clone(), 1.2)]), tex: 'stone' };
  const S = SUPPORTS[key] || SUPPORTS.muro;
  return { geo: mergeGeos(S.make().map((g) => boxUV(g, S.scale))), tex: S.tex };
}

/* ----- closest point on a triangle mesh (spatial hash) ----- */
class SurfaceIndex {
  constructor(geo) {
    const p = geo.attributes.position.array, idx = geo.index.array;
    this.tris = [];
    const cell = (this.cell = 0.25), map = (this.map = new Map());
    for (let i = 0; i < idx.length; i += 3) {
      const t = new THREE.Triangle(V3().fromArray(p, idx[i] * 3), V3().fromArray(p, idx[i + 1] * 3), V3().fromArray(p, idx[i + 2] * 3));
      const n = t.getNormal(V3());
      if (n.lengthSq() < 0.5) continue;
      const id = this.tris.push({ t, n, seen: 0 }) - 1;
      const lo = [0, 1, 2].map((k) => Math.floor(Math.min(t.a.getComponent(k), t.b.getComponent(k), t.c.getComponent(k)) / cell));
      const hi = [0, 1, 2].map((k) => Math.floor(Math.max(t.a.getComponent(k), t.b.getComponent(k), t.c.getComponent(k)) / cell));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        const key = `${x},${y},${z}`;
        let l = map.get(key);
        if (!l) map.set(key, (l = []));
        l.push(id);
      }
    }
    this.stamp = 0;
    this._q = V3();
  }
  /* nearest surface point within one cell (0.25 m) of p, preferring faces that look towards p */
  closest(p) {
    const c = this.cell, x = Math.floor(p.x / c), y = Math.floor(p.y / c), z = Math.floor(p.z / c);
    const stamp = ++this.stamp;
    let best = null, bd = c * c, bs = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const l = this.map.get(`${x + i},${y + j},${z + k}`);
      if (!l) continue;
      for (const id of l) {
        const tr = this.tris[id];
        if (tr.seen === stamp) continue;
        tr.seen = stamp;
        tr.t.closestPointToPoint(p, this._q);
        const d = this._q.distanceToSquared(p);
        if (d > bd + 1e-7) continue;
        const side = (p.x - this._q.x) * tr.n.x + (p.y - this._q.y) * tr.n.y + (p.z - this._q.z) * tr.n.z;
        if (d < bd - 1e-7 || side > bs) { best = best || { point: V3(), n: V3() }; best.point.copy(this._q); best.n.copy(tr.n); bd = d; bs = side; }
      }
    }
    if (best) best.dist = Math.sqrt(bd);
    return best;
  }
}

/* starting points around the foot of any support */
function autoSeeds(index, geo, rng, count) {
  const b = geo.boundingBox, cand = [];
  const limit = b.min.y + Math.max(0.25, (b.max.y - b.min.y) * 0.06);
  for (const { t, n } of index.tris) {
    if (Math.min(t.a.y, t.b.y, t.c.y) > limit || Math.abs(n.y) > 0.7) continue;
    for (let k = 0; k < 14; k++) {
      let u = rng(), v = rng();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const q = V3().copy(t.a).addScaledVector(V3().subVectors(t.b, t.a), u).addScaledVector(V3().subVectors(t.c, t.a), v);
      if (q.y <= limit) cand.push({ point: q.setY(Math.max(0.03, b.min.y + 0.03)), n: n.clone() });
    }
  }
  if (!cand.length) return [];
  /* farthest-point sampling, favouring faces turned to the opening camera */
  const out = [cand.reduce((a, c) => (c.n.z * 2 - Math.abs(c.point.x) * 0.3 + rng() > a.n.z * 2 - Math.abs(a.point.x) * 0.3 + rng() ? c : a))];
  while (out.length < count) {
    let best = null, bs = -1;
    for (const c of cand) {
      const d = Math.min(...out.map((o) => o.point.distanceTo(c.point))) * (0.6 + 0.4 * Math.max(0, c.n.z) + rng() * 0.15);
      if (d > bs) { bs = d; best = c; }
    }
    if (bs < 0.2) break;
    out.push(best);
  }
  return out;
}

/* ----- growth: shoots that crawl over the surface and branch ----- */
function crawl(C, index, seeds, P) {
  const { rng } = C;
  const step = 0.075, occ = new Map(), shoots = [];
  const cellKey = (p) => `${Math.round(p.x / 0.16)},${Math.round(p.y / 0.16)},${Math.round(p.z / 0.16)}`;
  let budget = Math.round(P.steps * clamp(C.density, 0.25, 1.5) * C.size);
  const queue = seeds.map((s, i) => {
    const a = V3().crossVectors(s.n, UP).normalize().multiplyScalar(rng.jit(0.9));
    return { p: s.point.clone().addScaledVector(s.n, 0.015), n: s.n.clone(), d: a.add(V3(0, 1, 0)).normalize(), len: P.length * C.size * rng.range(0.85, 1.15), depth: 0, dist: rng() * 0.4 + (i % 3) * 0.1 };
  });
  while (queue.length && budget > 0) {
    const s = queue.shift();
    const pts = [s.p.clone()], nrm = [s.n.clone()], dist = [s.dist];
    let p = s.p.clone(), n = s.n.clone(), d = s.d.clone(), travelled = 0, hanging = 0, since = 0;
    while (travelled < s.len && budget > 0) {
      budget--;
      const prev = p;
      d.y += P.climb * (s.depth ? 0.55 : 1) - C.droop * 0.12;
      d.addScaledVector(rng.unit(), P.wander * C.chaos);
      if (P.twine) d.addScaledVector(V3().crossVectors(n, d), P.twine * (s.depth % 2 ? -1 : 1));
      if (!hanging) d.addScaledVector(n, -d.dot(n));
      if (d.lengthSq() < 1e-6) d.copy(rng.unit());
      d.normalize();
      const cand = V3().copy(p).addScaledVector(d, step).addScaledVector(n, -step * 0.45);
      const hit = hanging ? null : index.closest(cand);
      if (hit) {
        const away = V3().subVectors(cand, hit.point);
        let nn = away.lengthSq() > 1e-8 ? away.normalize() : hit.n.clone();
        if (nn.dot(n) < -0.3) nn = n.clone();
        n = nn;
        p = V3().copy(hit.point).addScaledVector(n, 0.012 + rng() * 0.012);
      } else {
        /* left the surface: a short free tendril that bends down */
        if (++hanging > P.hang * (1 + Math.max(0, C.droop) * 2)) break;
        d.y -= 0.28; d.normalize();
        p = V3().copy(p).addScaledVector(d, step);
      }
      if (p.y < 0.015) { p.y = 0.015; d.y = Math.abs(d.y); }
      travelled += step;
      pts.push(p.clone()); nrm.push(n.clone()); dist.push(s.dist + travelled);
      if (p.distanceToSquared(prev) < 1e-5) d.copy(rng.unit());
      const k = cellKey(p), used = (occ.get(k) || 0) + 1;
      occ.set(k, used);
      if (used > 3 && travelled > 0.5) { d.addScaledVector(rng.unit(), 0.8); if (used > 6) break; }
      since += step;
      if (since > P.spacing && s.depth < 3 && travelled > 0.15) {
        since = rng.jit(P.spacing * 0.4);
        const side = V3().crossVectors(n, d).normalize().multiplyScalar(rng() < 0.5 ? -1 : 1);
        queue.push({ p: p.clone(), n: n.clone(), d: V3().copy(d).multiplyScalar(0.35).add(side).add(V3(0, 0.15, 0)).normalize(), len: s.len * rng.range(0.4, 0.65), depth: s.depth + 1, dist: s.dist + travelled });
      }
    }
    if (pts.length > 2) shoots.push({ pts, nrm, dist, depth: s.depth });
  }
  return shoots;
}

/* ----- foliage clusters ----- */
const IVY_PTS = [[-180, 0.24], [-150, 0.5], [-115, 0.66], [-88, 0.48], [-64, 0.74], [-44, 0.6], [-26, 0.6], [-12, 0.82], [0, 1], [12, 0.82], [26, 0.6], [44, 0.6], [64, 0.74], [88, 0.48], [115, 0.66], [150, 0.5], [180, 0.24]];

/* leaf shoot: lies in XY with the upper face +Z */
function vineLeaf(rng, P) {
  const B = new Builder();
  const stalk = P.petiole;
  tube(B, [V3(), V3(0, stalk * 0.5, 0.012), V3(0, stalk, 0.02)], [0.0024, 0.0018, 0.0012], 3, { color: () => P.stalk });
  const at = V3(0, stalk, 0.02);
  let leaves = 1;
  if (P.leaf === 'ivy') {
    palmate(B, orient(at, V3(rng.jit(0.2), 1, -0.15), V3(0, 0, 1)), { len: P.len, pts: IVY_PTS, fold: rng.range(0.05, 0.2), droop: -0.14 });
  } else if (P.leaf === 'five') {
    leaves = 5;
    [-1.9, -0.95, 0, 0.95, 1.9].forEach((a) => {
      const l = P.len * (1 - Math.abs(a) * 0.2);
      blade(B, orient(at, V3(Math.sin(a), Math.cos(a), rng.jit(0.15) - 0.1), V3(0, 0, 1)), { len: l, wid: l * 0.52, seg: 9, prof: PROFILE.serrate, fold: 0.22, curl: rng.range(0.1, 0.7) });
    });
  } else if (P.leaf === 'pinnate') {
    leaves = P.pairs * 2 + 1;
    const L = P.pairs * P.len * 0.5;
    tube(B, [at, V3(0, stalk + L, 0.02)], [0.0018, 0.001], 3, { color: () => P.stalk });
    for (let i = 0; i < P.pairs; i++) for (const s of [-1, 1]) {
      blade(B, orient(V3(0, stalk + (i + 0.3) * P.len * 0.5, 0.02), V3(s, 0.55, rng.jit(0.2)), V3(0, 0, 1)), { len: P.len, wid: P.len * 0.44, seg: 6, prof: PROFILE.elliptic, fold: 0.25, curl: rng.range(0, 0.6) });
    }
    blade(B, orient(V3(0, stalk + L, 0.02), UP, V3(0, 0, 1)), { len: P.len, wid: P.len * 0.44, seg: 6, prof: PROFILE.elliptic, fold: 0.25 });
  } else {
    blade(B, orient(at, V3(rng.jit(0.2), 1, -0.1), V3(0, 0, 1)), { len: P.len, wid: P.len * P.wid, seg: 8, prof: P.prof, fold: 0.22, curl: rng.range(0.1, 0.6), wave: 0.05, phase: rng() * 6 });
  }
  const g = B.build();
  g.userData.leaves = leaves;
  return g;
}

/* wisteria raceme, hanging along -Y */
function makeRaceme(rng) {
  const B = new Builder();
  const L = rng.range(0.26, 0.44);
  tube(B, [V3(), V3(rng.jit(0.02), -L * 0.5, rng.jit(0.02)), V3(rng.jit(0.04), -L, rng.jit(0.04))], [0.003, 0.002, 0.001], 3, { color: () => [0.18, 0.24, 0.05] });
  for (let i = 0; i < 62; i++) {
    const t = i / 62, a = i * GOLDEN, r = (1 - t * 0.75) * 0.045;
    const at = V3(Math.cos(a) * r, -0.015 - t * L, Math.sin(a) * r);
    const out = V3(Math.cos(a), rng.jit(0.3), Math.sin(a)).normalize();
    const s = 0.03 * (1 - t * 0.62), c = 1 - (1 - t) * 0.15 + rng.jit(0.1);
    blade(B, orient(at, V3(out.x, 0.55, out.z), out), { len: s, wid: s * 1.05, seg: 3, prof: PROFILE.obovate, cup: 0.4, color: [c, c, c * 1.05] });
    if (t < 0.8) blade(B, orient(at, V3(out.x, -0.55, out.z), out), { len: s * 0.75, wid: s * 0.55, seg: 2, prof: PROFILE.obovate, fold: 0.6, color: [c * 0.6, c * 0.5, c * 0.9] });
  }
  const g = B.build();
  g.userData.flowers = 1;
  return g;
}

function makeBracts(rng) {
  const B = new Builder();
  const n = 4;
  for (let f = 0; f < n; f++) {
    const c = V3(rng.jit(0.055), rng.jit(0.055), rng.range(0.005, 0.07));
    const axis = V3(rng.jit(0.6), rng.jit(0.6), 1).normalize();
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + rng.jit(0.3);
      const e1 = V3(1, 0, 0).addScaledVector(axis, -axis.x).normalize(), e2 = V3().crossVectors(axis, e1);
      const dir = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(axis, 0.5).normalize();
      blade(B, orient(c, dir, axis), { len: 0.042, wid: 0.036, seg: 5, prof: PROFILE.ovate, cup: 0.35, fold: 0.2 });
    }
    lathe(B, orient(c, axis), [[0.0018, 0], [0.0022, 0.014], [0.005, 0.018], [0.0004, 0.02]], 5, [1.6, 1.7, 0.9], 1);
  }
  const g = B.build();
  g.userData.flowers = n;
  return g;
}

function makeRose(rng) {
  const B = new Builder();
  const R = 0.05;
  for (let i = 0; i < 30; i++) {
    const t = i / 30, a = i * GOLDEN;
    const lift = lerp(1.42, 0.18, t);
    const dir = radial(a, lift);
    const l = R * lerp(0.45, 1.12, t) * rng.range(0.9, 1.1), c = lerp(0.72, 1.08, t);
    blade(B, orient(V3(Math.sin(a) * R * 0.2 * t, Math.cos(a) * R * 0.2 * t, (1 - t) * 0.012), dir, V3(0, 0, 1)), { len: l, wid: l * 1.15, seg: 5, cross: 2, prof: PROFILE.obovate, cup: 0.55, curl: t > 0.6 ? -0.5 : 0.35, color: [c, c, c] });
  }
  const g = B.build();
  g.userData.flowers = 1;
  return g;
}

const VINES = {
  hiedra: {
    leaf: 'ivy', tex: 'palmate', len: 0.085, petiole: 0.035, stalk: [0.16, 0.2, 0.05], steps: 7000, length: 4.2, spacing: 0.26, climb: 0.16, wander: 0.34, hang: 6, per: 2.6, stem: '#5a4630', stemR: 0.016, rough: 0.34,
    colors: { primavera: ['#3f7a24', '#52902c', '#2f6420', '#6ea634'], verano: ['#2f5f22', '#3a6e28', '#27521c', '#4a7c2c'], otono: ['#355c22', '#45661f', '#2a4c1c', '#7a6a22'], invierno: ['#2c4c24', '#38582a', '#4a3c24'] },
  },
  parra: {
    leaf: 'five', tex: 'pinnate', len: 0.1, petiole: 0.05, stalk: [0.3, 0.12, 0.05], steps: 6000, length: 4.5, spacing: 0.32, climb: 0.15, wander: 0.3, hang: 9, per: 1.5, stem: '#6a4a34', stemR: 0.018, rough: 0.6,
    colors: { primavera: ['#7fae30', '#94b83a', '#a8823a'], verano: ['#3f7a26', '#4a862c', '#356a22'], otono: ['#b51e18', '#d8321a', '#8e1420', '#e2661c', '#a82a2a'], invierno: null },
  },
  glicinia: {
    leaf: 'pinnate', tex: 'pinnate', len: 0.07, pairs: 4, petiole: 0.025, stalk: [0.2, 0.24, 0.07], steps: 5000, length: 5, spacing: 0.45, climb: 0.17, wander: 0.24, twine: 0.14, hang: 10, per: 0.75, stem: '#7a664e', stemR: 0.05, rough: 0.6,
    colors: { primavera: ['#8fb03c', '#a0bc48'], verano: ['#57842c', '#669234', '#4a7426'], otono: ['#c9a82a', '#b8901e', '#8c9030'], invierno: null },
    leafAmount: { primavera: 0.35 },
    flower: { make: makeRaceme, hanging: true, every: { primavera: 0.3, verano: 0.02 }, tex: ['glicina', [[0, '#c9b2ee'], [0.5, '#9a7ad6'], [1, '#7c58c0']]], tint: ['#ffffff', '#e8dcff', '#d8c4ff'] },
  },
  buganvilla: {
    leaf: 'simple', tex: 'pinnate', prof: PROFILE.heart, wid: 0.72, len: 0.07, petiole: 0.02, stalk: [0.2, 0.22, 0.06], steps: 5500, length: 4.4, spacing: 0.3, climb: 0.15, wander: 0.36, hang: 14, per: 1.9, stem: '#705a42', stemR: 0.032, rough: 0.55,
    colors: { primavera: ['#4f8a2a', '#639c32'], verano: ['#3f7426', '#4c802c', '#356420'], otono: ['#4a7428', '#647a2a', '#3a6222'], invierno: ['#3c5c26', '#556830'] },
    flower: { make: makeBracts, every: { primavera: 0.55, verano: 0.85, otono: 0.35, invierno: 0.05 }, tex: ['bract', [[0, '#c4107a'], [0.5, '#e8279a'], [1, '#f558b4']]], tint: ['#ffffff', '#ffd8f0', '#e8c8ff'] },
  },
  rosal: {
    leaf: 'pinnate', tex: 'pinnate', len: 0.05, pairs: 2, petiole: 0.022, stalk: [0.2, 0.2, 0.06], steps: 5000, length: 4, spacing: 0.34, climb: 0.15, wander: 0.3, hang: 9, per: 1.5, stem: '#4c6028', stemR: 0.022, rough: 0.5,
    colors: { primavera: ['#4a7c2a', '#5a8c30', '#80502c'], verano: ['#35662a', '#417230', '#2c5622'], otono: ['#6a6c24', '#8a5a22', '#44602a'], invierno: ['#4a4c28', '#64482a'] },
    leafAmount: { invierno: 0.15 },
    flower: { make: makeRose, every: { primavera: 0.3, verano: 0.22, otono: 0.07 }, tex: ['rosa', [[0, '#8a0a26'], [0.35, '#d0143c'], [1, '#f0486a']]], tint: ['#ffffff', '#ffd0d8', '#ffffff'] },
  },
  jazmin: {
    leaf: 'pinnate', tex: 'pinnate', len: 0.042, pairs: 3, petiole: 0.015, stalk: [0.16, 0.24, 0.06], steps: 6000, length: 4, spacing: 0.24, climb: 0.14, wander: 0.34, twine: 0.1, hang: 12, per: 1.7, stem: '#5a6a30', stemR: 0.012, rough: 0.4,
    colors: { primavera: ['#3f7a28', '#549030'], verano: ['#2f6424', '#3b702a', '#27561e'], otono: ['#356226', '#4c6a28'], invierno: ['#2e5026', '#40582a'] },
    flower: { make: (rng) => makeBlossomCluster(rng, { flowers: 5, size: 0.02, spread: 0.06, stamen: [0.8, 0.75, 0.2] }), every: { primavera: 0.4, verano: 0.55, otono: 0.1 }, tex: ['jazmin', [[0, '#e8e4b0'], [0.3, '#fffdf4'], [1, '#ffffff']]], tint: ['#ffffff'] },
  },
};

function growVine(C, key) {
  const { plant, rng, season } = C;
  const P = VINES[key];
  const { geo, tex } = supportGeometry(C.support);
  const t = surfaceTexture(tex);
  const supMat = makeMaterial({ map: t.map, normal: t.normal, rough: 0.9, treeH: 1e5, side: THREE.DoubleSide, env: 0.6 });

  const index = new SurfaceIndex(geo);
  const auto = autoSeeds(index, geo, rng, key === 'glicinia' ? 2 : 4);
  const manual = (C.seeds || []).map((a) => ({ point: V3(a[0], a[1], a[2]), n: V3(a[3], a[4], a[5]) }));
  const shoots = crawl(C, index, C.onlyManual && manual.length ? manual : auto.concat(manual), P);

  let maxDist = 0.01;
  for (const s of shoots) maxDist = Math.max(maxDist, s.dist[s.dist.length - 1]);
  const born = (d) => (d / maxDist) * 0.93;

  const bark = barkTexture('smooth');
  const stemMat = makeMaterial({ map: bark.map, normal: bark.normal, rough: 0.9, treeH: 1e5, side: THREE.FrontSide, vine: true });
  const W = plant.wood('vine', stemMat);
  const sc = rgb(P.stem).map((v) => v * 2.6);
  for (const s of shoots) {
    const n = s.pts.length - 1;
    const r0 = P.stemR * [1, 0.45, 0.26, 0.17][s.depth];
    const radii = s.pts.map((_, i) => lerp(r0, 0.0016, Math.pow(i / n, 0.8)));
    const sides = s.depth === 0 ? 8 : s.depth === 1 ? 5 : 3;
    const lifted = s.pts.map((p, i) => V3().copy(p).addScaledVector(s.nrm[i], radii[i] * 0.6));
    const first = W.count;
    tube(W, lifted, radii, sides, { uRep: 1, vScale: 0.5, vOffset: rng(), color: () => sc });
    W.hasGrowth = true;
    for (let v = first; v < W.count; v++) W.birth[v] = born(s.dist[Math.min(n, Math.floor((v - first) / (sides + 1)))]);
  }

  const pal = P.colors[season];
  const amount = pal ? P.leafAmount?.[season] ?? 1 : 0;
  const fl = P.flower;
  const flowerRate = fl ? fl.every[season] || 0 : 0;
  if (amount) {
    const mat = leafMaterial(P.tex, 1e5, { rough: P.rough, trans: 0.65, flutter: 0.06, env: 0.75, vine: true });
    plant.pool('leaf', Array.from({ length: 4 }, () => vineLeaf(rng, P)), mat);
  }
  if (flowerRate) {
    const ft = petalTexture(fl.tex[0], fl.tex[1]);
    plant.pool('flower', Array.from({ length: 3 }, () => fl.make(rng)), makeMaterial({ map: ft.map, normal: ft.normal, roughMap: ft.rough, rough: 1.0, normalScale: 0.6, sheen: 0.35, treeH: 1e5, trans: 0.6, transTint: new THREE.Color(1.1, 0.8, 1), flutter: 0.02, vine: true }));
  }
  const quality = C.detail === 'ultra' ? 1.15 : C.detail === 'alta' ? 1 : C.detail === 'media' ? 0.7 : 0.45;
  const grow = 1 / Math.sqrt(quality);
  for (const s of shoots) {
    for (let i = 1; i < s.pts.length; i++) {
      const n = s.nrm[i], tan = V3().subVectors(s.pts[i], s.pts[i - 1]).normalize();
      const tip = i / (s.pts.length - 1);
      const count = Math.floor(P.per * amount * quality + rng());
      for (let k = 0; k < count; k++) {
        const side = V3().crossVectors(n, tan).normalize();
        const p = V3().copy(s.pts[i]).addScaledVector(tan, rng.jit(0.045)).addScaledVector(side, rng.jit(0.035)).addScaledVector(n, rng.range(0.005, 0.03));
        /* leaves hang from their stalks, turned to the light */
        const dir = V3(rng.jit(0.8), -rng.range(0.25, 1), rng.jit(0.8)).addScaledVector(tan, 0.35);
        dir.addScaledVector(n, -dir.dot(n)).normalize().addScaledVector(n, rng.range(0.1, 0.75));
        const face = V3().copy(n).addScaledVector(UP, 0.55).add(rng.unit().multiplyScalar(0.45)).normalize();
        const size = rng.range(0.7, 1.25) * (tip > 0.85 ? 0.6 : 1) * grow;
        plant.add('leaf', rng.int(0, 3), orient(p, dir, face, rng.jit(0.3), size), clusterColor(rng, pal, p, rng.range(0.85, 1.1), 1.3), born(s.dist[i]) + rng() * 0.03);
      }
      if (flowerRate && rng() < flowerRate * 0.55 * (fl.hanging ? 0.5 : 1)) {
        const at = V3().copy(s.pts[i]).addScaledVector(n, rng.range(0.04, fl.hanging ? 0.14 : 0.1));
        if (fl.hanging && at.y < 0.6) continue;
        const M = fl.hanging
          ? new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(1, 1, 1).multiplyScalar(rng.range(0.7, 1.25)))
          : faceMatrix(at, V3().copy(n).addScaledVector(UP, 0.5).add(rng.unit().multiplyScalar(0.4)), rng() * TAU, rng.range(0.8, 1.2));
        plant.add('flower', rng.int(0, 2), M, lin(rng.pick(fl.tint)), born(s.dist[i]) + 0.04);
      }
    }
  }
  plant.finish();
  /* the support is added after finish so it never animates with the vine */
  const sup = new THREE.Mesh(geo, supMat.mat);
  sup.customDepthMaterial = supMat.depth;
  sup.castShadow = sup.receiveShadow = true;
  sup.name = 'soporte';
  plant.group.add(sup);
  plant.support = sup;
  plant.info.box.union(geo.boundingBox);
  plant.info.height = Math.max(plant.info.height, geo.boundingBox.max.y);
  const b = plant.info.box;
  plant.info.radius = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z);
  plant.info.tris += geo.index.count / 3;
  plant.info.stems = shoots.reduce((a, s) => a + (s.pts.length - 1) * 0.075, 0);
}

Object.assign(SPECIES, {
  hiedra: { group: 'Enredaderas', name: 'Hiedra', latin: 'Hedera helix', family: 'Araliaceae' },
  parra: { group: 'Enredaderas', name: 'Parra virgen', latin: 'Parthenocissus quinquefolia', family: 'Vitaceae' },
  glicinia: { group: 'Enredaderas', name: 'Glicinia', latin: 'Wisteria sinensis', family: 'Fabaceae' },
  buganvilla: { group: 'Enredaderas', name: 'Buganvilla', latin: 'Bougainvillea glabra', family: 'Nyctaginaceae' },
  rosal: { group: 'Enredaderas', name: 'Rosal trepador', latin: 'Rosa × hybrida', family: 'Rosaceae' },
  jazmin: { group: 'Enredaderas', name: 'Jazmín', latin: 'Jasminum officinale', family: 'Oleaceae' },
});
for (const k of Object.keys(VINES)) { SPECIES[k].vine = true; SPECIES[k].grow = (C) => growVine(C, k); }
