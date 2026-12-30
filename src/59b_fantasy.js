'use strict';
/* Photorealistic Fantasy & Enchanted Forest Flora (Fantasía y bosque encantado):
   1. Mycena luminiscente (Mycena chlorophos — real 525nm bioluminescent mushroom on mossy log)
   2. Setas de hadas (Fungi faerie lumina — sapphire/violet fairy ring with gossamer veils & runic boulder)
   3. Árbol de las Almas (Salix aetheria — silvery gnarled weeping willow with glowing lavender tendrils & woodsprites)
   4. Roble ancestral de cristal (Quercus crystallina — ancient glowing-fissure oak with mana crystal clusters)
   5. Helecho estelar (Pteris biolumina — glowing veined woodland fern & luminous fiddleheads)
   6. Flor de luna (Selenia noctiluca — opalescent hanging twilight lantern blossoms)
   7. Espiral de Pandora (Helicoradium spirale — marine-coral inspired bioluminescent helical plumes) */

/* Living enchanted twilight humus bed: dark midnight moss, wild emerald-teal grass, glowing mycelium specks & curled leaves */
function addEnchantedTurf(C, rx, rz, h) {
  const { plant, rng } = C;
  const rxW = rx * 1.48, rzW = rz * 1.48, hLow = h * 0.62;
  const mt = fantasyTexture('enchanted_moss');
  const B = plant.wood('moss', makeMaterial({
    map: mt.map, normal: mt.normal, roughMap: mt.rough, emissiveMap: mt.emissive,
    emissive: 0xffffff, emissiveIntensity: 1.85, pulse: 0.3, pulseSpeed: 1.3,
    rough: 1.0, normalScale: 1.65, diffRough: 0.88, fuzz: 0.2, fuzzColor: 0x389c84,
    treeH: 5, side: THREE.FrontSide, env: 0.45, groundAO: 0.24, groundAOH: 0.04,
  }));
  const seg = C.detail === 'baja' ? 20 : 40, off = rng() * 25;
  const prof = [[1.06, -0.022], [0.92, -0.004], [0.72, hLow * 0.38], [0.48, hLow * 0.78], [0.22, hLow * 0.96], [0.001, hLow]];
  sculptLathe(B, new THREE.Matrix4().makeScale(rxW, 1, rzW), prof, seg, {
    planarUV: 4.0,
    rFn: (a, v) => 1 + (noise3(Math.cos(a) * 1.8 + off, Math.sin(a) * 1.8, v * 2.5) - 0.5) * 0.32,
    yFn: (a, v) => (noise3(Math.cos(a) * 3.8 + off, Math.sin(a) * 3.8, v * 4) - 0.5) * hLow * 0.5 * smooth(0.12, 0.72, v),
    col: rgb('#5e8e7c'),
  });
  const groundY = (rNorm) => hLow * Math.max(-0.08, 1 - rNorm * rNorm * 1.08);
  const ultra = C.detail === 'ultra', low = C.detail === 'baja';
  const G = plant.wood('grass', makeMaterial({ rough: 0.65, treeH: 2.2, foliage: true, trans: 0.72, flutter: 0.08, env: 0.48, canopy: 0, groundAO: 0.35, groundAOH: 0.05 }));
  const nGrass = low ? 65 : ultra ? 280 : 185;
  const gPals = ['#163f38', '#1f5448', '#123238', '#296852', '#1b4752'];
  for (let i = 0; i < nGrass; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.58) * 1.08;
    const px = Math.cos(a) * rxW * r, pz = Math.sin(a) * rzW * r, py = groundY(r) - 0.004;
    const ga = a + rng.jit(1.8), lean = rng.range(0.12, 0.85);
    const dir = V3(Math.cos(ga) * lean, 1, Math.sin(ga) * lean).normalize();
    const baseC = rgb(rng.pick(gPals));
    const tipC = [baseC[0] * 1.45, baseC[1] * 1.55, baseC[2] * 1.5];
    blade(G, orient(V3(px, py, pz), dir, V3(-Math.cos(ga), 0.5, -Math.sin(ga)), rng.jit(0.6)), {
      len: rng.range(0.05, 0.16) * (rx / 0.28), wid: rng.range(0.003, 0.0058) * (rx / 0.28), seg: low ? 3 : 5,
      prof: PROFILE.strap, fold: 0.55, curl: rng.range(0.3, 1.7), color: baseC, tipColor: tipC,
    });
  }
  const lit = plant.wood('litter', leafMaterial('pinnate', 5, { trans: 0.16, flutter: 0, rough: 0.82, normalScale: 1.35, foliage: false, groundAO: 0.35, groundAOH: 0.04 }));
  for (let i = 0; i < (low ? 7 : 15); i++) {
    const a = i * GOLDEN + rng.jit(0.4), r = rng.range(0.3, 0.96);
    const p = V3(Math.cos(a) * rxW * r, groundY(r) + rng.range(0.004, 0.014), Math.sin(a) * rzW * r);
    blade(lit, orient(p, V3(rng.jit(1), rng.jit(0.22), rng.jit(1)), UP, rng.jit(0.55)), {
      len: rng.range(0.065, 0.11) * (rx / 0.28), wid: rng.range(0.036, 0.064) * (rx / 0.28),
      seg: low ? 5 : 8, cross: low ? 1 : 2, prof: i % 2 ? PROFILE.serrate : PROFILE.oak, fold: 0.32, curl: rng.jit(1.5), wave: 0.22, phase: rng() * TAU,
      color: rgb(rng.pick(['#2d3848', '#3c3444', '#263f42', '#44323c', '#203634'])),
    });
  }
  B.tagStatic(0); G.tagStatic(0); lit.tagStatic(0);
}

/* Helper: faceted hexagonal prismatic quartz crystal spire */
function addCrystalSpire(B, M, r, h, seed) {
  const sides = 6;
  const prof = [[r * 0.92, -h * 0.12], [r * 1.04, h * 0.18], [r * 0.96, h * 0.68], [r * 0.82, h * 0.74], [0.001, h]];
  sculptLathe(B, M, prof, sides, {
    uvU: 1, uvV: 1,
    rFn: (a) => 1 + (noise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, seed) - 0.5) * 0.2,
    yFn: (a, v) => v > 0.65 && v < 0.95 ? Math.sin(a * 2 + seed) * h * 0.06 : 0,
  });
}

/* ---------- 1. Mycena luminiscente (Mycena chlorophos — real 525nm bioluminescent mushroom cluster on mossy branch) ---------- */
function growMycenaGlow(C) {
  const { plant, rng } = C;
  const S = C.size;
  addEnchantedTurf(C, 0.32 * S, 0.28 * S, 0.025 * S);

  /* wet dark decaying oak branch with glowing emerald fox-fire mycelium threads */
  const bt = fantasyTexture('enchanted_bark');
  const logB = plant.wood('log', makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, emissiveMap: bt.emissive,
    emissive: 0xffffff, emissiveIntensity: 1.9, pulse: 0.35, pulseSpeed: 1.2,
    rough: 1.0, normalScale: 1.75, clearcoat: 0.22, clearcoatRough: 0.35,
    treeH: 2, side: THREE.FrontSide, env: 0.65, groundAO: 0.45, groundAOH: 0.06,
  }));
  const len = 0.56 * S, rad = 0.072 * S, seg = 18, off = rng() * 30;
  const logPts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    logPts.push(V3((t - 0.5) * len, rad * 0.68 + Math.sin(t * Math.PI) * rad * 0.22, Math.sin(t * 2.4 + off) * rad * 0.25));
  }
  const logRad = logPts.map((_, i) => rad * lerp(1.12, 0.78, i / seg));
  tube(logB, logPts, logRad, C.detail === 'baja' ? 14 : 26, {
    uRep: 2, vScale: 0.42, cap: true,
    shape: (a, t, l) => 1 + (noise3(Math.cos(a) * 2.4 + off, Math.sin(a) * 2.4, l * 4.5) - 0.5) * 0.24,
  });
  logB.tagStatic(0);

  const capTex = fantasyTexture('mycena_cap');
  const gillTex = fantasyTexture('mycena_gills');
  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, emissiveMap: capTex.emissive,
    emissive: 0x7effc8, emissiveIntensity: 2.3, pulse: 0.32, pulseSpeed: 1.6,
    rough: 1.0, normalScale: 1.5, clearcoat: 0.42, clearcoatRough: 0.22, trans: 0.65, transTint: new THREE.Color(0.45, 1.5, 0.95),
    treeH: 1.2, side: THREE.FrontSide, env: 0.75, groundAO: 0.15,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: gillTex.map, normal: gillTex.normal, roughMap: gillTex.rough, emissiveMap: gillTex.emissive,
    emissive: 0x62ffbe, emissiveIntensity: 3.4, pulse: 0.36, pulseSpeed: 1.6,
    rough: 1.0, normalScale: 1.65, trans: 0.7, transTint: new THREE.Color(0.5, 1.6, 1.0),
    treeH: 1.2, side: THREE.DoubleSide, env: 0.5, groundAO: 0.1,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    rough: 0.38, clearcoat: 0.35, clearcoatRough: 0.25,
    emissive: 0x26b888, emissiveIntensity: 0.65, pulse: 0.25, pulseSpeed: 1.6,
    treeH: 1.2, side: THREE.FrontSide, groundAO: 0.3,
  }));

  const count = Math.round(lerp(13, 24, clamp((C.density - 0.25) / 1.25)));
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  for (let i = 0; i < count; i++) {
    const t = lerp(0.12, 0.88, (i + rng() * 0.6) / count);
    const s = alongPath(logPts, t);
    const rLog = logRad[Math.min(seg, Math.round(t * seg))];
    const ang = rng.range(-1.05, 1.05);
    const nrm = V3(rng.jit(0.14), Math.cos(ang), Math.sin(ang)).normalize();
    const base = V3().copy(s.p).addScaledVector(nrm, rLog * 0.88);
    const stage = i < 4 ? rng.range(0.76, 1.0) : rng.range(0.28, 0.9);
    const h = lerp(0.042, 0.135, stage) * S * rng.range(0.85, 1.15);
    const capR = lerp(0.015, 0.048, stage) * S * rng.range(0.85, 1.15);
    const top = V3().copy(base).addScaledVector(nrm, h * 0.38).add(V3(rng.jit(0.015) * S, h * 0.92, rng.jit(0.015) * S));
    const pts = bezier3(base, V3().copy(base).addScaledVector(nrm, h * 0.42), V3().copy(top).add(V3(0, -h * 0.38, 0)), top, 10);
    const rSt = capR * 0.095;
    const t0 = lerp(0.04, 0.64, i / Math.max(1, count - 1));
    const st0 = stipeB.count;
    tube(stipeB, pts, pts.map((_, k) => lerp(rSt * 1.4, rSt * 0.82, k / 10)), low ? 7 : 12, {
      cap: true, color: (f) => { const k = lerp(0.55, 1.05, f); return [0.58 * k, 0.96 * k, 0.82 * k]; },
    });
    stipeB.tagSprout(st0, t0, base);

    const capDir = V3(nrm.x * 0.22, 1, nrm.z * 0.22 + 0.12).normalize();
    const capM = orient(top, capDir, V3(1, 0, 0), rng() * TAU);
    const domeH = capR * lerp(0.95, 0.46, stage);
    const lipY = -domeH * lerp(0.32, 0.08, stage);
    const seed = rng() * 35;
    const capProf = [];
    for (let q = 0; q <= 12; q++) {
      const phi = (q / 12) * (Math.PI * 0.5);
      const rr = Math.max(0.0005, Math.cos(phi) * capR);
      const umbo = Math.pow(Math.sin(phi), 6) * domeH * 0.14;
      const yy = lerp(lipY, domeH, Math.pow(Math.sin(phi), 0.82)) + umbo;
      capProf.push([rr, yy]);
    }
    const flutes = 26;
    const capRMod = (a, v) => 1 + Math.sin(a * flutes) * 0.032 * (1 - v) + (noise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, v * 2) - 0.5) * 0.12 * C.chaos;
    const capYMod = (a, v) => Math.sin(a * 4 + seed) * domeH * 0.1 * (1 - v) + Math.sin(a * flutes) * 0.0014 * S * (1 - v);
    const c0 = capB.count, g0 = gillB.count;
    sculptLathe(capB, capM, capProf, low ? 18 : ultra ? 48 : 36, { uvU: 1, uvV: 1, rFn: capRMod, yFn: capYMod });
    sculptLathe(gillB, capM, [[rSt * 1.1, -0.003 * S], [lerp(rSt, capR, 0.5), lipY + domeH * 0.16], [capR * 0.96, lipY]], low ? 18 : 36, { uvU: 1, uvV: 1, flip: true, rFn: capRMod, yFn: (a, v) => capYMod(a, 1 - v) });
    addRadialGills(gillB, capM, rSt * 1.2, capR * 0.95, -0.002 * S, lipY + 0.001 * S, Math.min(0.0085 * S, domeH * 0.34), low ? 24 : ultra ? 72 : 52, rgb('#c8ffe6'));
    capB.tagSprout(c0, t0, base);
    gillB.tagSprout(g0, t0 + 0.02, base);
    plant.info.caps++;
  }
  /* Local emerald-cyan bioluminescent bounce lights illuminating the wet mossy log & turf */
  plant.addLight(V3(0, 0.18 * S, 0.04 * S), 0x4effb8, 2.2, 1.45 * S);
  plant.addLight(V3(-0.14 * S, 0.12 * S, 0.06 * S), 0x38e8a8, 1.1, 0.95 * S);
}

/* ---------- 2. Setas de hadas (Fungi faerie lumina — Enchanted Sapphire/Violet Fairy Ring around Runic Boulder) ---------- */
function growFaerieRing(C) {
  const { plant, rng } = C;
  const S = C.size;
  addEnchantedTurf(C, 0.36 * S, 0.34 * S, 0.028 * S);

  /* weathered dark mossy runic forest stone in the heart of the fairy ring */
  const stoneTex = fantasyTexture('crystal_oak');
  const stB = plant.wood('stone', makeMaterial({
    map: stoneTex.map, normal: stoneTex.normal, roughMap: stoneTex.rough, emissiveMap: stoneTex.emissive,
    emissive: 0x58e4ff, emissiveIntensity: 1.5, pulse: 0.3, pulseSpeed: 1.1,
    rough: 1.0, normalScale: 1.55, diffRough: 0.88, treeH: 2, side: THREE.FrontSide, groundAO: 0.45, groundAOH: 0.05,
  }));
  const rStone = 0.095 * S;
  sculptLathe(stB, orient(V3(0, 0.008 * S, -0.025 * S), V3(0.08, 1, 0.05), UP, 0.4), [
    [rStone * 1.15, -0.015 * S], [rStone * 1.02, 0.045 * S], [rStone * 0.84, 0.115 * S], [rStone * 0.52, 0.155 * S], [0.001, 0.172 * S],
  ], 18, {
    rFn: (a, v) => 1 + (noise3(Math.cos(a) * 2.2 + 4, Math.sin(a) * 2.2, v * 3) - 0.5) * 0.34,
    col: rgb('#6e7688'),
  });
  stB.tagStatic(0);

  const capTex = fantasyTexture('faerie_cap');
  const gillTex = fantasyTexture('faerie_gills');
  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, emissiveMap: capTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.35, pulse: 0.34, pulseSpeed: 1.5,
    rough: 1.0, normalScale: 1.4, clearcoat: 0.38, clearcoatRough: 0.24, trans: 0.58, transTint: new THREE.Color(0.55, 0.95, 1.5),
    treeH: 1.4, side: THREE.FrontSide, env: 0.85,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: gillTex.map, normal: gillTex.normal, roughMap: gillTex.rough, emissiveMap: gillTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 3.1, pulse: 0.36, pulseSpeed: 1.5,
    rough: 1.0, normalScale: 1.55, trans: 0.65, treeH: 1.4, side: THREE.DoubleSide,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    rough: 0.52, diffRough: 0.72, fuzz: 0.25, fuzzColor: 0x9cd8ff,
    emissive: 0x2668b8, emissiveIntensity: 0.55, pulse: 0.25, pulseSpeed: 1.4,
    treeH: 1.4, side: THREE.DoubleSide, groundAO: 0.45, groundAOH: 0.06,
  }));
  const pearlB = plant.wood('pearls', makeMaterial({
    rough: 0.15, clearcoat: 0.9, emissive: 0x9ef4ff, emissiveIntensity: 3.8, pulse: 0.45, pulseSpeed: 2.2,
    treeH: 1.4, side: THREE.FrontSide,
  }));

  const count = Math.round(lerp(9, 15, clamp((C.density - 0.25) / 1.25)));
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rng.jit(0.24);
    const dist = rng.range(0.115, 0.225) * S;
    const base = V3(Math.cos(a) * dist, 0.004 * S, Math.sin(a) * dist);
    const stage = i % 3 === 0 ? rng.range(0.78, 1.0) : rng.range(0.35, 0.82);
    const h = lerp(0.085, 0.255, stage) * S * rng.range(0.88, 1.12);
    const capR = lerp(0.026, 0.084, stage) * S * rng.range(0.88, 1.12);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const lean = rng.range(0.14, 0.34) * (0.6 + C.chaos * 0.4);
    const top = V3().copy(base).addScaledVector(out, h * lean).add(V3(0, h, 0));
    const pts = bezier3(base, V3().copy(base).addScaledVector(out, h * lean * 0.15).add(V3(0, h * 0.42, 0)), V3().copy(base).addScaledVector(out, h * lean * 0.78).add(V3(0, h * 0.76, 0)), top, 12);
    const rSt = capR * 0.135;
    const t0 = lerp(0.04, 0.62, i / Math.max(1, count - 1));
    const s0 = stipeB.count;
    tube(stipeB, pts, pts.map((_, k) => lerp(rSt * 1.45, rSt * 0.72, k / 12)), low ? 8 : 14, {
      cap: true, color: (f) => { const k = lerp(0.55, 1.05, f); return [0.72 * k, 0.82 * k, 1.0 * k]; },
    });
    stipeB.tagSprout(s0, t0, base);

    /* graceful flared fairy-lantern scalloped cap */
    const capDir = V3().subVectors(top, pts[10]).add(V3(0, 0.55, 0)).normalize();
    const capM = orient(top, capDir, V3(1, 0, 0), rng() * TAU);
    const domeH = capR * lerp(1.22, 0.68, stage);
    const lipY = -domeH * 0.2;
    const seed = rng() * 30;
    const capProf = [];
    for (let q = 0; q <= 13; q++) {
      const phi = (q / 13) * (Math.PI * 0.5);
      const flare = q <= 2 ? 1.06 - q * 0.03 : 1.0;
      const rr = Math.max(0.0005, Math.cos(phi) * capR * flare);
      const spire = Math.pow(Math.sin(phi), 5.5) * domeH * 0.28;
      const yy = lerp(lipY, domeH, Math.pow(Math.sin(phi), 0.78)) + spire;
      capProf.push([rr, yy]);
    }
    const petals = rng.int(7, 10);
    const rMod = (an, v) => 1 + Math.sin(an * petals + seed) * 0.1 * (1 - v) + (noise3(Math.cos(an) * 2 + seed, Math.sin(an) * 2, v * 2) - 0.5) * 0.12;
    const yMod = (an, v) => Math.sin(an * petals + seed) * domeH * 0.11 * (1 - v);
    const c0 = capB.count, g0 = gillB.count, p0 = pearlB.count;
    sculptLathe(capB, capM, capProf, low ? 20 : ultra ? 48 : 38, { uvU: 1, uvV: 1, rFn: rMod, yFn: yMod });
    sculptLathe(gillB, capM, [[rSt, -0.003 * S], [lerp(rSt, capR, 0.48), lipY + domeH * 0.18], [capR * 1.02, lipY]], low ? 20 : 38, { uvU: 1, uvV: 1, flip: true, rFn: rMod, yFn: (an, v) => yMod(an, 1 - v) });
    addRadialGills(gillB, capM, rSt * 1.15, capR * 1.0, -0.002 * S, lipY, Math.min(0.011 * S, domeH * 0.3), low ? 24 : ultra ? 76 : 56, rgb('#c4ecff'));
    /* delicate hanging bioluminescent gossamer filaments & glowing dewdrop spore beads suspended around the rim */
    const nFil = low ? 5 : 10;
    for (let f = 0; f < nFil; f++) {
      const fa = (f / nFil) * TAU + seed * 0.3;
      const rr = capR * 0.92 * rMod(fa, 0.05);
      const yy = lipY + yMod(fa, 0.05);
      const dropL = capR * rng.range(0.32, 0.72);
      const fTop = V3(Math.cos(fa) * rr, yy, Math.sin(fa) * rr).applyMatrix4(capM);
      const fBot = V3().copy(fTop).add(V3(rng.jit(0.006) * S, -dropL, rng.jit(0.006) * S));
      tube(pearlB, [fTop, V3().copy(fTop).lerp(fBot, 0.5).add(V3(rng.jit(0.004) * S, 0, rng.jit(0.004) * S)), fBot], [0.0012 * S, 0.0009 * S, 0.0008 * S], 4, { color: () => rgb('#a8f4ff') });
      const pr = 0.0032 * S * rng.range(0.8, 1.35);
      sculptLathe(pearlB, new THREE.Matrix4().makeTranslation(fBot.x, fBot.y, fBot.z), [[0.0002, -pr], [pr, 0], [0.0002, pr]], 6, { col: i % 2 ? rgb('#7cf4ff') : rgb('#f29eff') });
    }
    capB.tagSprout(c0, t0, base);
    gillB.tagSprout(g0, t0 + 0.02, base);
    pearlB.tagSprout(p0, t0 + 0.05, base);
    plant.info.caps++;
  }
  plant.addLight(V3(-0.08 * S, 0.22 * S, 0.06 * S), 0x42d8ff, 2.2, 1.65 * S);
  plant.addLight(V3(0.11 * S, 0.16 * S, 0.04 * S), 0xd86eff, 1.8, 1.45 * S);
}

/* ---------- 3. Árbol de las Almas (Salix aetheria — Sacred Silvery Weeping Willow with Glowing Lavender Tendrils & Woodsprites) ---------- */
function growSoulTree(C) {
  const { plant, rng } = C;
  const P = {
    height: 8.8, radius: 0.44, bark: 'silver_elder', shape: 'vase', texM: 0.85, gnarlAmp: 0.42, leafLevel: 1, leafStep: 0.26, roots: 8,
    trunk: { len: 0.46, gnarl: 0.26, up: 0.34, taper: 0.58, flare: 0.72 },
    levels: [
      { count: 10, start: 0.56, end: 1.0, angle: 48, angleVar: 26, len: 0.52, rad: 0.64, segs: 11, gnarl: 0.52, up: 0.92, droop: 0.48, taper: 0.15 },
      { perM: 1.45, min: 2, start: 0.22, end: 0.92, angle: 54, angleVar: 30, len: 0.45, rad: 0.52, segs: 6, gnarl: 0.44, up: 0.36, droop: 0.45 },
    ],
  };
  const H = P.height * C.size, R = P.radius * Math.pow(C.size, 1.2);
  const bt = fantasyTexture('silver_elder');
  const bark = makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, emissiveMap: bt.emissive,
    emissive: 0xffffff, emissiveIntensity: 1.65, pulse: 0.35, pulseSpeed: 1.1,
    rough: 1.0, side: THREE.FrontSide, treeH: H, env: 0.68, normalScale: 1.45,
    diffRough: 0.84, barkMoss: 0.08, groundAO: 0.42, groundAOH: 0.45,
  });
  const sites = branchSystem(C, P, H, R, bark);
  const crown = crownOf(sites);

  /* cascading bioluminescent fiber-optic tendrils swaying gracefully from the crown */
  const tendrilMat = makeMaterial({
    rough: 0.4, treeH: H, hang: 1, hangTop: H * 0.96, side: THREE.FrontSide,
    emissive: 0xa848ff, emissiveIntensity: 1.15, pulse: 0.42, pulseSpeed: 1.7,
  });
  const W = plant.wood('tendril', tendrilMat);
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  const nW = Math.round((low ? 110 : ultra ? 480 : 340) * clamp(C.density, 0.25, 1.55));
  const pal = ['#e668ff', '#a852ff', '#ff78d8', '#68b8ff', '#f4b4ff'];

  const L = {
    leaves: low ? 7 : 16, len: 0.52, leafLen: 0.135, leafWid: 0.022, prof: PROFILE.lance,
    seg: low ? 3 : 5, fold: 0.22, curl: 0.32, petiole: 0.004, spread: 0.58, zJit: 0.72,
    twigR: 0.0032, twigColor: [0.68, 0.34, 0.88],
  };
  const leafMat = leafMaterial('parallel', H, {
    hang: 1, hangTop: H * 0.96, crown: crown.c, canopy: 0.42, trans: 0.92, flutter: 0.06,
    emissive: 0xc254ff, emissiveIntensity: 1.08, pulse: 0.4, pulseSpeed: 1.8,
  });
  plant.pool('leaf', sprigSet(rng, L, 4), leafMat);

  /* floating luminous dandelion-like Woodsprite sacred seeds hovering in the canopy & clearing */
  const wsB = new Builder();
  sculptLathe(wsB, new THREE.Matrix4(), [[0.001, -0.018], [0.018, 0], [0.001, 0.018]], 6, WHITE);
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU, el = (k % 2 ? 0.45 : -0.3);
    blade(wsB, orient(V3(0, 0, 0), V3(Math.cos(a), el, Math.sin(a)), UP), { len: 0.11, wid: 0.012, seg: 3, prof: PROFILE.lance, curl: 0.35, color: WHITE });
  }
  const wsGeo = wsB.build(); wsGeo.userData.flowers = 1;
  plant.pool('flower', [wsGeo], makeMaterial({
    rough: 0.3, treeH: H, flutter: 0.18, foliage: true, trans: 0.8,
    emissive: 0xe4f4ff, emissiveIntensity: 3.4, pulse: 0.45, pulseSpeed: 2.3,
  }));

  const src = pickSites(rng, sites, nW);
  for (const s of src) {
    const out = V3(s.p.x - crown.c.x * 0.3, 0, s.p.z - crown.c.z * 0.3).normalize();
    const d = V3().copy(out).multiplyScalar(0.8).add(rng.unit().multiplyScalar(0.55));
    d.y = rng.range(0.0, 0.45); d.normalize();
    const maxLen = Math.max(0.4, (s.p.y - rng.range(0.28, 1.9)) * 1.05);
    const len = Math.min(maxLen, H * rng.range(0.32, 0.78) * (1 + C.droop * 0.3));
    const n = 12, pts = [s.p.clone()];
    for (let i = 1; i <= n; i++) {
      d.y -= 0.44 * (1 + C.droop * 0.45); d.x += rng.jit(0.05); d.z += rng.jit(0.05); d.normalize();
      const p = V3().copy(pts[i - 1]).addScaledVector(d, len / n);
      p.y = Math.max(0.14, p.y); pts.push(p);
    }
    const b0 = clamp((s.birth ?? 0.42) + 0.04, 0.3, 0.58), b1 = Math.min(0.84, b0 + 0.24);
    tube(W, pts, pts.map((_, i) => lerp(0.009, 0.0022, i / n)), 3, { birth: [b0, b1], color: () => rgb('#e2a6ff') });
    const step = low ? 0.55 : 0.32;
    for (let x = rng.range(0, step); x < len; x += step) {
      const u = x / len, a = alongPath(pts, u);
      const face = V3().copy(out).add(rng.unit().multiplyScalar(1.1)).normalize();
      plant.add('leaf', rng.int(0, 3), orient(a.p, a.d, face, rng.jit(0.8), rng.range(0.82, 1.15) * (low ? 1.35 : 1)), clusterColor(rng, pal, a.p, lerp(0.82, 1.18, u), 1.25), clamp(lerp(b0, b1, u) + 0.05, 0.38, 0.88));
    }
  }
  const nSprites = low ? 18 : ultra ? 68 : 44;
  for (let i = 0; i < nSprites; i++) {
    const a = rng() * TAU, rr = rng.range(0.9, H * 0.58), yy = rng.range(0.65, H * 0.92);
    plant.add('flower', 0, orient(V3(Math.cos(a) * rr, yy, Math.sin(a) * rr), V3(rng.jit(0.3), 1, rng.jit(0.3)), UP, rng() * TAU, rng.range(0.65, 1.35)), lin(rng.pick(['#ffffff', '#d8f2ff', '#ffe2ff'])), clamp(0.62 + (i / nSprites) * 0.24, 0.6, 0.88));
  }
  plant.addLight(V3(0, H * 0.52, 0), 0xde7eff, 3.8, H * 1.9);
  plant.addLight(V3(0, H * 0.14, 0.6 * C.size), 0x72d8ff, 2.2, H * 1.1);
}

/* ---------- 4. Roble ancestral de cristal (Quercus crystallina — Twisted Ancient Oak with Glowing Fissures & Mana Crystals) ---------- */
function growCrystalOak(C) {
  const { plant, rng } = C;
  const P = {
    height: 8.6, radius: 0.42, bark: 'crystal_oak', shape: 'round', texM: 0.74, gnarlAmp: 0.34, leafLevel: 2, leafStep: 0.19, maxSprigs: 3200, roots: 7,
    trunk: { len: 0.70, gnarl: 0.22, up: 0.34, taper: 0.24, flare: 0.68 },
    levels: [
      { count: 12, start: 0.3, end: 0.98, angle: 64, angleVar: 28, len: 0.46, rad: 0.64, segs: 9, gnarl: 0.62, up: 0.68, droop: 0.14, taper: 0.2 },
      { perM: 1.9, min: 2, start: 0.2, end: 0.96, angle: 52, angleVar: 34, len: 0.42, rad: 0.55, segs: 6, gnarl: 0.68, up: 0.34, droop: 0.06, taper: 0.25 },
      { perM: 2.7, min: 2, start: 0.15, end: 0.95, angle: 50, angleVar: 40, len: 0.44, rad: 0.6, segs: 3, gnarl: 0.6, up: 0.24, taper: 0.3 },
    ],
  };
  const H = P.height * C.size, R = P.radius * Math.pow(C.size, 1.2);
  const bt = fantasyTexture('crystal_oak');
  const bark = makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, emissiveMap: bt.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.4, pulse: 0.38, pulseSpeed: 1.35,
    rough: 1.0, side: THREE.FrontSide, treeH: H, env: 0.65, normalScale: 1.5, diffRough: 0.86, barkMoss: 0.14, groundAO: 0.45, groundAOH: 0.45,
  });
  const sites = branchSystem(C, P, H, R, bark);
  const crown = crownOf(sites);
  const S = detailScale(C.detail);
  const want = Math.round(P.maxSprigs * DETAIL[C.detail] * clamp(C.density, 0.2, 1.6) * (0.45 + 0.55 * C.size));

  const L = { leaves: C.detail === 'baja' ? 4 : 6, len: 0.2, leafLen: 0.17, leafWid: 0.105, prof: PROFILE.oak, seg: C.detail === 'baja' ? 4 : 9, fold: 0.22, curl: 0.45 };
  const leafPal = ['#1d4f62', '#266a78', '#1a3f5c', '#2d7a7e', '#3896a4'];
  const leafMat = leafMaterial('pinnate', H, {
    crown: crown.c, canopy: 0.58, trans: 0.85, transTint: new THREE.Color(0.35, 1.3, 1.35),
    emissive: 0x26b8c4, emissiveIntensity: 0.58, pulse: 0.3, pulseSpeed: 1.4,
  });
  plant.pool('leaf', sprigSet(rng, L, 4), leafMat);
  for (const s of pickSites(rng, sites, want)) {
    const bLeaf = clamp((s.birth ?? 0.5) + 0.07 + rng() * 0.08, 0.35, 0.84);
    plant.add('leaf', rng.int(0, 3), sprigMatrix(rng, s, crown, 0.1 + C.droop * 0.4, S * rng.range(0.78, 1.22)), clusterColor(rng, leafPal, s.p, aoAt(crown, s.p), 1.35), bLeaf);
  }

  /* faceted glowing quartz / mana crystal clusters erupting from root hollows & lower trunk forks */
  const ct = fantasyTexture('crystal_quartz');
  const crysB = plant.wood('crystal', makeMaterial({
    map: ct.map, normal: ct.normal, roughMap: ct.rough, emissiveMap: ct.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.8, pulse: 0.4, pulseSpeed: 1.9,
    rough: 1.0, normalScale: 1.2, clearcoat: 0.94, clearcoatRough: 0.06, env: 1.2, treeH: H, side: THREE.FrontSide,
  }));
  const clusters = [
    { p: V3(R * 1.15, 0.05, R * 0.95), sc: 1.15 },
    { p: V3(-R * 1.25, 0.04, R * 0.65), sc: 0.95 },
    { p: V3(R * 0.45, 0.04, -R * 1.35), sc: 1.05 },
    { p: V3(-R * 0.4, H * 0.28, R * 0.72), sc: 0.72 },
  ];
  clusters.forEach((cl, ci) => {
    const cStart = crysB.count;
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + rng.jit(0.4), tilt = k === 0 ? 0.1 : rng.range(0.28, 0.72);
      const dir = V3(Math.cos(a) * tilt, 1, Math.sin(a) * tilt).normalize();
      const ch = (k === 0 ? 0.78 : rng.range(0.28, 0.56)) * cl.sc * C.size;
      const cr = ch * rng.range(0.16, 0.24);
      addCrystalSpire(crysB, orient(V3().copy(cl.p).add(V3(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12)), dir, UP, rng() * TAU), cr, ch, ci * 13 + k);
    }
    crysB.tagSprout(cStart, 0.52 + ci * 0.07, cl.p);
  });

  /* tiny glowing emerald shelf mushrooms colonizing the ancient bark */
  const shTex = fantasyTexture('mycena_cap');
  const shB = plant.wood('shelves', makeMaterial({
    map: shTex.map, normal: shTex.normal, roughMap: shTex.rough, emissiveMap: shTex.emissive,
    emissive: 0x56ffc2, emissiveIntensity: 2.9, pulse: 0.35, pulseSpeed: 1.7,
    rough: 1.0, treeH: H, side: THREE.DoubleSide,
  }));
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU, yy = rng.range(0.45, H * 0.34);
    const out = V3(Math.cos(a), 0, Math.sin(a)), p = V3(out.x * R * 0.92, yy, out.z * R * 0.92);
    const s0 = shB.count;
    const sz = rng.range(0.08, 0.16) * C.size;
    blade(shB, orient(p, V3(out.x, 0.12, out.z), UP, rng.jit(0.25)), { len: sz, wid: sz * 1.45, seg: 5, cross: 2, prof: PROFILE.obovate, cup: -0.25, curl: 0.35, color: rgb('#a2ffdc') });
    shB.tagSprout(s0, 0.62 + (i / 16) * 0.2, p);
  }
  plant.addLight(V3(R * 1.2, 0.55 * C.size, R * 1.1), 0x42ecff, 3.2, 6.5 * C.size);
  plant.addLight(V3(-R * 1.1, H * 0.35, R * 0.8), 0x4cffbe, 2.4, 7.5 * C.size);
}

/* ---------- 5. Helecho estelar (Pteris biolumina — Glowing Bioluminescent Woodland Fern) ---------- */
function growStarFern(C) {
  const { plant, rng } = C;
  const S = C.size;
  addEnchantedTurf(C, 0.52 * S, 0.48 * S, 0.036 * S);

  const fTex = fantasyTexture('star_fern');
  const frondB = plant.wood('fronds', makeMaterial({
    map: fTex.map, normal: fTex.normal, roughMap: fTex.rough, emissiveMap: fTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.25, pulse: 0.36, pulseSpeed: 1.6,
    rough: 1.0, normalScale: 1.2, trans: 0.62, transTint: new THREE.Color(0.35, 1.4, 1.25),
    treeH: 1.6 * S, flutter: 0.05, foliage: true, side: THREE.DoubleSide, groundAO: 0.32, groundAOH: 0.08,
  }));
  const stemB = plant.wood('stems', makeMaterial({
    rough: 0.6, emissive: 0x26c8b8, emissiveIntensity: 0.9, pulse: 0.3, pulseSpeed: 1.6,
    treeH: 1.6 * S, side: THREE.FrontSide, groundAO: 0.45, groundAOH: 0.08,
  }));

  const nFronds = Math.round(lerp(14, 24, clamp((C.density - 0.25) / 1.25)));
  const low = C.detail === 'baja';
  let az = rng() * TAU;
  for (let i = 0; i < nFronds; i++) {
    az += GOLDEN + rng.jit(0.22);
    const tier = i / Math.max(1, nFronds - 1);
    const len = lerp(0.92, 0.52, tier) * S * rng.range(0.88, 1.12);
    const out = V3(Math.cos(az), 0, Math.sin(az));
    const el = lerp(0.45, 1.08, tier) - C.droop * 0.35;
    const nSeg = 14, pts = [V3(out.x * 0.03 * S, 0.02 * S, out.z * 0.03 * S)];
    const d = V3(out.x, el, out.z).normalize();
    for (let k = 1; k <= nSeg; k++) {
      const f = k / nSeg;
      d.y -= (0.09 + 0.14 * (1 - tier) + C.droop * 0.06) * (0.4 + f);
      d.x += rng.jit(0.03 * C.chaos); d.z += rng.jit(0.03 * C.chaos); d.normalize();
      pts.push(V3().copy(pts[k - 1]).addScaledVector(d, len / nSeg));
    }
    const b0 = lerp(0.04, 0.32, tier), b1 = b0 + 0.45;
    tube(stemB, pts, pts.map((_, k) => lerp(0.008, 0.0018, k / nSeg) * S), 5, { birth: [b0, b1], color: () => rgb('#1f665a') });
    const nPairs = low ? 11 : 22;
    for (let k = 0; k < nPairs; k++) {
      const u = lerp(0.14, 0.96, k / (nPairs - 1));
      const s = alongPath(pts, u);
      const side = V3().crossVectors(s.d, UP).normalize();
      const up = V3().crossVectors(side, s.d).normalize();
      const env = Math.sin(Math.PI * Math.pow(u, 0.72));
      const pLen = len * 0.22 * env, pWid = len * 0.048 * (0.5 + 0.5 * env);
      const f0 = frondB.count;
      for (const lr of [-1, 1]) {
        const pd = V3().copy(side).multiplyScalar(lr * 0.88).addScaledVector(s.d, 0.42).addScaledVector(up, 0.15).normalize();
        blade(frondB, orient(s.p, pd, up, rng.jit(0.14)), { len: pLen, wid: pWid, seg: low ? 3 : 5, prof: PROFILE.pinna, fold: 0.25, curl: 0.35, color: WHITE });
      }
      frondB.tagSprout(f0, lerp(b0, b1, u) + 0.04, s.p);
      plant.info.leaves += 2;
    }
  }
  /* curled glowing central fiddlehead croziers unfurling from the heart */
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + rng.jit(0.4), out = V3(Math.cos(a), 0, Math.sin(a));
    const fhPts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, spiral = Math.max(0, t - 0.55) / 0.45 * TAU * 1.15;
      const rSp = (1 - Math.max(0, t - 0.55) / 0.45) * 0.032 * S;
      const baseH = t * 0.28 * S;
      fhPts.push(V3(out.x * (0.04 * S + Math.sin(spiral) * rSp), baseH + (1 - Math.cos(spiral)) * rSp * 0.65, out.z * (0.04 * S + Math.sin(spiral) * rSp)));
    }
    tube(stemB, fhPts, fhPts.map((_, k) => lerp(0.009, 0.0035, k / 16) * S), 6, { birth: [0.06, 0.38], cap: true, color: () => rgb('#64ffe4') });
  }
  plant.addLight(V3(0, 0.38 * S, 0.08 * S), 0x3effdc, 2.1, 2.2 * S);
}

/* ---------- 6. Flor de luna (Selenia noctiluca — Opalescent Hanging Twilight Moon-Lantern Blossoms) ---------- */
function growMoonFlower(C) {
  const { plant, rng } = C;
  const S = C.size, H = 1.25 * S;
  addEnchantedTurf(C, 0.44 * S, 0.42 * S, 0.032 * S);

  const stemB = plant.wood('stems', makeMaterial({
    rough: 0.58, diffRough: 0.72, treeH: H, side: THREE.FrontSide, groundAO: 0.45, groundAOH: 0.1,
  }));
  const leafB = plant.wood('leaves', leafMaterial('pinnate', H, {
    rough: 0.68, trans: 0.55, transTint: new THREE.Color(0.4, 0.9, 1.3), flutter: 0.04,
    emissive: 0x1c6e8c, emissiveIntensity: 0.4, side: THREE.DoubleSide,
  }));
  const pTex = fantasyTexture('moon_petal');
  const petB = plant.wood('petals', makeMaterial({
    map: pTex.map, normal: pTex.normal, roughMap: pTex.rough, emissiveMap: pTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.35, pulse: 0.35, pulseSpeed: 1.5,
    rough: 1.0, normalScale: 1.1, trans: 0.72, transTint: new THREE.Color(0.75, 1.05, 1.45),
    treeH: H, side: THREE.DoubleSide, env: 0.9,
  }));
  const heartB = plant.wood('heart', makeMaterial({
    rough: 0.25, emissive: 0xffe478, emissiveIntensity: 3.6, pulse: 0.42, pulseSpeed: 2.1,
    treeH: H, side: THREE.DoubleSide,
  }));

  /* dark iridescent basal heart leaves arching gracefully outward over the mossy turf */
  for (let i = 0; i < 9; i++) {
    const a = i * GOLDEN + rng.jit(0.3), out = V3(Math.cos(a), 0, Math.sin(a));
    const l0 = leafB.count;
    blade(leafB, orient(V3(out.x * 0.04 * S, 0.025 * S, out.z * 0.04 * S), V3(out.x * 0.96, 0.34, out.z * 0.96), UP, rng.jit(0.25)), {
      len: rng.range(0.24, 0.38) * S, wid: rng.range(0.11, 0.18) * S, seg: 7, cross: 2,
      prof: PROFILE.heart, fold: 0.28, curl: rng.range(1.15, 1.75), color: rgb(rng.pick(['#163a4c', '#1a3252', '#144242'])),
    });
    leafB.tagSprout(l0, 0.08 + i * 0.03, V3(0, 0.03 * S, 0));
    plant.info.leaves++;
  }

  const nStalks = Math.round(lerp(5, 9, clamp((C.density - 0.25) / 1.25)));
  const low = C.detail === 'baja';
  for (let i = 0; i < nStalks; i++) {
    const a = i * GOLDEN + rng.jit(0.35), out = V3(Math.cos(a), 0, Math.sin(a));
    const sh = H * (i === 0 ? 1.0 : rng.range(0.62, 0.94));
    const reach = sh * rng.range(0.28, 0.56);
    const p0 = V3(out.x * 0.025 * S, 0.02 * S, out.z * 0.025 * S);
    const tip = V3(out.x * reach, sh * 0.86, out.z * reach);
    const pts = bezier3(p0, V3(out.x * reach * 0.25, sh * 0.62, out.z * reach * 0.25), V3(out.x * reach * 0.85, sh * 1.12, out.z * reach * 0.85), tip, 16);
    const b0 = 0.05 + i * 0.04, b1 = b0 + 0.38;
    tube(stemB, pts, pts.map((_, k) => lerp(0.011, 0.0042, k / 16) * S), 7, { birth: [b0, b1], color: () => rgb('#20384e') });

    /* hanging opalescent twilight lantern blossom with glowing golden-cyan nectar heart */
    const bDir = V3(out.x * 0.25, -0.95, out.z * 0.25).normalize();
    const flR = rng.range(0.095, 0.145) * S;
    const flM = orient(tip, bDir, UP, rng() * TAU);
    const f0 = petB.count, h0 = heartB.count;
    for (let layer = 0; layer < 2; layer++) {
      const nPet = 6;
      for (let k = 0; k < nPet; k++) {
        const pa = (k / nPet) * TAU + layer * (Math.PI / nPet);
        const open = layer === 0 ? 0.52 : 0.30;
        const pDir = V3(Math.cos(pa) * open, 1, Math.sin(pa) * open).normalize();
        const pFace = V3(-Math.cos(pa), 0.2, -Math.sin(pa)).normalize();
        blade(petB, orient(V3(0, 0.004 * S, 0), pDir, pFace).premultiply(flM), {
          len: flR * (layer === 0 ? 1.0 : 0.78), wid: flR * (layer === 0 ? 0.56 : 0.42),
          seg: low ? 5 : 9, cross: 2, prof: PROFILE.ovate, cup: 0.42, curl: layer === 0 ? -0.65 : -0.35, color: WHITE,
        });
      }
    }
    /* luminous nectar heart & delicate glowing curved stamens */
    sculptLathe(heartB, flM, [[0.001, 0], [flR * 0.15, flR * 0.18], [flR * 0.11, flR * 0.36], [0.001, flR * 0.42]], 10, { col: rgb('#ffe680') });
    for (let k = 0; k < 7; k++) {
      const sa = k / 7 * TAU;
      const sPts = bezier3(V3(0, flR * 0.15, 0), V3(Math.cos(sa) * flR * 0.16, flR * 0.48, Math.sin(sa) * flR * 0.16), V3(Math.cos(sa) * flR * 0.26, flR * 0.85, Math.sin(sa) * flR * 0.26), V3(Math.cos(sa) * flR * 0.18, flR * 1.12, Math.sin(sa) * flR * 0.18), 7).map((v) => v.applyMatrix4(flM));
      tube(heartB, sPts, sPts.map(() => 0.0022 * S), 4, { color: () => rgb('#fff0a8') });
      const ep = sPts[sPts.length - 1], pr = 0.0065 * S;
      sculptLathe(heartB, new THREE.Matrix4().makeTranslation(ep.x, ep.y, ep.z), [[0.0005, -pr], [pr, 0], [0.0005, pr]], 6, { col: rgb('#8ef6ff') });
    }
    petB.tagSprout(f0, b1 + 0.02, tip);
    heartB.tagSprout(h0, b1 + 0.05, tip);
    plant.info.flowers++;
  }
  plant.addLight(V3(0, H * 0.72, 0.12 * S), 0x88dcff, 2.5, 2.8 * S);
  plant.addLight(V3(0.08 * S, H * 0.55, 0.08 * S), 0xffd86e, 1.5, 2.0 * S);
}

/* ---------- 7. Espiral de Pandora (Helicoradium spirale — Avatar Helicoradian Marine-Coral Bioluminescent Plumes) ---------- */
function growPandoraSpiral(C) {
  const { plant, rng } = C;
  const S = C.size, H = 1.15 * S;
  addEnchantedTurf(C, 0.48 * S, 0.44 * S, 0.032 * S);

  const stalkB = plant.wood('stalk', makeMaterial({
    rough: 0.48, clearcoat: 0.28, clearcoatRough: 0.3,
    emissive: 0x621848, emissiveIntensity: 0.75, pulse: 0.3, pulseSpeed: 1.8,
    treeH: H, side: THREE.FrontSide, groundAO: 0.42, groundAOH: 0.08,
  }));
  const fTex = fantasyTexture('pandora_frond');
  const plumeB = plant.wood('plume', makeMaterial({
    map: fTex.map, normal: fTex.normal, roughMap: fTex.rough, emissiveMap: fTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.35, pulse: 0.38, pulseSpeed: 1.9,
    rough: 1.0, normalScale: 1.35, trans: 0.65, transTint: new THREE.Color(1.5, 0.42, 0.78),
    treeH: H, flutter: 0.04, side: THREE.DoubleSide, env: 0.85,
  }));

  const count = Math.round(lerp(5, 9, clamp((C.density - 0.25) / 1.25)));
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  for (let i = 0; i < count; i++) {
    const a = i === 0 ? 0 : i * GOLDEN + rng.jit(0.3);
    const rDist = i === 0 ? 0 : rng.range(0.11, 0.28) * S;
    const base = V3(Math.cos(a) * rDist, 0.01 * S, Math.sin(a) * rDist);
    const sh = H * (i === 0 ? 1.0 : rng.range(0.46, 0.88));
    const maxR = sh * rng.range(0.24, 0.32);
    const lean = (i === 0 ? 0.06 : rng.range(0.14, 0.34)) * (0.6 + C.chaos * 0.4);
    const out = i === 0 ? V3(0.2, 0, 0.2).normalize() : V3(Math.cos(a), 0, Math.sin(a));
    const tip = V3().copy(base).addScaledVector(out, sh * lean).add(V3(0, sh, 0));
    const pts = bezier3(base, V3().copy(base).add(V3(0, sh * 0.36, 0)), V3().copy(base).addScaledVector(out, sh * lean * 0.65).add(V3(0, sh * 0.72, 0)), tip, 18);
    const b0 = lerp(0.04, 0.36, i / Math.max(1, count - 1)), b1 = Math.min(0.84, b0 + 0.44);
    tube(stalkB, pts, pts.map((_, k) => lerp(0.022, 0.004, k / 18) * S), 10, { birth: [b0, b1], cap: true, color: () => rgb('#641e44') });

    /* helical coiled feathery coral-plume ribbon spiraling smoothly around the tapering stalk */
    const turns = 4.6;
    const nSteps = low ? 58 : ultra ? 160 : 112;
    const start = plumeB.count, i0 = plumeB.i.length;
    const row = 5;
    for (let k = 0; k <= nSteps; k++) {
      const t = k / nSteps;
      const uStem = lerp(0.12, 0.99, t);
      const sp = alongPath(pts, uStem);
      const theta = t * turns * TAU + i * 1.4;
      const e1 = Math.abs(sp.d.y) < 0.95 ? V3(0, 1, 0).cross(sp.d).normalize() : V3(1, 0, 0).cross(sp.d).normalize();
      const e2 = V3().crossVectors(sp.d, e1).normalize();
      const radDir = V3().addScaledVector(e1, Math.cos(theta)).addScaledVector(e2, Math.sin(theta));
      const env = Math.pow(1 - t, 0.72) * smooth(0.0, 0.12, t);
      const span = maxR * env;
      const bt = lerp(b0, b1, t);
      for (let j = 0; j < row; j++) {
        const f = j / (row - 1);
        const cup = Math.sin(f * Math.PI) * span * 0.24 - f * f * span * 0.18;
        const ruffle = Math.sin(t * 95) * span * 0.06 * f;
        _d.copy(sp.p).addScaledVector(radDir, 0.006 * S + f * span).addScaledVector(sp.d, cup + ruffle);
        plumeB.vert(_d, f, t * 4, WHITE, bt, sp.p);
      }
    }
    plumeB.hasGrowth = true;
    for (let k = 0; k < nSteps; k++) for (let j = 0; j < row - 1; j++) {
      const vA = start + k * row + j, vB = vA + 1, vC = vA + row, vD = vC + 1;
      plumeB.tri(vA, vB, vC); plumeB.tri(vB, vD, vC);
    }
    plumeB.normals(i0);
    plant.info.flowers++;
  }
  plant.addLight(V3(0, H * 0.55, 0.14 * S), 0xff4ea6, 2.6, 2.4 * S);
  plant.addLight(V3(-0.15 * S, H * 0.35, 0.1 * S), 0xff8c48, 1.4, 1.8 * S);
}

/* ---------- 8. Árbol trenzado ancestral (Arbor helixia — Helical Braided World-Tree, Exposed Roots & Giant Cyan Mushrooms) ---------- */
function growBraidedTree(C) {
  const { plant, rng } = C;
  const S = C.size, H = 7.4 * S;
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  addEnchantedTurf(C, 2.55 * S, 2.35 * S, 0.14 * S);

  const bt = fantasyTexture('braid_bark');
  const barkMat = makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, emissiveMap: bt.emissive,
    emissive: 0xffffff, emissiveIntensity: 1.95, pulse: 0.32, pulseSpeed: 1.4,
    rough: 1.0, normalScale: 2.0, diffRough: 0.84, barkMoss: 0.88,
    treeH: H, side: THREE.FrontSide, env: 0.55, groundAO: 0.45, groundAOH: 0.65,
  });
  const W = plant.wood('bark', barkMat);

  /* Central organic trunk spine (height ~ 0.48*H) wrapped by 3 helically braided massive trunk strands */
  const leanX = rng.jit(0.45) * S, leanZ = rng.jit(0.45) * S;
  const trunkTop = V3(leanX, H * 0.48, leanZ);
  const spine = bezier3(V3(0, -0.05, 0), V3(leanX * 0.25, H * 0.16, leanZ * 0.25), V3(leanX * 0.65, H * 0.34, leanZ * 0.65), trunkTop, 28);

  const strands = 3;
  const strandSteps = low ? 22 : ultra ? 46 : 34;
  const boughBases = [];
  for (let s = 0; s < strands; s++) {
    const a0 = (s / strands) * TAU + rng.jit(0.18);
    const pts = [], radii = [];
    for (let k = 0; k <= strandSteps; k++) {
      const t = k / strandSteps;
      const sp = alongPath(spine, t);
      const theta = a0 + t * 1.85 * TAU;
      /* wide root-flare weave at bottom, tight helical braid up the trunk, parting into primary boughs at top */
      const spread = S * (lerp(0.42, 0.14, smooth(0.0, 0.32, t)) + smooth(0.76, 1.0, t) * 0.24);
      const px = sp.p.x + Math.cos(theta) * spread;
      const pz = sp.p.z + Math.sin(theta) * spread;
      pts.push(V3(px, sp.p.y, pz));
      radii.push(S * lerp(0.28, 0.135, Math.pow(t, 0.65)) * (1 + Math.sin(t * 9 + s * 2) * 0.08));
    }
    tube(W, pts, radii, low ? 8 : 12, { uRep: 2, vScale: 0.42, uTwist: 1.4, birth: [0.01, 0.36], color: () => WHITE });
    boughBases.push({ p: pts[pts.length - 1].clone(), a: a0 + 1.85 * TAU, r: radii[radii.length - 1] });
  }

  /* Sweeping exposed knotted buttress roots crawling organically over the mossy mound (Images 2 & 4) */
  const nRoots = low ? 6 : 9;
  const rootSpots = [];
  for (let i = 0; i < nRoots; i++) {
    const a = (i / nRoots) * TAU + rng.jit(0.28);
    const len = rng.range(1.65, 2.55) * S;
    const dir = V3(Math.cos(a), 0, Math.sin(a));
    const side = V3(-Math.sin(a), 0, Math.cos(a));
    const p0 = V3(dir.x * 0.28 * S, rng.range(0.32, 0.58) * S, dir.z * 0.28 * S);
    const p1 = V3().copy(dir).multiplyScalar(len * 0.36).addScaledVector(side, rng.jit(0.28) * S).setY(rng.range(0.22, 0.42) * S);
    const p2 = V3().copy(dir).multiplyScalar(len * 0.72).addScaledVector(side, rng.jit(0.36) * S).setY(rng.range(0.08, 0.19) * S);
    const p3 = V3().copy(dir).multiplyScalar(len).addScaledVector(side, rng.jit(0.3) * S).setY(-0.04 * S);
    const rPts = bezier3(p0, p1, p2, p3, 14);
    const rRad = rPts.map((_, k) => lerp(0.19, 0.022, Math.pow(k / 14, 0.75)) * S);
    tube(W, rPts, rRad, low ? 6 : 9, { uRep: 1, vScale: 0.45, birth: [0.02, 0.26], cap: true, color: () => WHITE });
    rootSpots.push({ p: alongPath(rPts, rng.range(0.38, 0.72)).p, a });
  }

  /* Spreading gnarled primary & secondary boughs supporting a rich indigo-teal woodland canopy */
  const pal = ['#1a4e5c', '#23666c', '#1e4268', '#2a7874', '#305486'];
  const L = { leaves: low ? 5 : 8, len: 0.24, leafLen: 0.16, leafWid: 0.072, prof: PROFILE.ovate, seg: low ? 3 : 5, fold: 0.24, curl: 0.35, spread: 0.9, zJit: 0.65, twigColor: [0.16, 0.26, 0.24] };
  const leafMat = leafMaterial('pinnate', H, {
    crown: V3(0, H * 0.72, 0), canopy: 0.52, trans: 0.85,
    transTint: new THREE.Color(0.35, 1.25, 1.35), rough: 0.46, flutter: 0.06, env: 0.85,
    emissive: 0x164c64, emissiveIntensity: 0.38, pulse: 0.22,
  });
  plant.pool('leaf', sprigSet(rng, L, 4), leafMat);

  /* Hanging luminous wisteria/moss garlands suspended beneath major boughs (Images 2 & 3) */
  const wt = fantasyTexture('arcane_wisteria');
  const drapeB = plant.wood('drapes', makeMaterial({
    map: wt.map, normal: wt.normal, roughMap: wt.rough, emissiveMap: wt.emissive,
    emissive: 0xb8dcff, emissiveIntensity: 1.55, pulse: 0.34, pulseSpeed: 1.6,
    rough: 1.0, trans: 0.65, transTint: new THREE.Color(0.55, 0.95, 1.6),
    treeH: H, hang: 1.15, hangTop: H * 0.85, side: THREE.DoubleSide, env: 0.75,
  }));

  const nBoughs = 6;
  for (let i = 0; i < nBoughs; i++) {
    const base = boughBases[i % boughBases.length];
    const az = (i / nBoughs) * TAU + rng.jit(0.35);
    const dir = V3(Math.cos(az), rng.range(0.38, 0.72), Math.sin(az)).normalize();
    const len = H * rng.range(0.42, 0.58);
    const p1 = V3().copy(base.p).addScaledVector(dir, len * 0.38).add(V3(rng.jit(0.25) * S, 0.32 * S, rng.jit(0.25) * S));
    const p2 = V3().copy(base.p).addScaledVector(dir, len * 0.74).add(V3(rng.jit(0.35) * S, 0.22 * S, rng.jit(0.35) * S));
    const p3 = V3().copy(base.p).addScaledVector(dir, len).add(V3(0, -C.droop * 0.55 * S, 0));
    const bPts = bezier3(base.p, p1, p2, p3, 14);
    const r0 = base.r * (i < 3 ? 0.92 : 0.74);
    tube(W, bPts, bPts.map((_, k) => lerp(r0, 0.028 * S, Math.pow(k / 14, 0.82))), low ? 6 : 8, { uRep: 1, vScale: 0.5, birth: [0.28, 0.62], cap: true, color: () => WHITE });

    /* Secondary sub-branches & dense foliage clusters */
    const nSub = low ? 3 : 5;
    for (let j = 0; j < nSub; j++) {
      const u = lerp(0.36, 0.95, j / Math.max(1, nSub - 1));
      const sp = alongPath(bPts, u);
      const sAz = az + (j % 2 ? 1 : -1) * rng.range(0.45, 1.05);
      const sDir = V3(Math.cos(sAz), rng.range(0.18, 0.62), Math.sin(sAz)).normalize();
      const sLen = len * rng.range(0.38, 0.58);
      const sEnd = V3().copy(sp.p).addScaledVector(sDir, sLen).add(V3(0, -C.droop * 0.3 * S, 0));
      const sPts = bezier3(sp.p, V3().lerpVectors(sp.p, sEnd, 0.35).add(V3(0, 0.22 * S, 0)), V3().lerpVectors(sp.p, sEnd, 0.7).add(V3(0, 0.14 * S, 0)), sEnd, 8);
      tube(W, sPts, sPts.map((_, k) => lerp(r0 * 0.42 * (1 - u * 0.4), 0.012 * S, k / 8)), 5, { birth: [0.46, 0.74], cap: true, color: () => WHITE });

      /* Foliage sprigs clustered along sub-branch */
      const nLeaf = Math.round(lerp(5, 11, clamp((C.density - 0.25) / 1.25)) * (low ? 0.55 : ultra ? 1.25 : 1));
      for (let m = 0; m < nLeaf; m++) {
        const lu = rng.range(0.35, 1.0);
        const lp = alongPath(sPts, lu).p.clone().add(V3(rng.jit(0.42), rng.jit(0.28), rng.jit(0.42)).multiplyScalar(S));
        const ld = V3(rng.jit(0.9), rng.range(0.15, 0.85), rng.jit(0.9)).normalize();
        plant.add('leaf', rng.int(0, 3), orient(lp, ld, UP, rng.jit(0.6), rng.range(1.1, 1.85) * S), clusterColor(rng, pal, lp, rng.range(0.85, 1.15), 1.4), clamp(0.56 + lu * 0.24 + rng() * 0.08, 0.52, 0.88));
      }

      /* Hanging luminous mist-blue wisteria/moss drapes dangling downward from boughs */
      if (j > 0 && rng() < 0.78) {
        const dp = alongPath(sPts, rng.range(0.4, 0.88)).p;
        const dLen = rng.range(0.85, 1.65) * S;
        const dPts = bezier3(dp, V3(dp.x + rng.jit(0.06) * S, dp.y - dLen * 0.35, dp.z + rng.jit(0.06) * S), V3(dp.x + rng.jit(0.08) * S, dp.y - dLen * 0.7, dp.z + rng.jit(0.08) * S), V3(dp.x + rng.jit(0.09) * S, dp.y - dLen, dp.z + rng.jit(0.09) * S), 10);
        const d0 = drapeB.count;
        tube(drapeB, dPts, dPts.map((_, k) => lerp(0.048, 0.008, Math.pow(k / 10, 0.7)) * S * (0.75 + 0.25 * Math.sin(k * 2.1))), 5, { birth: [0.64, 0.90], cap: true, color: () => WHITE });
        drapeB.hasGrowth = true;
      }
    }
  }

  /* Bracket shelf polypores growing along the mossy ancient trunk (Image 2) */
  const shB = plant.wood('shelves', makeMaterial({
    map: fungusTexture('trametes_top').map, normal: fungusTexture('trametes_top').normal, roughMap: fungusTexture('trametes_top').rough,
    rough: 1.0, normalScale: 1.5, treeH: H, side: THREE.DoubleSide, env: 0.65,
  }));
  for (let i = 0; i < (low ? 7 : 13); i++) {
    const t = rng.range(0.18, 0.66), sp = alongPath(spine, t);
    const a = rng() * TAU, rad = S * lerp(0.42, 0.28, t);
    const at = V3(sp.p.x + Math.cos(a) * rad, sp.p.y, sp.p.z + Math.sin(a) * rad);
    const out = V3(Math.cos(a), 0.14, Math.sin(a)).normalize();
    const fanR = rng.range(0.12, 0.26) * S;
    const s0 = shB.count;
    blade(shB, orient(at, out, UP, rng.jit(0.2)), { len: fanR, wid: fanR * 1.35, seg: 6, cross: 4, prof: PROFILE.obovate, cup: -0.14, wave: 0.08, phase: i * 1.9, color: rgb('#a27248') });
    shB.tagSprout(s0, clamp(0.42 + t * 0.26, 0.4, 0.78), at);
  }

  /* Giant spotted glowing cyan mushrooms nestled around the sweeping roots (Images 2 & 4) */
  const gcTex = fantasyTexture('giant_cyan_cap'), ggTex = fantasyTexture('giant_cyan_gills');
  const capB = plant.wood('cap', makeMaterial({
    map: gcTex.map, normal: gcTex.normal, roughMap: gcTex.rough, emissiveMap: gcTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.35, pulse: 0.35, pulseSpeed: 1.7,
    rough: 1.0, clearcoat: 0.38, clearcoatRough: 0.2, normalScale: 1.3,
    trans: 0.55, transTint: new THREE.Color(0.35, 1.45, 1.6), treeH: H, side: THREE.FrontSide, env: 0.8,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: ggTex.map, normal: ggTex.normal, roughMap: ggTex.rough, emissiveMap: ggTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.85, pulse: 0.38, pulseSpeed: 1.7,
    rough: 1.0, normalScale: 1.8, treeH: H, side: THREE.DoubleSide, env: 0.7,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    map: fungusTexture('stipe_white').map, normal: fungusTexture('stipe_white').normal, roughMap: fungusTexture('stipe_white').rough,
    emissive: 0x3ef2ff, emissiveIntensity: 0.82, pulse: 0.28, pulseSpeed: 1.7,
    rough: 0.8, treeH: H, side: THREE.FrontSide, groundAO: 0.32, groundAOH: 0.14,
  }));

  const mSpecs = [
    { x: 1.15, z: 0.95, h: 0.78, r: 0.44 },
    { x: 1.52, z: 0.62, h: 0.44, r: 0.24 },
    { x: -1.18, z: 0.88, h: 0.66, r: 0.36 },
    { x: -0.82, z: 1.24, h: 0.36, r: 0.20 },
    { x: 0.48, z: -1.25, h: 0.58, r: 0.32 },
    { x: -1.35, z: -0.62, h: 0.50, r: 0.28 },
    { x: 0.12, z: 1.38, h: 0.32, r: 0.18 },
  ];
  const mN = low ? 5 : mSpecs.length;
  for (let i = 0; i < mN; i++) {
    const ms = mSpecs[i];
    const base = V3(ms.x * S + rng.jit(0.12) * S, 0.02 * S, ms.z * S + rng.jit(0.12) * S);
    const mh = ms.h * S, cr = ms.r * S;
    const out = V3(base.x, 0, base.z).normalize();
    const top = V3().copy(base).addScaledVector(out, mh * 0.2).add(V3(0, mh, 0));
    const stPts = bezier3(base, V3().copy(base).add(V3(0, mh * 0.38, 0)), V3().copy(base).addScaledVector(out, mh * 0.14).add(V3(0, mh * 0.74, 0)), top, 10);
    const b0 = clamp(0.42 + i * 0.055, 0.4, 0.78), b1 = Math.min(0.92, b0 + 0.22);
    tube(stipeB, stPts, stPts.map((_, k) => lerp(cr * 0.21, cr * 0.11, k / 10) * (1 + (k === 6 ? 0.22 : 0))), low ? 8 : 12, { birth: [b0, b1], cap: true, color: () => rgb('#d8fffc') });

    const capM = orient(top, V3(out.x * 0.18, 1, out.z * 0.18).normalize(), out);
    const capProf = [
      [cr * 0.98, -cr * 0.14], [cr * 1.02, -cr * 0.02], [cr * 0.92, cr * 0.14],
      [cr * 0.68, cr * 0.28], [cr * 0.36, cr * 0.38], [cr * 0.08, cr * 0.42], [0.001, cr * 0.43],
    ];
    const c0 = capB.count;
    sculptLathe(capB, capM, capProf, low ? 18 : 28, { col: WHITE, amp: 0.05, freq: 5, phase: i * 2.1, vFlip: true });
    capB.tagSprout(c0, b1 - 0.04, top);

    const g0 = gillB.count;
    sculptLathe(gillB, capM, [[cr * 0.1, -cr * 0.14], [cr * 0.38, -cr * 0.10], [cr * 0.74, -cr * 0.12], [cr * 0.97, -cr * 0.14]], low ? 18 : 28, { col: WHITE, amp: 0.04, freq: 20, phase: i });
    gillB.tagSprout(g0, b1 - 0.03, top);
    plant.info.caps++;
  }

  plant.addLight(V3(0.4 * S, H * 0.28, 0.9 * S), 0x38eeff, 3.8, 7.5 * S);
  plant.addLight(V3(-0.9 * S, H * 0.18, 0.8 * S), 0x52f8e4, 2.4, 5.2 * S);
  plant.addLight(V3(0, H * 0.66, 0.5 * S), 0x9e74ff, 2.6, 8.0 * S);
}

/* ---------- 9. Glicinia arcana (Wisteria noctiluca — Gothic Conservatory Glowing Violet Climbing Wisteria, Images 1 & 3) ---------- */
function makeArcaneRaceme(rng) {
  const B = new Builder();
  const L = rng.range(0.42, 0.78);
  tube(B, [V3(), V3(rng.jit(0.025), -L * 0.48, rng.jit(0.025)), V3(rng.jit(0.045), -L, rng.jit(0.045))], [0.0035, 0.0022, 0.001], 3, { color: () => [0.22, 0.14, 0.34] });
  const n = 56;
  for (let i = 0; i < n; i++) {
    const t = i / n, a = i * GOLDEN, r = (1 - t * 0.72) * 0.062;
    const at = V3(Math.cos(a) * r, -0.02 - t * L, Math.sin(a) * r);
    const out = V3(Math.cos(a), rng.jit(0.28), Math.sin(a)).normalize();
    const s = 0.042 * (1 - t * 0.56);
    const c = lerp(0.88, 1.0, t);
    blade(B, orient(at, V3(out.x, 0.45, out.z), out), { len: s, wid: s * 0.96, seg: 3, prof: PROFILE.obovate, cup: 0.42, color: [c, c * 0.92, 1.0] });
  }
  const g = B.build();
  g.userData.flowers = 1;
  return g;
}

function growArcaneWisteria(C) {
  const { plant, rng } = C;
  const P = {
    leaf: 'pinnate', tex: 'pinnate', len: 0.072, pairs: 3, petiole: 0.024, stalk: [0.16, 0.14, 0.28],
    steps: 4600, length: 5.2, spacing: 0.42, climb: 0.17, wander: 0.26, twine: 0.15, hang: 12, per: 0.85,
    stemR: 0.048, rough: 0.46,
  };
  const { geo, tex } = supportGeometry(C.support);
  const t = surfaceTexture(tex);
  const supMat = makeMaterial({ map: t.map, normal: t.normal, rough: 0.92, color: 0xbac2d2, treeH: 1e5, side: THREE.DoubleSide, env: 0.55 });

  const index = new SurfaceIndex(geo);
  const auto = autoSeeds(index, geo, rng, 3);
  const manual = (C.seeds || []).map((a) => ({ point: V3(a[0], a[1], a[2]), n: V3(a[3], a[4], a[5]) }));
  const shoots = crawl(C, index, C.onlyManual && manual.length ? manual : auto.concat(manual), P);

  let maxDist = 0.01;
  for (const s of shoots) maxDist = Math.max(maxDist, s.dist[s.dist.length - 1]);
  const born = (d) => (d / maxDist) * 0.88;

  const bark = fantasyTexture('silver_elder');
  const stemMat = makeMaterial({
    map: bark.map, normal: bark.normal, roughMap: bark.rough, emissiveMap: bark.emissive,
    emissive: 0xc296ff, emissiveIntensity: 1.15, pulse: 0.28, pulseSpeed: 1.5,
    rough: 1.0, normalScale: 1.5, treeH: 1e5, side: THREE.FrontSide, vine: true,
  });
  const W = plant.wood('vine', stemMat);
  for (const s of shoots) {
    const n = s.pts.length - 1;
    const r0 = P.stemR * [1, 0.46, 0.28, 0.18][s.depth];
    const radii = s.pts.map((_, i) => lerp(r0, 0.0022, Math.pow(i / n, 0.8)));
    const sides = s.depth === 0 ? 8 : s.depth === 1 ? 5 : 3;
    const lifted = s.pts.map((p, i) => V3().copy(p).addScaledVector(s.nrm[i], radii[i] * 0.6));
    const first = W.count;
    tube(W, lifted, radii, sides, { uRep: 1, vScale: 0.5, vOffset: rng(), color: () => WHITE });
    W.hasGrowth = true;
    for (let v = first; v < W.count; v++) W.birth[v] = born(s.dist[Math.min(n, Math.floor((v - first) / (sides + 1)))]);
  }

  const pal = ['#2c4a62', '#344878', '#2a5a5c', '#483c7c'];
  const leafMat = leafMaterial('pinnate', 1e5, {
    rough: P.rough, trans: 0.72, transTint: new THREE.Color(0.65, 0.82, 1.5),
    emissive: 0x261c58, emissiveIntensity: 0.42, pulse: 0.2,
    flutter: 0.06, env: 0.75, vine: true,
  });
  plant.pool('leaf', Array.from({ length: 4 }, () => vineLeaf(rng, P)), leafMat);

  const ft = fantasyTexture('arcane_wisteria');
  const flMat = makeMaterial({
    map: ft.map, normal: ft.normal, roughMap: ft.rough, emissiveMap: ft.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.05, pulse: 0.36, pulseSpeed: 1.75,
    rough: 1.0, normalScale: 0.8, sheen: 0.38, sheenColor: 0xe6b8ff,
    treeH: 1e5, trans: 0.72, transTint: new THREE.Color(1.2, 0.65, 1.65),
    flutter: 0.04, vine: true, side: THREE.DoubleSide,
  });
  plant.pool('flower', Array.from({ length: 3 }, () => makeArcaneRaceme(rng)), flMat);

  const quality = C.detail === 'ultra' ? 1.15 : C.detail === 'alta' ? 1 : C.detail === 'media' ? 0.72 : 0.48;
  const grow = 1 / Math.sqrt(quality);
  const flTint = ['#ffffff', '#e8ccff', '#c8dcff', '#f4c8ff'];
  for (const s of shoots) {
    for (let i = 1; i < s.pts.length; i++) {
      const n = s.nrm[i], tan = V3().subVectors(s.pts[i], s.pts[i - 1]).normalize();
      const tip = i / (s.pts.length - 1);
      const count = Math.floor(P.per * quality + rng());
      for (let k = 0; k < count; k++) {
        const side = V3().crossVectors(n, tan).normalize();
        const p = V3().copy(s.pts[i]).addScaledVector(tan, rng.jit(0.045)).addScaledVector(side, rng.jit(0.035)).addScaledVector(n, rng.range(0.008, 0.032));
        const dir = V3(rng.jit(0.8), -rng.range(0.25, 1), rng.jit(0.8)).addScaledVector(tan, 0.35);
        dir.addScaledVector(n, -dir.dot(n)).normalize().addScaledVector(n, rng.range(0.1, 0.75));
        const face = V3().copy(n).addScaledVector(UP, 0.55).add(rng.unit().multiplyScalar(0.45)).normalize();
        const size = rng.range(0.75, 1.25) * (tip > 0.85 ? 0.65 : 1) * grow;
        plant.add('leaf', rng.int(0, 3), orient(p, dir, face, rng.jit(0.3), size), clusterColor(rng, pal, p, rng.range(0.85, 1.15), 1.3), born(s.dist[i]) + rng() * 0.03);
      }
      if (s.pts[i].y > 0.65 && rng() < 0.24 * quality) {
        const at = V3().copy(s.pts[i]).addScaledVector(n, rng.range(0.06, 0.16));
        const M = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(1, 1, 1).multiplyScalar(rng.range(0.78, 1.35)));
        plant.add('flower', rng.int(0, 2), M, lin(rng.pick(flTint)), Math.min(0.95, born(s.dist[i]) + 0.05));
      }
    }
  }
  plant.finish();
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
  plant.addLight(V3(0, b.max.y * 0.72, b.max.z + 0.6), 0xba74ff, 3.2, 6.2);
  plant.addLight(V3(0, b.max.y * 0.42, -(b.max.z + 0.5)), 0x7a9cff, 1.8, 5.2);
}

/* ---------- 10. Loto amatista y helechos (Nymphaea amethystina — Gothic Conservatory Glowing Lotus & Purple Ferns, Image 1) ---------- */
function growAmethystLotus(C) {
  const { plant, rng } = C;
  const S = C.size, H = 0.78 * S;
  const low = C.detail === 'baja', ultra = C.detail === 'ultra';
  addEnchantedTurf(C, 0.72 * S, 0.64 * S, 0.045 * S);

  /* Weathered mossy Gothic masonry slabs nestled beneath the lotus cluster (Image 1) */
  const stTex = surfaceTexture('stone');
  const stB = plant.wood('stone', makeMaterial({
    map: stTex.map, normal: stTex.normal, rough: 0.92, color: 0x9aa0ae,
    treeH: 4, side: THREE.FrontSide, groundAO: 0.42, groundAOH: 0.08,
  }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.35 + rng.jit(0.25);
    const sx = Math.cos(a) * 0.36 * S, sz = Math.sin(a) * 0.32 * S;
    const sw = rng.range(0.16, 0.28) * S, sh = rng.range(0.05, 0.09) * S, sd = rng.range(0.14, 0.22) * S;
    const rockM = new THREE.Matrix4().compose(V3(sx, sh * 0.42, sz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rng.jit(0.08), a + rng.jit(0.4), rng.jit(0.08))), V3(1, 1, 1));
    sculptLathe(stB, rockM, [[sw, -sh * 0.5], [sw * 0.96, sh * 0.35], [sw * 0.75, sh * 0.5], [0.001, sh * 0.52]], 6, { col: rgb('#7e8494'), amp: 0.14, freq: 3, phase: i * 1.9 });
  }
  stB.tagStatic(0);

  /* Arched glowing amethyst-tipped conservatory ferns framing the lotus flowers */
  const fTex = fantasyTexture('amethyst_fern');
  const fernB = plant.wood('fronds', makeMaterial({
    map: fTex.map, normal: fTex.normal, roughMap: fTex.rough, emissiveMap: fTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 1.55, pulse: 0.28, pulseSpeed: 1.6,
    rough: 1.0, normalScale: 1.15, trans: 0.68, transTint: new THREE.Color(1.25, 0.55, 1.55),
    treeH: H, flutter: 0.05, side: THREE.DoubleSide, env: 0.8,
  }));
  const stemB = plant.wood('stems', makeMaterial({
    rough: 0.62, treeH: H, side: THREE.FrontSide, groundAO: 0.42, groundAOH: 0.08,
  }));

  const nFronds = Math.round(lerp(9, 17, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nFronds; i++) {
    const a = i * GOLDEN + rng.jit(0.24);
    const tier = i / nFronds;
    const len = H * lerp(0.55, 1.08, tier) * rng.range(0.86, 1.12);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const base = V3().copy(out).multiplyScalar(rng.range(0.08, 0.22) * S).setY(0.02 * S);
    const lift = lerp(0.75, 0.42, tier);
    const tip = V3().copy(base).addScaledVector(out, len * (0.82 + C.droop * 0.16)).add(V3(0, len * lift, 0));
    const pts = bezier3(
      base,
      V3().copy(base).addScaledVector(out, len * 0.25).add(V3(0, len * (lift + 0.28), 0)),
      V3().copy(base).addScaledVector(out, len * 0.64).add(V3(0, len * (lift + 0.22), 0)),
      tip, 14
    );
    const b0 = clamp(0.04 + tier * 0.34, 0.04, 0.48), b1 = Math.min(0.84, b0 + 0.36);
    tube(stemB, pts, pts.map((_, k) => lerp(0.008, 0.0018, k / 14) * S), 5, { birth: [b0, b1], cap: true, color: () => rgb('#302648') });

    const pairs = low ? 9 : ultra ? 18 : 14;
    for (let k = 1; k <= pairs; k++) {
      const u = lerp(0.14, 0.96, k / pairs);
      const sp = alongPath(pts, u);
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const pLen = len * 0.26 * env * rng.range(0.88, 1.12);
      const side = V3().crossVectors(UP, sp.d).normalize();
      for (const sgn of [-1, 1]) {
        const pDir = V3().copy(side).multiplyScalar(sgn * 0.84).addScaledVector(sp.d, 0.45).add(V3(0, 0.12, 0)).normalize();
        const f0 = fernB.count;
        blade(fernB, orient(sp.p, pDir, UP, sgn * 0.15), { len: pLen, wid: pLen * 0.34, seg: low ? 3 : 5, prof: PROFILE.lance, fold: 0.2, curl: 0.25, color: WHITE });
        fernB.tagSprout(f0, lerp(b0, b1, u), sp.p);
      }
    }
    plant.info.leaves += pairs * 2;
  }

  /* Radiant crystal lotus blooms nestled amidst the violet ferns (Image 1) */
  const lTex = fantasyTexture('amethyst_lotus');
  const petB = plant.wood('petals', makeMaterial({
    map: lTex.map, normal: lTex.normal, roughMap: lTex.rough, emissiveMap: lTex.emissive,
    emissive: 0xffffff, emissiveIntensity: 2.35, pulse: 0.36, pulseSpeed: 1.55,
    rough: 1.0, sheen: 0.55, sheenColor: 0xf4a8ff, clearcoat: 0.28, clearcoatRough: 0.22,
    trans: 0.78, transTint: new THREE.Color(1.45, 0.55, 1.65),
    treeH: H, flutter: 0.02, side: THREE.DoubleSide, env: 0.85,
  }));
  const heartB = plant.wood('heart', makeMaterial({
    rough: 0.32, emissive: 0xffc66e, emissiveIntensity: 2.6, pulse: 0.42, pulseSpeed: 2.1,
    treeH: H, side: THREE.DoubleSide, env: 0.7,
  }));

  const blooms = [
    { x: 0.0, z: 0.04, h: 0.22, r: 0.185, open: 1.0, b: 0.34 },
    { x: -0.22, z: 0.16, h: 0.14, r: 0.14, open: 0.88, b: 0.48 },
    { x: 0.21, z: -0.10, h: 0.17, r: 0.15, open: 0.92, b: 0.56 },
    { x: 0.06, z: -0.22, h: 0.11, r: 0.105, open: 0.62, b: 0.66 },
  ];
  for (let i = 0; i < blooms.length; i++) {
    const bl = blooms[i];
    const base = V3(bl.x * S, 0.02 * S, bl.z * S);
    const tip = V3(bl.x * S + rng.jit(0.03) * S, bl.h * S, bl.z * S + rng.jit(0.03) * S);
    tube(stemB, [base, V3().lerpVectors(base, tip, 0.5), tip], [0.015 * S, 0.012 * S, 0.011 * S], 7, { birth: [bl.b - 0.16, bl.b], cap: true, color: () => rgb('#36224e') });

    const flM = orient(tip, V3(bl.x * 0.35, 1, bl.z * 0.35).normalize(), V3(0, 0, 1));
    const flR = bl.r * S;
    const f0 = petB.count, h0 = heartB.count;
    const tiers = [
      { n: 8, tilt: lerp(0.55, 1.18, bl.open), scale: 1.0, y: 0.0 },
      { n: 7, tilt: lerp(0.35, 0.82, bl.open), scale: 0.84, y: flR * 0.06 },
      { n: 6, tilt: lerp(0.18, 0.48, bl.open), scale: 0.62, y: flR * 0.11 },
    ];
    for (let tr = 0; tr < tiers.length; tr++) {
      const T = tiers[tr];
      for (let k = 0; k < T.n; k++) {
        const pa = (k / T.n) * TAU + tr * 0.45;
        const pDir = V3(Math.cos(pa) * Math.sin(T.tilt), Math.cos(T.tilt), Math.sin(pa) * Math.sin(T.tilt)).normalize();
        const pFace = V3(-Math.cos(pa) * Math.cos(T.tilt), Math.sin(T.tilt), -Math.sin(pa) * Math.cos(T.tilt)).normalize();
        const lM = new THREE.Matrix4().multiplyMatrices(flM, orient(V3(0, T.y, 0), pDir, pFace));
        blade(petB, lM, { len: flR * T.scale, wid: flR * T.scale * 0.56, seg: low ? 5 : 8, cross: 3, prof: PROFILE.lance, cup: 0.42, curl: tr === 0 ? -0.18 : 0.16, color: WHITE });
      }
    }
    sculptLathe(heartB, flM, [[0.001, 0], [flR * 0.18, flR * 0.14], [flR * 0.14, flR * 0.28], [0.001, flR * 0.34]], 10, { col: rgb('#ffe088') });
    for (let k = 0; k < 8; k++) {
      const sa = (k / 8) * TAU;
      const sPts = bezier3(V3(0, flR * 0.12, 0), V3(Math.cos(sa) * flR * 0.16, flR * 0.36, Math.sin(sa) * flR * 0.16), V3(Math.cos(sa) * flR * 0.24, flR * 0.58, Math.sin(sa) * flR * 0.24), V3(Math.cos(sa) * flR * 0.18, flR * 0.72, Math.sin(sa) * flR * 0.18), 6).map((v) => v.applyMatrix4(flM));
      tube(heartB, sPts, sPts.map(() => 0.0024 * S), 4, { color: () => rgb('#fff0a8') });
      const ep = sPts[sPts.length - 1], pr = 0.0068 * S;
      sculptLathe(heartB, new THREE.Matrix4().makeTranslation(ep.x, ep.y, ep.z), [[0.0005, -pr], [pr, 0], [0.0005, pr]], 6, { col: rgb('#ffaaff') });
    }
    petB.tagSprout(f0, bl.b, tip);
    heartB.tagSprout(h0, bl.b + 0.04, tip);
    plant.info.flowers++;
  }
  plant.addLight(V3(0, H * 0.45, 0.14 * S), 0xdc58ff, 3.0, 2.8 * S);
  plant.addLight(V3(0.1 * S, H * 0.32, 0.08 * S), 0xffc878, 1.4, 2.0 * S);
}

Object.assign(SPECIES, {
  mycena_luz:       { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Mycena luminiscente', latin: 'Mycena chlorophos', family: 'Mycenaceae', grow: growMycenaGlow },
  setas_hadas:      { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Setas de hadas', latin: 'Fungi faerie lumina', family: 'Bosque encantado', grow: growFaerieRing },
  arbol_trenzador:  { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Árbol trenzado', latin: 'Arbor helixia', family: 'Bosque encantado', grow: growBraidedTree },
  glicinia_arcana:  { group: 'Fantasía y bosque encantado', biome: 'enchanted', vine: true, name: 'Glicinia arcana', latin: 'Wisteria noctiluca', family: 'Invernadero arcano', grow: growArcaneWisteria },
  loto_invernadero: { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Loto amatista', latin: 'Nymphaea amethystina', family: 'Invernadero arcano', grow: growAmethystLotus },
  arbol_almas:      { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Árbol de las Almas', latin: 'Salix aetheria', family: 'Bosque encantado', grow: growSoulTree },
  roble_cristal:    { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Roble de cristal', latin: 'Quercus crystallina', family: 'Bosque encantado', grow: growCrystalOak },
  helecho_estelar:  { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Helecho estelar', latin: 'Pteris biolumina', family: 'Bosque encantado', grow: growStarFern },
  flor_luna:        { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Flor de luna', latin: 'Selenia noctiluca', family: 'Bosque encantado', grow: growMoonFlower },
  espiral_pandora:  { group: 'Fantasía y bosque encantado', biome: 'enchanted', name: 'Espiral de Pandora', latin: 'Helicoradium spirale', family: 'Bosque encantado', grow: growPandoraSpiral },
});
