const faceMatrix = (pos, normal, roll = 0, scale = 1) => {
  /* +Z of the part looks along `normal` */
  const z = V3().copy(normal).normalize();
  const y = V3(0, 1, 0).addScaledVector(z, -z.y);
  if (y.lengthSq() < 1e-4) y.set(0, 0, -1).addScaledVector(z, z.z);
  return orient(pos, y.normalize(), z, roll, scale);
};
/* direction at angle a in the face plane, tipped towards the viewer by `lift` */
const radial = (a, lift) => V3(Math.sin(a) * Math.cos(lift), Math.cos(a) * Math.cos(lift), Math.sin(lift));

/* ---------- sunflower ---------- */
function makeSunHead(rng, detail, season) {
  const petals = new Builder(), disk = new Builder(), R = 0.095;
  const Z = V3(0, 0, 1);
  const zUp = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  /* receptacle and domed disc */
  lathe(disk, zUp, [[0.001, -0.05], [R * 0.55, -0.042], [R * 0.95, -0.016], [R, 0.0]], 28, rgb('#5c7426'), 1);
  lathe(disk, zUp, [[R, 0.0], [R * 0.82, 0.012], [R * 0.45, 0.021], [0.001, 0.024]], 28, rgb('#2a1608'), 1);
  const N = detail === 'baja' ? 90 : 620;
  for (let i = 0; i < N; i++) {
    const q = Math.sqrt((i + 0.5) / N), a = i * GOLDEN, r = q * R * 0.97;
    const z = 0.024 - 0.022 * q * q;
    const s = (detail === 'baja' ? 0.012 : 0.0048) * (0.55 + q * 0.55);
    const col = season === 'invierno' || season === 'otono' ? rgb(rng.pick(['#2b1c10', '#43301c', '#171008']))
      : q > 0.82 ? rgb(rng.pick(['#e8a316', '#c97c0c', '#f2bc24'])) : q > 0.62 ? rgb(rng.pick(['#7a4410', '#a86812'])) : rgb(rng.pick(['#2c1608', '#3e220a', '#53300c']));
    lathe(disk, faceMatrix(V3(Math.cos(a) * r, Math.sin(a) * r, z), V3(Math.cos(a) * q * 0.4, Math.sin(a) * q * 0.4, 1), a).multiply(zUp), [[s * 0.85, 0], [s * 0.6, s * 0.9], [0.0002, s * 1.7]], 5, col, 1);
  }
  const bracts = 32;
  for (let i = 0; i < bracts; i++) {
    const a = i / bracts * TAU + rng.jit(0.1);
    const c = 0.85 + rng.jit(0.2);
    blade(disk, orient(V3(Math.sin(a) * R * 0.75, Math.cos(a) * R * 0.75, -0.022 - (i % 2) * 0.008), radial(a, -0.15 - (i % 2) * 0.25), Z), { len: rng.range(0.05, 0.085), wid: 0.028, seg: 5, prof: PROFILE.lance, fold: 0.35, curl: rng.range(-0.8, 0.4), color: rgb(season === 'invierno' ? '#6e5224' : '#6a8a28').map((v) => v * c) });
  }
  const wilt = season === 'otono';
  if (season !== 'invierno') {
    for (let row = 0; row < 3; row++) {
      const n = [30, 26, 22][row];
      for (let i = 0; i < n; i++) {
        if (wilt && rng() < 0.45) continue;
        const a = (i + row * 0.37) / n * TAU + rng.jit(0.07);
        const c = 1 - row * 0.07 + rng.jit(0.08);
        blade(petals, orient(V3(Math.sin(a) * R * (0.97 - row * 0.03), Math.cos(a) * R * (0.97 - row * 0.03), -0.006 + row * 0.005), radial(a, 0.06 + row * 0.19 + rng.jit(0.14) - (wilt ? 0.8 : 0)), Z),
          { len: rng.range(0.11, 0.148) * (1 - row * 0.09), wid: rng.range(0.032, 0.042), seg: detail === 'baja' ? 3 : 8, cross: detail === 'baja' ? 1 : 2, prof: PROFILE.lance, cup: 0.55, curl: -0.35 + rng.jit(0.55) - (wilt ? 0.9 : 0), twist: rng.jit(0.25), color: [c, c * (wilt ? 0.72 : 1), c * (wilt ? 0.5 : 1)] });
      }
    }
  }
  const p = petals.count ? petals.build() : null;
  if (p) p.userData.flowers = 1;
  return { petals: p, disk: disk.build() };
}

function growSunflower(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 2.1 * S;
  const stem = plant.wood('stem', makeMaterial({ rough: 0.85, treeH: H * 1.5, side: THREE.FrontSide, map: barkTexture('cane').map }));
  const petalTex = petalTexture('girasol', [[0, '#d97e00'], [0.35, '#fbb400'], [0.8, '#ffd21a'], [1, '#ffe45a']], 'rgba(160,90,0,0.28)');
  const heads = [makeSunHead(rng, C.detail, season), makeSunHead(rng, C.detail, season)];
  const petalMat = makeMaterial({ map: petalTex.map, normal: petalTex.normal, roughMap: petalTex.rough, rough: 1.0, normalScale: 0.65, sheen: 0.45, sheenRough: 0.7, sheenColor: 0xffe488, treeH: H * 1.5, foliage: false, trans: 0.75, transTint: new THREE.Color(1.2, 0.95, 0.35) });
  if (heads[0].petals) plant.pool('petals', heads.map((h) => h.petals), petalMat);
  plant.pool('disk', heads.map((h) => h.disk), makeMaterial({ rough: 0.8, treeH: H * 1.5 }));
  const dry = season === 'invierno';
  const pal = { primavera: ['#6da62e', '#79b234'], verano: ['#4a8228', '#568e2e', '#417424'], otono: ['#9a8c28', '#7a7c24', '#a87a22'], invierno: ['#70501f', '#5a3f18'] }[season];
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.07, 0.012), V3(0, 0.13, 0.006)], [0.009, 0.006, 0.004], 5, { color: () => [0.75, 0.85, 0.4] });
    blade(B, orient(V3(0, 0.125, 0.006), V3(0, 1, -0.06), V3(0, 0, 1)), { len: 0.3, wid: 0.26, seg: C.detail === 'baja' ? 6 : 18, cross: C.detail === 'baja' ? 1 : 3, prof: PROFILE.heart, notch: 0.22, fold: 0.16, curl: (dry ? 2.2 : 0.75) + rng.jit(0.35), wave: dry ? 0.22 : 0.07, waveF: 3.2, phase: rng() * TAU });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H * 1.5, { rough: 0.7, trans: 0.85, flutter: 0.03, normalScale: 1.2 }));
  const n = Math.round(6 * clamp(C.density, 0.3, 1.8));
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + 1.3, r = i === 0 ? 0 : (0.35 + Math.sqrt(i / n) * 0.55) * S;
    const base = V3(Math.cos(a) * r, -0.02, Math.sin(a) * r * 0.7 - (i ? 0.2 : 0));
    const h = (i === 0 ? 1.85 : rng.range(1.0, 1.65)) * S * (season === 'primavera' ? 0.72 : 1);
    const face = V3(rng.jit(0.35) + base.x * 0.15, dry ? -0.85 : rng.range(0.05, 0.45), dry ? 0.45 : 1).normalize();
    const top = V3().copy(base).add(V3(rng.jit(0.16) * C.chaos, h, rng.jit(0.1) * C.chaos));
    const headPos = V3().copy(top).addScaledVector(face, 0.09);
    headPos.y -= dry ? 0.14 : 0.01;
    const pts = bezier3(base, V3().copy(base).add(V3(rng.jit(0.12), h * 0.45, rng.jit(0.12))), V3().copy(top).add(V3(0, dry ? 0.1 : -h * 0.08, -0.07)), V3().copy(headPos).addScaledVector(face, -0.045), 24);
    const sc = rgb(dry ? '#8a6a34' : season === 'otono' ? '#8a8a30' : '#6c9030');
    tube(stem, pts, pts.map((_, k) => lerp(0.027, 0.015, k / 24) * S), 10, { uRep: 1, vScale: 0.4, color: () => sc });
    const nl = Math.round((C.detail === 'baja' ? 8 : 13) * clamp(C.density, 0.6, 1.3));
    let az = rng() * TAU;
    for (let k = 0; k < nl; k++) {
      const u = lerp(0.12, 0.86, k / nl);
      const s = alongPath(pts, u);
      az += GOLDEN;
      const d = V3(Math.cos(az), rng.range(0.2, 0.65) - (dry ? 1.1 : 0) - C.droop * 0.4, Math.sin(az));
      plant.add('leaf', rng.int(0, 3), orient(s.p, d, UP, rng.jit(0.3), lerp(1.12, 0.55, u) * rng.range(0.85, 1.15) * S), lin(rng.pick(pal)).multiplyScalar(1.4 * lerp(0.82, 1.08, u)));
    }
    const bud = season === 'primavera' && i % 2 === 1;
    const scale = (i === 0 ? 1.25 : rng.range(0.82, 1.08)) * S * (bud ? 0.55 : 1);
    const M = faceMatrix(headPos, face, rng.jit(0.6), scale);
    const v = i % 2;
    if (heads[0].petals) plant.add('petals', v, M, new THREE.Color(1, 1, 1));
    plant.add('disk', v, M, new THREE.Color(1, 1, 1));
  }
}

/* ---------- lavender ---------- */
function makeSpike(rng, detail) {
  const B = new Builder();
  const whorls = 8, per = detail === 'baja' ? 4 : 7;
  tube(B, [V3(), V3(0, 0.1, 0)], [0.0022, 0.0014], 3, { color: () => rgb('#7c8a5c') });
  for (let w = 0; w < whorls; w++) {
    const y = 0.008 + Math.pow(w / whorls, 0.85) * 0.095 - (w === 0 ? 0.02 : 0);
    for (let k = 0; k < per; k++) {
      const a = k / per * TAU + w * 0.5 + rng.jit(0.2);
      const out = V3(Math.cos(a), rng.range(0.5, 1.3), Math.sin(a)).normalize();
      const s = (detail === 'baja' ? 1.7 : 1) * lerp(1, 0.6, w / whorls) * rng.range(0.8, 1.2);
      const c = 0.8 + rng.jit(0.3);
      lathe(B, orient(V3(0, y, 0), out, UP), [[0.0008, 0], [0.0028 * s, 0.006 * s], [0.0038 * s, 0.0115 * s], [0.0004, 0.016 * s]], 5, [c, c, c], 1);
    }
  }
  const g = B.build();
  g.userData.flowers = 1;
  return g;
}

function growLavender(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.8 * S;
  const stem = plant.wood('stem', makeMaterial({ rough: 0.9, treeH: H, side: THREE.FrontSide }));
  const flowerPal = { primavera: ['#8c84b0', '#7a9068', '#9a86c4'], verano: ['#7648c0', '#8a5cd0', '#6a3cae', '#9a70d8'], otono: ['#8a7698', '#9c8890', '#776080'], invierno: ['#8d7a62', '#77644c'] }[season];
  const stemCol = rgb(season === 'invierno' ? '#8a8464' : '#788a54');
  plant.pool('flower', Array.from({ length: 4 }, () => makeSpike(rng, C.detail)), makeMaterial({ rough: 0.7, treeH: H, trans: 0.5, transTint: new THREE.Color(1, 0.8, 1.2), foliage: false, side: THREE.DoubleSide }));
  const L = { leaves: C.detail === 'baja' ? 5 : 11, len: 0.085, leafLen: 0.052, leafWid: 0.0065, prof: PROFILE.lance, seg: 3, fold: 0.5, curl: 0.3, petiole: 0.003, spread: 0.6, zJit: 1.0, twigR: 0.0022, twigColor: [0.22, 0.25, 0.14] };
  plant.pool('leaf', sprigSet(rng, L, 4), leafMaterial('parallel', H, { crown: V3(0, 0.05, 0), canopy: 0.6, trans: 0.4, rough: 0.8 }));
  const clumps = [[V3(), 1], [V3(0.95 * S, 0, -0.45 * S), 0.72], [V3(-0.9 * S, 0, -0.25 * S), 0.62]];
  const leafPal = season === 'invierno' ? ['#8a9480', '#7c8670'] : ['#8aa078', '#99ae86', '#76906a'];
  for (const [center, q] of clumps) {
    const ns = Math.round(330 * q * clamp(C.density, 0.25, 1.6) * (C.detail === 'baja' ? 0.35 : 1));
    for (let i = 0; i < ns; i++) {
      const a = rng() * TAU, tilt = Math.pow(rng(), 0.65) * (1.05 + C.droop * 0.3);
      const base = V3().copy(center).add(V3(Math.cos(a) * rng() * 0.12 * q * S, 0, Math.sin(a) * rng() * 0.12 * q * S));
      const d = V3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
      const len = rng.range(0.48, 0.74) * S * q * (season === 'primavera' ? 0.85 : 1);
      const mid = V3().copy(base).addScaledVector(d, len * 0.55);
      const end = V3().copy(mid).addScaledVector(V3().copy(d).add(V3(rng.jit(0.25 * C.chaos), 0.75, rng.jit(0.25 * C.chaos))).normalize(), len * 0.45);
      tube(stem, [base, V3().copy(base).lerp(mid, 0.5), mid, end], [0.004, 0.0032, 0.0027, 0.002].map((v) => v * (C.detail === 'baja' ? 1.8 : 1)), 3, { color: () => stemCol });
      const dir = V3().subVectors(end, mid).normalize();
      if (season !== 'invierno' || rng() < 0.6) plant.add('flower', rng.int(0, 3), orient(V3().copy(end).addScaledVector(dir, -0.012), dir, UP, rng() * TAU, rng.range(0.85, 1.2) * S * (C.detail === 'baja' ? 1.2 : 1)), lin(rng.pick(flowerPal)).multiplyScalar(1.15));
    }
    const nl = Math.round(620 * q * clamp(C.density, 0.3, 1.4) * (C.detail === 'baja' ? 0.25 : 1));
    for (let i = 0; i < nl; i++) {
      const a = rng() * TAU, tilt = Math.acos(rng.range(0.05, 1));
      const d = V3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
      const rr = rng.range(0.04, 0.27) * S * q;
      const p = V3().copy(center).addScaledVector(d, rr);
      p.y *= 0.9;
      plant.add('leaf', rng.int(0, 3), orient(p, V3().copy(d).add(V3(0, 0.7, 0)), rng.unit(), rng() * TAU, rng.range(0.9, 1.5) * S * (C.detail === 'baja' ? 1.7 : 1)), lin(rng.pick(leafPal)).multiplyScalar(1.25 * lerp(0.6, 1.1, rr / (0.27 * S * q))));
    }
  }
}

/* ---------- poppies ---------- */
function makePoppy(rng, detail) {
  const petals = new Builder(), core = new Builder();
  const open = rng.range(0.22, 0.85);
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + rng.jit(0.2), inner = k % 2;
    const dir = radial(a, open + inner * 0.22 + rng.jit(0.12));
    const c = 1 + rng.jit(0.08);
    blade(petals, orient(V3(0, 0, inner * 0.002), dir, V3(0, 0, 1)), { len: rng.range(0.05, 0.062), wid: rng.range(0.082, 0.1), seg: detail === 'baja' ? 4 : 11, cross: detail === 'baja' ? 2 : 5, prof: PROFILE.obovate, cup: 0.42, curl: rng.range(0.1, 0.9), wave: 0.075, waveF: 3.5, phase: rng() * TAU, color: [c, c, c] });
  }
  const zUp = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  lathe(core, zUp, [[0.004, 0], [0.008, 0.006], [0.0085, 0.013], [0.01, 0.016], [0.002, 0.019]], 10, rgb('#8c9c4a'), 1);
  const n = detail === 'baja' ? 12 : 60;
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = rng.range(0.009, 0.02);
    const tip = V3(Math.cos(a) * r, Math.sin(a) * r, rng.range(0.008, 0.02));
    tube(core, [V3(Math.cos(a) * 0.004, Math.sin(a) * 0.004, 0), tip], [0.0005, 0.0004], 3, { color: () => rgb('#1c0c18') });
    lathe(core, faceMatrix(tip, V3(tip.x, tip.y, 0.02)).multiply(zUp), [[0.0003, -0.0018], [0.0017, 0], [0.0003, 0.0018]], 4, rgb('#241028'), 1);
  }
  const p = petals.build();
  p.userData.flowers = 1;
  return { petals: p, core: core.build() };
}

function growPoppy(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.75 * S;
  const stem = plant.wood('stem', makeMaterial({ rough: 0.95, treeH: H, side: THREE.FrontSide }));
  const petalTex = petalTexture('amapola', [[0, '#1a0206'], [0.2, '#3a0408'], [0.34, '#c91008'], [0.75, '#ec2410'], [1, '#f64a1c']], 'rgba(90,0,0,0.22)');
  const flowers = [0, 1, 2, 3].map(() => makePoppy(rng, C.detail));
  plant.pool('petals', flowers.map((f) => f.petals), makeMaterial({ map: petalTex.map, normal: petalTex.normal, roughMap: petalTex.rough, rough: 1.0, normalScale: 0.85, sheen: 0.55, sheenRough: 0.65, sheenColor: 0xff8a7a, treeH: H, foliage: false, trans: 0.95, transTint: new THREE.Color(1.4, 0.55, 0.3), flutter: 0.1, env: 0.7 }));
  plant.pool('core', flowers.map((f) => f.core), makeMaterial({ rough: 0.6, treeH: H, flutter: 0 }));
  const podG = makeFruit([[0.001, -0.03], [0.006, -0.026], [0.0095, -0.016], [0.0115, -0.006], [0.013, -0.003], [0.002, 0]], 9, WHITE);
  plant.pool('pod', [podG], solidMaterial(H, { rough: 0.7 }));
  const L = { leaves: C.detail === 'baja' ? 5 : 9, len: 0.17, leafLen: 0.075, leafWid: 0.02, prof: PROFILE.pinna, seg: 8, fold: 0.35, curl: 0.5, petiole: 0.002, spread: 0.85, zJit: 0.5, twigR: 0.003, twigColor: [0.25, 0.32, 0.12] };
  plant.pool('leaf', sprigSet(rng, L, 4), leafMaterial('pinnate', H, { trans: 0.8, rough: 0.8 }));
  const bloom = { primavera: 0.78, verano: 0.55, otono: 0.12, invierno: 0 }[season];
  const stemCol = rgb(season === 'invierno' ? '#94804e' : season === 'otono' ? '#8a8a40' : '#6e8a3a');
  const n = Math.round(62 * clamp(C.density, 0.2, 1.8) * (C.detail === 'baja' ? 0.6 : 1));
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.6) * 0.85 * S;
    const base = V3(Math.cos(a) * r, -0.01, Math.sin(a) * r);
    const h = rng.range(0.27, 0.76) * S * (1 - r * 0.2);
    const roll = rng();
    const type = roll < bloom ? 'flower' : roll < bloom + 0.12 && (season === 'primavera' || season === 'verano') ? 'bud' : 'pod';
    const top = V3().copy(base).add(V3(rng.jit(0.16) + base.x * 0.18, h, rng.jit(0.16) + base.z * 0.18));
    const pts = bezier3(base, V3().copy(base).add(V3(rng.jit(0.1 * C.chaos), h * 0.4, rng.jit(0.1 * C.chaos))), V3().copy(top).add(V3(rng.jit(0.09), -h * 0.3, rng.jit(0.09))), top, 12);
    if (type === 'bud') {
      const o = V3(rng.jit(1), 0, rng.jit(1)).normalize().multiplyScalar(0.022);
      pts.push(V3().copy(top).add(o).add(V3(0, 0.018, 0)), V3().copy(top).addScaledVector(o, 2).add(V3(0, -0.012, 0)));
    }
    tube(stem, pts, pts.map((_, k) => lerp(0.0042, 0.0022, k / pts.length) * S), 5, { color: () => stemCol });
    const end = pts[pts.length - 1];
    if (type === 'flower') {
      const face = V3(base.x * 0.55 + rng.jit(0.45), 1, base.z * 0.55 + 0.45 + rng.jit(0.45)).normalize();
      const M = faceMatrix(end, face, rng() * TAU, rng.range(0.85, 1.2) * S * (C.detail === 'baja' ? 1.25 : 1));
      const v = rng.int(0, 3);
      plant.add('petals', v, M, new THREE.Color(1, 1, 1));
      plant.add('core', v, M, new THREE.Color(1, 1, 1));
    } else if (type === 'bud') {
      plant.add('pod', 0, orient(V3().copy(end).add(V3(0, 0.002, 0)), V3(rng.jit(0.3), 1, rng.jit(0.3)), V3(1, 0, 0), 0, 1.15 * S), lin('#7d9444'));
    } else {
      plant.add('pod', 0, orient(end, V3(rng.jit(0.2), -1, rng.jit(0.2)), V3(1, 0, 0), 0, S), lin(season === 'invierno' || season === 'otono' ? '#b39a66' : '#97a864'));
    }
  }
  const nl = Math.round(130 * clamp(C.density, 0.3, 1.5) * (C.detail === 'baja' ? 0.4 : 1));
  const lp = season === 'invierno' ? ['#8a7c48', '#6e6a34'] : season === 'otono' ? ['#8a9038', '#a08c3a'] : ['#5f8c3a', '#6e9a42', '#547e34'];
  for (let i = 0; i < nl; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.6) * 0.85 * S;
    const p = V3(Math.cos(a) * r, rng() * 0.08, Math.sin(a) * r);
    const d = V3(rng.jit(1), rng.range(0.3, 1.4), rng.jit(1));
    plant.add('leaf', rng.int(0, 3), orient(p, d, UP, rng.jit(1), rng.range(0.8, 1.45) * S), lin(rng.pick(lp)).multiplyScalar(1.3 * (1 + rng.jit(0.12))));
  }
}

/* ---------- catalogue ---------- */
const SPECIES = {
  roble: { group: 'Árboles', name: 'Roble', latin: 'Quercus robur', family: 'Fagaceae', grow: (C) => growDeciduous(C, 'roble') },
  olivo: { group: 'Árboles', name: 'Olivo', latin: 'Olea europaea', family: 'Oleaceae', grow: (C) => growDeciduous(C, 'olivo') },
  cerezo: { group: 'Árboles', name: 'Cerezo', latin: 'Prunus serrulata', family: 'Rosaceae', grow: (C) => growDeciduous(C, 'cerezo') },
  arce: { group: 'Árboles', name: 'Arce', latin: 'Acer platanoides', family: 'Sapindaceae', grow: (C) => growDeciduous(C, 'arce') },
  abedul: { group: 'Árboles', name: 'Abedul', latin: 'Betula pendula', family: 'Betulaceae', grow: (C) => growDeciduous(C, 'abedul') },
  sauce: { group: 'Árboles', name: 'Sauce llorón', latin: 'Salix babylonica', family: 'Salicaceae', grow: growWillow },
  limonero: { group: 'Árboles', name: 'Limonero', latin: 'Citrus × limon', family: 'Rutaceae', grow: (C) => growDeciduous(C, 'limonero') },
  pino: { group: 'Árboles', name: 'Pino piñonero', latin: 'Pinus pinea', family: 'Pinaceae', grow: growPine },
  cipres: { group: 'Árboles', name: 'Ciprés', latin: 'Cupressus sempervirens', family: 'Cupressaceae', grow: growCypress },
  palmera: { group: 'Árboles', name: 'Palmera datilera', latin: 'Phoenix dactylifera', family: 'Arecaceae', grow: growPalm },
  bambu: { group: 'Plantas', name: 'Bambú', latin: 'Phyllostachys aurea', family: 'Poaceae', grow: growBamboo },
  helecho: { group: 'Plantas', name: 'Helecho', latin: 'Dryopteris filix-mas', family: 'Dryopteridaceae', grow: growFern },
  monstera: { group: 'Plantas', name: 'Monstera', latin: 'Monstera deliciosa', family: 'Araceae', grow: growMonstera },
  agave: { group: 'Plantas', name: 'Agave', latin: 'Agave americana', family: 'Asparagaceae', grow: growAgave },
  lavanda: { group: 'Flores', name: 'Lavanda', latin: 'Lavandula angustifolia', family: 'Lamiaceae', grow: growLavender },
  girasol: { group: 'Flores', name: 'Girasol', latin: 'Helianthus annuus', family: 'Asteraceae', grow: growSunflower },
  amapola: { group: 'Flores', name: 'Amapola', latin: 'Papaver rhoeas', family: 'Papaveraceae', grow: growPoppy },
};

function growPlant(key, o) {
  const plant = new Plant();
  const C = { plant, rng: makeRng(o.seed), season: o.season, size: o.size, density: o.density, chaos: o.chaos, droop: o.droop, detail: o.detail };
  Object.assign(C, { support: o.support || 'muro', seeds: o.seeds, onlyManual: o.onlyManual });
  SPECIES[key].grow(C);
  if (!SPECIES[key].vine) plant.finish();
  plant.species = key;
  return plant;
}
