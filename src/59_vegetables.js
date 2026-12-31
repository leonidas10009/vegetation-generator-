'use strict';
/* Photorealistic vegetables & garden produce (verduras y hortalizas):
   Tomatera, Pimiento, Berenjena, Calabaza, Zanahoria, Repollo, Brócoli, Maíz dulce. */

/* Sculpted cloddy dark tilled garden soil mound + scattered 3D earth clods */
function addSoilMound(C, rx, rz, h) {
  const { plant, rng } = C;
  const st = soilMoundTexture();
  const mat = makeMaterial({
    map: st.map, normal: st.normal, roughMap: st.rough, rough: 1.0, normalScale: 1.85,
    treeH: 8, side: THREE.FrontSide, env: 0.48, groundAO: 0.55, groundAOH: 0.06,
  });
  const B = plant.wood('soil', mat);
  const seg = C.detail === 'baja' ? 20 : 40, off = rng() * 25;
  /* wider feathered tilled earth bed merging seamlessly into surrounding garden soil */
  const rxW = rx * 1.24, rzW = rz * 1.24, hLow = h * 0.78;
  const prof = [[1.08, -0.025], [0.94, -0.003], [0.76, hLow * 0.46], [0.50, hLow * 0.86], [0.22, hLow * 0.98], [0.001, hLow]];
  sculptLathe(B, new THREE.Matrix4().makeScale(rxW, 1, rzW), prof, seg, {
    planarUV: 3.2,
    rFn: (a, v) => 1 + (noise3(Math.cos(a) * 2.4 + off, Math.sin(a) * 2.4, v * 3) - 0.5) * 0.26,
    yFn: (a, v) => (noise3(Math.cos(a) * 5 + off, Math.sin(a) * 5, v * 5) - 0.5) * hLow * 0.46 * smooth(0.08, 0.8, v),
    col: rgb('#b8a692'),
  });
  /* scatter 3D tilled soil clods over and around the mound edge so it merges naturally with garden soil */
  const nc = C.detail === 'baja' ? 14 : C.detail === 'ultra' ? 40 : 28;
  for (let i = 0; i < nc; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.55) * 1.12;
    const sz = rng.range(0.011, 0.034) * Math.min(1.3, rx / 0.35);
    const px = Math.cos(a) * rxW * r, pz = Math.sin(a) * rzW * r;
    const py = Math.max(0.001, hLow * Math.max(0, 1 - r * r * 0.98));
    const M = new THREE.Matrix4().compose(V3(px, py, pz), new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(sz, sz * 0.62, sz * rng.range(0.75, 1.3)));
    sculptLathe(B, M, [[0.001, -0.5], [0.95, -0.1], [1.0, 0.35], [0.55, 0.78], [0.001, 0.95]], 7, {
      rFn: (an) => 1 + (noise3(Math.cos(an) * 3 + i, Math.sin(an) * 3, i) - 0.5) * 0.45,
      col: rgb(rng.pick(['#7e6956', '#94806c', '#685544'])),
    });
  }
  B.tagStatic(0);
}

/* Compound pinnate deeply serrated leaf for tomato / carrot */
function makeCompoundLeaf(rng, o) {
  const B = new Builder();
  const L = o.len, segs = o.pairs;
  const tip = V3(rng.jit(L * 0.12), L, -L * (o.arch ?? 0.32));
  const mid = V3(rng.jit(L * 0.07), L * 0.5, L * 0.06);
  const path = [V3(), mid, tip];
  tube(B, path, [o.stemR || 0.004, (o.stemR || 0.004) * 0.65, (o.stemR || 0.004) * 0.3], 4, { color: () => o.stemCol || [0.24, 0.42, 0.1] });
  for (let i = 0; i < segs; i++) {
    const t = lerp(0.16, 0.92, i / Math.max(1, segs - 1));
    const s = alongPath(path, t);
    const sz = lerp(0.75, 1.08, Math.sin(t * Math.PI)) * (1 - t * 0.22);
    for (const side of [-1, 1]) {
      const dir = V3(side * 0.9, 0.38 + t * 0.26, rng.jit(0.24) - 0.15);
      const c = 0.88 + rng.jit(0.14);
      blade(B, orient(s.p, dir, V3(0, 0.2, 1), rng.jit(0.22)), {
        len: o.leafLen * sz, wid: o.leafWid * sz, seg: o.seg || 6,
        prof: o.prof || PROFILE.pinna, fold: 0.26, curl: (o.curl ?? 0.5) + rng.jit(0.32), wave: 0.12, phase: rng() * TAU, color: [c, c, c],
      });
    }
  }
  blade(B, orient(tip, V3(0, 1, -0.35), V3(0, 0, 1)), { len: o.leafLen * 0.9, wid: o.leafWid * 0.92, seg: o.seg || 6, prof: o.prof || PROFILE.pinna, fold: 0.24, curl: o.curl ?? 0.5 });
  const g = B.build();
  g.userData.leaves = segs * 2 + 1;
  return g;
}

/* ---------- 1. Tomatera (Solanum lycopersicum) ---------- */
function growTomato(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 1.42 * S;
  addSoilMound(C, 0.42 * S, 0.38 * S, 0.06 * S);

  /* weathered wooden garden stake + realistic raffia twine ties */
  const stakeB = plant.wood('stake', woodMaterial('fiber', H, { barkMoss: 0.2, groundAO: 0.5, groundAOH: 0.14 }));
  const skPts = [V3(-0.04 * S, 0, -0.04 * S), V3(-0.032 * S, H * 0.52, -0.035 * S), V3(-0.022 * S, H * 0.94, -0.028 * S)];
  tube(stakeB, skPts, [0.021 * S, 0.018 * S, 0.014 * S], 8, { cap: true, color: () => rgb('#8a6a44') });
  for (const ty of [0.34, 0.66]) {
    const sp = alongPath(skPts, ty).p;
    const loop = [];
    for (let k = 0; k <= 12; k++) {
      const a = k / 12 * TAU;
      loop.push(V3(sp.x + 0.018 * S + Math.cos(a) * 0.042 * S, sp.y + Math.sin(a) * 0.005 * S, sp.z + 0.018 * S + Math.sin(a) * 0.038 * S));
    }
    tube(stakeB, loop, loop.map(() => 0.0028 * S), 4, { color: () => rgb('#c4a46a') });
  }
  stakeB.tagStatic(0);

  /* lush green branching tomato stems (no chalky sheen) */
  const stemMat = makeMaterial({
    map: barkTexture('cane').map, normal: barkTexture('cane').normal, rough: 0.82,
    treeH: H, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.14,
  });
  const stemB = plant.wood('stem', stemMat);
  const stemCol = rgb(season === 'invierno' ? '#6a622a' : '#2d5816');

  const leafPal = { primavera: ['#468220', '#549228'], verano: ['#2a5c16', '#356a1c', '#224c12'], otono: ['#5c7220', '#807622', '#3f5c1a'], invierno: ['#625826', '#4e461e'] }[season];
  const leafMat = leafMaterial('pinnate', H, { rough: 0.82, trans: 0.78, flutter: 0.04, normalScale: 1.0 });
  const leafGeos = Array.from({ length: 4 }, () => makeCompoundLeaf(rng, { len: 0.34 * S, pairs: C.detail === 'baja' ? 4 : 6, leafLen: 0.115 * S, leafWid: 0.072 * S, arch: 0.42, prof: PROFILE.oak, seg: 6, curl: 0.55 }));
  plant.pool('leaf', leafGeos, leafMat);

  /* glossy sculpted vine tomato geometry + 5-point star calyx */
  const tomTex = fruitTexture('tomato');
  const tomProf = [[0.001, -0.064], [0.016, -0.065], [0.034, -0.058], [0.042, -0.041], [0.043, -0.024], [0.036, -0.009], [0.021, -0.001], [0.001, -0.007]];
  const tomGeo = makeDetailedFruit(tomProf, C.detail === 'baja' ? 14 : 22, {
    lobes: 5, lobeAmp: 0.038, calyx: 5, calyxR: 0.029, calyxY: -0.001, calyxTilt: 0.12, calyxCol: rgb('#2f5816'), stemL: 0.022, stemEnd: -0.007, stemCol: rgb('#3a621a'),
  });
  const tomMat = makeMaterial({
    map: tomTex.map, normal: tomTex.normal, roughMap: tomTex.rough, rough: 1.0, normalScale: 0.65,
    clearcoat: 0.92, clearcoatRough: 0.07, trans: 0.22, transTint: new THREE.Color(1.4, 0.25, 0.1),
    treeH: H, side: THREE.DoubleSide, env: 1.15, groundAO: 0.15,
  });
  plant.pool('fruit', [tomGeo], tomMat);

  /* small yellow star tomato blossoms */
  const flB = new Builder();
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blade(flB, orient(V3(0, 0, 0), V3(Math.cos(a), 0.2, Math.sin(a)), UP), { len: 0.019 * S, wid: 0.008 * S, seg: 3, prof: PROFILE.lance, curl: -0.45, color: rgb('#ffd41c') });
  }
  lathe(flB, new THREE.Matrix4(), [[0.003 * S, 0], [0.002 * S, 0.008 * S], [0.0005, 0.011 * S]], 6, rgb('#d89c0c'), 1);
  const flGeo = flB.build(); flGeo.userData.flowers = 1;
  plant.pool('flower', [flGeo], makeMaterial({ rough: 0.6, treeH: H, trans: 0.6, side: THREE.DoubleSide }));

  /* main stem + lush spreading lateral shoots */
  const nLeaders = Math.round(lerp(3, 5, clamp((C.density - 0.3) / 1.2)));
  const fruitSites = [];
  for (let l = 0; l < nLeaders; l++) {
    const a = l * GOLDEN + rng.jit(0.4);
    const lean = l === 0 ? 0.07 : rng.range(0.24, 0.44);
    const h = H * (l === 0 ? 0.94 : rng.range(0.58, 0.88));
    const p0 = V3(Math.cos(a) * 0.03 * S, 0.04 * S, Math.sin(a) * 0.03 * S);
    const p3 = V3(Math.cos(a) * h * lean, h, Math.sin(a) * h * lean);
    const pts = bezier3(p0, V3().copy(p0).add(V3(Math.cos(a) * 0.09, h * 0.35, Math.sin(a) * 0.09)), V3().copy(p3).add(V3(rng.jit(0.1) * C.chaos, -h * 0.22, rng.jit(0.1) * C.chaos)), p3, 14);
    const b0 = 0.02 + l * 0.04, b1 = 0.54 + l * 0.04;
    tube(stemB, pts, pts.map((_, k) => lerp(0.015, 0.005, k / 14) * S), 8, { uRep: 1, vScale: 0.4, cap: true, birth: [b0, b1], color: () => stemCol });

    const nodes = Math.round((C.detail === 'baja' ? 11 : 20) * clamp(C.density, 0.5, 1.4));
    for (let k = 1; k <= nodes; k++) {
      const u = lerp(0.12, 0.97, k / nodes);
      const s = alongPath(pts, u);
      const az = a + k * GOLDEN;
      const out = V3(Math.cos(az), rng.range(-0.18, 0.38) - C.droop * 0.45, Math.sin(az)).normalize();
      if (season !== 'invierno' || rng() < 0.3) {
        plant.add('leaf', rng.int(0, 3), orient(s.p, out, UP, rng.jit(0.4), rng.range(0.82, 1.25) * lerp(1.18, 0.68, u)), lin(rng.pick(leafPal)).multiplyScalar(1.3), clamp(lerp(b0, b1, u) + 0.015 + rng() * 0.045, 0.04, 0.72));
      }
      if (u > 0.2 && u < 0.85 && k % 4 === 0) fruitSites.push({ p: s.p, out, u });
    }
  }

  /* hanging fruit trusses (summer/autumn) or abundant golden star flower racemes (spring flowering stage) */
  if (season !== 'invierno') {
    for (const st of fruitSites) {
      if (season === 'primavera') {
        const trLen = rng.range(0.11, 0.18) * S;
        const end = V3().copy(st.p).addScaledVector(st.out, trLen * 0.72).add(V3(0, -trLen * 0.58, 0));
        const trPts = bezier3(st.p, V3().copy(st.p).addScaledVector(st.out, trLen * 0.45).add(V3(0, 0.02, 0)), V3().copy(end).add(V3(0, trLen * 0.3, 0)), end, 6);
        tube(stemB, trPts, trPts.map(() => 0.0032 * S), 4, { birth: [0.42 + st.u * 0.14, 0.58 + st.u * 0.14], color: () => stemCol });
        const nf = rng.int(5, 8);
        for (let f = 0; f < nf; f++) {
          const t = lerp(0.22, 0.98, f / Math.max(1, nf - 1));
          const sp = alongPath(trPts, t);
          const side = V3().crossVectors(UP, st.out).normalize().multiplyScalar((f % 2 ? 1 : -1) * 0.018 * S);
          const fp = V3().copy(sp.p).add(side).add(V3(0, -0.01 * S, 0));
          plant.add('flower', 0, orient(fp, V3(st.out.x + rng.jit(0.35), -0.55, st.out.z + rng.jit(0.35)), UP, rng() * TAU, rng.range(0.95, 1.35)), new THREE.Color(1, 1, 1), clamp(0.56 + st.u * 0.14 + t * 0.1, 0.54, 0.86));
        }
        continue;
      }
      const trLen = rng.range(0.13, 0.21) * S;
      const end = V3().copy(st.p).addScaledVector(st.out, trLen * 0.65).add(V3(0, -trLen * 0.82, 0));
      const trPts = bezier3(st.p, V3().copy(st.p).addScaledVector(st.out, trLen * 0.45).add(V3(0, 0.02, 0)), V3().copy(end).add(V3(0, trLen * 0.4, 0)), end, 7);
      tube(stemB, trPts, trPts.map(() => 0.0038 * S), 5, { birth: [0.44 + st.u * 0.14, 0.6 + st.u * 0.14], color: () => stemCol });
      const nf = rng.int(3, 5);
      for (let j = 0; j < nf; j++) {
        const t = lerp(0.32, 0.98, j / Math.max(1, nf - 1));
        const sp = alongPath(trPts, t);
        const side = V3().crossVectors(UP, st.out).normalize().multiplyScalar((j % 2 ? 1 : -1) * 0.028 * S);
        const pos = V3().copy(sp.p).add(side).add(V3(0, -0.008 * S, 0));
        const sc = lerp(1.12, 0.72, t) * S * rng.range(0.88, 1.12);
        const col = (t > 0.82 && rng() < 0.45) ? lin('#e88a28')
          : (t > 0.9 && rng() < 0.35) ? lin('#98ba3c')
          : lin(rng.pick(['#ffffff', '#ffe8dc', '#ffded4']));
        plant.add('fruit', 0, orient(pos, V3(rng.jit(0.22), 1, rng.jit(0.22)), V3(1, 0, 0), rng() * TAU, sc), col, clamp(0.64 + st.u * 0.14 + t * 0.1, 0.62, 0.88));
      }
      if (season === 'verano' && st.u > 0.65 && rng() < 0.5) {
        const fp = V3().copy(end).add(V3(rng.jit(0.02), -0.015 * S, rng.jit(0.02)));
        plant.add('flower', 0, orient(fp, V3(st.out.x, -0.6, st.out.z), UP, rng() * TAU, rng.range(0.85, 1.15)), new THREE.Color(1, 1, 1), 0.76);
      }
    }
  }
}

/* ---------- 2. Pimiento (Capsicum annuum — Bell Pepper) ---------- */
function growPepper(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.84 * S;
  addSoilMound(C, 0.38 * S, 0.36 * S, 0.055 * S);

  const stemB = plant.wood('stem', makeMaterial({ rough: 0.72, treeH: H, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.12 }));
  const stemCol = rgb(season === 'invierno' ? '#6c5a30' : '#2d5818');

  const leafPal = { primavera: ['#3e7a1c', '#4c8824'], verano: ['#225215', '#2c601b', '#1b4410'], otono: ['#40681c', '#627420'], invierno: ['#5e5426', '#4c441e'] }[season];
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.032 * S, 0.005)], [0.003 * S, 0.002 * S], 4, { color: () => [0.2, 0.38, 0.08] });
    blade(B, orient(V3(0, 0.03 * S, 0.005), V3(0, 1, -0.05), V3(0, 0, 1)), { len: 0.145 * S, wid: 0.078 * S, seg: 7, cross: 2, prof: PROFILE.ovate, fold: 0.28, curl: 0.42 + rng.jit(0.25) });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.78, clearcoat: 0.16, clearcoatRough: 0.38, trans: 0.72, flutter: 0.04, env: 0.85 }));

  /* sculpted tapered 4-lobed glossy bell pepper with domed shoulders & rounded lower lobes */
  const pepProf = [
    [0.001, -0.092], [0.014, -0.102], [0.031, -0.098], [0.04, -0.078],
    [0.046, -0.048], [0.047, -0.02], [0.038, -0.003], [0.02, -0.002], [0.001, -0.014],
  ];
  const pepGeo = makeDetailedFruit(pepProf, C.detail === 'baja' ? 18 : 28, {
    lobes: 4, lobeAmp: 0.14, calyx: 5, calyxR: 0.024, calyxY: -0.002, calyxTilt: -0.18, calyxCol: rgb('#2d5616'),
    stemL: 0.038, stemR: 0.0055, stemEnd: -0.013, stemCol: rgb('#345e1a'),
  });
  const kinds = season === 'primavera' ? ['pepper_green'] : season === 'otono' ? ['pepper_red', 'pepper_yellow'] : ['pepper_red', 'pepper_yellow', 'pepper_green'];
  kinds.forEach((k) => {
    const t = fruitTexture(k);
    plant.pool(k, [pepGeo], makeMaterial({
      map: t.map, normal: t.normal, roughMap: t.rough, rough: 1.0, normalScale: 0.75,
      clearcoat: 0.92, clearcoatRough: 0.09, trans: 0.16, transTint: new THREE.Color(1.3, 0.5, 0.15),
      treeH: H, side: THREE.DoubleSide, env: 1.15, groundAO: 0.15,
    }));
  });

  /* white star pepper blossoms with pale golden-green anthers */
  const flB = new Builder();
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blade(flB, orient(V3(), V3(Math.cos(a), 0.25, Math.sin(a)), UP), { len: 0.021 * S, wid: 0.011 * S, seg: 3, prof: PROFILE.ovate, cup: 0.25, color: rgb('#fcfaf2') });
  }
  lathe(flB, new THREE.Matrix4(), [[0.0038 * S, 0], [0.003 * S, 0.007 * S], [0.0008, 0.01 * S]], 6, rgb('#d8e25c'), 1);
  const flGeo = flB.build(); flGeo.userData.flowers = 1;
  plant.pool('flower', [flGeo], makeMaterial({ rough: 0.62, treeH: H, trans: 0.62, side: THREE.DoubleSide }));

  /* lush bushy dichotomous pepper canopy */
  const forks = [];
  const mainTop = V3(rng.jit(0.025) * S, 0.2 * S, rng.jit(0.025) * S);
  tube(stemB, [V3(0, 0.03 * S, 0), V3(0, 0.11 * S, 0), mainTop], [0.018 * S, 0.015 * S, 0.013 * S], 8, { cap: true, color: () => stemCol });

  const nMain = Math.round(lerp(4, 6, clamp((C.density - 0.3) / 1.2)));
  for (let i = 0; i < nMain; i++) {
    const a = i / nMain * TAU + rng.jit(0.35), out = V3(Math.cos(a), 0, Math.sin(a));
    const mid = V3().copy(mainTop).addScaledVector(out, 0.14 * S).add(V3(0, 0.24 * S, 0));
    tube(stemB, [mainTop, V3().copy(mainTop).lerp(mid, 0.5).add(V3(0, 0.035 * S, 0)), mid], [0.011 * S, 0.009 * S, 0.007 * S], 6, { cap: true, color: () => stemCol });
    forks.push({ p: mid, out });
    /* basal & mid foliage cluster */
    for (let m = 0; m < 4; m++) {
      const ma = a + m * GOLDEN;
      plant.add('leaf', rng.int(0, 3), orient(V3().copy(mainTop).lerp(mid, 0.55 + m * 0.1), V3(Math.cos(ma), rng.range(0.05, 0.55), Math.sin(ma)), UP, rng.jit(0.3), rng.range(0.85, 1.25)), lin(rng.pick(leafPal)).multiplyScalar(1.32));
    }
    for (let j = 0; j < 2; j++) {
      const a2 = a + (j ? 0.62 : -0.62) + rng.jit(0.3), o2 = V3(Math.cos(a2), 0, Math.sin(a2));
      const tip = V3().copy(mid).addScaledVector(o2, rng.range(0.14, 0.23) * S).add(V3(0, rng.range(0.24, 0.38) * S, 0));
      const pts = bezier3(mid, V3().copy(mid).addScaledVector(o2, 0.08 * S).add(V3(0, 0.15 * S, 0)), V3().copy(tip).add(V3(0, -0.05 * S, 0)), tip, 8);
      tube(stemB, pts, pts.map((_, k) => lerp(0.007, 0.0028, k / 8) * S), 5, { cap: true, color: () => stemCol });
      forks.push({ p: alongPath(pts, 0.42).p, out: o2 });
      const nl = Math.round(13 * clamp(C.density, 0.5, 1.4));
      for (let k = 0; k < nl; k++) {
        const u = lerp(0.1, 0.98, k / nl), sp = alongPath(pts, u);
        const la = a2 + k * GOLDEN;
        const ld = V3(Math.cos(la), rng.range(-0.1, 0.6) - C.droop * 0.4, Math.sin(la));
        if (season !== 'invierno' || rng() < 0.35) {
          plant.add('leaf', rng.int(0, 3), orient(sp.p, ld, UP, rng.jit(0.35), rng.range(0.75, 1.25)), lin(rng.pick(leafPal)).multiplyScalar(1.32));
        }
      }
      if (season === 'primavera') {
        for (const uF of [0.46, 0.68, 0.86]) {
          const fp = alongPath(pts, uF).p.addScaledVector(o2, 0.022 * S).add(V3(0, -0.008 * S, 0));
          plant.add('flower', 0, orient(fp, V3(o2.x, -0.45, o2.z), UP, rng() * TAU, rng.range(0.95, 1.3)), new THREE.Color(1, 1, 1));
        }
      } else if (season === 'verano') {
        plant.add('flower', 0, orient(alongPath(pts, 0.78).p, V3(o2.x, -0.5, o2.z), UP, rng() * TAU, 1), new THREE.Color(1, 1, 1));
      }
    }
  }
  if (season === 'primavera') {
    for (let i = 0; i < forks.length; i++) {
      const f = forks[i];
      const fp = V3().copy(f.p).addScaledVector(f.out, 0.028 * S).add(V3(0, -0.01 * S, 0));
      plant.add('flower', 0, orient(fp, V3(f.out.x, -0.5, f.out.z), UP, rng() * TAU, rng.range(1.0, 1.32)), new THREE.Color(1, 1, 1));
    }
  } else if (season !== 'invierno') {
    for (let i = 0; i < forks.length; i++) {
      const f = forks[i];
      const poolK = kinds[i % kinds.length];
      const pos = V3().copy(f.p).addScaledVector(f.out, 0.032 * S).add(V3(0, -0.015 * S, 0));
      const sc = rng.range(0.86, 1.14) * S;
      plant.add(poolK, 0, orient(pos, V3(f.out.x * 0.25, 1, f.out.z * 0.25), V3(1, 0, 0), rng() * TAU, sc), new THREE.Color(1, 1, 1));
    }
  }
}

/* ---------- 3. Berenjena (Solanum melongena — Eggplant) ---------- */
function growEggplant(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.9 * S;
  addSoilMound(C, 0.42 * S, 0.4 * S, 0.06 * S);

  /* rich dusty purple-brown eggplant stems (no chalky sheen!) */
  const stemB = plant.wood('stem', makeMaterial({
    map: barkTexture('smooth').map, normal: barkTexture('smooth').normal, rough: 0.88,
    treeH: H, side: THREE.FrontSide, groundAO: 0.5, groundAOH: 0.14,
  }));
  const stemCol = rgb('#3c3038');

  const leafPal = { primavera: ['#3c6626', '#4a7430'], verano: ['#2a501d', '#345c24', '#234418'], otono: ['#4c5822', '#6a6624'], invierno: ['#54482a'] }[season];
  /* broad smoothly undulating (sinuate) velvety eggplant leaves per Solanum melongena anatomy */
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    tube(B, [V3(), V3(0, 0.048 * S, 0.008)], [0.004 * S, 0.003 * S], 4, { color: () => rgb('#423640') });
    blade(B, orient(V3(0, 0.044 * S, 0.008), V3(0, 1, -0.08), V3(0, 0, 1)), {
      len: 0.23 * S, wid: 0.165 * S, seg: 14, cross: 3, prof: PROFILE.sinuate, fold: 0.22, curl: 0.62 + rng.jit(0.28), wave: 0.08, phase: rng() * TAU,
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('pinnate', H, { rough: 0.88, sheen: 0.12, sheenRough: 0.82, sheenColor: 0x3b582e, trans: 0.55, flutter: 0.03, normalScale: 1.05 }));

  /* mirror-glossy midnight-aubergine teardrop eggplant + thick clasping green calyx hood */
  const eggTex = fruitTexture('eggplant');
  const eggProf = [
    [0.001, -0.195], [0.022, -0.193], [0.044, -0.174], [0.052, -0.142],
    [0.047, -0.102], [0.038, -0.062], [0.028, -0.028], [0.017, -0.006], [0.006, 0],
  ];
  const eggB = new Builder();
  sculptLathe(eggB, new THREE.Matrix4(), eggProf, C.detail === 'baja' ? 16 : 26, {
    rFn: (a, v) => 1 + Math.sin(a * 2 + v * 3) * 0.04 * Math.sin(v * Math.PI),
    offFn: (a, v) => [Math.sin((1 - v) * Math.PI) * 0.009, 0],
  });
  const eggGeo = eggB.build(); eggGeo.userData.fruits = 1;
  plant.pool('fruit', [eggGeo], makeMaterial({
    map: eggTex.map, normal: eggTex.normal, roughMap: eggTex.rough, rough: 1.0, normalScale: 0.45,
    clearcoat: 0.96, clearcoatRough: 0.06, treeH: H, side: THREE.FrontSide, env: 1.25, groundAO: 0.12,
  }));

  /* fleshy dark sage-green clasping calyx hood */
  const calB = new Builder();
  tube(calB, [V3(0, 0.045, 0), V3(0.01, 0.024, 0), V3(0, -0.004, 0)], [0.007, 0.0065, 0.009], 6, { color: () => rgb('#354c20') });
  sculptLathe(calB, new THREE.Matrix4(), [[0.008, 0.004], [0.02, -0.006], [0.033, -0.028], [0.036, -0.042]], 14, { col: rgb('#3d5424') });
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blade(calB, orient(V3(Math.cos(a) * 0.025, -0.022, Math.sin(a) * 0.025), V3(Math.cos(a) * 0.42, -1, Math.sin(a) * 0.42), UP), {
      len: 0.052, wid: 0.022, seg: 4, prof: PROFILE.lance, curl: -0.25, color: rgb('#405826'),
    });
  }
  plant.pool('calyx', [calB.build()], makeMaterial({ rough: 0.78, treeH: H, side: THREE.DoubleSide }));

  /* violet star blossoms */
  const flB = new Builder();
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blade(flB, orient(V3(), V3(Math.cos(a), 0.15, Math.sin(a)), UP), { len: 0.028 * S, wid: 0.023 * S, seg: 4, prof: PROFILE.ovate, cup: 0.25, color: rgb('#8852c4') });
  }
  lathe(flB, new THREE.Matrix4(), [[0.005 * S, 0], [0.004 * S, 0.011 * S], [0.001, 0.015 * S]], 6, rgb('#f4c418'), 1);
  const flGeo = flB.build(); flGeo.userData.flowers = 1;
  plant.pool('flower', [flGeo], makeMaterial({ rough: 0.65, treeH: H, trans: 0.55, side: THREE.DoubleSide }));

  const nBr = Math.round(lerp(5, 7, clamp((C.density - 0.3) / 1.2)));
  const top0 = V3(0, 0.2 * S, 0);
  tube(stemB, [V3(0, 0.03 * S, 0), top0], [0.022 * S, 0.017 * S], 9, { cap: true, color: () => stemCol });
  for (let i = 0; i < nBr; i++) {
    const a = i / nBr * TAU + rng.jit(0.35), out = V3(Math.cos(a), 0, Math.sin(a));
    const end = V3().copy(top0).addScaledVector(out, rng.range(0.28, 0.44) * S).add(V3(0, rng.range(0.4, 0.62) * S, 0));
    const pts = bezier3(top0, V3().copy(top0).addScaledVector(out, 0.15 * S).add(V3(0, 0.22 * S, 0)), V3().copy(end).add(V3(0, -0.08 * S, 0)), end, 10);
    tube(stemB, pts, pts.map((_, k) => lerp(0.013, 0.005, k / 10) * S), 7, { cap: true, color: () => stemCol });
    const nl = Math.round(11 * clamp(C.density, 0.5, 1.4));
    for (let k = 0; k < nl; k++) {
      const u = lerp(0.14, 0.98, k / nl), sp = alongPath(pts, u);
      const la = a + k * GOLDEN;
      plant.add('leaf', rng.int(0, 3), orient(sp.p, V3(Math.cos(la), rng.range(-0.08, 0.5) - C.droop * 0.4, Math.sin(la)), UP, rng.jit(0.35), rng.range(0.76, 1.22)), lin(rng.pick(leafPal)).multiplyScalar(1.3));
    }
    if (season === 'primavera') {
      for (const uF of [0.42, 0.64, 0.84]) {
        const fa = a + (uF - 0.6) * 1.4 + rng.jit(0.4);
        const fd = V3(Math.cos(fa), 0, Math.sin(fa));
        const fp = alongPath(pts, uF).p.addScaledVector(fd, 0.05 * S);
        plant.add('flower', 0, orient(fp, V3(fd.x, -0.25, fd.z), UP, rng() * TAU, rng.range(0.95, 1.32)), new THREE.Color(1, 1, 1));
      }
    } else if (season !== 'invierno') {
      const fSpot = alongPath(pts, rng.range(0.36, 0.6)).p;
      if (i % 2 === 0) {
        const fp = alongPath(pts, 0.78).p.addScaledVector(out, 0.05 * S);
        plant.add('flower', 0, orient(fp, V3(out.x, -0.35, out.z), UP, rng() * TAU, 1), new THREE.Color(1, 1, 1));
      }
      const pos = V3().copy(fSpot).addScaledVector(out, 0.042 * S).add(V3(0, -0.02 * S, 0));
      const sc = rng.range(0.86, 1.16) * S;
      const M = orient(pos, V3(out.x * 0.24, 1, out.z * 0.24), V3(1, 0, 0), rng() * TAU, sc);
      plant.add('fruit', 0, M, new THREE.Color(1, 1, 1));
      plant.add('calyx', 0, M, new THREE.Color(1, 1, 1));
    }
  }
}

/* ---------- 4. Calabaza (Cucurbita maxima — Ribbed Pumpkin on Sprawling Vine) ---------- */
/* Soft rounded 5-lobed broad cucurbit pumpkin leaf outline */
const PUMPKIN_PTS = [
  [-180, 0.14], [-152, 0.48], [-126, 0.76], [-98, 0.84], [-74, 0.7], [-58, 0.88],
  [-38, 0.92], [-22, 0.78], [-10, 0.95], [0, 1.0], [10, 0.95], [22, 0.78],
  [38, 0.92], [58, 0.88], [74, 0.7], [98, 0.84], [126, 0.76], [152, 0.48], [180, 0.14],
];

function growPumpkin(C) {
  const { plant, rng, season } = C;
  const S = C.size;
  addSoilMound(C, 0.72 * S, 0.66 * S, 0.048 * S);

  const pTex = fruitTexture('pumpkin');
  const pumpB = plant.wood('pumpkin', makeMaterial({
    map: pTex.map, normal: pTex.normal, roughMap: pTex.rough, rough: 1.0, normalScale: 1.45,
    clearcoat: 0.22, clearcoatRough: 0.36, treeH: 1.5, side: THREE.FrontSide, env: 0.88, groundAO: 0.55, groundAOH: 0.14,
  }));
  const stemB = plant.wood('vine', makeMaterial({
    map: barkTexture('oak').map, normal: barkTexture('oak').normal, roughMap: barkTexture('oak').rough, rough: 1.0,
    treeH: 1.5, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.1,
  }));

  const addOnePumpkin = (pos, rad, h, rotY, bP = 0.56) => {
    const ribs = 12, sides = C.detail === 'baja' ? 28 : 54, seed = rng() * 30;
    const prof = [
      [0.001, h * 0.1], [rad * 0.38, 0.004], [rad * 0.78, h * 0.12], [rad * 0.98, h * 0.36],
      [rad, h * 0.54], [rad * 0.92, h * 0.76], [rad * 0.68, h * 0.94], [rad * 0.32, h * 0.99], [rad * 0.12, h * 0.86], [0.001, h * 0.82],
    ];
    const M = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(UP, rotY), V3(1, 1, 1));
    const pStart = pumpB.count;
    sculptLathe(pumpB, M, prof, sides, {
      uvU: 2, uvV: 1,
      rFn: (a, v) => {
        const lobe = Math.abs(Math.sin(a * ribs * 0.5));
        const asym = (noise3(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5, v * 2) - 0.5) * 0.12 * C.chaos;
        return 1 + (lobe - 0.5) * 0.18 * Math.sin(v * Math.PI) + asym;
      },
      yFn: (a, v) => Math.abs(Math.sin(a * ribs * 0.5)) * h * 0.045 * smooth(0.4, 0.95, v),
      col: season === 'primavera' ? rgb('#86a438') : WHITE,
    });
    pumpB.tagSprout(pStart, bP, V3().copy(pos).add(V3(0, h * 0.1, 0)));
    const pedBase = V3().copy(pos).add(V3(0, h * 0.84, 0));
    const pedPts = bezier3(pedBase, V3().copy(pedBase).add(V3(0.01, h * 0.2, 0)), V3().copy(pedBase).add(V3(0.045 * S, h * 0.36, 0.02 * S)), V3().copy(pedBase).add(V3(0.095 * S, h * 0.42, 0.04 * S)), 10);
    tube(stemB, pedPts, pedPts.map((_, k) => lerp(rad * 0.17, rad * 0.065, Math.pow(k / 10, 0.55))), 10, {
      cap: true, uRep: 1, vScale: 0.2, birth: [bP + 0.04, bP + 0.18], shape: (a) => 1 + Math.cos(a * 5) * 0.22, color: () => rgb('#525e22'),
    });
    plant.info.fruits++;
  };

  if (season !== 'primavera') {
    addOnePumpkin(V3(-0.04 * S, 0.02 * S, 0.03 * S), 0.235 * S, 0.275 * S, rng() * TAU, 0.56);
    if (C.density > 0.72) {
      addOnePumpkin(V3(0.35 * S, 0.015 * S, -0.14 * S), 0.16 * S, 0.19 * S, rng() * TAU, 0.68);
    }
  }

  /* rich emerald rounded broad pumpkin leaves (no milky sheen) */
  const leafPal = { primavera: ['#467e20', '#548c28'], verano: ['#2b5e18', '#366c1e', '#234e14'], otono: ['#4a681e', '#6d7220', '#38581a'], invierno: ['#5c4c24'] }[season];
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    palmate(B, new THREE.Matrix4(), { len: 0.34 * S, pts: PUMPKIN_PTS, droop: -0.26, fold: 0.18 });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('cucurbit', 1.2, { rough: 0.88, trans: 0.62, flutter: 0.03, normalScale: 1.2 }));

  /* vivid golden-orange trumpet squash blossoms */
  const flTex = petalTexture('calabaza', [[0, '#c85c04'], [0.45, '#f2980c'], [1, '#ffc41c']], 'rgba(170,70,0,0.22)');
  const flB = new Builder();
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blade(flB, orient(V3(Math.cos(a) * 0.008, 0.01, Math.sin(a) * 0.008), V3(Math.cos(a) * 0.52, 1, Math.sin(a) * 0.52), UP), {
      len: 0.095 * S, wid: 0.064 * S, seg: 5, cross: 2, prof: PROFILE.ovate, cup: 0.35, curl: -0.45,
    });
  }
  const flGeo = flB.build(); flGeo.userData.flowers = 1;
  plant.pool('flower', [flGeo], makeMaterial({ map: flTex.map, normal: flTex.normal, roughMap: flTex.rough, rough: 1.0, treeH: 1.2, trans: 0.72, transTint: new THREE.Color(1.4, 0.75, 0.15), side: THREE.DoubleSide }));

  /* lush sprawling pumpkin vines with curved petioles, tendrils & squash blossoms */
  const nVines = Math.round(lerp(4, 6, clamp((C.density - 0.3) / 1.2)));
  const vineCol = rgb(season === 'invierno' ? '#68562c' : '#3a621c');
  for (let v = 0; v < nVines; v++) {
    const a = v / nVines * TAU + rng.jit(0.35);
    const len = rng.range(0.68, 1.08) * S;
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, ang = a + Math.sin(t * 3.2 + v) * 0.42 * C.chaos;
      pts.push(V3(Math.cos(ang) * (0.16 * S + t * len), 0.028 * S + Math.sin(t * Math.PI) * 0.02 * S, Math.sin(ang) * (0.16 * S + t * len)));
    }
    tube(stemB, pts, pts.map((_, k) => lerp(0.014, 0.0055, k / 12) * S), 6, { cap: true, color: () => vineCol });
    const nl = C.detail === 'baja' ? 6 : 10;
    for (let k = 1; k <= nl; k++) {
      const u = k / (nl + 0.4), sp = alongPath(pts, u);
      const sideA = a + (k % 2 ? 1 : -1) * rng.range(0.5, 1.3);
      const petH = rng.range(0.16, 0.34) * S * (1 - u * 0.25);
      const pTop = V3().copy(sp.p).add(V3(Math.cos(sideA) * 0.1 * S, petH, Math.sin(sideA) * 0.1 * S));
      const pPts = bezier3(sp.p, V3().copy(sp.p).add(V3(0, petH * 0.6, 0)), V3().copy(pTop).add(V3(-Math.cos(sideA) * 0.04 * S, 0.05 * S, -Math.sin(sideA) * 0.04 * S)), pTop, 6);
      tube(stemB, pPts, pPts.map((_, q) => lerp(0.0075, 0.0042, q / 6) * S), 5, { color: () => vineCol });
      if (season !== 'invierno' || rng() < 0.25) {
        const out = V3(Math.cos(sideA), rng.range(0.05, 0.35), Math.sin(sideA)).normalize();
        plant.add('leaf', rng.int(0, 3), orient(pTop, out, UP, rng.jit(0.4), rng.range(0.76, 1.2)), lin(rng.pick(leafPal)).multiplyScalar(1.32));
      }
      if (C.detail !== 'baja' && k % 3 === 0) {
        const tPts = [], tDir = V3(rng.jit(1), 0.45, rng.jit(1)).normalize();
        const tSide = V3().crossVectors(tDir, UP).normalize(), tUp = V3().crossVectors(tSide, tDir).normalize();
        for (let q = 0; q <= 16; q++) {
          const fq = q / 16, r = 0.012 * S * smooth(0.2, 0.6, fq);
          tPts.push(V3().copy(sp.p).addScaledVector(tDir, fq * 0.12 * S).addScaledVector(tSide, Math.cos(fq * TAU * 3) * r).addScaledVector(tUp, Math.sin(fq * TAU * 3) * r));
        }
        tube(stemB, tPts, tPts.map(() => 0.0018 * S), 3, { color: () => vineCol });
      }
      if (season === 'primavera' ? (k % 2 === 0) : (season !== 'invierno' && k === 2)) {
        const fPos = V3().copy(sp.p).add(V3(Math.cos(sideA) * 0.05 * S, rng.range(0.11, 0.18) * S, Math.sin(sideA) * 0.05 * S));
        tube(stemB, [sp.p, fPos], [0.005 * S, 0.004 * S], 4, { color: () => vineCol });
        plant.add('flower', 0, orient(fPos, V3(Math.cos(sideA) * 0.35, 1, Math.sin(sideA) * 0.35), V3(1, 0, 0), rng() * TAU, rng.range(0.9, 1.25)), new THREE.Color(1, 1, 1));
      }
    }
  }
}

/* ---------- 5. Zanahoria (Daucus carota — Carrots in Soil Ridge + Harvested Whole Root) ---------- */
function growCarrot(C) {
  const { plant, rng, season } = C;
  const S = C.size;
  addSoilMound(C, 0.44 * S, 0.25 * S, 0.075 * S);

  const carTex = fruitTexture('carrot');
  const rootB = plant.wood('carrot', makeMaterial({
    map: carTex.map, normal: carTex.normal, roughMap: carTex.rough, rough: 1.0, normalScale: 1.55,
    treeH: 1.0, side: THREE.FrontSide, env: 0.78, groundAO: 0.48, groundAOH: 0.09,
  }));
  const stemB = plant.wood('stems', makeMaterial({ rough: 0.72, treeH: 1.0, side: THREE.FrontSide }));

  /* delicate finely-divided feathery bipinnate emerald carrot fronds */
  const leafPal = { primavera: ['#4b9422', '#5ca42a'], verano: ['#2d7218', '#3a821f', '#246214'], otono: ['#5c7820', '#847a22', '#3c681a'], invierno: ['#605626'] }[season];
  const frondGeos = Array.from({ length: 4 }, () => makeCompoundLeaf(rng, {
    len: 0.27 * S, pairs: C.detail === 'baja' ? 7 : 11, leafLen: 0.056 * S, leafWid: 0.015 * S, arch: 0.52, prof: PROFILE.pinna, seg: 5, stemR: 0.0024 * S, curl: 0.65,
  }));
  plant.pool('leaf', frondGeos, leafMaterial('pinnate', 1.0, { rough: 0.78, trans: 0.88, flutter: 0.07, normalScale: 0.7 }));

  const addCarrotRoot = (M, len, rad) => {
    const prof = [
      [0.001, -len], [rad * 0.14, -len * 0.92], [rad * 0.34, -len * 0.72],
      [rad * 0.62, -len * 0.45], [rad * 0.88, -len * 0.18], [rad, -len * 0.04],
      [rad * 0.86, 0], [rad * 0.42, 0.006 * S], [0.001, 0.004 * S],
    ];
    const seed = rng() * 30;
    sculptLathe(rootB, M, prof, C.detail === 'baja' ? 14 : 24, {
      uvU: 1.5, uvV: 1.5,
      rFn: (a, v) => 1 + (noise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, v * 5) - 0.5) * 0.12,
      offFn: (a, v) => [Math.sin(v * 3.5 + seed) * rad * 0.2 * (1 - v), Math.cos(v * 3 + seed) * rad * 0.16 * (1 - v)],
    });
    plant.info.fruits++;
  };

  /* 6-9 carrots peeking their shoulders out of the dark cloddy garden soil ridge */
  const nCarrots = Math.round(lerp(5, 9, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nCarrots; i++) {
    const t = nCarrots === 1 ? 0.5 : i / (nCarrots - 1);
    const x = lerp(-0.27, 0.27, t) * S + rng.jit(0.025 * S);
    const z = rng.jit(0.055 * S) - 0.025 * S;
    const len = rng.range(0.16, 0.22) * S, rad = rng.range(0.02, 0.03) * S;
    const crownY = 0.082 * S + rng.range(0.015, 0.032) * S;
    const pos = V3(x, crownY, z);
    const dir = V3(rng.jit(0.14), 1, rng.jit(0.14)).normalize();
    addCarrotRoot(orient(pos, dir, V3(1, 0, 0), rng() * TAU), len, rad);

    const nFr = C.detail === 'baja' ? 6 : 10;
    for (let f = 0; f < nFr; f++) {
      const fa = f / nFr * TAU + rng.jit(0.35), tilt = rng.range(0.25, 0.8) + C.droop * 0.25;
      const fd = V3(Math.cos(fa) * tilt, 1, Math.sin(fa) * tilt).normalize();
      plant.add('leaf', rng.int(0, 3), orient(V3().copy(pos).add(V3(0, 0.004 * S, 0)), fd, UP, rng.jit(0.35), rng.range(0.7, 1.15)), lin(rng.pick(leafPal)).multiplyScalar(1.3));
    }
  }

  /* 2 freshly pulled whole carrots resting cleanly on top of the front soil with wispy lateral rootlets */
  const pulled = [
    { base: V3(-0.04 * S, 0.056 * S, 0.21 * S), dir: V3(-0.92, 0.06, 0.38).normalize(), len: 0.22 * S, rad: 0.03 * S },
    { base: V3(0.06 * S, 0.044 * S, 0.27 * S), dir: V3(-0.78, 0.08, 0.62).normalize(), len: 0.19 * S, rad: 0.025 * S },
  ];
  for (const pc of pulled) {
    addCarrotRoot(orient(pc.base, pc.dir, UP, rng() * TAU), pc.len, pc.rad);
    const tipP = V3().copy(pc.base).addScaledVector(pc.dir, -pc.len);
    tube(stemB, [tipP, V3().copy(tipP).addScaledVector(pc.dir, -0.045 * S).add(V3(0, -0.006 * S, 0.015 * S))], [0.0028 * S, 0.0006 * S], 4, { color: () => rgb('#d87830') });
    for (let rl = 0; rl < 5; rl++) {
      const f = rng.range(0.3, 0.85), p0 = V3().copy(pc.base).addScaledVector(pc.dir, -pc.len * f);
      const out = V3(rng.jit(1), rng.range(-0.3, 0.4), rng.jit(1)).normalize();
      tube(stemB, [p0, V3().copy(p0).addScaledVector(out, 0.026 * S)], [0.0011 * S, 0.0003 * S], 3, { color: () => rgb('#c88a54') });
    }
    for (let f = 0; f < 8; f++) {
      const fa = f / 8 * TAU;
      const fd = V3().copy(pc.dir).add(V3(rng.jit(0.22), 0.3 + Math.sin(fa) * 0.28, Math.cos(fa) * 0.35)).normalize();
      plant.add('leaf', rng.int(0, 3), orient(pc.base, fd, UP, rng.jit(0.4), rng.range(0.62, 0.92)), lin(rng.pick(leafPal)).multiplyScalar(1.28));
    }
  }

  /* Spring flowering stage (Daucus carota): tall slender stalks crowned with lacy white compound umbels */
  if (season === 'primavera') {
    const umbB = new Builder();
    const nFl = C.detail === 'baja' ? 14 : 26;
    for (let k = 0; k < nFl; k++) {
      const r = Math.sqrt((k + 0.5) / nFl) * 0.042 * S;
      const a = k * GOLDEN;
      const y = 0.008 * S * (1 - (r / (0.042 * S)) ** 2 * 0.65);
      const px = Math.cos(a) * r, pz = Math.sin(a) * r;
      if (k % 2 === 0) tube(umbB, [V3(0, -0.012 * S, 0), V3(px, y - 0.002 * S, pz)], [0.0009 * S, 0.0005 * S], 3, { color: () => rgb('#4a7c24') });
      const fCol = k === 0 ? rgb('#6e1e38') : rgb('#f7f6ec');
      for (let p = 0; p < 5; p++) {
        const pa = p / 5 * TAU + a;
        blade(umbB, orient(V3(px, y, pz), V3(Math.cos(pa), 0.18, Math.sin(pa)), UP), { len: 0.0068 * S, wid: 0.0046 * S, seg: 2, prof: PROFILE.obovate, color: fCol });
      }
    }
    const umbGeo = umbB.build(); umbGeo.userData.flowers = nFl;
    plant.pool('flower', [umbGeo], makeMaterial({ rough: 0.65, treeH: 1.0, trans: 0.55, flutter: 0.05, side: THREE.DoubleSide }));
    const nStalks = Math.min(nCarrots, C.detail === 'baja' ? 3 : 5);
    for (let i = 0; i < nStalks; i++) {
      const t = nStalks === 1 ? 0.5 : i / (nStalks - 1);
      const p0 = V3(lerp(-0.22, 0.22, t) * S, 0.09 * S, rng.jit(0.04 * S));
      const hSt = rng.range(0.36, 0.54) * S;
      const top = V3(p0.x + rng.jit(0.08 * S), p0.y + hSt, p0.z + rng.jit(0.07 * S));
      const sPts = bezier3(p0, V3().copy(p0).lerp(top, 0.35).add(V3(rng.jit(0.03 * S), 0, rng.jit(0.03 * S))), V3().copy(p0).lerp(top, 0.72), top, 8);
      tube(stemB, sPts, sPts.map((_, q) => lerp(0.0045, 0.0022, q / 8) * S), 5, { birth: [0.35, 0.65], color: () => rgb('#3f761c') });
      plant.add('flower', 0, orient(top, V3(rng.jit(0.18), 1, rng.jit(0.18)), V3(1, 0, 0), rng() * TAU, rng.range(0.9, 1.25)), new THREE.Color(1, 1, 1));
      /* secondary lateral umbel */
      const mid = alongPath(sPts, 0.62).p;
      const sa = rng() * TAU;
      const subTop = V3(mid.x + Math.cos(sa) * 0.075 * S, mid.y + 0.11 * S, mid.z + Math.sin(sa) * 0.075 * S);
      tube(stemB, [mid, subTop], [0.0024 * S, 0.0014 * S], 4, { birth: [0.48, 0.68], color: () => rgb('#488222') });
      plant.add('flower', 0, orient(subTop, V3(Math.cos(sa) * 0.25, 1, Math.sin(sa) * 0.25), V3(1, 0, 0), rng() * TAU, rng.range(0.62, 0.82)), new THREE.Color(1, 1, 1));
    }
  }
}

/* ---------- 6. Repollo / Col (Brassica oleracea — Smooth Sculpted Savoy Cabbage) ---------- */
function makeCabbageLeaf(B, M, o) {
  const seg = o.seg || 14, half = o.half || 6, start = B.count, i0 = B.i.length;
  const seed = o.seed || 0;
  for (let j = 0; j <= seg; j++) {
    const v = j / seg; /* 0 = base, 1 = smooth rounded outer margin */
    const w = o.wid * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.68) * 0.96), 0.58) * 0.5 + 0.004;
    const ang = o.cupY * v;
    const yy = Math.abs(o.cupY) < 1e-3 ? v * o.len : Math.sin(ang) / o.cupY * o.len;
    const zz = Math.abs(o.cupY) < 1e-3 ? 0 : (1 - Math.cos(ang)) / o.cupY * o.len;
    for (let s = -half; s <= half; s++) {
      const f = s / half, x = f * w;
      /* smooth rounded dome tip + natural curved transverse cup + soft savoy edge undulation */
      const tipRound = (1 - f * f) * 0.06 * o.len * smooth(0.55, 1.0, v);
      const bowl = (1 - f * f) * w * o.cupX + (o.edgeCurl || 0) * Math.pow(v, 2.3) * o.len;
      const ruffle = Math.sin(f * 4.2 + seed) * o.ruffle * o.len * smooth(0.55, 1.0, v) * (0.4 + 0.6 * Math.abs(f));
      const blister = (noise3(f * 2.5 + seed, v * 3.5, seed) - 0.5) * o.len * 0.032 * smooth(0.15, 0.9, v);
      const rib = (1 - smooth(0, 0.14, Math.abs(f))) * (1 - v * 0.65) * 0.009;
      _d.set(x, yy + tipRound, zz - bowl + ruffle + blister - rib).applyMatrix4(M);
      B.vert(_d, 0.5 + f * 0.48, v, o.color);
    }
  }
  const row = half * 2 + 1;
  for (let j = 0; j < seg; j++) for (let i = 0; i < row - 1; i++) {
    const a = start + j * row + i, b = a + 1, c = a + row, d = c + 1;
    B.tri(a, b, c); B.tri(b, d, c);
  }
  B.normals(i0);
}

function growCabbage(C) {
  const { plant, rng, season } = C;
  const S = C.size;
  addSoilMound(C, 0.5 * S, 0.48 * S, 0.044 * S);

  const cTex = leafTexture('brassica');
  const leafB = plant.wood('cabbage', makeMaterial({
    map: cTex.map, normal: cTex.normal, roughMap: cTex.rough, rough: 1.0, normalScale: 1.4,
    sheen: 0.16, sheenRough: 0.74, sheenColor: 0x82b090,
    trans: 0.34, transTint: new THREE.Color(0.85, 1.2, 0.45),
    treeH: 1.0, side: THREE.DoubleSide, env: 0.85, groundAO: 0.5, groundAOH: 0.1,
  }));

  const addHead = (center, sc, bBase = 0.05) => {
    const layers = C.detail === 'baja' ? 5 : 7;
    const baseR = 0.082 * sc;
    /* dense pale central heart sphere */
    const hStart = leafB.count;
    sculptLathe(leafB, new THREE.Matrix4().makeTranslation(center.x, center.y + baseR * 0.88, center.z), [
      [0.001, -baseR], [baseR * 0.68, -baseR * 0.75], [baseR * 0.98, -baseR * 0.2],
      [baseR * 0.96, baseR * 0.35], [baseR * 0.64, baseR * 0.82], [0.001, baseR * 0.98],
    ], 22, { col: rgb('#d8e8a8') });
    leafB.tagSprout(hStart, bBase, center);

    let az = rng() * TAU;
    for (let l = 0; l < layers; l++) {
      const f = l / Math.max(1, layers - 1);
      const n = Math.round(lerp(4, 7, f));
      const tint = f < 0.32 ? rgb('#d4e6a4') : f < 0.68 ? rgb('#9cc482') : (season === 'otono' || season === 'invierno' ? rgb('#708c68') : rgb('#6e9a6c'));
      for (let i = 0; i < n; i++) {
        az += GOLDEN + rng.jit(0.18);
        const r = baseR * lerp(0.84, 1.24, f);
        const tilt = lerp(0.24, 1.15, Math.pow(f, 1.15)) + C.droop * 0.16 * f;
        const pos = V3(center.x + Math.cos(az) * r, center.y + lerp(0.04, 0.015, f) * sc, center.z + Math.sin(az) * r);
        const dir = V3(Math.cos(az) * Math.sin(tilt), Math.cos(tilt), Math.sin(az) * Math.sin(tilt)).normalize();
        const face = V3(-Math.cos(az), 0.3, -Math.sin(az)).normalize();
        const lStart = leafB.count;
        makeCabbageLeaf(leafB, orient(pos, dir, face, rng.jit(0.1)), {
          len: lerp(0.16, 0.29, f) * sc * rng.range(0.92, 1.08),
          wid: lerp(0.18, 0.33, f) * sc * rng.range(0.92, 1.08),
          cupY: lerp(1.65, -0.35, Math.pow(f, 1.28)),
          cupX: lerp(0.68, 0.32, f),
          edgeCurl: f > 0.58 ? -0.14 : 0.05,
          ruffle: lerp(0.015, 0.055, f) * (0.6 + C.chaos * 0.4),
          seg: C.detail === 'baja' ? 8 : 14, half: C.detail === 'baja' ? 3 : 6,
          seed: rng() * 50, color: tint,
        });
        leafB.tagSprout(lStart, clamp(bBase + lerp(0.06, 0.66, f) + i * 0.015, 0.06, 0.84), center);
        plant.info.leaves++;
      }
    }
    plant.info.fruits++;
  };

  addHead(V3(0, 0.03 * S, 0), S, 0.05);
  if (C.density > 0.9) {
    addHead(V3(0.36 * S, 0.018 * S, -0.22 * S), S * 0.68, 0.16);
  }

  /* Spring flowering stage (Brassica oleracea): bolting floral raceme with 4-petal yellow cruciform blossoms */
  if (season === 'primavera') {
    const flB = new Builder();
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + 0.4;
      blade(flB, orient(V3(0, 0, 0), V3(Math.cos(a), 0.22, Math.sin(a)), UP), { len: 0.014 * S, wid: 0.0085 * S, seg: 2, prof: PROFILE.obovate, cup: 0.18, color: rgb('#f6d224') });
    }
    lathe(flB, new THREE.Matrix4(), [[0.0022 * S, 0], [0.0018 * S, 0.004 * S], [0.0005, 0.006 * S]], 5, rgb('#9ea81e'), 1);
    const flGeo = flB.build(); flGeo.userData.flowers = 1;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.58, treeH: 1.0, trans: 0.6, flutter: 0.04, side: THREE.DoubleSide }));
    const boltB = plant.wood('stalk', makeMaterial({ rough: 0.72, treeH: 1.0, side: THREE.FrontSide }));
    const boltCol = rgb('#6c9450');
    const nRac = C.detail === 'baja' ? 3 : 5;
    for (let r = 0; r < nRac; r++) {
      const a = r * GOLDEN + rng.jit(0.3);
      const isMain = r === 0;
      const p0 = V3(isMain ? 0 : Math.cos(a) * 0.04 * S, 0.18 * S, isMain ? 0 : Math.sin(a) * 0.04 * S);
      const hR = (isMain ? 0.36 : rng.range(0.22, 0.32)) * S;
      const spread = isMain ? 0.02 * S : rng.range(0.08, 0.16) * S;
      const p3 = V3(p0.x + Math.cos(a) * spread, p0.y + hR, p0.z + Math.sin(a) * spread);
      const pts = bezier3(p0, V3().copy(p0).lerp(p3, 0.38).add(V3(0, 0.04 * S, 0)), V3().copy(p0).lerp(p3, 0.72), p3, 8);
      tube(boltB, pts, pts.map((_, q) => lerp(isMain ? 0.009 : 0.0055, 0.0022, q / 8) * S), 6, { cap: true, birth: [0.42, 0.68], color: () => boltCol });
      const nf = isMain ? 16 : 10;
      for (let f = 0; f < nf; f++) {
        const u = lerp(0.38, 1.0, f / Math.max(1, nf - 1));
        const sp = alongPath(pts, u);
        const fa = a + f * GOLDEN;
        const fd = V3(Math.cos(fa) * 0.75, 0.65, Math.sin(fa) * 0.75).normalize();
        const fp = V3().copy(sp.p).addScaledVector(fd, 0.018 * S);
        plant.add('flower', 0, orient(fp, fd, UP, rng() * TAU, rng.range(0.85, 1.2)), new THREE.Color(1, 1, 1), clamp(0.62 + u * 0.2, 0.6, 0.85));
      }
    }
  }
}

/* ---------- 7. Brócoli (Brassica oleracea var. italica) ---------- */
function growBroccoli(C) {
  const { plant, rng, season } = C;
  const S = C.size;
  addSoilMound(C, 0.42 * S, 0.4 * S, 0.048 * S);

  const stalkB = plant.wood('stalk', makeMaterial({
    map: barkTexture('cane').map, normal: barkTexture('cane').normal, rough: 0.72,
    treeH: 1.0, side: THREE.FrontSide, groundAO: 0.52, groundAOH: 0.1,
  }));
  const stalkCol = rgb('#7fa060');
  const mainH = 0.22 * S;
  tube(stalkB, [V3(0, 0.02 * S, 0), V3(rng.jit(0.01), mainH * 0.5, rng.jit(0.01)), V3(0, mainH, 0)], [0.036 * S, 0.032 * S, 0.028 * S], 14, { cap: true, color: () => stalkCol });

  /* authentic Brassica oleracea var. italica: gracefully arching deeply-lobed pinnatifid waxy blue-green leaves */
  const cTex = leafTexture('brassica');
  const leafB = plant.wood('leaves', makeMaterial({
    map: cTex.map, normal: cTex.normal, roughMap: cTex.rough, rough: 1.0, normalScale: 1.35,
    sheen: 0.16, sheenRough: 0.76, sheenColor: 0x709a90, trans: 0.42,
    treeH: 1.0, side: THREE.DoubleSide, env: 0.85, groundAO: 0.42, groundAOH: 0.1,
  }));
  const nLeaves = Math.round(lerp(9, 14, clamp((C.density - 0.3) / 1.2)));
  let az = rng() * TAU;
  for (let i = 0; i < nLeaves; i++) {
    const f = i / Math.max(1, nLeaves - 1);
    az += GOLDEN + rng.jit(0.25);
    const y0 = lerp(0.05, mainH * 0.84, f);
    const out = V3(Math.cos(az), 0, Math.sin(az));
    const petEnd = V3(out.x * 0.08 * S, y0 + 0.055 * S, out.z * 0.08 * S);
    tube(stalkB, [V3(out.x * 0.025 * S, y0, out.z * 0.025 * S), petEnd], [0.008 * S, 0.0055 * S], 6, { color: () => rgb('#8caa74') });
    const tilt = lerp(1.12, 0.56, f) + C.droop * 0.25;
    const dir = V3(out.x * Math.sin(tilt), Math.cos(tilt), out.z * Math.sin(tilt)).normalize();
    blade(leafB, orient(petEnd, dir, V3(-out.x, 0.45, -out.z), rng.jit(0.2)), {
      len: lerp(0.36, 0.25, f) * S * rng.range(0.9, 1.1),
      wid: lerp(0.18, 0.13, f) * S * rng.range(0.9, 1.1),
      seg: C.detail === 'baja' ? 8 : 14, cross: C.detail === 'baja' ? 2 : 4,
      prof: PROFILE.pinnatifid, fold: 0.26, cup: -0.22, curl: lerp(0.95, 0.42, f), wave: 0.14, waveF: 2.5, phase: rng() * TAU,
      color: season === 'invierno' ? rgb('#527458') : rgb('#46745a'),
    });
    plant.info.leaves++;
  }

  /* dense cohesive fractal domed broccoli floret head */
  const bTex = fruitTexture('broccoli');
  const headB = plant.wood('head', makeMaterial({
    map: bTex.map, normal: bTex.normal, roughMap: bTex.rough, rough: 1.0, normalScale: 2.2,
    sheen: 0.18, sheenRough: 0.78, sheenColor: 0x5c8c58,
    treeH: 1.0, side: THREE.FrontSide, env: 0.82, groundAO: 0.18,
  }));
  const nSub = C.detail === 'baja' ? 22 : 42;
  const domeR = 0.128 * S;
  const headCenter = V3(0, mainH + 0.038 * S, 0);
  for (let i = 0; i < nSub; i++) {
    const q = Math.sqrt((i + 0.5) / nSub);
    const a = i * GOLDEN + rng.jit(0.18);
    const phi = q * 1.14;
    const dir = V3(Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)).normalize();
    const tip = V3().copy(headCenter).addScaledVector(dir, domeR * rng.range(0.92, 1.06));
    tip.y -= domeR * 0.22 * q * q;
    const base = V3(Math.cos(a) * 0.015 * S, mainH - 0.015 * S, Math.sin(a) * 0.015 * S);
    tube(stalkB, [base, V3().copy(base).lerp(tip, 0.55), tip], [0.011 * S, 0.008 * S, 0.0055 * S], 5, { color: () => stalkCol });
    const fr = domeR * lerp(0.36, 0.27, q) * rng.range(0.88, 1.14);
    const seed = rng() * 40;
    const M = orient(V3().copy(tip).addScaledVector(dir, -fr * 0.28), dir, UP, rng() * TAU);
    const fStart = headB.count;
    sculptLathe(headB, M, [
      [fr * 0.35, -fr * 0.2], [fr * 0.94, fr * 0.08], [fr, fr * 0.38], [fr * 0.78, fr * 0.68], [fr * 0.36, fr * 0.86], [0.001, fr * 0.9],
    ], C.detail === 'baja' ? 10 : 16, {
      uvU: 2.2, uvV: 2.2,
      rFn: (an, v) => 1 + (noise3(Math.cos(an) * 3.5 + seed, Math.sin(an) * 3.5, v * 4) - 0.5) * 0.28,
      yFn: (an, v) => (noise3(Math.cos(an) * 4 + seed, Math.sin(an) * 4, v * 4) - 0.5) * fr * 0.24,
      col: season === 'primavera' ? rgb('#86ae66') : rgb('#769e64'),
    });
    headB.tagSprout(fStart, lerp(0.46, 0.82, q), tip);
  }
  plant.info.fruits = 1;

  /* Spring flowering stage: broccoli florets burst into bright golden-yellow 4-petal cruciform flowers */
  if (season === 'primavera') {
    const flB = new Builder();
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + 0.35;
      blade(flB, orient(V3(), V3(Math.cos(a), 0.24, Math.sin(a)), UP), { len: 0.0125 * S, wid: 0.0075 * S, seg: 2, prof: PROFILE.obovate, cup: 0.16, color: rgb('#f8d628') });
    }
    lathe(flB, new THREE.Matrix4(), [[0.002 * S, 0], [0.0016 * S, 0.0038 * S], [0.0005, 0.0055 * S]], 5, rgb('#a4b020'), 1);
    const flGeo = flB.build(); flGeo.userData.flowers = 1;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.56, treeH: 1.0, trans: 0.6, flutter: 0.04, side: THREE.DoubleSide }));
    const nBl = C.detail === 'baja' ? 38 : 78;
    for (let i = 0; i < nBl; i++) {
      const q = Math.sqrt((i + 0.5) / nBl);
      const a = i * GOLDEN + rng.jit(0.22);
      const phi = q * 1.12;
      const dir = V3(Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)).normalize();
      const extraH = rng() < 0.28 ? rng.range(0.025, 0.075) * S : 0.008 * S;
      const fp = V3().copy(headCenter).addScaledVector(dir, domeR * rng.range(1.06, 1.2) + extraH);
      fp.y -= domeR * 0.2 * q * q;
      if (extraH > 0.02 * S) {
        const bPos = V3().copy(headCenter).addScaledVector(dir, domeR * 0.92);
        bPos.y -= domeR * 0.2 * q * q;
        tube(stalkB, [bPos, fp], [0.0022 * S, 0.0014 * S], 4, { birth: [0.58, 0.72], color: () => stalkCol });
      }
      plant.add('flower', 0, orient(fp, dir, UP, rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1), clamp(0.64 + q * 0.18, 0.62, 0.86));
    }
  }
}

/* ---------- 8. Maíz dulce (Zea mays — Sweet Corn Stand with Prominent Exposed Golden Kernel Ears) ---------- */
function growCorn(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 2.15 * S;
  addSoilMound(C, 0.62 * S, 0.58 * S, 0.06 * S);

  const stalkMat = makeMaterial({
    map: barkTexture('cane').map, normal: barkTexture('cane').normal, roughMap: barkTexture('cane').rough, rough: 1.0,
    treeH: H, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.16,
  });
  const stalkB = plant.wood('stalk', stalkMat);
  const dry = season === 'invierno' || season === 'otono';
  const stalkCol = rgb(season === 'invierno' ? '#b09456' : season === 'otono' ? '#829438' : '#4a8022');

  const leafPal = { primavera: ['#589626', '#68a430'], verano: ['#3a741c', '#468224', '#306417'], otono: ['#8e8c2c', '#b49434', '#687e24'], invierno: ['#b09452', '#947a40'] }[season];
  const leafGeos = Array.from({ length: 4 }, () => {
    const B = new Builder();
    blade(B, new THREE.Matrix4(), {
      len: 0.66 * S, wid: 0.088 * S, seg: C.detail === 'baja' ? 7 : 14, cross: C.detail === 'baja' ? 1 : 2,
      prof: PROFILE.strap, fold: 0.34, curl: 1.48 + rng.jit(0.45), wave: 0.14, waveF: 3.5, phase: rng() * TAU,
    });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', leafGeos, leafMaterial('parallel', H, { rough: 0.72, trans: 0.85, flutter: 0.075, normalScale: 0.9 }));

  const cobTex = fruitTexture('corn_cob');
  const cobB = plant.wood('cob', makeMaterial({
    map: cobTex.map, normal: cobTex.normal, roughMap: cobTex.rough, rough: 1.0, normalScale: 2.0,
    clearcoat: 0.56, clearcoatRough: 0.22, treeH: H, side: THREE.FrontSide, env: 1.0, groundAO: 0,
  }));
  const huskB = plant.wood('husk', leafMaterial('parallel', H, { rough: 0.75, trans: 0.55, flutter: 0.02, groundAO: 0 }));
  const silkB = plant.wood('silk', makeMaterial({ rough: 0.58, sheen: 0.45, sheenRough: 0.55, sheenColor: 0xe8b464, treeH: H, side: THREE.DoubleSide }));

  /* Spring flowering stage (antesis): golden pollen-bearing tassel spikelets */
  if (season === 'primavera') {
    const flB = new Builder();
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU;
      blade(flB, orient(V3(Math.cos(a) * 0.002 * S, 0, Math.sin(a) * 0.002 * S), V3(Math.cos(a) * 0.45, -1, Math.sin(a) * 0.45), UP), {
        len: 0.015 * S, wid: 0.0055 * S, seg: 2, prof: PROFILE.elliptic, color: rgb('#f6d43c'),
      });
    }
    const flGeo = flB.build(); flGeo.userData.flowers = 3;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.62, treeH: H, trans: 0.55, flutter: 0.08, side: THREE.DoubleSide }));
  }

  const nStalks = Math.round(lerp(3, 6, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStalks; i++) {
    const a = i * GOLDEN + rng.jit(0.35);
    const r = i === 0 ? 0.04 * S : rng.range(0.2, 0.38) * S;
    const base = V3(Math.cos(a) * r, 0.02 * S, Math.sin(a) * r);
    const h = H * (i === 0 ? 1.0 : rng.range(0.82, 0.98)) * (season === 'primavera' ? 0.72 : 1);
    const lean = V3(rng.jit(0.14) * C.chaos, 0, rng.jit(0.14) * C.chaos);
    const pts = bezier3(base, V3().copy(base).add(V3(lean.x * 0.2, h * 0.35, lean.z * 0.2)), V3().copy(base).add(V3(lean.x * 0.65, h * 0.7, lean.z * 0.65)), V3().copy(base).add(V3(lean.x, h, lean.z)), 26);
    /* swollen internode rings matching Zea mays grass culm anatomy */
    tube(stalkB, pts, pts.map((_, k) => {
      const t = k / 26;
      const nodeRing = 1 + 0.14 * Math.pow(Math.abs(Math.sin(t * Math.PI * 9)), 12);
      return lerp(0.025, 0.0085, Math.pow(t, 0.85)) * S * nodeRing;
    }), 12, { uRep: 1, vScale: 0.5, cap: true, color: () => stalkCol });

    for (let pr = 0; pr < 6; pr++) {
      const pa = pr / 6 * TAU + rng.jit(0.3);
      const pStart = V3().copy(base).add(V3(Math.cos(pa) * 0.015 * S, 0.08 * S, Math.sin(pa) * 0.015 * S));
      const pEnd = V3().copy(base).add(V3(Math.cos(pa) * 0.085 * S, -0.01 * S, Math.sin(pa) * 0.085 * S));
      tube(stalkB, [pStart, V3().copy(pStart).lerp(pEnd, 0.5).add(V3(0, 0.02 * S, 0)), pEnd], [0.005 * S, 0.004 * S, 0.002 * S], 4, { color: () => rgb('#7a703e') });
    }

    const nNodes = 9;
    let laz = rng() * TAU;
    for (let k = 1; k <= nNodes; k++) {
      const u = lerp(0.14, 0.88, k / nNodes), sp = alongPath(pts, u);
      laz += Math.PI + rng.jit(0.45);
      const ld = V3(Math.cos(laz), rng.range(0.45, 0.95) - C.droop * 0.4, Math.sin(laz));
      plant.add('leaf', rng.int(0, 3), orient(sp.p, ld, UP, rng.jit(0.25), lerp(0.85, 1.15, Math.sin(u * Math.PI)) * lerp(1, 0.65, u)), lin(rng.pick(leafPal)).multiplyScalar(1.32));

      /* plump partially-husked sweet corn ears (summer/autumn) or young flowering silk shoots (spring) */
      if (k === 4 || (k === 5 && i < 3)) {
        const earA = Math.atan2(base.z + 0.12, base.x + 0.08) + (k === 5 ? 0.9 : 0) + rng.jit(0.5);
        const earDir = V3(Math.cos(earA) * 0.52, 1, Math.sin(earA) * 0.52).normalize();
        const earPos = V3().copy(sp.p).add(V3(Math.cos(earA) * 0.032 * S, 0, Math.sin(earA) * 0.032 * S));
        const earL = (season === 'primavera' ? 0.18 : 0.3) * S * rng.range(0.92, 1.12), earR = (season === 'primavera' ? 0.024 : 0.042) * S;
        const earM = orient(earPos, earDir, UP, rng() * TAU);
        if (season !== 'primavera') {
          const cobProf = [
            [0.001, 0], [earR * 0.88, earL * 0.08], [earR, earL * 0.35],
            [earR * 0.95, earL * 0.68], [earR * 0.72, earL * 0.9], [earR * 0.34, earL * 0.99], [0.001, earL],
          ];
          sculptLathe(cobB, earM, cobProf, C.detail === 'baja' ? 14 : 24, { uvU: 1, uvV: 1 });
          plant.info.fruits++;
        }
        const hCol = rgb(dry ? '#bfa45c' : '#6c9630');
        for (let hk = 0; hk < 6; hk++) {
          const ha = hk / 6 * TAU;
          const peeled = season !== 'primavera' && hk < 3;
          const hDir = V3(Math.cos(ha) * (peeled ? 0.48 : 0.16), 1, Math.sin(ha) * (peeled ? 0.48 : 0.16)).normalize();
          const hFace = V3(-Math.cos(ha), 0.15, -Math.sin(ha)).normalize();
          const hStart = V3(Math.cos(ha) * earR * 0.94, earL * 0.04, Math.sin(ha) * earR * 0.94);
          blade(huskB, orient(hStart, hDir, hFace).premultiply(earM), {
            len: earL * (peeled ? 1.08 : 1.02), wid: earR * 2.45, seg: 7, cross: 2,
            prof: PROFILE.lance, cup: -0.35, curl: peeled ? -1.3 : 0.12, color: hCol,
          });
        }
        const silkTip = V3(0, earL * 0.96, 0).applyMatrix4(earM);
        const sCol = rgb(season === 'primavera' ? '#d8e46a' : dry ? '#6a3c18' : '#b87a2c');
        const ns = C.detail === 'baja' ? 6 : (season === 'primavera' ? 18 : 14);
        for (let sk = 0; sk < ns; sk++) {
          const sa = rng() * TAU, sOut = V3(Math.cos(sa) * 0.55 + earDir.x, -0.45, Math.sin(sa) * 0.55 + earDir.z).normalize();
          const sPts = bezier3(silkTip, V3().copy(silkTip).add(V3(Math.cos(sa) * 0.025 * S, 0.05 * S, Math.sin(sa) * 0.025 * S)), V3().copy(silkTip).addScaledVector(sOut, 0.08 * S), V3().copy(silkTip).addScaledVector(sOut, 0.14 * S).add(V3(0, -0.07 * S, 0)), 6);
          tube(silkB, sPts, sPts.map(() => 0.0016 * S), 3, { color: () => sCol });
        }
      }
    }

    const summit = pts[pts.length - 1];
    const tCol = rgb(season === 'primavera' ? '#a6b446' : '#c2a65c');
    for (let ts = 0; ts < 9; ts++) {
      const ta = ts / 9 * TAU + rng.jit(0.3), sp = ts === 0 ? 0.05 : rng.range(0.35, 0.85);
      const tLen = (ts === 0 ? 0.28 : rng.range(0.14, 0.24)) * S;
      const tEnd = V3().copy(summit).add(V3(Math.cos(ta) * tLen * sp, tLen * (ts === 0 ? 1 : 0.72), Math.sin(ta) * tLen * sp));
      const tMid = V3().copy(summit).lerp(tEnd, 0.5).add(V3(0, 0.04 * S, 0));
      const tPts = [summit, tMid, tEnd];
      tube(stalkB, tPts, [0.0045 * S, 0.003 * S, 0.0015 * S], 4, { cap: true, color: () => tCol });
      if (season === 'primavera') {
        const nf = C.detail === 'baja' ? 3 : 5;
        for (let f = 1; f <= nf; f++) {
          const fp = alongPath(tPts, f / nf).p;
          plant.add('flower', 0, orient(fp, UP, V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.25)), new THREE.Color(1, 1, 1));
        }
      }
    }
  }
}

Object.assign(SPECIES, {
  tomatera: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Tomatera', latin: 'Solanum lycopersicum', family: 'Solanaceae', grow: growTomato },
  pimiento: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Pimiento', latin: 'Capsicum annuum', family: 'Solanaceae', grow: growPepper },
  berenjena: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Berenjena', latin: 'Solanum melongena', family: 'Solanaceae', grow: growEggplant },
  calabaza: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Calabaza', latin: 'Cucurbita maxima', family: 'Cucurbitaceae', grow: growPumpkin },
  zanahoria: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Zanahoria', latin: 'Daucus carota', family: 'Apiaceae', grow: growCarrot },
  repollo: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Repollo', latin: 'Brassica oleracea', family: 'Brassicaceae', grow: growCabbage },
  brocoli: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Brócoli', latin: 'Brassica oleracea var. italica', family: 'Brassicaceae', grow: growBroccoli },
  maiz: { group: 'Verduras y hortalizas', biome: 'garden', name: 'Maíz dulce', latin: 'Zea mays', family: 'Poaceae', grow: growCorn },
});
