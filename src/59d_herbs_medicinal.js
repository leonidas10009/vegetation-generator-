'use strict';
/* Photorealistic medicinal & aromatic herbs (Hierbas y medicinales) with explicit hierarchical
   growth phases (stems -> foliage -> floral stalks/buds -> blossoms) and accurate seasonal flowering:
   Romero, Menta piperita, Albahaca, Manzanilla, Tomillo, Salvia oficial, Caléndula, Equinácea púrpura. */

/* Shared helper: terracotta or garden soil base for herbs */
function herbBase(C, rx, rz, h) {
  addSoilMound(C, rx, rz, h);
}

/* ---------- 1. Romero (Salvia rosmarinus — Woody Mediterranean Evergreen Subshrub) ---------- */
function growRosemary(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.95 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.36 * S, 0.34 * S, 0.048 * S);

  const barkB = plant.wood('bark', woodMaterial('olive', H, { barkMoss: 0.08, groundAO: 0.48, groundAOH: 0.14 }));
  const stemB = plant.wood('stem', makeMaterial({ rough: 0.78, treeH: H, side: THREE.FrontSide }));
  const woodyCol = rgb('#746450'), youngCol = rgb('#5d7042');

  /* Needle-like aromatic rosemary leaves: glossy deep green above, silvery-white underside */
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + rng.jit(0.2);
      const y = (k % 2) * 0.008 * S;
      const dir = V3(Math.cos(a) * 0.78, 0.62 + rng.jit(0.18), Math.sin(a) * 0.78).normalize();
      blade(B, orient(V3(0, y, 0), dir, UP, rng.jit(0.18)), {
        len: 0.032 * S * rng.range(0.85, 1.15), wid: 0.0046 * S, seg: 3,
        prof: PROFILE.strap, fold: 0.45, curl: 0.28 + rng.jit(0.18),
      });
    }
    const g = B.build(); g.userData.leaves = 6; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('parallel', H, {
    rough: 0.56, clearcoat: 0.18, clearcoatRough: 0.36, trans: 0.32, flutter: 0.03,
    back: [1.55, 1.62, 1.68],
  }));

  /* Pale sky-blue / violet-lilac bilabiate rosemary flowers */
  const hasBloom = season === 'primavera' || season === 'invierno';
  if (hasBloom) {
    const flB = new Builder();
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI;
      blade(flB, orient(V3(), V3(Math.cos(a) * 0.35, 0.55, Math.sin(a) * 0.35 + 0.65).normalize(), UP), {
        len: 0.015 * S, wid: 0.0085 * S, seg: 3, prof: PROFILE.obovate, cup: 0.28, color: rgb('#b6c8f8'),
      });
    }
    blade(flB, orient(V3(0, -0.002 * S, 0), V3(0, -0.25, 1).normalize(), UP), {
      len: 0.017 * S, wid: 0.011 * S, seg: 3, prof: PROFILE.obovate, curl: -0.4, color: rgb('#92a8ec'),
    });
    const flGeo = flB.build(); flGeo.userData.flowers = 1;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.52, treeH: H, trans: 0.55, flutter: 0.04, side: THREE.DoubleSide }));
  }

  const leafPal = season === 'invierno' ? ['#2e5226', '#3a5e30', '#486a3c'] : ['#2d5a24', '#38682c', '#254c1e', '#447236'];
  const nMain = Math.round(lerp(7, 13, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nMain; i++) {
    const a = i * GOLDEN + rng.jit(0.32);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const h = H * rng.range(0.62, 1.02);
    const spread = rng.range(0.18, 0.44) * S;
    const p0 = V3(out.x * 0.03 * S, 0.02 * S, out.z * 0.03 * S);
    const pMid = V3(out.x * spread * 0.55, h * 0.44, out.z * spread * 0.55);
    const pEnd = V3(out.x * spread, h, out.z * spread);
    const pts = bezier3(p0, V3().copy(p0).lerp(pMid, 0.6).add(V3(rng.jit(0.03) * S, 0.04 * S, rng.jit(0.03) * S)), pMid, pEnd, 10);
    /* Phase 1: woody base -> green upper shoot */
    tube(barkB, pts.slice(0, 6), pts.slice(0, 6).map((_, k) => lerp(0.012, 0.006, k / 5) * S), 6, { birth: [0.02, 0.28], color: () => woodyCol });
    tube(stemB, pts.slice(5), pts.slice(5).map((_, k) => lerp(0.006, 0.0024, k / 5) * S), 5, { cap: true, birth: [0.24, 0.46], color: () => youngCol });

    const nSub = low ? 2 : 3;
    for (let sb = 0; sb < nSub; sb++) {
      const u0 = lerp(0.34, 0.72, sb / Math.max(1, nSub - 1));
      const baseS = alongPath(pts, u0).p;
      const sa = a + (sb % 2 ? 1 : -1) * rng.range(0.45, 0.95);
      const sLen = rng.range(0.2, 0.36) * S;
      const sEnd = V3(baseS.x + Math.cos(sa) * sLen * 0.55, baseS.y + sLen * 0.88, baseS.z + Math.sin(sa) * sLen * 0.55);
      const sPts = bezier3(baseS, V3().copy(baseS).lerp(sEnd, 0.45).add(V3(0, 0.03 * S, 0)), V3().copy(sEnd).add(V3(0, -0.04 * S, 0)), sEnd, 7);
      const bS0 = lerp(0.18, 0.36, u0), bS1 = bS0 + 0.22;
      tube(stemB, sPts, sPts.map((_, q) => lerp(0.0045, 0.0018, q / 7) * S), 4, { cap: true, birth: [bS0, bS1], color: () => youngCol });

      const nWhorls = low ? 6 : 12;
      for (let w = 1; w <= nWhorls; w++) {
        const uw = w / nWhorls;
        const wp = alongPath(sPts, uw);
        /* Phase 2: dense whorls of aromatic needles */
        plant.add('leaf', rng.int(0, 2), orient(wp.p, wp.d, UP, rng() * TAU, rng.range(0.82, 1.18)), lin(rng.pick(leafPal)).multiplyScalar(1.25), clamp(lerp(bS0, bS1, uw) + 0.06, 0.28, 0.68));
        /* Phase 3: axillary blue flowers along upper shoot */
        if (hasBloom && uw > 0.35 && rng() < (season === 'primavera' ? 0.58 : 0.22)) {
          const fa = rng() * TAU;
          const fd = V3(Math.cos(fa), 0.35, Math.sin(fa)).normalize();
          plant.add('flower', 0, orient(wp.p, fd, UP, rng.jit(0.4), rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.62 + uw * 0.22, 0.6, 0.88));
        }
      }
    }
    const nMainW = low ? 7 : 14;
    for (let w = 2; w <= nMainW; w++) {
      const uw = lerp(0.32, 0.98, w / nMainW);
      const wp = alongPath(pts, uw);
      plant.add('leaf', rng.int(0, 2), orient(wp.p, wp.d, UP, rng() * TAU, rng.range(0.9, 1.22)), lin(rng.pick(leafPal)).multiplyScalar(1.25), clamp(0.24 + uw * 0.38, 0.26, 0.66));
      if (hasBloom && uw > 0.52 && rng() < (season === 'primavera' ? 0.62 : 0.24)) {
        const fa = rng() * TAU;
        plant.add('flower', 0, orient(wp.p, V3(Math.cos(fa), 0.35, Math.sin(fa)).normalize(), UP, rng.jit(0.4), rng.range(0.9, 1.25)), new THREE.Color(1, 1, 1), clamp(0.64 + uw * 0.22, 0.62, 0.88));
      }
    }
  }
}

/* ---------- 2. Menta piperita (Mentha × piperita — Aromatic Perennial with Lilac Spikes) ---------- */
function growMint(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.62 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.38 * S, 0.36 * S, 0.044 * S);

  /* Characteristic purplish-green square peppermint stems */
  const stemB = plant.wood('stem', makeMaterial({ rough: 0.72, treeH: H, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.1 }));
  const stemCol = rgb(season === 'invierno' ? '#5e4c46' : '#4a364c');

  const leafPal = { primavera: ['#38862c', '#469636', '#2e7424'], verano: ['#246c22', '#2f7c2a', '#1d5c1c'], otono: ['#4a6e26', '#66742a', '#3a5c20'], invierno: ['#544e30'] }[season];
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.014 * S, 0.002)], [0.0018 * S, 0.0012 * S], 3, { color: () => rgb('#463844') });
    blade(B, orient(V3(0, 0.013 * S, 0.002), V3(0, 1, -0.06), V3(0, 0, 1)), {
      len: 0.072 * S, wid: 0.044 * S, seg: 6, cross: 2, prof: PROFILE.serrate, fold: 0.24, curl: 0.38 + rng.jit(0.22), wave: 0.08, phase: rng() * TAU,
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.74, trans: 0.74, flutter: 0.055, normalScale: 1.2 }));

  /* Terminal conical lilac-violet peppermint flower spikes (verticillasters) */
  const hasBloom = season === 'primavera' || season === 'verano';
  if (hasBloom) {
    const spB = new Builder();
    const tiers = low ? 5 : 9;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const y = f * 0.068 * S, r = lerp(0.011, 0.003, f) * S;
      const nFl = low ? 5 : 7;
      for (let k = 0; k < nFl; k++) {
        const a = k / nFl * TAU + t * 0.6;
        const fd = V3(Math.cos(a) * 0.85, 0.45, Math.sin(a) * 0.85).normalize();
        blade(spB, orient(V3(Math.cos(a) * r * 0.4, y, Math.sin(a) * r * 0.4), fd, UP), {
          len: lerp(0.013, 0.007, f) * S, wid: 0.006 * S, seg: 2, prof: PROFILE.obovate, cup: 0.25, color: rgb(t % 2 ? '#c49cf0' : '#a878e2'),
        });
      }
    }
    const spGeo = spB.build(); spGeo.userData.flowers = tiers * (low ? 5 : 7);
    plant.pool('flower', [spGeo], makeMaterial({ rough: 0.58, treeH: H, trans: 0.58, flutter: 0.05, side: THREE.DoubleSide }));
  }

  const nStems = Math.round(lerp(12, 22, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const r0 = Math.sqrt((i + 0.4) / nStems) * 0.24 * S;
    const base = V3(Math.cos(a) * r0, 0.02 * S, Math.sin(a) * r0);
    const h = H * rng.range(0.55, 1.02) * (season === 'invierno' ? 0.45 : 1);
    const lean = rng.range(0.05, 0.16) * S;
    const top = V3(base.x + Math.cos(a) * lean, base.y + h, base.z + Math.sin(a) * lean);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.35).add(V3(rng.jit(0.02) * S, 0, rng.jit(0.02) * S)), V3().copy(base).lerp(top, 0.72), top, 8);
    /* Phase 1: square stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0052, 0.0022, k / 8) * S), 4, { cap: true, birth: [0.02, 0.42], color: () => stemCol });

    /* Phase 2: opposite decussate leaf pairs (rotated 90 deg at each node) */
    const nodes = low ? 5 : 8;
    for (let k = 1; k <= nodes; k++) {
      const u = lerp(0.16, 0.92, k / nodes);
      const sp = alongPath(pts, u);
      const pairA = a + k * Math.PI * 0.5;
      const sc = lerp(1.18, 0.58, u) * rng.range(0.88, 1.14);
      if (season !== 'invierno' || rng() < 0.35) {
        for (const side of [-1, 1]) {
          const ld = V3(Math.cos(pairA) * side, rng.range(0.1, 0.45) - C.droop * 0.3, Math.sin(pairA) * side).normalize();
          plant.add('leaf', rng.int(0, 2), orient(sp.p, ld, UP, rng.jit(0.22), sc), lin(rng.pick(leafPal)).multiplyScalar(1.28), clamp(0.18 + u * 0.46, 0.18, 0.68));
        }
      }
    }
    /* Phase 3: terminal floral spikes */
    if (hasBloom && (season === 'verano' || rng() < 0.72)) {
      plant.add('flower', 0, orient(top, V3(rng.jit(0.16), 1, rng.jit(0.16)).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.66 + rng() * 0.18, 0.64, 0.88));
    }
  }
}

/* ---------- 3. Albahaca (Ocimum basilicum — Glossy Cupped Sweet Basil) ---------- */
function growBasil(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.56 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.32 * S, 0.3 * S, 0.044 * S);

  const stemB = plant.wood('stem', makeMaterial({ rough: 0.62, treeH: H, side: THREE.FrontSide, groundAO: 0.45, groundAOH: 0.1 }));
  const stemCol = rgb(season === 'invierno' ? '#6c6838' : '#4a8822');

  /* Deeply cupped, glossy, dome-blistered sweet basil leaves */
  const leafPal = { primavera: ['#3c921c', '#4ca224', '#328218'], verano: ['#2d7c16', '#3a8c1e', '#246c12'], otono: ['#5a8220', '#768624', '#3e721a'], invierno: ['#6a6830'] }[season];
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.018 * S, 0.002)], [0.0022 * S, 0.0014 * S], 4, { color: () => rgb('#4a8620') });
    blade(B, orient(V3(0, 0.017 * S, 0.002), V3(0, 1, -0.04), V3(0, 0, 1)), {
      len: 0.088 * S, wid: 0.062 * S, seg: 7, cross: 2, prof: PROFILE.ovate, fold: -0.18, cup: -0.48, curl: 0.48 + rng.jit(0.24),
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, {
    rough: 0.48, clearcoat: 0.34, clearcoatRough: 0.22, trans: 0.72, flutter: 0.04, normalScale: 0.85,
  }));

  /* Tall terminal tiered white basil flower spikes */
  const hasBloom = season === 'primavera' || season === 'verano';
  if (hasBloom) {
    const flB = new Builder();
    const whorls = low ? 4 : 7;
    tube(flB, [V3(), V3(0, 0.11 * S, 0)], [0.0022 * S, 0.001 * S], 4, { color: () => rgb('#4d8a22') });
    for (let w = 0; w < whorls; w++) {
      const f = w / Math.max(1, whorls - 1);
      const y = lerp(0.014, 0.105, f) * S;
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU + w * 0.5;
        const fd = V3(Math.cos(a) * 0.85, 0.3, Math.sin(a) * 0.85).normalize();
        blade(flB, orient(V3(0, y, 0), fd, UP), {
          len: lerp(0.014, 0.008, f) * S, wid: 0.0075 * S, seg: 2, prof: PROFILE.obovate, cup: 0.3, color: rgb('#faf8ef'),
        });
      }
    }
    const flGeo = flB.build(); flGeo.userData.flowers = whorls * 6;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.55, treeH: H, trans: 0.6, flutter: 0.04, side: THREE.DoubleSide }));
  }

  const nBranches = Math.round(lerp(7, 13, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nBranches; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const r0 = i === 0 ? 0.01 * S : Math.sqrt(i / nBranches) * 0.14 * S;
    const base = V3(Math.cos(a) * r0, 0.02 * S, Math.sin(a) * r0);
    const h = H * (i === 0 ? 1.0 : rng.range(0.62, 0.96)) * (season === 'invierno' ? 0.5 : 1);
    const spread = rng.range(0.06, 0.16) * S;
    const top = V3(base.x + Math.cos(a) * spread, base.y + h, base.z + Math.sin(a) * spread);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.4).add(V3(0, 0.02 * S, 0)), V3().copy(base).lerp(top, 0.75), top, 8);
    /* Phase 1: branching green stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0072, 0.0028, k / 8) * S), 6, { cap: true, birth: [0.02, 0.40], color: () => stemCol });

    /* Phase 2: opposite pairs of large glossy leaves */
    const nodes = low ? 4 : 7;
    for (let k = 1; k <= nodes; k++) {
      const u = lerp(0.18, 0.95, k / nodes);
      const sp = alongPath(pts, u);
      const pa = a + k * Math.PI * 0.5;
      const sc = lerp(1.22, 0.62, u) * rng.range(0.88, 1.15);
      if (season !== 'invierno' || rng() < 0.3) {
        for (const side of [-1, 1]) {
          const ld = V3(Math.cos(pa) * side, rng.range(0.12, 0.48) - C.droop * 0.25, Math.sin(pa) * side).normalize();
          plant.add('leaf', rng.int(0, 3), orient(sp.p, ld, UP, rng.jit(0.25), sc), lin(rng.pick(leafPal)).multiplyScalar(1.28), clamp(0.16 + u * 0.48, 0.16, 0.68));
        }
      }
    }
    /* Phase 3: white terminal flowering racemes */
    if (hasBloom && (season === 'verano' ? rng() < 0.8 : rng() < 0.65)) {
      plant.add('flower', 0, orient(top, V3(rng.jit(0.15), 1, rng.jit(0.15)).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.82, 1.2)), new THREE.Color(1, 1, 1), clamp(0.68 + rng() * 0.18, 0.66, 0.90));
    }
  }
}

/* ---------- 4. Manzanilla (Matricaria chamomilla — Feathery Chamomile with Conical Gold Disks) ---------- */
function growChamomile(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.58 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.38 * S, 0.36 * S, 0.042 * S);

  const stemB = plant.wood('stem', makeMaterial({ rough: 0.72, treeH: H, side: THREE.FrontSide, groundAO: 0.44, groundAOH: 0.08 }));
  const stemCol = rgb(season === 'otono' || season === 'invierno' ? '#8c7d42' : '#4a8824');

  /* Finely dissected feathery bipinnate foliage */
  const leafPal = { primavera: ['#4e9624', '#5ca42e'], verano: ['#3a7e1c', '#488c24'], otono: ['#7e8228', '#9c8c30'], invierno: ['#7a6c3a'] }[season];
  const leafGeos = Array.from({ length: 3 }, () => makeCompoundLeaf(rng, {
    len: 0.13 * S, pairs: low ? 5 : 8, leafLen: 0.028 * S, leafWid: 0.0065 * S, arch: 0.42, prof: PROFILE.pinna, seg: 3, stemR: 0.0014 * S, curl: 0.5,
  }));
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.76, trans: 0.85, flutter: 0.07 }));

  /* Iconic chamomile capitulum: tall conical golden disk + reflexed white ray florets */
  const hasBloom = season !== 'invierno';
  if (hasBloom) {
    const chB = new Builder();
    const dR = 0.0085 * S, dH = 0.0115 * S;
    sculptLathe(chB, new THREE.Matrix4(), [
      [0.001, -0.002 * S], [dR * 0.92, 0], [dR, dH * 0.38], [dR * 0.78, dH * 0.76], [dR * 0.38, dH * 0.96], [0.001, dH],
    ], 10, { col: rgb('#f2b814') });
    const nPet = low ? 12 : 16;
    for (let k = 0; k < nPet; k++) {
      const a = k / nPet * TAU + rng.jit(0.08);
      const pd = V3(Math.cos(a), -0.18 + rng.jit(0.08), Math.sin(a)).normalize();
      blade(chB, orient(V3(Math.cos(a) * dR * 0.85, 0.001 * S, Math.sin(a) * dR * 0.85), pd, UP), {
        len: 0.016 * S, wid: 0.0056 * S, seg: 3, prof: PROFILE.obovate, curl: -0.25, color: rgb('#fffef8'),
      });
    }
    const chGeo = chB.build(); chGeo.userData.flowers = 1;
    plant.pool('flower', [chGeo], makeMaterial({ rough: 0.56, treeH: H, trans: 0.62, flutter: 0.06, side: THREE.DoubleSide }));
  }

  const nStems = Math.round(lerp(14, 28, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.4);
    const r0 = Math.sqrt((i + 0.5) / nStems) * 0.22 * S;
    const base = V3(Math.cos(a) * r0, 0.02 * S, Math.sin(a) * r0);
    const h = H * rng.range(0.55, 1.05);
    const spread = rng.range(0.08, 0.26) * S;
    const top = V3(base.x + Math.cos(a) * spread, base.y + h, base.z + Math.sin(a) * spread);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.35).add(V3(rng.jit(0.03) * S, 0.03 * S, rng.jit(0.03) * S)), V3().copy(base).lerp(top, 0.72), top, 8);
    /* Phase 1: slender branching stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0034, 0.0014, k / 8) * S), 4, { cap: true, birth: [0.02, 0.44], color: () => stemCol });

    /* Phase 2: feathery lower/mid foliage */
    const nL = low ? 2 : 4;
    for (let k = 0; k < nL; k++) {
      const u = lerp(0.14, 0.65, k / Math.max(1, nL - 1));
      const sp = alongPath(pts, u);
      const la = a + k * GOLDEN;
      plant.add('leaf', rng.int(0, 2), orient(sp.p, V3(Math.cos(la), 0.35, Math.sin(la)).normalize(), UP, rng.jit(0.4), rng.range(0.75, 1.15)), lin(rng.pick(leafPal)).multiplyScalar(1.28), clamp(0.18 + u * 0.38, 0.18, 0.62));
    }
    /* Phase 3: chamomile blossoms on main & forked peduncles */
    if (hasBloom && (season !== 'otono' || rng() < 0.45)) {
      plant.add('flower', 0, orient(top, V3(rng.jit(0.25), 1, rng.jit(0.25)).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.58 + rng() * 0.24, 0.56, 0.88));
      if (!low && rng() < 0.65) {
        const mid = alongPath(pts, rng.range(0.52, 0.75)).p;
        const sa = a + rng.jit(1.2);
        const subTop = V3(mid.x + Math.cos(sa) * 0.09 * S, mid.y + 0.13 * S, mid.z + Math.sin(sa) * 0.09 * S);
        tube(stemB, [mid, subTop], [0.0018 * S, 0.0011 * S], 3, { birth: [0.36, 0.58], color: () => stemCol });
        plant.add('flower', 0, orient(subTop, V3(Math.cos(sa) * 0.2, 1, Math.sin(sa) * 0.2).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.75, 1.05)), new THREE.Color(1, 1, 1), clamp(0.66 + rng() * 0.2, 0.64, 0.90));
      }
    }
  }
}

/* ---------- 5. Tomillo (Thymus vulgaris — Cushion-Forming Woody Mediterranean Herb) ---------- */
function growThyme(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.36 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.38 * S, 0.36 * S, 0.045 * S);

  const stemB = plant.wood('stem', woodMaterial('olive', H, { barkMoss: 0.06, groundAO: 0.48, groundAOH: 0.08 }));
  const stemCol = rgb('#6c5c4a');

  /* Dense tiny aromatic oval grey-green opposite leaves */
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI * 0.5 + (k >= 4 ? 0.4 : 0);
      const y = (k >> 1) * 0.008 * S;
      blade(B, orient(V3(0, y, 0), V3(Math.cos(a) * 0.85, 0.45, Math.sin(a) * 0.85).normalize(), UP), {
        len: 0.013 * S, wid: 0.0068 * S, seg: 2, prof: PROFILE.ovate, curl: 0.2,
      });
    }
    const g = B.build(); g.userData.leaves = 8; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.72, trans: 0.42, flutter: 0.025 }));

  /* Terminal whorls of delicate pale-pink / mauve thyme flowers */
  const hasBloom = season === 'primavera' || season === 'verano';
  if (hasBloom) {
    const flB = new Builder();
    for (let k = 0; k < 7; k++) {
      const a = k * GOLDEN, r = 0.007 * S * Math.sqrt((k + 0.5) / 7), y = (k / 7) * 0.012 * S;
      blade(flB, orient(V3(Math.cos(a) * r, y, Math.sin(a) * r), V3(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6).normalize(), UP), {
        len: 0.0095 * S, wid: 0.0062 * S, seg: 2, prof: PROFILE.obovate, cup: 0.25, color: rgb(k % 2 ? '#e8b6dc' : '#f4d4ea'),
      });
    }
    const flGeo = flB.build(); flGeo.userData.flowers = 7;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.58, treeH: H, trans: 0.55, flutter: 0.03, side: THREE.DoubleSide }));
  }

  const leafPal = season === 'invierno' ? ['#4a5e44', '#56684e'] : ['#3d6436', '#4a7242', '#345830', '#587c4e'];
  const nShoots = Math.round(lerp(24, 48, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nShoots; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const q = Math.sqrt((i + 0.5) / nShoots);
    const reach = lerp(0.06, 0.34, q) * S;
    const h = H * lerp(1.0, 0.48, q * q) * rng.range(0.82, 1.15);
    const p0 = V3(Math.cos(a) * 0.03 * S, 0.02 * S, Math.sin(a) * 0.03 * S);
    const top = V3(Math.cos(a) * reach, h, Math.sin(a) * reach);
    const pts = bezier3(p0, V3(Math.cos(a) * reach * 0.45, h * 0.32, Math.sin(a) * reach * 0.45), V3(Math.cos(a) * reach * 0.85, h * 0.72, Math.sin(a) * reach * 0.85), top, 6);
    /* Phase 1: spreading woody stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0048, 0.0016, k / 6) * S), 4, { cap: true, birth: [0.02, 0.44], color: () => stemCol });

    /* Phase 2: dense tiny leaves along shoots */
    const nW = low ? 4 : 7;
    for (let w = 1; w <= nW; w++) {
      const u = lerp(0.28, 0.96, w / nW);
      const sp = alongPath(pts, u);
      plant.add('leaf', rng.int(0, 2), orient(sp.p, sp.d, UP, rng() * TAU, rng.range(0.85, 1.18)), lin(rng.pick(leafPal)).multiplyScalar(1.22), clamp(0.22 + u * 0.44, 0.22, 0.68));
    }
    /* Phase 3: floral cushion tips */
    if (hasBloom && (season === 'primavera' || rng() < 0.55)) {
      plant.add('flower', 0, orient(top, V3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.62 + q * 0.22, 0.6, 0.88));
    }
  }
}

/* ---------- 6. Salvia oficial (Salvia officinalis — Velvety Silver-Green Medicinal Sage) ---------- */
function growSage(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.74 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.38 * S, 0.36 * S, 0.048 * S);

  const stemB = plant.wood('stem', woodMaterial('olive', H, { barkMoss: 0.05, groundAO: 0.48, groundAOH: 0.1 }));
  const stemCol = rgb('#7a806c');

  /* Elongated velvety silver-sage leaves */
  const leafPal = season === 'invierno' ? ['#6a7c66', '#768872'] : ['#648266', '#749276', '#58765c', '#829c82'];
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.022 * S, 0.002)], [0.0022 * S, 0.0014 * S], 3, { color: () => rgb('#768870') });
    blade(B, orient(V3(0, 0.02 * S, 0.002), V3(0, 1, -0.04), V3(0, 0, 1)), {
      len: 0.098 * S, wid: 0.036 * S, seg: 7, cross: 2, prof: PROFILE.elliptic, fold: 0.22, curl: 0.32 + rng.jit(0.2),
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, {
    rough: 0.9, sheen: 0.38, sheenRough: 0.74, sheenColor: 0xc8d8c8, trans: 0.42, flutter: 0.04, normalScale: 1.35,
  }));

  /* Upright terminal spikes of vivid violet-blue two-lipped sage blossoms */
  const hasBloom = season === 'primavera' || season === 'verano';
  if (hasBloom) {
    const spB = new Builder();
    const tiers = low ? 4 : 7;
    tube(spB, [V3(), V3(0, 0.18 * S, 0)], [0.0028 * S, 0.0012 * S], 4, { color: () => rgb('#5c5268') });
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const y = lerp(0.025, 0.17, f) * S;
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * TAU + t * 0.7;
        const fd = V3(Math.cos(a) * 0.85, 0.28, Math.sin(a) * 0.85).normalize();
        blade(spB, orient(V3(0, y, 0), fd, UP), {
          len: lerp(0.024, 0.014, f) * S, wid: 0.01 * S, seg: 3, prof: PROFILE.obovate, cup: 0.3, curl: -0.35, color: rgb(k % 2 ? '#7256cc' : '#8a6ee0'),
        });
      }
    }
    const spGeo = spB.build(); spGeo.userData.flowers = tiers * 5;
    plant.pool('flower', [spGeo], makeMaterial({ rough: 0.56, treeH: H, trans: 0.58, flutter: 0.04, side: THREE.DoubleSide }));
  }

  const nStems = Math.round(lerp(9, 17, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.32);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const h = H * rng.range(0.55, 0.85);
    const spread = rng.range(0.12, 0.3) * S;
    const base = V3(out.x * 0.04 * S, 0.02 * S, out.z * 0.04 * S);
    const top = V3(out.x * spread, h, out.z * spread);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.4).add(V3(0, 0.03 * S, 0)), V3().copy(base).lerp(top, 0.75), top, 8);
    /* Phase 1: woody-based stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0085, 0.0032, k / 8) * S), 5, { cap: true, birth: [0.02, 0.42], color: () => stemCol });

    /* Phase 2: opposite pairs of velvety sage leaves */
    const nodes = low ? 5 : 8;
    for (let k = 1; k <= nodes; k++) {
      const u = lerp(0.18, 0.96, k / nodes);
      const sp = alongPath(pts, u);
      const pa = a + k * Math.PI * 0.5;
      const sc = lerp(1.18, 0.65, u) * rng.range(0.88, 1.14);
      for (const side of [-1, 1]) {
        const ld = V3(Math.cos(pa) * side, rng.range(0.12, 0.5) - C.droop * 0.25, Math.sin(pa) * side).normalize();
        plant.add('leaf', rng.int(0, 2), orient(sp.p, ld, UP, rng.jit(0.25), sc), lin(rng.pick(leafPal)).multiplyScalar(1.24), clamp(0.18 + u * 0.46, 0.18, 0.68));
      }
    }
    /* Phase 3: violet-blue floral spikes */
    if (hasBloom && (season === 'primavera' || rng() < 0.6)) {
      plant.add('flower', 0, orient(top, V3(out.x * 0.15, 1, out.z * 0.15).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.2)), new THREE.Color(1, 1, 1), clamp(0.64 + rng() * 0.2, 0.62, 0.88));
    }
  }
}

/* ---------- 7. Caléndula (Calendula officinalis — Radiant Tangerine & Gold Medicinal Marigold) ---------- */
function growCalendula(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.56 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.36 * S, 0.34 * S, 0.044 * S);

  const stemB = plant.wood('stem', makeMaterial({ rough: 0.68, treeH: H, side: THREE.FrontSide, groundAO: 0.46, groundAOH: 0.1 }));
  const stemCol = rgb(season === 'invierno' ? '#706a34' : '#4a8022');

  /* Soft spatulate/obovate pale-green calendula leaves */
  const leafPal = { primavera: ['#4d8c24', '#5c9a2e'], verano: ['#3e7c1e', '#4b8a24'], otono: ['#627c24', '#7e8428'], invierno: ['#68622e'] }[season];
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    blade(B, new THREE.Matrix4(), {
      len: 0.125 * S, wid: 0.036 * S, seg: 6, cross: 1, prof: PROFILE.obovate, fold: 0.24, curl: 0.45 + rng.jit(0.22),
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.78, trans: 0.72, flutter: 0.05 }));

  /* Radiant multi-layered tangerine-orange & golden calendula flower heads */
  const hasBloom = season !== 'invierno';
  if (hasBloom) {
    const makeCalHead = (orange) => {
      const B = new Builder();
      const dR = 0.011 * S;
      sculptLathe(B, new THREE.Matrix4(), [[0.001, -0.003 * S], [dR, 0], [dR * 0.85, 0.005 * S], [0.001, 0.007 * S]], 10, { col: rgb(orange ? '#9c3608' : '#b85a08') });
      const rings = low ? 2 : 3;
      for (let r = 0; r < rings; r++) {
        const nP = (low ? 14 : 20) - r * 3;
        const len = lerp(0.034, 0.02, r / rings) * S;
        const elev = lerp(0.14, 0.62, r / rings);
        const col = orange ? (r === 0 ? rgb('#f46e0a') : rgb('#ff8e14')) : (r === 0 ? rgb('#f8b612') : rgb('#ffd026'));
        for (let k = 0; k < nP; k++) {
          const a = k / nP * TAU + r * 0.35;
          const pd = V3(Math.cos(a), elev, Math.sin(a)).normalize();
          blade(B, orient(V3(Math.cos(a) * dR * 0.7, 0.001 * S, Math.sin(a) * dR * 0.7), pd, UP), {
            len, wid: 0.0075 * S, seg: 3, prof: PROFILE.obovate, curl: -0.22, color: col,
          });
        }
      }
      const g = B.build(); g.userData.flowers = 1; return g;
    };
    plant.pool('flower', [makeCalHead(true), makeCalHead(false)], makeMaterial({
      rough: 0.48, treeH: H, trans: 0.68, transTint: new THREE.Color(1.4, 0.75, 0.15), flutter: 0.05, side: THREE.DoubleSide,
    }));
  }

  const nStems = Math.round(lerp(10, 18, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const r0 = Math.sqrt((i + 0.4) / nStems) * 0.18 * S;
    const base = V3(Math.cos(a) * r0, 0.02 * S, Math.sin(a) * r0);
    const h = H * rng.range(0.58, 1.02);
    const spread = rng.range(0.08, 0.22) * S;
    const top = V3(base.x + Math.cos(a) * spread, base.y + h, base.z + Math.sin(a) * spread);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.38).add(V3(0, 0.02 * S, 0)), V3().copy(base).lerp(top, 0.75), top, 8);
    /* Phase 1: stems */
    tube(stemB, pts, pts.map((_, k) => lerp(0.0058, 0.0028, k / 8) * S), 5, { cap: true, birth: [0.02, 0.42], color: () => stemCol });

    /* Phase 2: soft spatulate leaves */
    const nL = low ? 3 : 5;
    for (let k = 0; k < nL; k++) {
      const u = lerp(0.12, 0.72, k / Math.max(1, nL - 1));
      const sp = alongPath(pts, u);
      const la = a + k * GOLDEN;
      plant.add('leaf', rng.int(0, 2), orient(sp.p, V3(Math.cos(la), rng.range(0.15, 0.55), Math.sin(la)).normalize(), UP, rng.jit(0.3), lerp(1.15, 0.65, u)), lin(rng.pick(leafPal)).multiplyScalar(1.26), clamp(0.16 + u * 0.42, 0.16, 0.62));
    }
    /* Phase 3: radiant marigold flower heads */
    if (hasBloom && (season !== 'otono' || rng() < 0.65)) {
      plant.add('flower', i % 2, orient(top, V3(Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.58 + rng() * 0.24, 0.56, 0.88));
    }
  }
}

/* ---------- 8. Equinácea púrpura (Echinacea purpurea — Spiny Copper Cone & Drooping Magenta Rays) ---------- */
function growEchinacea(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.96 * S;
  const low = C.detail === 'baja';
  herbBase(C, 0.38 * S, 0.36 * S, 0.048 * S);

  const stemB = plant.wood('stem', makeMaterial({ rough: 0.76, treeH: H, side: THREE.FrontSide, groundAO: 0.46, groundAOH: 0.12 }));
  const stemCol = rgb(season === 'invierno' ? '#62523a' : '#3a6622');

  /* Coarse lance-ovate dark-green basal & cauline leaves */
  const leafPal = { primavera: ['#3a7422', '#48822a'], verano: ['#2a5c1a', '#366a22', '#224c14'], otono: ['#686c22', '#8a7228'], invierno: ['#5a4e32'] }[season];
  const leafGeos = Array.from({ length: 3 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.04 * S, 0)], [0.0028 * S, 0.002 * S], 3, { color: () => rgb('#386220') });
    blade(B, orient(V3(0, 0.038 * S, 0), V3(0, 1, -0.06), V3(0, 0, 1)), {
      len: 0.16 * S, wid: 0.068 * S, seg: 6, cross: 2, prof: PROFILE.ovate, fold: 0.24, curl: 0.48 + rng.jit(0.2),
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.84, trans: 0.62, flutter: 0.045 }));

  /* Unmistakable Echinacea capitulum: spiny coppery-orange conical center + drooping magenta-purple rays */
  const hasBloom = season !== 'invierno';
  if (hasBloom) {
    const ecB = new Builder();
    const cR = 0.022 * S, cH = 0.03 * S;
    sculptLathe(ecB, new THREE.Matrix4(), [
      [0.001, -0.004 * S], [cR * 0.9, 0], [cR, cH * 0.35], [cR * 0.82, cH * 0.72], [cR * 0.42, cH * 0.94], [0.001, cH],
    ], 14, {
      rFn: (a, v) => 1 + Math.sin(a * 14 + v * 16) * 0.08,
      col: season === 'otono' ? rgb('#523018') : rgb('#b84c14'),
    });
    if (season !== 'otono') {
      const nPet = low ? 12 : 16;
      for (let k = 0; k < nPet; k++) {
        const a = k / nPet * TAU + rng.jit(0.08);
        const pd = V3(Math.cos(a), -0.45 + rng.jit(0.1), Math.sin(a)).normalize();
        blade(ecB, orient(V3(Math.cos(a) * cR * 0.86, 0.001 * S, Math.sin(a) * cR * 0.86), pd, UP), {
          len: 0.056 * S, wid: 0.015 * S, seg: 4, prof: PROFILE.lance, fold: 0.18, curl: -0.35, color: rgb(k % 2 ? '#d458a8' : '#c24698'),
        });
      }
    }
    const ecGeo = ecB.build(); ecGeo.userData.flowers = 1;
    plant.pool('flower', [ecGeo], makeMaterial({
      rough: 0.54, treeH: H, trans: 0.62, transTint: new THREE.Color(1.3, 0.45, 0.95), flutter: 0.04, side: THREE.DoubleSide,
    }));
  }

  /* Basal rosette leaves first (Phase 2a) */
  const nBasal = low ? 8 : 14;
  for (let i = 0; i < nBasal; i++) {
    const a = i * GOLDEN + rng.jit(0.3);
    const bp = V3(Math.cos(a) * 0.06 * S, 0.04 * S, Math.sin(a) * 0.06 * S);
    plant.add('leaf', rng.int(0, 2), orient(bp, V3(Math.cos(a) * 0.85, 0.52, Math.sin(a) * 0.85).normalize(), UP, rng.jit(0.3), rng.range(0.95, 1.3)), lin(rng.pick(leafPal)).multiplyScalar(1.24), clamp(0.12 + (i / nBasal) * 0.22, 0.1, 0.38));
  }

  /* Tall flowering stalks (Phase 1 -> 2b -> 3) */
  const nStems = Math.round(lerp(7, 14, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const r0 = Math.sqrt((i + 0.4) / nStems) * 0.16 * S;
    const base = V3(Math.cos(a) * r0, 0.02 * S, Math.sin(a) * r0);
    const h = H * rng.range(0.68, 1.05);
    const spread = rng.range(0.06, 0.2) * S;
    const top = V3(base.x + Math.cos(a) * spread, base.y + h, base.z + Math.sin(a) * spread);
    const pts = bezier3(base, V3().copy(base).lerp(top, 0.35).add(V3(rng.jit(0.02) * S, 0, rng.jit(0.02) * S)), V3().copy(base).lerp(top, 0.72), top, 9);
    tube(stemB, pts, pts.map((_, k) => lerp(0.0068, 0.0038, k / 9) * S), 5, { cap: true, birth: [0.06, 0.46], color: () => stemCol });

    for (const u of [0.24, 0.48]) {
      const sp = alongPath(pts, u);
      const la = a + u * 5.2;
      plant.add('leaf', rng.int(0, 2), orient(sp.p, V3(Math.cos(la), 0.38, Math.sin(la)).normalize(), UP, rng.jit(0.3), lerp(0.95, 0.65, u)), lin(rng.pick(leafPal)).multiplyScalar(1.24), clamp(0.24 + u * 0.36, 0.22, 0.62));
    }
    if (hasBloom) {
      plant.add('flower', 0, orient(top, V3(Math.cos(a) * 0.16, 1, Math.sin(a) * 0.16).normalize(), V3(1, 0, 0), rng() * TAU, rng.range(0.88, 1.22)), new THREE.Color(1, 1, 1), clamp(0.60 + rng() * 0.24, 0.58, 0.88));
    }
  }
}

Object.assign(SPECIES, {
  romero:     { group: 'Hierbas y medicinales', biome: 'garden', name: 'Romero', latin: 'Salvia rosmarinus', family: 'Lamiaceae', grow: growRosemary },
  menta:      { group: 'Hierbas y medicinales', biome: 'garden', name: 'Menta piperita', latin: 'Mentha × piperita', family: 'Lamiaceae', grow: growMint },
  albahaca:   { group: 'Hierbas y medicinales', biome: 'garden', name: 'Albahaca', latin: 'Ocimum basilicum', family: 'Lamiaceae', grow: growBasil },
  manzanilla: { group: 'Hierbas y medicinales', biome: 'meadow', name: 'Manzanilla', latin: 'Matricaria chamomilla', family: 'Asteraceae', grow: growChamomile },
  tomillo:    { group: 'Hierbas y medicinales', biome: 'garden', name: 'Tomillo', latin: 'Thymus vulgaris', family: 'Lamiaceae', grow: growThyme },
  salvia:     { group: 'Hierbas y medicinales', biome: 'garden', name: 'Salvia oficial', latin: 'Salvia officinalis', family: 'Lamiaceae', grow: growSage },
  calendula:  { group: 'Hierbas y medicinales', biome: 'garden', name: 'Caléndula', latin: 'Calendula officinalis', family: 'Asteraceae', grow: growCalendula },
  equinacea:  { group: 'Hierbas y medicinales', biome: 'meadow', name: 'Equinácea púrpura', latin: 'Echinacea purpurea', family: 'Asteraceae', grow: growEchinacea },
});
