/* ---------- needles ---------- */
function makeTuft(rng, o) {
  const B = new Builder();
  const shoots = o.shoots;
  const e = new THREE.Vector3(), f = new THREE.Vector3();
  for (let s = 0; s < shoots; s++) {
    const axis = V3(rng.jit(0.8), 1, rng.jit(0.8)).normalize();
    const tip = V3().copy(axis).multiplyScalar(o.len * rng.range(0.7, 1.1));
    tube(B, [V3(), tip], [0.008, 0.004], 3, { color: () => [0.16, 0.1, 0.05] });
    const i0 = B.i.length;
    for (let k = 0; k < o.needles; k++) {
      const t = Math.pow(rng(), 0.6);
      const base = V3().copy(tip).multiplyScalar(t);
      const d = V3().copy(axis).add(rng.unit().multiplyScalar(0.95)).normalize();
      const l = o.needleLen * rng.range(0.7, 1.15);
      e.crossVectors(d, rng.unit()).normalize().multiplyScalar(o.needleWid * 0.5);
      f.copy(base).addScaledVector(d, l);
      f.y -= l * 0.08;
      const c = 0.8 + rng.jit(0.25);
      const a = B.vert(_a.copy(base).add(e), 0.45, 0.1, [c * 0.7, c * 0.72, c * 0.65]);
      const b = B.vert(_a.copy(base).sub(e), 0.55, 0.1, [c * 0.7, c * 0.72, c * 0.65]);
      const g = B.vert(f, 0.5, 0.9, [c * 1.25, c * 1.25, c]);
      B.tri(a, b, g);
    }
    B.normals(i0);
  }
  const geo = B.build();
  geo.userData.leaves = shoots * o.needles;
  return geo;
}

function growPine(C) {
  const { plant, rng, season } = C;
  const H = 10.5 * C.size, R = 0.34 * Math.pow(C.size, 1.2), Rc = H * 0.44;
  const bark = woodMaterial('pine', H, { normalScale: 1.45, barkMoss: 0.2 });
  const W = plant.wood('bark', bark);
  const lean = V3(rng.jit(0.5) * C.chaos, 0, rng.jit(0.5) * C.chaos);
  const trunk = bezier3(V3(0, -0.15, 0), V3(lean.x * 0.9, H * 0.22, lean.z * 0.9), V3(-lean.x * 0.3, H * 0.46, -lean.z * 0.3), V3(lean.x * 0.5, H * 0.66, lean.z * 0.5), 36);
  tube(W, trunk, trunk.map((_, i) => R * lerp(1, 0.55, i / 36)), C.detail === 'baja' ? 12 : 38, {
    uRep: 3, vScale: 0.88, birth: [0.01, 0.38], color: (t, p) => { const k = 0.6 + 0.4 * smooth(0, 1.4, p.y); return [k, k, k]; },
    shape: (a, t, len) => 1 + (noise3(Math.cos(a) * 3.2, Math.sin(a) * 3.2, len * 2.5) - 0.5) * 0.2 + Math.exp(-len / 0.55) * 0.58 * (0.55 + Math.pow(Math.sin(a * 2.5 + 1), 2)),
  });
  const tips = [];
  const domeY = (r) => H * (0.8 + 0.17 * (1 - Math.min(1, (r / Rc) ** 2)));
  const nLimb = 15;
  let az = rng() * TAU;
  for (let i = 0; i < nLimb; i++) {
    az += GOLDEN + rng.jit(0.3);
    const u = i / (nLimb - 1);
    const from = alongPath(trunk, lerp(0.74, 1, u)).p;
    const rr = i === nLimb - 1 ? Rc * 0.12 : Rc * lerp(0.95, 0.35, u) * rng.range(0.8, 1.05);
    const out = V3(Math.cos(az), 0, Math.sin(az));
    const to = V3(from.x + out.x * rr, domeY(rr) - rng.range(0.25, 0.8) - C.droop * 0.5, from.z + out.z * rr);
    const rise = to.y - from.y;
    const limb = bezier3(from, V3().copy(from).addScaledVector(out, rr * 0.3).add(V3(0, rise * 0.55, 0)),
      V3().copy(to).addScaledVector(out, -rr * 0.36).add(V3(rng.jit(0.3), -0.25, rng.jit(0.3))), to, 14);
    const lr = R * lerp(0.46, 0.34, u);
    const bL0 = lerp(0.28, 0.38, u), bL1 = bL0 + 0.22;
    tube(W, limb, limb.map((_, k) => lr * lerp(1, 0.22, k / 14)), C.detail === 'baja' ? 5 : 10, { uRep: 1, vScale: 0.9, cap: true, vOffset: rng(), birth: [bL0, bL1], shape: (a, t, len) => 1 + (noise3(a * 2, len * 3, i) - 0.5) * 0.25 });
    tips.push({ p: to, out, r: 1, birth: bL1 });
    for (let j = 0; j < 9; j++) {
      const t = rng.range(0.42, 0.98);
      const s = alongPath(limb, t);
      const a2 = az + rng.jit(1.7);
      const o2 = V3(Math.cos(a2), 0, Math.sin(a2));
      const end = V3().copy(s.p).addScaledVector(o2, rng.range(0.5, 1.5) * C.size);
      end.y = Math.min(s.p.y + rng.range(0.2, 0.95), domeY(Math.hypot(end.x, end.z)) + 0.1);
      const br = bezier3(s.p, V3().copy(s.p).addScaledVector(o2, 0.4), V3().copy(end).add(V3(0, -0.35, 0)), end, 6);
      const r0 = lr * lerp(1, 0.22, t) * 0.55;
      const bB0 = lerp(bL0, bL1, t), bB1 = bB0 + 0.14;
      if (C.detail !== 'baja') tube(W, br, br.map((_, k) => r0 * lerp(1, 0.25, k / 6)), 5, { uRep: 1, vScale: 0.7, vOffset: rng(), birth: [bB0, bB1] });
      tips.push({ p: end, out: o2, r: 1, birth: bB1 });
      tips.push({ p: alongPath(br, 0.6).p, out: o2, r: 0.6, birth: lerp(bB0, bB1, 0.6) });
    }
  }
  const pal = ['#44702b', '#507c31', '#3b622a', '#5d8a36', '#4a7430'];
  const mat = makeMaterial({ rough: 0.5, treeH: H, foliage: true, trans: 0.4, canopy: 0.7, crown: V3(0, H * 0.74, 0), flutter: 0.02, env: 0.8, snowAmt: 1 });
  plant.pool('leaf', Array.from({ length: 4 }, () => makeTuft(rng, { shoots: C.detail === 'baja' ? 3 : 4, needles: C.detail === 'baja' ? 14 : 34, len: 0.2, needleLen: 0.2, needleWid: C.detail === 'baja' ? 0.022 : 0.0085 })), mat);
  const want = Math.round(3900 * DETAIL[C.detail] * clamp(C.density, 0.15, 1.6));
  const S = detailScale(C.detail);
  for (let i = 0; i < want; i++) {
    const t = tips[i % tips.length];
    const spread = 0.58 * t.r * C.size;
    const p = V3().copy(t.p).add(V3(rng.jit(spread), rng.jit(spread * 0.42), rng.jit(spread)));
    const d = V3().copy(t.out).multiplyScalar(0.35).add(V3(rng.jit(0.6), 0.9, rng.jit(0.6)));
    const hi = smooth(H * 0.72, H * 0.97, p.y);
    plant.add('leaf', rng.int(0, 3), orient(p, d, V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25) * S), clusterColor(rng, pal, p, lerp(0.55, 1.1, hi), 1.15), clamp((t.birth ?? 0.52) + 0.08 + rng() * 0.1, 0.45, 0.86));
  }
  const cone = [[0.001, -0.075], [0.022, -0.066], [0.04, -0.045], [0.043, -0.025], [0.032, -0.008], [0.008, 0]];
  plant.pool('fruit', [makeFruit(cone, 9, WHITE)], solidMaterial(H, { rough: 0.8, map: barkTexture('pine').map }));
  for (let i = 0; i < 34; i++) {
    const t = rng.pick(tips);
    plant.add('fruit', 0, orient(V3().copy(t.p).add(V3(rng.jit(0.2), -0.12, rng.jit(0.2))), V3(rng.jit(0.4), 1, rng.jit(0.4)), V3(1, 0, 0), rng() * 6, rng.range(0.9, 1.5)), lin(season === 'primavera' ? '#8aa04a' : '#c89a6a'), clamp((t.birth ?? 0.65) + 0.18 + rng() * 0.08, 0.7, 0.88));
  }
  /* Gymnosperm spring pollination: golden-yellow male pollen strobili (conos masculinos) at shoot tips */
  if (season === 'primavera') {
    const pB = new Builder();
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU;
      lathe(pB, new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014), [[0.001, 0], [0.009, 0.01], [0.008, 0.024], [0.001, 0.03]], 6, rgb('#e8cc38'), 1);
    }
    const pGeo = pB.build();
    plant.pool('pollen_cone', [pGeo], solidMaterial(H, { rough: 0.78 }));
    const nPol = Math.min(tips.length, C.detail === 'baja' ? 40 : 110);
    for (let i = 0; i < nPol; i++) {
      const t = tips[(i * 3) % tips.length];
      const cp = V3().copy(t.p).add(V3(rng.jit(0.25), rng.range(0.02, 0.16), rng.jit(0.25)));
      plant.add('pollen_cone', 0, orient(cp, V3(rng.jit(0.35), 1, rng.jit(0.35)), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.3)), new THREE.Color(1, 1, 1), clamp((t.birth ?? 0.6) + 0.14, 0.6, 0.86));
    }
  }
}

/* ---------- Italian cypress: scale sprays on a noisy spindle ---------- */
function makeScaleSpray(rng, detail) {
  const B = new Builder();
  tube(B, [V3(), V3(0, 0.16, 0)], [0.004, 0.0015], 3, { color: () => [0.2, 0.16, 0.08] });
  const n = detail === 'baja' ? 7 : 15;
  for (let i = 0; i < n; i++) {
    const t = i / n, side = i % 2 ? 1 : -1;
    const a = i === n - 1 ? 0 : side * (0.5 + rng.jit(0.2));
    const base = V3(0, t * 0.15, 0);
    const dir = V3(Math.sin(a), Math.cos(a), rng.jit(0.55));
    const c = 0.75 + t * 0.45 + rng.jit(0.1);
    blade(B, orient(base, dir, V3(rng.jit(0.7), rng.jit(0.7), 1)), { len: 0.085 * (1 - t * 0.35), wid: detail === 'baja' ? 0.034 : 0.02, seg: 3, prof: PROFILE.lance, fold: 0.5, curl: 0.4, color: [c, c, c] });
  }
  const g = B.build();
  g.userData.leaves = n;
  return g;
}

function growCypress(C) {
  const { plant, rng } = C;
  const H = 9.5 * C.size, Rm = H * 0.095;
  const W = plant.wood('bark', woodMaterial('fiber', H));
  const trunk = [V3(0, -0.1, 0), V3(rng.jit(0.04), H * 0.3, rng.jit(0.04)), V3(rng.jit(0.06), H * 0.65, rng.jit(0.06)), V3(0, H * 0.93, 0)];
  tube(W, trunk, [H * 0.022, H * 0.016, H * 0.009, H * 0.002], 14, { uRep: 1, vScale: 0.8 });
  const profile = (h) => Rm * smooth(-0.02, 0.2, h) * Math.pow(Math.max(0, 1 - smooth(0.3, 1.02, h)), 0.72);
  const pal = ['#284a23', '#31552a', '#203d1d', '#3b6030'];
  const mat = makeMaterial({ rough: 0.72, treeH: H, foliage: true, trans: 0.3, canopy: 0.72, crown: V3(0, H * 0.4, 0), flutter: 0.015, env: 0.7 });
  plant.pool('leaf', Array.from({ length: 4 }, () => makeScaleSpray(rng, C.detail)), mat);
  const want = Math.round(6800 * DETAIL[C.detail] * clamp(C.density, 0.2, 1.5));
  const S = detailScale(C.detail);
  const seed = rng() * 50;
  let n = 0, guard = 0;
  while (n < want && guard++ < want * 8) {
    const h = rng.range(0.035, 0.985);
    if (rng() > profile(h) / Rm + 0.08) continue;
    const a = rng() * TAU;
    const bump = 1 + (noise3(Math.cos(a) * 2.6 + seed, Math.sin(a) * 2.6, h * H * 1.3) - 0.5) * 0.75 * (0.4 + C.chaos * 0.6);
    const depth = Math.pow(rng(), 0.3);
    const r = profile(h) * bump * depth;
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const p = V3(out.x * r, h * H, out.z * r);
    const d = V3().copy(out).multiplyScalar(0.3 + C.droop * 0.4).add(V3(rng.jit(0.3), 1, rng.jit(0.3)));
    plant.add('leaf', rng.int(0, 3), orient(p, d, out, rng.jit(1.2), rng.range(1.0, 1.55) * S), clusterColor(rng, pal, p, lerp(0.45, 1.12, smooth(0.6, 1.0, depth * bump)), 1.45));
    n++;
  }
}

/* ---------- date palm ---------- */
function makeBoot() {
  const B = new Builder();
  const col = WHITE, dark = [0.55, 0.45, 0.35], cut = [1.35, 1.1, 0.8];
  const v = [V3(-0.085, -0.02, 0), V3(0.085, -0.02, 0), V3(0, 0.085, 0), V3(0, -0.075, 0), V3(-0.035, 0.06, 0.09), V3(0.035, 0.06, 0.09), V3(0, 0.02, 0.085)];
  const uv = [[0, 0.5], [1, 0.5], [0.5, 1], [0.5, 0], [0.3, 0.8], [0.7, 0.8], [0.5, 0.6]];
  const c = [col, col, dark, dark, cut, cut, col];
  const face = (i, j, k) => { const a = B.vert(v[i], uv[i][0], uv[i][1], c[i]), b = B.vert(v[j], uv[j][0], uv[j][1], c[j]), d = B.vert(v[k], uv[k][0], uv[k][1], c[k]); B.tri(a, b, d); };
  face(3, 1, 6); face(3, 6, 0); face(0, 6, 4); face(1, 5, 6); face(6, 5, 4); face(4, 5, 2); face(0, 4, 2); face(1, 2, 5);
  B.normals(0);
  return B.build();
}

function growPalm(C) {
  const { plant, rng, season } = C;
  const Ht = 6.2 * C.size, R = 0.25 * Math.pow(C.size, 0.8), H = Ht + 3;
  const bark = woodMaterial('fiber', H, { normalScale: 1.5 });
  const W = plant.wood('bark', bark);
  const lean = rng.jit(0.55) * (0.4 + C.chaos * 0.6);
  const trunk = bezier3(V3(0, -0.15, 0), V3(lean * 1.2, Ht * 0.3, 0), V3(lean * 0.4, Ht * 0.7, lean * 0.2), V3(lean * 0.8, Ht, lean * 0.3), 30);
  tube(W, trunk, trunk.map((_, i) => R * (1 + Math.exp(-i / 2.5) * 0.5) * lerp(1, 0.9, i / 30)), 24, { uRep: 2, vScale: 0.9, birth: [0.01, 0.45], color: () => [0.55, 0.5, 0.45] });
  plant.pool('boot', [makeBoot()], woodMaterial('fiber', H, { side: THREE.DoubleSide, trans: 0 }));
  const nb = Math.round(Ht * (C.detail === 'baja' ? 16 : 46));
  const boot = C.detail === 'baja' ? 1.6 : 1;
  for (let i = 0; i < nb; i++) {
    const t = i / nb, a = i * GOLDEN;
    const s = alongPath(trunk, t);
    const top = smooth(0.86, 1.0, t);
    const rad = R * (1 + Math.exp(-t * 14) * 0.45) * lerp(1, 0.9, t) * (1 + top * 0.35) * 0.95;
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const p = V3().copy(s.p).addScaledVector(out, rad);
    const M = orient(p, V3().copy(UP).addScaledVector(out, 0.18 + top * 0.45), out, rng.jit(0.15), rng.range(0.85, 1.2) * (1 + top * 0.35) * boot * R / 0.25);
    const k = rng.range(0.75, 1.25);
    plant.add('boot', 0, M, lin(top > 0.5 ? '#f0cf98' : '#d8c6ac').multiplyScalar(k));
  }
  const crown = alongPath(trunk, 1).p.add(V3(0, 0.15, 0));
  const leafletGeo = (() => Array.from({ length: 3 }, () => {
    const B = new Builder();
    blade(B, new THREE.Matrix4(), { len: 0.62, wid: C.detail === 'baja' ? 0.09 : 0.042, seg: C.detail === 'baja' ? 3 : 6, prof: PROFILE.lance, fold: 0.9, curl: 0.5 + rng.jit(0.4) });
    const g = B.build(); g.userData.leaves = 1; return g;
  }))();
  plant.pool('leaf', leafletGeo, leafMaterial('parallel', H, { crown, canopy: 0.25, trans: 0.75, rough: 0.45, flutter: 0.07, env: 0.85 }));
  const rachis = plant.wood('rachis', makeMaterial({ rough: 0.5, treeH: H, side: THREE.FrontSide }));
  const nLive = Math.round(48 * clamp(C.density, 0.35, 1.4));
  const nDead = Math.round(season === 'primavera' ? 4 : 9);
  const fL = 3.3 * Math.pow(C.size, 0.6);
  let az = rng() * TAU;
  for (let i = 0; i < nLive + nDead; i++) {
    const dead = i >= nLive;
    const age = dead ? 1 : i / nLive;
    az += GOLDEN + rng.jit(0.2);
    const el = (dead ? rng.range(-62, -35) : lerp(82, -22, Math.pow(age, 0.85)) + rng.jit(8)) * DEG;
    const d = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const len = fL * (dead ? 0.8 : lerp(0.68, 1.05, smooth(0, 0.45, age))) * rng.range(0.9, 1.1);
    const n = 14, pts = [V3().copy(crown).add(V3(Math.cos(az) * R * 0.6, (1 - age) * 0.35 - 0.1, Math.sin(az) * R * 0.6))];
    for (let k = 1; k <= n; k++) {
      d.y -= (dead ? 0.1 : 0.045 + 0.085 * age + C.droop * 0.05) * (k / n) * 1.5;
      d.normalize();
      pts.push(V3().copy(pts[k - 1]).addScaledVector(d, len / n));
    }
    const rc = dead ? rgb('#8a6436') : rgb('#8d9438');
    tube(rachis, pts, pts.map((_, k) => lerp(0.05, 0.004, Math.pow(k / n, 0.7))), 5, { color: () => rc });
    const step = C.detail === 'baja' ? 0.2 : C.detail === 'media' ? 0.085 : 0.058;
    const col = dead ? ['#a67c40', '#8d6632', '#b8935a'] : age < 0.2 ? ['#86a43c', '#96b248'] : ['#4e7430', '#5a8036', '#47692e', '#68883c'];
    for (let x = len * 0.1; x < len * 0.995; x += step) {
      const u = x / len;
      const s = alongPath(pts, u);
      const side = V3().crossVectors(s.d, UP).normalize();
      const up = V3().crossVectors(side, s.d).normalize();
      if (up.y < 0) { up.negate(); side.negate(); }
      for (const k of [-1, 1]) {
        const vee = (rng() < 0.5 ? 0.62 : 0.2) + rng.jit(0.12);
        const dir = V3().copy(side).multiplyScalar(k * 0.75).addScaledVector(s.d, 0.45 + u * 0.55).addScaledVector(up, dead ? -0.45 : vee - age * 0.3);
        const sc = (0.45 + 0.72 * Math.sin(Math.PI * (u * 0.72 + 0.2))) * rng.range(0.85, 1.12) * Math.pow(C.size, 0.5);
        const face = V3().copy(up).addScaledVector(side, -k * 0.5);
        plant.add('leaf', rng.int(0, 2), orient(s.p, dir, face, rng.jit(0.25), sc), lin(rng.pick(col)).multiplyScalar(1.35 * (1 + rng.jit(0.1))));
      }
    }
  }
  if (season === 'primavera') {
    /* Spring flowering stage (Phoenix dactylifera): creamy-ivory panicles of palm blossoms emerging beneath the crown */
    const flB = new Builder();
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU;
      blade(flB, orient(V3(Math.cos(a) * 0.004, 0, Math.sin(a) * 0.004), V3(Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6), UP), { len: 0.014, wid: 0.009, seg: 2, prof: PROFILE.ovate, color: rgb('#f8f2d4') });
    }
    const flGeo = flB.build(); flGeo.userData.flowers = 3;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.62, treeH: H, trans: 0.45, side: THREE.DoubleSide }));
    for (let c = 0; c < 6; c++) {
      const a = c / 6 * TAU + rng.jit(0.4);
      const out = V3(Math.cos(a), 0, Math.sin(a));
      const from = V3().copy(crown).addScaledVector(out, R * 0.9).add(V3(0, -0.08, 0));
      const to = V3().copy(from).addScaledVector(out, rng.range(0.45, 0.78)).add(V3(0, rng.range(-0.18, 0.05), 0));
      const stalk = bezier3(from, V3().copy(from).addScaledVector(out, 0.35).add(V3(0, 0.28, 0)), V3().copy(to).add(V3(0, 0.22, 0)), to, 7);
      tube(rachis, stalk, stalk.map(() => 0.014), 5, { color: () => rgb('#c8cc78') });
      for (let j = 0; j < 12; j++) {
        const e = V3().copy(to).add(V3(rng.jit(0.22), -rng.range(0.14, 0.48), rng.jit(0.22)));
        const strand = bezier3(to, V3().copy(to).lerp(e, 0.25).add(V3(0, 0.04, 0)), V3().copy(e).add(V3(0, 0.16, 0)), e, 5);
        if (C.detail !== 'baja') tube(rachis, strand, strand.map(() => 0.0035), 3, { color: () => rgb('#e6dfa8') });
        const nf = C.detail === 'baja' ? 3 : 8;
        for (let q = 0; q < nf; q++) {
          const s = alongPath(strand, lerp(0.2, 1, q / nf));
          plant.add('flower', 0, orient(V3().copy(s.p).add(rng.unit().multiplyScalar(0.012)), V3(rng.jit(0.5), 1, rng.jit(0.5)), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25) * boot), new THREE.Color(1, 1, 1));
        }
      }
    }
  } else if (season !== 'invierno') {
    const dateGeo = makeFruit([[0.001, -0.052], [0.014, -0.045], [0.019, -0.028], [0.015, -0.01], [0.004, -0.001]], 7, WHITE);
    plant.pool('fruit', [dateGeo], solidMaterial(H, { rough: 0.4 }));
    const fruitCol = season === 'verano' ? ['#e8a314', '#f0b622', '#d98a10'] : ['#9c3f12', '#b8561a', '#6e2a10', '#d07a1c'];
    for (let c = 0; c < 7; c++) {
      const a = c / 7 * TAU + rng.jit(0.4);
      const out = V3(Math.cos(a), 0, Math.sin(a));
      const from = V3().copy(crown).addScaledVector(out, R * 0.9).add(V3(0, -0.12, 0));
      const to = V3().copy(from).addScaledVector(out, rng.range(0.55, 0.95)).add(V3(0, -rng.range(0.35, 0.8), 0));
      const stalk = bezier3(from, V3().copy(from).addScaledVector(out, 0.45).add(V3(0, 0.4, 0)), V3().copy(to).add(V3(0, 0.45, 0)), to, 8);
      tube(rachis, stalk, stalk.map(() => 0.016), 5, { color: () => rgb('#d8891a') });
      for (let j = 0; j < 14; j++) {
        const e = V3().copy(to).add(V3(rng.jit(0.2), -rng.range(0.12, 0.55), rng.jit(0.2)));
        const strand = bezier3(to, V3().copy(to).lerp(e, 0.2).add(V3(0, 0.05, 0)), V3().copy(e).add(V3(0, 0.22, 0)), e, 6);
        if (C.detail !== 'baja') tube(rachis, strand, strand.map(() => 0.004), 3, { color: () => rgb('#e0951c') });
        const nd = C.detail === 'baja' ? 2 : 7;
        for (let q = 0; q < nd; q++) {
          const s = alongPath(strand, rng.range(0.4, 1));
          plant.add('fruit', 0, orient(V3().copy(s.p).add(rng.unit().multiplyScalar(0.022)), V3(rng.jit(0.5), 1, rng.jit(0.5)), V3(1, 0, 0), 0, rng.range(0.8, 1.15) * boot), lin(rng.pick(fruitCol)));
        }
      }
    }
  }
}
