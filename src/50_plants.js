/* ---------- fern: fronds of pinnae made of pinnules ---------- */
function makePinna(rng, detail) {
  const B = new Builder(), L = 0.2;
  const curve = [V3(), V3(0, L * 0.5, 0.006), V3(0, L, -0.012)];
  tube(B, curve, [0.0024, 0.0016, 0.0006], 3, { color: () => [0.55, 0.6, 0.2] });
  const n = detail === 'baja' ? 6 : 13;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.4) / n;
    const s = alongPath(curve, t);
    const len = 0.047 * Math.pow(1 - t, 0.55) + 0.009;
    for (const side of [-1, 1]) {
      const dir = V3(side, 0.62 + t * 0.5, rng.jit(0.12));
      const c = 0.9 + rng.jit(0.12);
      blade(B, orient(s.p, dir, V3(rng.jit(0.2), rng.jit(0.2), 1)), { len, wid: len * (detail === 'baja' ? 0.62 : 0.42), seg: detail === 'baja' ? 3 : 6, prof: detail === 'baja' ? PROFILE.lance : PROFILE.pinna, fold: 0.3, curl: -0.3 + rng.jit(0.2), color: [c, c, c] });
    }
  }
  blade(B, orient(V3(0, L * 0.94, -0.01), V3(0, 1, 0), V3(0, 0, 1)), { len: 0.022, wid: 0.01, seg: 3, prof: PROFILE.lance });
  const g = B.build();
  g.userData.leaves = n * 2 + 1;
  return g;
}

function growFern(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 1.1 * S;
  const pal = { primavera: ['#7fb52c', '#90c438', '#6da426'], verano: ['#47802a', '#528c30', '#3d7226'], otono: ['#b5912c', '#9a6a22', '#7e8a2c', '#c0a032'], invierno: ['#8a6a34', '#725428', '#6c7030'] }[season];
  const mat = leafMaterial('parallel', H * 2, { trans: 0.95, rough: 0.62, flutter: 0.05, crown: V3(0, 0.1, 0), canopy: 0.15 });
  plant.pool('leaf', Array.from({ length: 4 }, () => makePinna(rng, C.detail)), mat);
  const stem = plant.wood('stem', makeMaterial({ rough: 0.7, treeH: H * 2, side: THREE.FrontSide }));
  const n = Math.round(24 * clamp(C.density, 0.25, 1.6));
  let az = rng() * TAU;
  for (let i = 0; i < n; i++) {
    const age = i / n;
    az += GOLDEN + rng.jit(0.3);
    const el = (lerp(84, 38, age) + rng.jit(9)) * DEG;
    const d = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const len = lerp(0.85, 1.45, Math.min(1, age * 1.8)) * S * rng.range(0.82, 1.15);
    const m = 16, pts = [V3(Math.cos(az) * 0.05, 0, Math.sin(az) * 0.05)];
    const sag = (season === 'invierno' ? 0.2 : 0.105) + C.droop * 0.08;
    for (let k = 1; k <= m; k++) {
      d.y -= sag * (k / m) * (1.3 + age * 0.5);
      d.x += rng.jit(0.02 * C.chaos); d.z += rng.jit(0.02 * C.chaos);
      d.normalize();
      const p = V3().copy(pts[k - 1]).addScaledVector(d, len / m);
      p.y = Math.max(0.03, p.y);
      pts.push(p);
    }
    const sc = rgb(season === 'invierno' || season === 'otono' ? '#7a5426' : '#6a7c22');
    tube(stem, pts, pts.map((_, k) => lerp(0.011, 0.0015, k / m) * S), 5, { color: () => sc });
    const np = C.detail === 'baja' ? 15 : 27;
    const base = lin(rng.pick(pal)).multiplyScalar(1.3 * lerp(0.85, 1.08, age));
    for (let k = 0; k < np; k++) {
      const u = lerp(0.14, 0.985, k / np);
      const s = alongPath(pts, u);
      const side = V3().crossVectors(s.d, UP).normalize();
      const up = V3().crossVectors(side, s.d).normalize();
      if (up.y < 0) { up.negate(); side.negate(); }
      const size = (Math.pow(Math.sin(Math.PI * (u * 0.8 + 0.14)), 0.8) * (1 - u * 0.25) + 0.08) * (len / 0.95) * (C.detail === 'baja' ? 1.25 : 1);
      for (const q of [-1, 1]) {
        const dir = V3().copy(side).multiplyScalar(q).addScaledVector(s.d, 0.32 + u * 0.4).addScaledVector(up, rng.jit(0.12) - 0.08);
        plant.add('leaf', rng.int(0, 3), orient(s.p, dir, up, rng.jit(0.15), size * rng.range(0.9, 1.08)), base.clone().multiplyScalar(1 + rng.jit(0.09)));
      }
    }
  }
  if (season === 'primavera') { /* fiddleheads */
    for (let i = 0; i < 7; i++) {
      const a = rng() * TAU, r = rng.range(0.02, 0.14), h = rng.range(0.22, 0.6) * S;
      const base = V3(Math.cos(a) * r, 0, Math.sin(a) * r), out = V3(Math.cos(a), 0, Math.sin(a));
      const pts = [base, V3().copy(base).addScaledVector(out, 0.04).add(V3(0, h * 0.6, 0)), V3().copy(base).addScaledVector(out, 0.07).add(V3(0, h, 0))];
      const c = pts[2].clone().addScaledVector(out, 0.055);
      for (let k = 1; k <= 26; k++) {
        const th = Math.PI - k * 0.36, rr = 0.055 * (1 - k / 32);
        pts.push(V3().copy(c).addScaledVector(out, Math.cos(th) * rr).add(V3(0, Math.sin(th) * rr, 0)));
      }
      tube(stem, pts, pts.map((_, k) => lerp(0.012, 0.004, k / pts.length)), 6, { color: (t) => (t > 0.15 ? rgb('#94b834') : rgb('#70661f')) });
    }
  }
}

/* ---------- terracotta pot ---------- */
function addPot(C, r, h) {
  const { plant, rng } = C;
  const W = plant.wood('pot', makeMaterial({ rough: 0.82, treeH: 50, side: THREE.DoubleSide, map: barkTexture('cane').map, snowAmt: 1 }));
  const terra = rgb('#c4704a'), dk = rgb('#9a5233'), M = new THREE.Matrix4();
  lathe(W, M, [[r * 0.66, 0.0], [r * 0.7, 0.012], [r * 0.9, h * 0.82], [r, h * 0.83], [r * 1.02, h * 0.99], [r * 0.985, h], [r * 0.93, h * 0.985], [r * 0.9, h * 0.86]], 44, terra, 3);
  lathe(W, M, [[r * 0.91, h * 0.88], [r * 0.6, h * 0.91], [0.001, h * 0.93]], 44, rgb('#2a1d12'), 3);
  for (let i = 0; i < 130; i++) {
    const a = rng() * TAU, q = Math.sqrt(rng()) * r * 0.86, s = rng.range(0.008, 0.024);
    lathe(W, orient(V3(Math.cos(a) * q, h * 0.91, Math.sin(a) * q), rng.unit(), UP), [[0.001, -s], [s, 0], [0.001, s * 0.7]], 5, rng() > 0.5 ? dk : rgb('#3b2a1a'), 1);
  }
  W.tagStatic(0);
}

/* ---------- monstera ---------- */
function makeMonsteraLeaf(rng, detail) {
  const B = new Builder(), nx = detail === 'baja' ? 6 : 16, ny = detail === 'baja' ? 6 : 18;
  const droop = rng.range(0.14, 0.34), cup = rng.range(0.08, 0.26), ph = rng() * TAU;
  for (let j = 0; j <= ny; j++) {
    const v = j / ny, y = v - 0.145;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, x = u - 0.5;
      let z = -cup * x * x * 4 * 0.6 + Math.abs(x) * 0.16 - droop * y * y * 1.1;
      z += Math.sin(v * 13 + ph + (x > 0 ? 2 : 0)) * 0.022 * Math.abs(x) * 2;
      B.vert(_d.set(x, y, z), u, v, WHITE);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    B.tri(a, b, c); B.tri(b, d, c);
  }
  B.normals(0);
  const g = B.build();
  g.userData.leaves = 1;
  return g;
}

function growMonstera(C) {
  const { plant, rng, season } = C;
  const S = C.size, potR = 0.34 * S, potH = 0.5 * S, H = 1.9 * S;
  addPot(C, potR, potH);
  const tex = monsteraTexture();
  const mat = makeMaterial({ map: tex.map, normal: tex.normal, alphaTest: 0.5, rough: 0.36, clearcoat: 0.24, clearcoatRough: 0.32, env: 0.92, treeH: H * 2.5, foliage: false, trans: 0.55, flutter: 0.012, normalScale: 0.9 });
  plant.pool('leaf', Array.from({ length: 4 }, () => makeMonsteraLeaf(rng, C.detail)), mat);
  const stem = plant.wood('stem', makeMaterial({ rough: 0.45, treeH: H * 2.5, side: THREE.FrontSide }));
  const n = Math.round(17 * clamp(C.density, 0.3, 1.6));
  let az = rng() * TAU;
  for (let i = 0; i < n; i++) {
    const age = i / n;
    az += GOLDEN + rng.jit(0.35);
    const out = V3(Math.cos(az), 0, Math.sin(az));
    const base = V3().copy(out).multiplyScalar(rng() * potR * 0.35).setY(potH * 0.9);
    const reach = lerp(0.12, 0.78, Math.pow(age, 0.6)) * S * rng.range(0.85, 1.2);
    const top = V3().copy(out).multiplyScalar(reach).setY(potH + lerp(1.35, 0.3, age) * S * rng.range(0.85, 1.15) - C.droop * 0.2);
    const pts = bezier3(base, V3().copy(base).add(V3(out.x * reach * 0.1, (top.y - base.y) * 0.65, out.z * reach * 0.1)), V3().copy(top).add(V3(-out.x * reach * 0.3, 0.16, -out.z * reach * 0.3)), top, 14);
    const sc = rgb(age < 0.2 ? '#7a9a34' : '#4c6b26');
    tube(stem, pts, pts.map((_, k) => lerp(0.019, 0.01, k / 14) * S), 8, { color: () => sc });
    const size = lerp(0.3, 0.72, smooth(0, 0.45, age)) * S * rng.range(0.85, 1.12);
    const dir = V3().copy(out).add(V3(rng.jit(0.35), lerp(0.55, -0.55, age) + rng.jit(0.2), rng.jit(0.35))).normalize();
    const face = V3(out.x * 0.3 + rng.jit(0.2), 1, out.z * 0.3 + 0.35 + rng.jit(0.2)).normalize();
    const pal = age < 0.18 ? ['#72b032'] : season === 'invierno' ? ['#2c5a26', '#34642a'] : ['#2f6b28', '#3a772d', '#286024', '#447f30'];
    plant.add('leaf', rng.int(0, 3), orient(top, dir, face, rng.jit(0.25), size), lin(rng.pick(pal)).multiplyScalar(1.4));
  }
  for (let i = 0; i < 4; i++) { /* aerial roots */
    const a = rng() * TAU, o = V3(Math.cos(a), 0, Math.sin(a));
    const p0 = V3(0, potH + rng.range(0.15, 0.45) * S, 0);
    const pts = bezier3(p0, V3().copy(p0).addScaledVector(o, potR * 1.1), V3().copy(o).multiplyScalar(potR * 1.25).setY(potH * 0.9), V3().copy(o).multiplyScalar(potR * 1.15).setY(potH * rng.range(0.25, 0.6)), 14);
    tube(stem, pts, pts.map((_, k) => lerp(0.008, 0.003, k / 14)), 5, { color: () => rgb('#7a5a36') });
  }
}

/* ---------- agave ---------- */
function agaveLeaf(B, toothB, M, o) {
  const seg = o.seg, half = o.half, start = B.count, i0 = B.i.length;
  const row = half * 4;
  const spine = (t) => V3(0, t * o.len, o.bend * t * t * o.len);
  const width = (t) => o.wid * (0.62 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.9))) * Math.pow(1 - Math.pow(t, 2.2), 0.85) * 0.5 + 0.004;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = width(t), th = o.thick * Math.pow(1 - t, 0.9) + 0.003;
    const c = spine(t);
    for (let k = 0; k <= row; k++) {
      const top = k <= half * 2;
      const f = top ? (k - half) / half : (half * 3 - k) / half;
      const z = f * f * w * 0.55 + (top ? 0 : -th * Math.sqrt(Math.max(0, 1 - f * f)));
      _d.set(f * w, c.y, c.z + z).applyMatrix4(M);
      B.vert(_d, 0.5 + f * 0.5, t, o.color);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < row; j++) {
    const a = start + i * (row + 1) + j, b = a + 1, c = a + row + 1, d = c + 1;
    B.tri(a, b, c); B.tri(b, d, c);
  }
  B.normals(i0);
  const spike = (pos, dir, len, r) => lathe(toothB, orient(pos, dir, V3(1, 0, 0.3)).premultiply(M), [[r, 0], [r * 0.55, len * 0.5], [0.0004, len]], 5, rgb('#3a1c10'), 1);
  spike(spine(0.99).add(V3(0, 0, 0)), V3(0, 1, o.bend * 2), 0.075 * o.len, 0.007 * o.len);
  if (o.teeth) for (let k = 1; k < 17; k++) {
    const t = k / 18, w = width(t), c = spine(t);
    for (const s of [-1, 1]) spike(V3(s * w * 0.98, c.y, c.z + w * 0.55), V3(s, 0.55, 0.25), 0.02 * o.len + 0.006, 0.0042 * o.len + 0.001);
  }
}

function growAgave(C) {
  const { plant, rng, season } = C;
  const tex = agaveTexture();
  const skin = makeMaterial({ map: tex.map, normal: tex.normal, rough: 0.6, sheen: 0.16, sheenRough: 0.78, sheenColor: 0x88a8a2, env: 0.82, treeH: 60, side: THREE.DoubleSide, trans: 0.12, normalScale: 0.7 });
  const B = plant.wood('skin', skin);
  const T = plant.wood('teeth', makeMaterial({ rough: 0.4, treeH: 60, side: THREE.DoubleSide }));
  const rosette = (center, scale, n) => {
    let az = rng() * TAU;
    for (let i = 0; i < n; i++) {
      const age = i / n;
      az += GOLDEN + rng.jit(0.08);
      const el = (lerp(88, 7, Math.pow(age, 0.75)) + rng.jit(6) - C.droop * 14 * age) * DEG;
      const dir = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      const face = V3(-Math.cos(az) * Math.sin(el), Math.cos(el), -Math.sin(az) * Math.sin(el));
      const len = lerp(0.62, 1.25, Math.min(1, Math.pow(age * 1.5, 0.7))) * scale * rng.range(0.9, 1.1);
      const pos = V3().copy(center).add(V3(Math.cos(az) * 0.07 * scale, 0.05 * scale + (1 - age) * 0.16 * scale, Math.sin(az) * 0.07 * scale));
      const k = lerp(1.12, 0.82, age) * (1 + rng.jit(0.08));
      const yellow = age > 0.93 && (season === 'otono' || season === 'invierno');
      const color = yellow ? [k * 1.25, k * 0.9, k * 0.45] : [k * 0.78, k * 0.9, k * 0.92];
      agaveLeaf(B, T, orient(pos, dir, face), { len, wid: 0.25 * scale * rng.range(0.9, 1.1), thick: 0.075 * scale, bend: age < 0.25 ? 0.03 : 0.16 + rng.jit(0.09), seg: C.detail === 'baja' ? 7 : 18, half: C.detail === 'baja' ? 2 : 5, teeth: C.detail !== 'baja', color });
      plant.info.leaves++;
    }
  };
  const S = C.size;
  rosette(V3(0, 0, 0), S, Math.round(46 * clamp(C.density, 0.4, 1.5)));
  for (let k = 0; k < 3; k++) {
    const a = rng() * TAU, r = rng.range(1.0, 1.45) * S;
    rosette(V3(Math.cos(a) * r, -0.01, Math.sin(a) * r), S * rng.range(0.22, 0.38), 20);
  }
}

/* ---------- bamboo ---------- */
function growBamboo(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 6.5 * S;
  const cane = makeMaterial({ map: barkTexture('cane').map, normal: barkTexture('cane').normal, rough: 0.32, env: 0.9, treeH: H, side: THREE.FrontSide });
  const W = plant.wood('cane', cane);
  const twig = plant.wood('twig', makeMaterial({ rough: 0.6, treeH: H, side: THREE.FrontSide }));
  const pal = { primavera: ['#85b13a', '#96c044'], verano: ['#578c30', '#649a36', '#4c7e2a'], otono: ['#7c962e', '#a89c34', '#648830'], invierno: ['#5c7a32', '#70883a', '#8a8a3c'] }[season];
  const L = { leaves: C.detail === 'baja' ? 4 : 8, len: 0.2, leafLen: 0.17, leafWid: 0.027, prof: PROFILE.lance, seg: C.detail === 'baja' ? 3 : 6, fold: 0.28, curl: 0.6, petiole: 0.012, spread: 0.95, zJit: 0.7, twigR: 0.0025, twigColor: [0.35, 0.4, 0.1] };
  plant.pool('leaf', sprigSet(rng, L, 4), leafMaterial('parallel', H, { crown: V3(0, H * 0.65, 0), canopy: 0.35, trans: 1.0, flutter: 0.09 }));
  const n = Math.round(17 * clamp(C.density, 0.35, 1.5));
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.jit(0.5), r = Math.sqrt((i + 0.5) / n) * 0.85 * S;
    const base = V3(Math.cos(a) * r, -0.05, Math.sin(a) * r);
    const h = H * rng.range(0.55, 1.05);
    const lean = V3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(rng.range(0.03, 0.14) * h * (0.5 + C.chaos * 0.5));
    const rad = rng.range(0.028, 0.052) * S;
    const curve = bezier3(base, V3().copy(base).add(V3(lean.x * 0.15, h * 0.35, lean.z * 0.15)), V3().copy(base).add(V3(lean.x * 0.5, h * 0.72, lean.z * 0.5)), V3().copy(base).add(V3(lean.x * 1.25, h * (0.98 - C.droop * 0.08), lean.z * 1.25)), 40);
    const col = rgb(rng.pick(['#6f9430', '#7da033', '#9a9c34', '#5c8a32', '#b7a640']));
    const node = rgb('#d8cf9a');
    const pts = [], radii = [], cols = [];
    let y = 0, k = 0;
    const inter = rng.range(0.27, 0.36) * S;
    while (y < h) {
      const len = inter * lerp(0.55, 1.15, Math.sin(Math.PI * clamp(y / h * 0.85 + 0.08)));
      for (const [f, rr, c] of [[0, 1.16, node], [0.035, 1.14, rgb('#3a3418')], [0.08, 0.97, col], [0.5, 0.94, col], [0.96, 0.98, col]]) {
        const t = Math.min(1, (y + f * len) / h);
        pts.push(alongPath(curve, t).p);
        radii.push(rad * rr * lerp(1, 0.3, Math.pow(t, 1.6)));
        cols.push(c);
      }
      y += len; k++;
      const t = y / h;
      if (t > 0.3 && t < 0.99) {
        const p = alongPath(curve, t).p;
        const az = a + k * Math.PI + rng.jit(0.6);
        for (const q of [0, 1]) {
          const o = V3(Math.cos(az + q * 0.9), 0, Math.sin(az + q * 0.9));
          const bl = rng.range(0.3, 0.85) * S * (q ? 0.65 : 1) * lerp(1, 0.6, smooth(0.7, 1, t));
          const br = bezier3(p, V3().copy(p).addScaledVector(o, bl * 0.35).add(V3(0, bl * 0.35, 0)), V3().copy(p).addScaledVector(o, bl * 0.7).add(V3(0, bl * 0.5, 0)), V3().copy(p).addScaledVector(o, bl).add(V3(0, bl * (0.42 - C.droop * 0.4), 0)), 6);
          if (C.detail !== 'baja') tube(twig, br, br.map((_, j) => lerp(0.006, 0.0018, j / 6)), 4, { color: () => col });
          const ns = C.detail === 'baja' ? 1 : 4;
          for (let j = 0; j < ns; j++) {
            const s = alongPath(br, C.detail === 'baja' ? 0.8 : 0.3 + j * 0.23);
            const d = V3().copy(s.d).add(rng.unit().multiplyScalar(0.8));
            d.y -= 0.35;
            plant.add('leaf', rng.int(0, 3), orient(s.p, d, V3(rng.jit(0.5), 1, rng.jit(0.5)), rng.jit(0.6), rng.range(0.8, 1.25) * (C.detail === 'baja' ? 1.9 : 1)), clusterColor(rng, pal, s.p, lerp(0.65, 1.08, smooth(0.3, 0.9, t)), 1.35));
          }
        }
      }
    }
    tube(W, pts, radii, C.detail === 'baja' ? 6 : 14, { uRep: 1, vScale: 0.8, cap: true, color: (t) => cols[Math.round(t * (cols.length - 1))] });
  }
}
