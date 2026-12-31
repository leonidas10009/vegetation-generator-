/* ---------- shared helpers for woody species ---------- */
function woodMaterial(kind, H, extra = {}) {
  const t = barkTexture(kind);
  const moss = (kind === 'birch' || kind === 'cane') ? 0.08 : (kind === 'fig' ? 0.16 : 0.28);
  return makeMaterial(Object.assign({ map: t.map, normal: t.normal, roughMap: t.rough, rough: 1.0, side: THREE.FrontSide, treeH: H, env: 0.58, normalScale: 1.35, barkMoss: moss, groundAO: 0.45, groundAOH: 0.45 }, extra));
}
function leafMaterial(kind, H, extra = {}) {
  const t = leafTexture(kind);
  return makeMaterial(Object.assign({ map: t.map, normal: t.normal, roughMap: t.rough, rough: 1.0, treeH: H, foliage: true, trans: 0.85, flutter: 0.055, env: 0.8, normalScale: 0.8 }, extra));
}
function solidMaterial(H, extra = {}) {
  return makeMaterial(Object.assign({ rough: 0.5, treeH: H, side: THREE.FrontSide, env: 0.9 }, extra));
}

/* colour of one cluster: palette picked in soft spatial clumps, then jittered, darker inside the crown */
function clusterColor(rng, palette, pos, ao = 1, gain = 1.25) {
  const n = noise3(pos.x * 0.8 + 11, pos.y * 0.8, pos.z * 0.8) * 1.5 - 0.25 + rng.jit(0.3);
  const c = lin(palette[Math.floor(clamp(n, 0, 0.999) * palette.length)]);
  const j = (1 + rng.jit(0.16)) * ao * gain;
  return c.multiplyScalar(j);
}

/* a short shoot with leaves; lies in XY, upper face +Z, base at origin */
function makeSprig(rng, L) {
  const B = new Builder();
  const len = L.len, tip = V3(rng.jit(len * 0.18), len, rng.jit(len * 0.12));
  const mid = V3(rng.jit(len * 0.12), len * 0.5, rng.jit(len * 0.1));
  const path = [V3(), mid, tip];
  tube(B, path, [L.twigR || 0.004, (L.twigR || 0.004) * 0.75, (L.twigR || 0.004) * 0.4], 3, { color: () => L.twigColor || [0.32, 0.22, 0.12] });
  const n = L.leaves;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const t = last ? 1 : (i + 0.35) / n;
    const { p } = alongPath(path, t);
    const side = i % 2 ? 1 : -1;
    const spread = last ? rng.jit(0.25) : side * ((L.spread ?? 0.95) + rng.jit(0.35));
    const dir = V3(Math.sin(spread), Math.cos(spread), rng.jit(L.zJit ?? 0.45));
    const face = V3(rng.jit(0.45), rng.jit(0.45), 1);
    const base = V3().copy(p).addScaledVector(dir.clone().normalize(), L.petiole ?? 0.012);
    const sc = rng.range(0.72, 1.12);
    const M = orient(base, dir, face, rng.jit(0.35), sc);
    const v = 1 + rng.jit(0.14);
    let color = [v, v, v * (1 + rng.jit(0.1))];
    if (L.tints && rng() < L.tintRate) { const q = rng.pick(L.tints); color = [q[0] * v, q[1] * v, q[2] * v]; }
    if (L.palmate) palmate(B, M, { len: L.leafLen, color, droop: -0.16 + rng.jit(0.12), fold: 0.1 + rng.jit(0.1) });
    else blade(B, M, {
      len: L.leafLen, wid: L.leafWid, seg: L.seg || 6, prof: L.prof, fold: (L.fold ?? 0.25) + rng.jit(0.1),
      curl: (L.curl ?? 0.4) + rng.jit(0.45), wave: L.wave || 0, waveF: 2.5, phase: rng() * TAU, color,
    });
  }
  const g = B.build();
  g.userData.leaves = n;
  return g;
}
const sprigSet = (rng, L, n = 4) => Array.from({ length: n }, () => makeSprig(rng, L));

/* five-petal blossoms in a tuft */
function makeBlossomCluster(rng, o) {
  const B = new Builder();
  const n = o.flowers || 4;
  for (let f = 0; f < n; f++) {
    const axis = V3(rng.jit(1), rng.jit(1), rng.range(0.15, 1)).normalize();
    const c = V3().copy(axis).multiplyScalar(rng.range(0.025, o.spread || 0.075));
    c.y += rng.jit(0.05);
    tube(B, [V3(0, c.y * 0.5, 0), c], [0.0022, 0.0018], 3, { color: () => [0.25, 0.3, 0.08] });
    const e1 = V3(1, 0, 0).cross(axis).lengthSq() < 0.01 ? V3(0, 1, 0).cross(axis).normalize() : V3(1, 0, 0).cross(axis).normalize();
    const e2 = V3().crossVectors(axis, e1);
    const rot = rng() * TAU, size = o.size * rng.range(0.8, 1.15);
    for (let k = 0; k < 5; k++) {
      const a = rot + k / 5 * TAU;
      const dir = V3().addScaledVector(e1, Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(axis, 0.32).normalize();
      blade(B, orient(c, dir, axis), { len: size, wid: size * 0.95, seg: 4, prof: PROFILE.obovate, cup: 0.35, curl: 0.2, color: WHITE });
    }
    for (let k = 0; k < 4; k++) {
      const d = V3().copy(axis).addScaledVector(e1, rng.jit(0.55)).addScaledVector(e2, rng.jit(0.55)).normalize();
      blade(B, orient(V3().copy(c).addScaledVector(axis, 0.002), d, e1), { len: size * 0.62, wid: size * 0.12, seg: 2, prof: PROFILE.obovate, color: o.stamen || [0.9, 0.35, 0.05] });
    }
  }
  const g = B.build();
  g.userData.flowers = n;
  return g;
}

function makeFruit(profile, sides, col) {
  const B = new Builder();
  tube(B, [V3(0, 0.02, 0), V3(0, -0.004, 0)], [0.003, 0.003], 4, { color: () => [0.18, 0.22, 0.05] });
  lathe(B, new THREE.Matrix4(), profile, sides, col, 2);
  const g = B.build();
  g.userData.fruits = 1;
  return g;
}

/* ---------- recursive branching model (after Weber & Penn) ---------- */
function branchSystem(C, P, H, R, bark) {
  const { plant, rng } = C;
  const W = plant.wood('bark', bark);
  const sites = [];
  const texM = P.texM || 1.1;
  const gn = C.chaos, seed = rng() * 100;

  function branch(level, pos, dir, length, r0, az0, b0 = 0.01) {
    const L = level === 0 ? P.trunk : P.levels[level - 1];
    const bSpan = level === 0 ? 0.24 : level === 1 ? 0.22 : level === 2 ? 0.16 : 0.12;
    const b1 = Math.min(0.82, b0 + bSpan);
    const segs = level === 0 ? (C.detail === 'baja' ? 14 : 30) : C.detail === 'baja' ? Math.max(2, L.segs - 3) : L.segs;
    const pts = [pos.clone()];
    const d = dir.clone().normalize();
    let prevT = 0;
    for (let i = 1; i <= segs; i++) {
      const t = level === 0 ? Math.pow(i / segs, 1.32) : i / segs;
      const step = (t - prevT) * length;
      const dt = t - prevT;
      prevT = t;
      d.addScaledVector(rng.unit(), L.gnarl * gn * Math.sqrt(dt) * 1.5);
      d.y += (L.up || 0) * dt * (1 - t * 0.5);
      d.y -= ((L.droop || 0) + (level ? C.droop * 0.9 : 0)) * dt * t * 2.4;
      d.normalize();
      const p = V3().copy(pts[i - 1]).addScaledVector(d, step);
      if (p.y < 0.25 && level > 0) { p.y = 0.25; d.y = Math.abs(d.y) * 0.3; }
      pts.push(p);
    }
    const taper = L.taper ?? 0.25;
    const rad = (t) => r0 * lerp(1, taper, Math.pow(t, level === 0 ? 1.15 : 0.9));
    const radii = pts.map((_, i) => rad(level === 0 ? Math.pow(i / segs, 1.32) : i / segs));
    const sides = level === 0 ? (C.detail === 'baja' ? 12 : 40) : level === 1 ? (C.detail === 'baja' ? 6 : 14) : level === 2 ? 6 : 3;
    const uRep = Math.max(1, Math.round(TAU * r0 / texM));
    const tint = level >= 2 && P.twigTint ? P.twigTint : null;
    const opts = { uRep, vScale: texM * 1.08, uTwist: level === 0 && P.bark === 'olive' ? 0.24 : (level === 0 && P.bark === 'willow' ? 0.06 : 0), cap: true, vOffset: rng(), birth: [b0, b1], color: (t, p) => {
      if (tint) return tint;
      if (level === 0) { const k = 0.55 + 0.45 * smooth(0, 1.1, p.y); return [k, k, k]; }
      return level === 1 && P.limbTint ? P.limbTint : WHITE;
    } };
    if (level === 0) {
      const nFlutes = P.roots ?? 6;
      opts.shape = (a, t, len) => {
        /* deep sculpted bark ridges, vertical trunk fluting & realistic flared buttress roots */
        const lump = (noise3(Math.cos(a) * 1.8 + seed, Math.sin(a) * 1.8, len * 1.5) - 0.5) * (P.gnarlAmp || 0.24)
          + (noise3(Math.cos(a) * 6.5, Math.sin(a) * 6.5 + seed, len * 3.8) - 0.5) * ((P.gnarlAmp || 0.22) * 0.48 + 0.05);
        const ridge = Math.sin(a * nFlutes + len * (P.bark === 'olive' ? 1.8 : 0.25) + seed) * 0.045 * (1 - t * 0.5);
        const butt = Math.exp(-len / (r0 * 1.55)) * (L.flare || 0.55) * (0.45 + 1.05 * Math.pow(Math.max(0, Math.sin(a * (nFlutes * 0.5) + seed)), 2.2));
        return 1 + lump + ridge + butt;
      };
    } else if (level === 1 && P.gnarlAmp) {
      opts.shape = (a, t, len) => 1 + (noise3(Math.cos(a) * 2.4 + seed, Math.sin(a) * 2.4, len * 3.2) - 0.5) * P.gnarlAmp * 0.85;
    }
    if (!(C.detail === 'baja' && level >= 3)) tube(W, pts, radii, sides, opts);

    if (level < P.levels.length) {
      const N = P.levels[level];
      let count = level === 0 ? Math.round(N.count * (0.75 + 0.25 * C.size)) : Math.round(N.perM * length * (C.detail === 'baja' ? 0.6 : 1)) + (N.min || 0);
      count = Math.min(count, 26);
      let az = az0 + rng() * TAU;
      for (let k = 0; k < count; k++) {
        const t = lerp(N.start, N.end, (k + rng() * 0.85) / count);
        const pathT = level === 0 ? Math.pow(clamp(t), 1 / 1.32) : t;
        const s = alongPath(pts, pathT);
        az += GOLDEN + rng.jit(0.5);
        const ang = (N.angle + rng.jit(N.angleVar * 0.5 * (0.5 + gn * 0.5))) * DEG;
        const perp = V3(1, 0, 0).applyAxisAngle(UP, az);
        perp.addScaledVector(s.d, -perp.dot(s.d)).normalize();
        const cd = V3().copy(s.d).multiplyScalar(Math.cos(ang)).addScaledVector(perp, Math.sin(ang));
        let shapeF = 1;
        const u = clamp((t - N.start) / Math.max(0.01, N.end - N.start));
        if (level === 0) {
          if (P.shape === 'round') shapeF = 0.5 + 0.55 * Math.sin(Math.PI * (u * 0.78 + 0.16));
          else if (P.shape === 'oval') shapeF = 0.35 + 0.75 * Math.sin(Math.PI * (u * 0.72 + 0.2));
          else if (P.shape === 'vase') shapeF = 0.75 + 0.3 * u;
        } else shapeF = 1 - t * 0.45;
        const cl = N.len * (level === 0 ? H : length) * shapeF * rng.range(0.78, 1.2);
        const pr = rad(t);
        const cr = Math.max(0.004, Math.min(pr * N.rad * (level === 0 ? (0.55 + 0.45 * shapeF) : 1), pr * 0.85));
        branch(level + 1, s.p, cd, cl, cr, az, lerp(b0, b1, pathT));
      }
    }
    if (level >= P.leafLevel) {
      const step = P.leafStep / Math.max(0.35, C.density);
      const from = level === P.levels.length ? 0.2 : 0.45;
      for (let x = from * length; x < length; x += step * rng.range(0.7, 1.3)) {
        const u = x / length;
        const s = alongPath(pts, u);
        sites.push({ p: s.p, d: s.d, level, birth: lerp(b0, b1, u) });
      }
      const s = alongPath(pts, 1);
      sites.push({ p: s.p, d: s.d, level, tip: true, birth: b1 });
    }
    return pts;
  }

  const trunkPts = branch(0, V3(0, -0.12, 0), V3(rng.jit(0.08 * gn), 1, rng.jit(0.08 * gn)), H * P.trunk.len + 0.12, R, 0, 0.01);
  if (P.leader !== false) {
    /* keep the trunk tip leafy */
    const s = alongPath(trunkPts, 1);
    for (let k = 0; k < 6; k++) sites.push({ p: V3().copy(s.p).add(rng.unit().multiplyScalar(0.25)), d: s.d, level: 2, tip: true, birth: 0.42 });
  }
  /* surface buttress roots gripping the soil */
  const nr = P.roots ?? 6;
  for (let k = 0; k < nr; k++) {
    const a = k / nr * TAU + rng.jit(0.4), dir = V3(Math.cos(a), 0, Math.sin(a)), side = V3(-dir.z, 0, dir.x);
    const l = R * rng.range(2.6, 5.0), bend = rng.jit(l * 0.3);
    const p = bezier3(
      V3().copy(dir).multiplyScalar(R * 0.42).setY(R * 1.35),
      V3().copy(dir).multiplyScalar(R * 1.35).setY(R * 0.38),
      V3().copy(dir).multiplyScalar(l * 0.65).addScaledVector(side, bend).setY(R * 0.16),
      V3().copy(dir).multiplyScalar(l).addScaledVector(side, bend * 0.6).setY(-R * 0.25), 11);
    tube(W, p, p.map((_, i) => R * lerp(0.46, 0.06, Math.pow(i / 11, 0.72))), 10, { uRep: 1, vScale: texM, birth: [0.02, 0.22], color: () => [0.58, 0.56, 0.52], vOffset: rng(), shape: (an, t, len) => 1 + (noise3(an * 2.2, len * 4, k) - 0.5) * 0.52 });
  }
  return sites;
}

function crownOf(sites) {
  const c = V3();
  sites.forEach((s) => c.add(s.p));
  c.multiplyScalar(1 / Math.max(1, sites.length));
  let rx = 0.1, ry = 0.1;
  sites.forEach((s) => { rx = Math.max(rx, Math.hypot(s.p.x - c.x, s.p.z - c.z)); ry = Math.max(ry, Math.abs(s.p.y - c.y)); });
  return { c, rx, ry };
}
const aoAt = (crown, p) => {
  const d = Math.hypot((p.x - crown.c.x) / crown.rx, (p.y - crown.c.y) / crown.ry, (p.z - crown.c.z) / crown.rx);
  return lerp(0.52, 1.05, smooth(0.2, 0.92, d)) * lerp(0.82, 1.05, smooth(-0.9, 0.6, (p.y - crown.c.y) / crown.ry));
};

/* draw `want` clusters from the candidate sites, doubling up if there are too few */
function pickSites(rng, sites, want) {
  const a = sites.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  if (a.length >= want) return a.slice(0, want);
  const out = a.slice();
  let k = 0;
  while (out.length < want && out.length < a.length * 2.6 && a.length) {
    const s = a[k++ % a.length];
    out.push({ p: V3().copy(s.p).add(rng.unit().multiplyScalar(0.16)), d: s.d, level: s.level, extra: true });
  }
  return out;
}

function sprigMatrix(rng, site, crown, droop, scale) {
  const out = V3().subVectors(site.p, crown.c).normalize();
  const dir = V3().copy(site.d).multiplyScalar(site.tip ? 0.9 : 0.35).add(rng.unit().multiplyScalar(0.75)).addScaledVector(out, 0.55);
  dir.y -= droop * 0.9;
  const face = V3().copy(UP).addScaledVector(out, 0.7).add(rng.unit().multiplyScalar(0.35));
  return orient(site.p, dir, face.normalize(), rng.jit(0.5), scale);
}

const DETAIL = { ultra: 1.45, alta: 1, media: 0.55, baja: 0.16 };
const detailScale = (d) => Math.pow(1 / (DETAIL[d] || 1), 0.42);

/* ---------- broadleaf species ---------- */
function growBroadleaf(C, P) {
  const { plant, rng, season } = C;
  const H = P.height * C.size, R = P.radius * Math.pow(C.size, 1.2);
  const bark = woodMaterial(P.bark, H, P.barkExtra);
  const sites = branchSystem(C, P, H, R, bark);
  const crown = crownOf(sites);
  const S = detailScale(C.detail);
  const leafPal = P.colors[season];
  const amount = (P.amount?.[season] ?? (leafPal ? 1 : 0));
  const want = Math.round(P.maxSprigs * DETAIL[C.detail] * clamp(C.density, 0.15, 1.7) * (0.45 + 0.55 * C.size));

  if (leafPal && amount > 0) {
    const L = Object.assign({}, P.sprig);
    if (season === 'otono') { L.tints = [[1.25, 0.8, 0.5], [0.75, 0.55, 0.4], [1.2, 1.15, 0.7], [1.15, 0.62, 0.55]]; L.tintRate = 0.34; }
    if (C.detail === 'baja') { L.seg = Math.min(L.seg || 6, 4); L.leaves = Math.max(3, L.leaves - 2); }
    const mat = leafMaterial(L.tex || 'pinnate', H, Object.assign({ crown: crown.c, canopy: 0.62, back: P.back }, P.leafMat));
    plant.pool('leaf', sprigSet(rng, L, 4), mat);
    for (const s of pickSites(rng, sites, Math.round(want * amount))) {
      const sc = S * rng.range(0.78, 1.22);
      const bLeaf = clamp((s.birth ?? 0.5) + 0.07 + rng() * 0.08, 0.35, 0.84);
      plant.add('leaf', rng.int(0, 3), sprigMatrix(rng, s, crown, (P.leafDroop || 0.1) + C.droop * 0.4, sc), clusterColor(rng, leafPal, s.p, aoAt(crown, s.p), P.gain || 1.3), bLeaf);
    }
  }
  return { sites, crown, H, R, S, want };
}

function addBlossoms(C, T, o) {
  const { plant, rng } = C;
  const tex = petalTexture(o.key, o.stops, o.vein);
  const mat = makeMaterial({ map: tex.map, normal: tex.normal, roughMap: tex.rough, rough: 1.0, sheen: 0.14, sheenRough: 0.78, sheenColor: 0xf4e4e4, normalScale: 0.5, treeH: T.H, foliage: true, trans: 0.62, transTint: new THREE.Color(1.12, 0.88, 0.88), flutter: 0.03, crown: T.crown.c, canopy: 0.5, env: 0.88 });
  const variants = Array.from({ length: 4 }, () => makeBlossomCluster(rng, { flowers: C.detail === 'baja' ? 2 : o.flowers, size: o.size, spread: o.spread }));
  plant.pool('flower', variants, mat);
  for (const s of pickSites(rng, T.sites, Math.round(o.count * DETAIL[C.detail] * clamp(C.density, 0.15, 1.7)))) {
    const ao = lerp(1, aoAt(T.crown, s.p), 0.5);
    const c = new THREE.Color(1, 1, 1).multiplyScalar(ao * (1.0 + rng.jit(0.1)));
    const bFl = clamp((s.birth ?? 0.55) + 0.18 + rng() * 0.09, 0.58, 0.86);
    plant.add('flower', rng.int(0, 3), sprigMatrix(rng, s, T.crown, 0, T.S * rng.range(0.85, 1.25)), c, bFl);
  }
}

function addFruits(C, T, o) {
  const { plant, rng } = C;
  const mat = solidMaterial(T.H, Object.assign({
    rough: o.roughMap ? (o.rough ?? 1.0) : (o.rough ?? 0.42),
    map: o.map, normal: o.normal, roughMap: o.roughMap,
    normalScale: o.normalScale ?? 0.8, trans: o.trans ?? 0.12,
    transTint: o.transTint || new THREE.Color(1.2, 0.65, 0.25),
    clearcoat: o.clearcoat || 0, clearcoatRough: o.clearcoatRough ?? 0.18,
    sheen: o.sheen || 0, sheenRough: o.sheenRough ?? 0.7, sheenColor: o.sheenColor ?? 0xffffff,
    groundAO: 0,
  }, o.matExtra || {}));
  const geos = o.geos || [makeFruit(o.profile, o.sides || 12, WHITE)];
  plant.pool(o.poolKey || 'fruit', geos, mat);
  const outer = T.sites.filter((s) => aoAt(T.crown, s.p) > 0.76 && s.p.y < T.crown.c.y + T.crown.ry * 0.62);
  const src = outer.length > 20 ? outer : T.sites;
  for (const s of pickSites(rng, src, Math.round(o.count * clamp(C.density, 0.35, 1.5) * (C.detail === 'baja' ? 0.45 : 1)))) {
    const out = V3().subVectors(s.p, T.crown.c).normalize();
    const p = V3().copy(s.p).addScaledVector(out, 0.075).add(rng.unit().multiplyScalar(0.06));
    const M = orient(p, V3(rng.jit(0.28), 1, rng.jit(0.28)), V3(1, 0, 0), rng() * TAU, rng.range(0.84, 1.16) * (o.scale || 1));
    const bFr = clamp((s.birth ?? 0.6) + 0.24 + rng() * 0.1, 0.68, 0.88);
    plant.add(o.poolKey || 'fruit', rng.int(0, geos.length - 1), M, o.colors ? lin(rng.pick(o.colors)) : new THREE.Color(1, 1, 1), bFr);
  }
}

/* Pendulous male catkins (amentos) for Quercus, Betula & Salix */
function makeCatkinCluster(rng, o = {}) {
  const B = new Builder();
  const n = o.count || 3, len = o.len || 0.095, rad = o.rad || 0.0042;
  const col = o.color || rgb('#c8b648');
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.jit(0.4);
    const ox = Math.cos(a) * 0.008, oz = Math.sin(a) * 0.008;
    const L = len * rng.range(0.75, 1.2);
    const pts = [
      V3(ox, 0, oz),
      V3(ox + rng.jit(0.012), -L * 0.48, oz + rng.jit(0.012)),
      V3(ox + rng.jit(0.018), -L, oz + rng.jit(0.018)),
    ];
    tube(B, pts, [rad * 0.55, rad, rad * 0.65], 4, { cap: true, color: () => col });
  }
  const g = B.build();
  g.userData.flowers = n;
  return g;
}

function addCatkins(C, T, o) {
  const { plant, rng } = C;
  const mat = makeMaterial({ rough: 0.78, treeH: T.H, foliage: true, trans: 0.45, flutter: 0.06, crown: T.crown.c, canopy: 0.45, env: 0.7 });
  const variants = Array.from({ length: 3 }, () => makeCatkinCluster(rng, o));
  plant.pool('flower', variants, mat);
  for (const s of pickSites(rng, T.sites, Math.round(o.amount * DETAIL[C.detail] * clamp(C.density, 0.2, 1.6)))) {
    const ao = lerp(1, aoAt(T.crown, s.p), 0.5);
    const c = new THREE.Color(1, 1, 1).multiplyScalar(ao * rng.range(0.9, 1.12));
    const bFl = clamp((s.birth ?? 0.55) + 0.14 + rng() * 0.08, 0.52, 0.84);
    const p = V3().copy(s.p).add(V3(rng.jit(0.04), -0.02, rng.jit(0.04)));
    plant.add('flower', rng.int(0, 2), orient(p, UP, V3(1, 0, 0), rng() * TAU, T.S * rng.range(0.85, 1.2)), c, bFl);
  }
}

/* Twin-winged samara (disámara) for Acer platanoides */
function makeSamara() {
  const B = new Builder();
  tube(B, [V3(0, 0.022, 0), V3(0, 0, 0)], [0.0012, 0.0012], 3, { color: () => rgb('#6c7428') });
  for (const s of [-1, 1]) {
    lathe(B, new THREE.Matrix4().makeTranslation(s * 0.005, -0.003, 0), [[0.001, -0.005], [0.005, 0], [0.001, 0.005]], 6, rgb('#98923a'), 1);
    blade(B, orient(V3(s * 0.006, -0.002, 0), V3(s * 0.92, -0.36, 0.08).normalize(), V3(0, 0, 1)), {
      len: 0.042, wid: 0.015, seg: 3, prof: PROFILE.obovate, color: rgb('#c6b852'),
    });
  }
  const g = B.build();
  g.userData.fruits = 1;
  return g;
}

/* Acorn (bellota) with textured scaly cupule for Quercus robur */
function makeAcorn() {
  const B = new Builder();
  tube(B, [V3(0, 0.02, 0), V3(0, 0, 0)], [0.0018, 0.0022], 4, { color: () => rgb('#5c4a28') });
  lathe(B, new THREE.Matrix4(), [[0.002, 0], [0.011, -0.004], [0.0125, -0.012], [0.0105, -0.014]], 8, rgb('#6a5838'), 1);
  lathe(B, new THREE.Matrix4(), [[0.0102, -0.012], [0.0105, -0.024], [0.007, -0.032], [0.001, -0.036]], 8, WHITE, 1);
  const g = B.build();
  g.userData.fruits = 1;
  return g;
}

const TREES = {
  roble: {
    height: 9, radius: 0.36, bark: 'oak', shape: 'round', texM: 0.74, gnarlAmp: 0.22, leafLevel: 2, leafStep: 0.19, maxSprigs: 3400,
    trunk: { len: 0.74, gnarl: 0.14, up: 0.35, taper: 0.22, flare: 0.55 },
    levels: [
      { count: 13, start: 0.28, end: 0.98, angle: 66, angleVar: 28, len: 0.45, rad: 0.62, segs: 9, gnarl: 0.55, up: 0.7, droop: 0.12, taper: 0.2 },
      { perM: 1.9, min: 2, start: 0.2, end: 0.96, angle: 52, angleVar: 34, len: 0.4, rad: 0.55, segs: 6, gnarl: 0.65, up: 0.35, droop: 0.05, taper: 0.25 },
      { perM: 2.8, min: 2, start: 0.15, end: 0.95, angle: 50, angleVar: 40, len: 0.44, rad: 0.6, segs: 3, gnarl: 0.6, up: 0.25, taper: 0.3 },
    ],
    sprig: { leaves: 6, len: 0.19, leafLen: 0.165, leafWid: 0.105, prof: PROFILE.oak, seg: 11, fold: 0.2, curl: 0.45 },
    colors: {
      primavera: ['#8fb935', '#9fc73f', '#83ae31', '#aacb46'],
      verano: ['#4d7526', '#598429', '#44691f', '#648f30'],
      otono: ['#c98a24', '#a95d1c', '#d6a334', '#8c4f1a', '#8d8526'],
      invierno: ['#8d6b3c', '#77542c'],
    },
    amount: { invierno: 0.05, otono: 0.85 },
    extras(C, T) {
      if (C.season === 'primavera') {
        addCatkins(C, T, { amount: 900, count: 3, len: 0.085, rad: 0.0036, color: rgb('#c6bc44') });
      } else if (C.season === 'verano' || C.season === 'otono') {
        addFruits(C, T, { count: C.season === 'otono' ? 240 : 140, geos: [makeAcorn()], rough: 0.42, clearcoat: 0.3,
          colors: C.season === 'verano' ? ['#7e9a34', '#8ea63c'] : ['#7a4c20', '#8c5a28', '#6a3f18'] });
      }
    },
  },
  arce: {
    height: 8, radius: 0.27, bark: 'smooth', shape: 'round', texM: 0.8, leafLevel: 2, leafStep: 0.2, maxSprigs: 2900,
    trunk: { len: 0.76, gnarl: 0.09, up: 0.45, taper: 0.2, flare: 0.45 },
    levels: [
      { count: 14, start: 0.26, end: 0.96, angle: 55, angleVar: 20, len: 0.4, rad: 0.55, segs: 8, gnarl: 0.3, up: 0.75, droop: 0.15, taper: 0.2 },
      { perM: 2.1, min: 2, start: 0.18, end: 0.95, angle: 50, angleVar: 26, len: 0.42, rad: 0.55, segs: 5, gnarl: 0.4, up: 0.3, droop: 0.1 },
      { perM: 2.8, min: 2, start: 0.15, end: 0.95, angle: 48, angleVar: 30, len: 0.45, rad: 0.6, segs: 3, gnarl: 0.4, up: 0.2 },
    ],
    sprig: { leaves: 5, len: 0.2, leafLen: 0.17, palmate: true, tex: 'palmate', spread: 1.15, petiole: 0.05, zJit: 0.3 },
    colors: {
      primavera: ['#98bd38', '#afc845', '#c39a3e', '#86ae33'],
      verano: ['#45792a', '#528830', '#3d6c25'],
      otono: ['#c42a17', '#e05a16', '#f09418', '#a91a16', '#efb624'],
    },
    gain: 1.35,
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'arce_fl', stops: [[0, '#9cb020'], [0.5, '#d6de3c'], [1, '#ebf068']], vein: 'rgba(120,130,30,0.18)', count: 1450, flowers: 5, size: 0.017, spread: 0.055 });
      } else if (C.season === 'verano' || C.season === 'otono') {
        addFruits(C, T, { count: 260, geos: [makeSamara()], rough: 0.65,
          colors: C.season === 'verano' ? ['#a8be4c', '#bdd05e'] : ['#c8a654', '#b4883c'] });
      }
    },
  },
  abedul: {
    height: 10, radius: 0.17, bark: 'birch', shape: 'oval', texM: 1.1, gnarlAmp: 0.08, leafLevel: 2, leafStep: 0.17, maxSprigs: 3200, roots: 4,
    twigTint: [0.09, 0.055, 0.045],
    trunk: { len: 0.95, gnarl: 0.055, up: 0.6, taper: 0.1, flare: 0.3 },
    levels: [
      { count: 22, start: 0.3, end: 0.97, angle: 50, angleVar: 16, len: 0.25, rad: 0.42, segs: 8, gnarl: 0.22, up: 0.85, droop: 0.3, taper: 0.15 },
      { perM: 2.4, min: 2, start: 0.2, end: 0.95, angle: 48, angleVar: 24, len: 0.42, rad: 0.45, segs: 5, gnarl: 0.3, up: 0.1, droop: 0.55 },
      { perM: 2.6, min: 1, start: 0.2, end: 0.95, angle: 45, angleVar: 30, len: 0.55, rad: 0.6, segs: 4, gnarl: 0.25, droop: 1.3 },
    ],
    sprig: { leaves: 8, len: 0.26, leafLen: 0.085, leafWid: 0.066, prof: PROFILE.serrate, seg: 9, fold: 0.18, curl: 0.3, petiole: 0.025, spread: 1.2, zJit: 0.7, twigR: 0.0028, twigColor: [0.1, 0.06, 0.04] },
    leafDroop: 0.75,
    colors: {
      primavera: ['#9dc843', '#b0d650', '#90bc3c'],
      verano: ['#5f9031', '#6da039', '#54822b'],
      otono: ['#e5b81f', '#d69f1a', '#efcb36', '#bd9a22', '#8a9a30'],
    },
    extras(C, T) {
      if (C.season === 'primavera') {
        addCatkins(C, T, { amount: 1100, count: 2, len: 0.072, rad: 0.0044, color: rgb('#b69236') });
      }
    },
  },
  olivo: {
    height: 5, radius: 0.3, bark: 'olive', shape: 'vase', texM: 0.72, gnarlAmp: 0.75, leafLevel: 2, leafStep: 0.15, maxSprigs: 3600, roots: 7, leader: false,
    trunk: { len: 0.34, gnarl: 0.55, up: 0.3, taper: 0.72, flare: 0.7 },
    levels: [
      { count: 6, start: 0.6, end: 1.0, angle: 40, angleVar: 24, len: 0.46, rad: 0.72, segs: 10, gnarl: 0.85, up: 0.55, droop: 0.12, taper: 0.22 },
      { perM: 2.7, min: 3, start: 0.22, end: 0.97, angle: 52, angleVar: 36, len: 0.46, rad: 0.52, segs: 5, gnarl: 0.6, up: 0.3, droop: 0.1 },
      { perM: 3.4, min: 2, start: 0.15, end: 0.95, angle: 48, angleVar: 40, len: 0.5, rad: 0.6, segs: 3, gnarl: 0.5, up: 0.15, droop: 0.15 },
    ],
    sprig: { leaves: 12, len: 0.24, leafLen: 0.085, leafWid: 0.022, prof: PROFILE.lance, seg: 5, fold: 0.22, curl: 0.25, petiole: 0.006, spread: 0.85, zJit: 0.8, twigR: 0.003, twigColor: [0.3, 0.27, 0.2] },
    back: [1.55, 1.6, 1.75],
    leafMat: { trans: 0.45, rough: 0.55 },
    colors: {
      primavera: ['#879a5c', '#98a86c', '#778b4f'],
      verano: ['#718356', '#829366', '#647649', '#90a074'],
      otono: ['#6d7e50', '#7d8c5e', '#617044'],
      invierno: ['#667553', '#758262', '#59684a'],
    },
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'olivo_fl', stops: [[0, '#d8dcb4'], [0.5, '#f6f5e4'], [1, '#ffffff']], vein: 'rgba(160,160,120,0.12)', count: 1650, flowers: 6, size: 0.012, spread: 0.052 });
        return;
      }
      addFruits(C, T, { count: 380, profile: [[0.001, -0.026], [0.008, -0.022], [0.0115, -0.012], [0.009, -0.002], [0.002, 0]], sides: 7, rough: 0.35,
        colors: C.season === 'verano' ? ['#7d9a32', '#8ba83a'] : ['#2b1830', '#40203a', '#1c1420', '#65702a'] });
    },
  },
  limonero: {
    height: 3.8, radius: 0.13, bark: 'citrus', shape: 'round', texM: 0.6, gnarlAmp: 0.15, leafLevel: 2, leafStep: 0.14, maxSprigs: 2600, roots: 5,
    trunk: { len: 0.5, gnarl: 0.15, up: 0.3, taper: 0.55, flare: 0.3 },
    levels: [
      { count: 8, start: 0.55, end: 1.0, angle: 55, angleVar: 28, len: 0.38, rad: 0.62, segs: 8, gnarl: 0.4, up: 0.65, droop: 0.2, taper: 0.25 },
      { perM: 3.2, min: 2, start: 0.2, end: 0.95, angle: 55, angleVar: 34, len: 0.48, rad: 0.55, segs: 4, gnarl: 0.45, up: 0.2, droop: 0.15 },
      { perM: 3.6, min: 1, start: 0.15, end: 0.95, angle: 50, angleVar: 34, len: 0.5, rad: 0.6, segs: 3, gnarl: 0.4, up: 0.1 },
    ],
    sprig: { leaves: 6, len: 0.2, leafLen: 0.125, leafWid: 0.066, prof: PROFILE.elliptic, seg: 7, fold: 0.34, curl: 0.35, wave: 0.07, petiole: 0.018, twigColor: [0.18, 0.28, 0.07] },
    leafMat: { rough: 0.78, clearcoat: 0.14, clearcoatRough: 0.42, env: 0.85, trans: 0.72 },
    colors: {
      primavera: ['#2f6420', '#3c7426', '#5c9430', '#28561c'],
      verano: ['#2b5a1d', '#366a23', '#224c18', '#42782a'],
      otono: ['#2c571e', '#386422', '#244a18'],
      invierno: ['#2a501f', '#345c26', '#22441a'],
    },
    gain: 1.32,
    extras(C, T) {
      const lemon = [[0.001, -0.106], [0.009, -0.101], [0.017, -0.091], [0.033, -0.078], [0.041, -0.06], [0.043, -0.045], [0.038, -0.026], [0.025, -0.012], [0.011, -0.004], [0.002, 0]];
      const t = fruitTexture('lemon');
      const g = makeDetailedFruit(lemon, 16, { calyx: 5, calyxR: 0.012, stemL: 0.022, rNoise: 0.035 });
      addFruits(C, T, { count: C.season === 'primavera' ? 24 : 76, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough, normalScale: 1.15, clearcoat: 0.48, clearcoatRough: 0.26,
        colors: C.season === 'verano' ? ['#d4dc58', '#f2e854', '#b4cc48'] : ['#fff0a4', '#fff5b8', '#f4df7c'] });
      if (C.season === 'primavera') addBlossoms(C, T, { key: 'azahar', stops: [[0, '#d9d9a0'], [0.35, '#fdfbf0'], [1, '#ffffff']], vein: 'rgba(160,150,110,0.15)', count: 440, flowers: 3, size: 0.028, spread: 0.06 });
    },
  },
  cerezo: {
    height: 6.2, radius: 0.24, bark: 'cherry', shape: 'vase', texM: 0.8, gnarlAmp: 0.18, leafLevel: 2, leafStep: 0.16, maxSprigs: 2700, leader: false,
    trunk: { len: 0.4, gnarl: 0.18, up: 0.3, taper: 0.66, flare: 0.45 },
    levels: [
      { count: 8, start: 0.62, end: 1.0, angle: 50, angleVar: 22, len: 0.55, rad: 0.62, segs: 10, gnarl: 0.42, up: 0.45, droop: 0.22, taper: 0.18 },
      { perM: 2.2, min: 3, start: 0.18, end: 0.95, angle: 55, angleVar: 30, len: 0.44, rad: 0.52, segs: 5, gnarl: 0.5, up: 0.25, droop: 0.1 },
      { perM: 3, min: 2, start: 0.15, end: 0.95, angle: 52, angleVar: 36, len: 0.45, rad: 0.6, segs: 3, gnarl: 0.5, up: 0.2 },
    ],
    sprig: { leaves: 6, len: 0.18, leafLen: 0.125, leafWid: 0.066, prof: PROFILE.serrate, seg: 9, fold: 0.3, curl: 0.55, petiole: 0.02 },
    colors: {
      primavera: ['#8cae3a', '#a58a3a'],
      verano: ['#3f6e27', '#4b7b2c', '#376120'],
      otono: ['#d35f25', '#bd3c24', '#e0982a', '#a8531f', '#8f8628'],
    },
    amount: { primavera: 0.14, otono: 0.8 },
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'sakura', stops: [[0, '#d9567f'], [0.3, '#f5b8cb'], [0.75, '#ffe3ea'], [1, '#fff3f5']], count: 3600, flowers: 5, size: 0.04, spread: 0.11 });
      } else if (C.season === 'verano') {
        const t = fruitTexture('cherry');
        addFruits(C, T, { count: 280, geos: [makeCherryPair()], map: t.map, normal: t.normal, roughMap: t.rough, normalScale: 0.5, clearcoat: 0.92, clearcoatRough: 0.08, trans: 0.22, transTint: new THREE.Color(1.3, 0.18, 0.12),
          colors: ['#ffffff', '#ffdad8', '#e6b8b8'] });
      }
    },
  },
};

function growDeciduous(C, key) {
  const P = TREES[key];
  const T = growBroadleaf(C, P);
  if (P.extras) P.extras(C, T);
}

/* ---------- weeping willow: arching limbs plus hanging whips ---------- */
function growWillow(C) {
  const { plant, rng, season } = C;
  const P = {
    height: 8.5, radius: 0.4, bark: 'willow', shape: 'vase', texM: 0.78, gnarlAmp: 0.34, leafLevel: 1, leafStep: 0.28, roots: 7,
    trunk: { len: 0.48, gnarl: 0.22, up: 0.3, taper: 0.6, flare: 0.6 },
    levels: [
      { count: 10, start: 0.6, end: 1.0, angle: 46, angleVar: 26, len: 0.5, rad: 0.62, segs: 10, gnarl: 0.45, up: 0.95, droop: 0.55, taper: 0.14 },
      { perM: 1.3, min: 2, start: 0.25, end: 0.9, angle: 55, angleVar: 30, len: 0.45, rad: 0.5, segs: 6, gnarl: 0.4, up: 0.35, droop: 0.5 },
    ],
  };
  const H = P.height * C.size, R = P.radius * Math.pow(C.size, 1.2);
  const bark = woodMaterial(P.bark, H);
  const sites = branchSystem(C, P, H, R, bark);
  const crown = crownOf(sites);
  const pal = { primavera: ['#a2c23a', '#b2cc46', '#93b434'], verano: ['#6f9230', '#7ea038', '#628428'], otono: ['#d6b124', '#c2941e', '#a9a02c'], invierno: null }[season];
  const whip = makeMaterial({ rough: 0.8, treeH: H, hang: 1, hangTop: H * 0.95, side: THREE.FrontSide });
  const W = plant.wood('whip', whip);
  const nW = Math.round((C.detail === 'baja' ? 90 : C.detail === 'media' ? 230 : 380) * clamp(C.density, 0.2, 1.6));
  const whipCol = season === 'invierno' ? rgb('#8a6e2c') : rgb('#7d7a2e');
  let mat = null;
  if (pal) {
    const L = { leaves: C.detail === 'baja' ? 6 : 16, len: 0.46, leafLen: 0.12, leafWid: 0.019, prof: PROFILE.lance, seg: C.detail === 'baja' ? 3 : 5, fold: 0.2, curl: 0.35, petiole: 0.004, spread: 0.6, zJit: 0.75, twigR: 0.003, twigColor: [0.25, 0.27, 0.06] };
    mat = leafMaterial('parallel', H, { hang: 1, hangTop: H * 0.95, crown: crown.c, canopy: 0.45, trans: 1.0, flutter: 0.05 });
    plant.pool('leaf', sprigSet(rng, L, 4), mat);
  }
  if (season === 'primavera') {
    const catMat = makeMaterial({ rough: 0.76, treeH: H, hang: 1, hangTop: H * 0.95, foliage: true, trans: 0.48, flutter: 0.06, crown: crown.c, canopy: 0.45 });
    plant.pool('flower', [makeCatkinCluster(rng, { count: 2, len: 0.055, rad: 0.004, color: rgb('#d0ca4a') })], catMat);
  }
  const src = pickSites(rng, sites, nW);
  for (const s of src) {
    const out = V3(s.p.x - crown.c.x * 0.3, 0, s.p.z - crown.c.z * 0.3).normalize();
    const d = V3().copy(out).multiplyScalar(0.8).add(rng.unit().multiplyScalar(0.55));
    d.y = rng.range(0.0, 0.5);
    d.normalize();
    const maxLen = Math.max(0.3, (s.p.y - rng.range(0.35, 2.2)) * 1.05);
    const len = Math.min(maxLen, H * rng.range(0.28, 0.75) * (1 + C.droop * 0.3));
    const n = 12, pts = [s.p.clone()];
    for (let i = 1; i <= n; i++) {
      d.y -= 0.42 * (1 + C.droop * 0.5);
      d.x += rng.jit(0.05); d.z += rng.jit(0.05);
      d.normalize();
      const p = V3().copy(pts[i - 1]).addScaledVector(d, len / n);
      p.y = Math.max(0.12, p.y);
      pts.push(p);
    }
    const bWhip0 = clamp((s.birth ?? 0.45) + 0.04, 0.32, 0.6);
    const bWhip1 = Math.min(0.84, bWhip0 + 0.24);
    tube(W, pts, pts.map((_, i) => lerp(0.0085, 0.0018, i / n)), 3, { birth: [bWhip0, bWhip1], color: () => whipCol });
    if (!pal) continue;
    const step = C.detail === 'baja' ? 0.52 : 0.3;
    for (let x = rng.range(0, step); x < len; x += step) {
      const u = x / len;
      const a = alongPath(pts, u);
      const face = V3().copy(out).add(rng.unit().multiplyScalar(1.1)).normalize();
      plant.add('leaf', rng.int(0, 3), orient(a.p, a.d, face, rng.jit(0.8), rng.range(0.8, 1.1) * (C.detail === 'baja' ? 1.35 : 1)), clusterColor(rng, pal, a.p, aoAt(crown, a.p) * 1.02, 1.35), clamp(lerp(bWhip0, bWhip1, u) + 0.05, 0.4, 0.88));
      if (season === 'primavera' && rng() < 0.28) {
        plant.add('flower', 0, orient(a.p, UP, V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.15)), new THREE.Color(1, 1, 1), clamp(lerp(bWhip0, bWhip1, u) + 0.1, 0.52, 0.88));
      }
    }
  }
}
