'use strict';
/* Photorealistic fungi & mushrooms: Amanita muscaria, Boletus edulis, Cantharellus cibarius,
   Lentinula edodes (Shiitake), Pleurotus ostreatus (Oyster), and Morchella esculenta (Morel). */

/* Seamless living woodland turf bed: feathered mossy humus, wild fine grass blades, arched dry hay stalks,
   curled weathered oak/beech leaves, pine needles & weathered pine cone so fungi emerge out of real nature */
function addForestMound(C, rx, rz, h) {
  const { plant, rng } = C;
  const rxW = rx * 1.48, rzW = rz * 1.48, hLow = h * 0.62;
  const mt = fungusTexture('moss');
  const mat = makeMaterial({
    map: mt.map, normal: mt.normal, roughMap: mt.rough, rough: 1.0, normalScale: 1.65,
    diffRough: 0.88, fuzz: 0.22, fuzzColor: 0x7c9c3a, microBump: 0.28, microFreq: 240,
    treeH: 5, side: THREE.FrontSide, env: 0.52, groundAO: 0.22, groundAOH: 0.03,
  });
  const B = plant.wood('moss', mat);
  const seg = C.detail === 'baja' ? 20 : 42;
  const off = rng() * 20;
  /* wide gently feathered low humus cushion fading smoothly beneath the forest ground (zero cupcake step) */
  const prof = [[1.06, -0.022], [0.92, -0.004], [0.72, hLow * 0.36], [0.48, hLow * 0.78], [0.22, hLow * 0.96], [0.001, hLow]];
  sculptLathe(B, new THREE.Matrix4().makeScale(rxW, 1, rzW), prof, seg, {
    planarUV: 4.2,
    rFn: (a, v) => 1 + (noise3(Math.cos(a) * 1.8 + off, Math.sin(a) * 1.8, v * 2.5) - 0.5) * 0.34,
    yFn: (a, v) => (noise3(Math.cos(a) * 3.8 + off, Math.sin(a) * 3.8, v * 4) - 0.5) * hLow * 0.55 * smooth(0.12, 0.72, v),
    color: (a, v) => {
      const m = noise3(Math.cos(a) * 2.6 + off, Math.sin(a) * 2.6, v * 3.5);
      return m > 0.42 ? rgb('#7ca23c') : rgb('#664e32');
    },
  });

  const groundY = (rNorm) => hLow * Math.max(-0.08, 1 - rNorm * rNorm * 1.08);
  const ultra = C.detail === 'ultra', low = C.detail === 'baja';

  /* lush wild woodland grass blades & delicate arched dry straw wisps intertwining around the mushroom bases */
  const grassMat = makeMaterial({ rough: 0.68, treeH: 2.2, foliage: true, trans: 0.76, flutter: 0.08, env: 0.52, canopy: 0, groundAO: 0.48, groundAOH: 0.05 });
  const G = plant.wood('grass', grassMat);
  const nGrass = low ? 75 : ultra ? 340 : 220;
  const gPals = ['#2d5216', '#3d661d', '#244412', '#4c7524', '#385d1a', '#5a7828'];
  for (let i = 0; i < nGrass; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.58) * 1.08;
    const px = Math.cos(a) * rxW * r, pz = Math.sin(a) * rzW * r;
    const py = groundY(r) - 0.004;
    const edge = smooth(0.2, 0.95, r);
    const len = rng.range(0.05, 0.165) * (0.72 + edge * 0.45) * (rx / 0.27);
    const lean = rng.range(0.12, 0.85), ga = a + rng.jit(1.8);
    const dir = V3(Math.cos(ga) * lean, 1, Math.sin(ga) * lean).normalize();
    const baseC = rgb(rng.pick(gPals));
    const tipC = [baseC[0] * 1.42, baseC[1] * 1.38, baseC[2] * 1.15];
    blade(G, orient(V3(px, py, pz), dir, V3(-Math.cos(ga), 0.5, -Math.sin(ga)), rng.jit(0.6)), {
      len, wid: rng.range(0.0032, 0.0062) * (rx / 0.27), seg: low ? 3 : 5,
      prof: PROFILE.strap, fold: 0.55, curl: rng.range(0.28, 1.75), color: baseC, tipColor: tipC,
    });
  }
  /* delicate arched dried golden-brown grass stalks & autumn hay wisps looping naturally near the stems */
  const nDry = low ? 18 : ultra ? 88 : 54;
  for (let i = 0; i < nDry; i++) {
    const a = rng() * TAU, r = rng.range(0.18, 1.02);
    const px = Math.cos(a) * rxW * r, pz = Math.sin(a) * rzW * r;
    const py = groundY(r) - 0.003;
    const ga = a + rng.jit(2.2), len = rng.range(0.09, 0.24) * (rx / 0.27);
    const dir = V3(Math.cos(ga) * rng.range(0.2, 0.85), 1, Math.sin(ga) * rng.range(0.2, 0.85)).normalize();
    const dryC = rgb(rng.pick(['#9e8452', '#826b3e', '#b49b68', '#745e36']));
    blade(G, orient(V3(px, py, pz), dir, V3(-Math.cos(ga), 0.35, -Math.sin(ga)), rng.jit(0.8)), {
      len, wid: rng.range(0.0022, 0.004) * (rx / 0.27), seg: low ? 4 : 7,
      prof: PROFILE.strap, fold: 0.6, curl: rng.range(1.2, 2.9), color: dryC, tipColor: [dryC[0] * 1.18, dryC[1] * 1.14, dryC[2] * 1.05],
    });
  }

  /* dense 3D woodland feathery moss tufts carpeting the soil right around the mushroom stems */
  const nTufts = low ? 42 : ultra ? 200 : 120;
  for (let i = 0; i < nTufts; i++) {
    const a = rng() * TAU, r = Math.pow(rng(), 0.58) * 0.94;
    const px = Math.cos(a) * rxW * r, pz = Math.sin(a) * rzW * r;
    const py = groundY(r) - 0.002;
    const col = rgb(rng.pick(['#466d1e', '#365816', '#588226', '#2e4d12', '#64882a']));
    for (let b = 0; b < 4; b++) {
      const ba = rng() * TAU;
      blade(B, orient(V3(px + Math.cos(ba) * 0.004, py, pz + Math.sin(ba) * 0.004), V3(Math.cos(ba) * 0.58, 1, Math.sin(ba) * 0.58), UP), {
        len: rng.range(0.015, 0.032) * (rx / 0.27), wid: 0.0042 * (rx / 0.27), seg: 2, prof: PROFILE.lance, curl: 0.45, color: col,
      });
    }
  }

  /* decaying woodland twigs, scattered pine needles & a small weathered fallen pine cone */
  const bt = barkTexture('rotten');
  const tw = plant.wood('twig', makeMaterial({ map: bt.map, normal: bt.normal, roughMap: bt.rough, rough: 1.0, normalScale: 1.5, treeH: 5, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.05 }));
  for (let i = 0; i < 6; i++) {
    const a = rng() * TAU, l = rng.range(0.09, 0.22) * rx / 0.26;
    const p0 = V3(Math.cos(a) * rxW * rng.range(0.45, 0.85), 0.004, Math.sin(a) * rzW * rng.range(0.45, 0.85));
    const dir = V3(-Math.sin(a) + rng.jit(0.45), 0.05, Math.cos(a) + rng.jit(0.45)).normalize();
    const pts = [p0, V3().copy(p0).addScaledVector(dir, l * 0.5).add(V3(0, 0.006, 0)), V3().copy(p0).addScaledVector(dir, l).add(V3(0, -0.004, 0))];
    tube(tw, pts, [0.0055, 0.0042, 0.002], 6, { cap: true, color: () => rgb('#5c4632') });
  }
  const nNeedles = low ? 12 : ultra ? 56 : 34;
  for (let i = 0; i < nNeedles; i++) {
    const a = rng() * TAU, r = rng.range(0.18, 0.96), na = rng() * TAU, nl = rng.range(0.045, 0.088) * (rx / 0.27);
    const p0 = V3(Math.cos(a) * rxW * r, groundY(r) + 0.004, Math.sin(a) * rzW * r);
    const p1 = V3().copy(p0).add(V3(Math.cos(na) * nl, rng.range(-0.003, 0.012), Math.sin(na) * nl));
    tube(tw, [p0, V3().copy(p0).lerp(p1, 0.5).add(V3(0, 0.004, 0)), p1], [0.0014, 0.0012, 0.0008], 3, { color: () => rgb(rng.pick(['#7e4d26', '#663c1c', '#8e5e2e'])) });
  }
  /* weathered fallen pine cone resting naturally in the left-front woodland litter */
  const conePos = V3(-rxW * 0.54, groundY(0.55) + 0.015 * (rx / 0.27), rzW * 0.42);
  const coneM = orient(conePos, V3(0.75, 0.18, 0.55), UP, 0.4, (rx / 0.27));
  const coneR = 0.022, coneL = 0.062;
  sculptLathe(tw, coneM, [[0.001, 0], [coneR * 0.85, coneL * 0.2], [coneR, coneL * 0.52], [coneR * 0.78, coneL * 0.82], [0.001, coneL]], 12, {
    rFn: (a, v) => 1 + Math.abs(Math.sin(a * 6 + v * 28)) * 0.34,
    col: rgb('#6e523a'),
  });

  /* curled weathered fallen oak & beech leaves with organic veins and damp soil contact */
  const lit = plant.wood('litter', leafMaterial('pinnate', 5, { trans: 0.16, flutter: 0, rough: 0.86, normalScale: 1.4, foliage: false, groundAO: 0.42, groundAOH: 0.04 }));
  const nLit = low ? 8 : ultra ? 22 : 16;
  for (let i = 0; i < nLit; i++) {
    const a = i * GOLDEN + rng.jit(0.4), r = rng.range(0.28, 0.98);
    const p = V3(Math.cos(a) * rxW * r, groundY(r) + rng.range(0.004, 0.016), Math.sin(a) * rzW * r);
    const prof = i % 2 === 0 ? PROFILE.oak : PROFILE.serrate;
    blade(lit, orient(p, V3(rng.jit(1), rng.jit(0.22), rng.jit(1)), UP, rng.jit(0.55)), {
      len: rng.range(0.068, 0.115) * (rx / 0.27), wid: rng.range(0.038, 0.068) * (rx / 0.27),
      seg: low ? 5 : 8, cross: low ? 1 : 2, prof, fold: rng.range(0.22, 0.48), curl: rng.jit(1.55), wave: 0.24, phase: rng() * TAU,
      color: rgb(rng.pick(['#6b4322', '#4c2d16', '#82582c', '#5a3d1e', '#3d2614', '#74562a'])),
    });
  }
  B.tagStatic(0);
  G.tagStatic(0);
  tw.tagStatic(0);
  lit.tagStatic(0);
}

/* Decaying mossy oak log for wood-growing mushrooms (Shiitake, Oyster) */
function addMossyLog(C, len, rad, upright = false) {
  const { plant, rng } = C;
  const bt = barkTexture('rotten');
  const W = plant.wood('log', makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, rough: 1.0, normalScale: 1.85,
    treeH: 5, side: THREE.FrontSide, groundAO: 0.52, groundAOH: 0.09,
  }));
  const seg = 18, off = rng() * 30;
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    if (upright) {
      pts.push(V3(Math.sin(t * 2.2 + off) * rad * 0.18 + (t - 0.5) * len * 0.1, -0.03 + t * len, Math.cos(t * 1.9 + off) * rad * 0.16));
    } else {
      pts.push(V3((t - 0.5) * len, rad * 0.72 + Math.sin(t * Math.PI) * rad * 0.12, Math.sin(t * 2.4 + off) * rad * 0.2));
    }
  }
  const radii = pts.map((_, i) => {
    const t = i / seg;
    return rad * (upright ? lerp(1.26, 0.78, Math.pow(t, 0.75)) * (t > 0.92 ? lerp(1, 0.72, (t - 0.92) / 0.08) : 1) : lerp(1.06, 0.9, t));
  });
  tube(W, pts, radii, C.detail === 'baja' ? 16 : 28, {
    uRep: 2, vScale: 0.45, cap: true, capLen: upright ? 0.35 : 0.18,
    shape: (a, t, l) => 1 + (noise3(Math.cos(a) * 2.5 + off, Math.sin(a) * 2.5, l * 4.5) - 0.5) * (upright && t > 0.85 ? 0.42 : 0.22),
    color: (t) => { const k = 0.7 + 0.3 * Math.sin(t * Math.PI); return [k, k, k * 0.96]; },
  });
  /* end-cap / broken heartwood surface on horizontal log */
  if (!upright) {
    const endPos = pts[0].clone().add(V3(-0.008, 0, 0));
    const endProf = [[rad * 0.98, 0], [rad * 0.65, -0.014], [0.001, -0.02]];
    sculptLathe(W, orient(endPos, V3(1, 0, 0), UP), endProf, 18, { col: rgb('#82603c') });
  } else {
    /* weathered jagged broken heartwood splinters on top of the stump + subtle buttress roots */
    const topP = pts[pts.length - 1], topR = radii[radii.length - 1];
    sculptLathe(W, orient(topP, V3(0, 1, 0), UP), [
      [topR * 1.02, -0.01], [topR * 0.85, 0.012], [topR * 0.45, 0.024], [0.001, 0.015],
    ], 22, {
      rFn: (a) => 1 + (noise3(Math.cos(a) * 3 + off, Math.sin(a) * 3, 2) - 0.5) * 0.35,
      yFn: (a, v) => (noise3(Math.cos(a) * 4 + off, Math.sin(a) * 4, v * 4) - 0.35) * 0.042 * (1 - v * 0.5),
      col: rgb('#8a6842'),
    });
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU + rng.jit(0.4), dir = V3(Math.cos(a), 0, Math.sin(a));
      const rp = bezier3(V3(dir.x * rad * 0.6, rad * 0.55, dir.z * rad * 0.6), V3(dir.x * rad * 1.25, rad * 0.2, dir.z * rad * 1.25), V3(dir.x * rad * 1.75, rad * 0.05, dir.z * rad * 1.75), V3(dir.x * rad * 2.0, -0.025, dir.z * rad * 2.0), 7);
      tube(W, rp, rp.map((_, j) => lerp(rad * 0.32, rad * 0.08, j / 7)), 7, { color: () => rgb('#6e583e') });
    }
  }
  /* natural thin moss patches hugging upper bark */
  const mt = fungusTexture('moss');
  const M = plant.wood('moss', makeMaterial({
    map: mt.map, normal: mt.normal, roughMap: mt.rough, rough: 1.0, normalScale: 1.4,
    treeH: 5, side: THREE.FrontSide, env: 0.55, groundAO: 0.32, groundAOH: 0.06,
  }));
  const nm = upright ? 5 : 8;
  for (let i = 0; i < nm; i++) {
    const t = upright ? rng.range(0.05, 0.28) : rng.range(0.15, 0.85);
    const s = alongPath(pts, t);
    const r0 = radii[Math.min(seg, Math.round(t * seg))];
    const a = upright ? rng() * TAU : rng.range(-0.65, 0.65);
    const dir = upright ? V3(Math.cos(a), 0.65, Math.sin(a)).normalize() : V3(rng.jit(0.2), Math.cos(a), Math.sin(a)).normalize();
    const p = V3().copy(s.p).addScaledVector(dir, r0 * 0.85);
    const sz = rad * rng.range(0.32, 0.56);
    sculptLathe(M, orient(p, dir, UP, rng() * TAU), [[sz, -sz * 0.16], [sz * 0.8, sz * 0.1], [sz * 0.44, sz * 0.2], [0.001, sz * 0.24]], 14, {
      rFn: (an) => 1 + (noise3(Math.cos(an) * 2 + i, Math.sin(an) * 2, i) - 0.5) * 0.38,
      col: rgb(rng.pick(['#688c2e', '#547824', '#7a9e38'])),
    });
  }
  W.tagStatic(0);
  M.tagStatic(0);
  return { pts, radii };
}

/* Helper: add true 3D multi-tier radial gills (full lamellae + mid & outer short lamellulae) with deep inter-gill crevice shading */
function addRadialGills(B, M, rIn, rOut, yIn, yOut, drop, count, col) {
  const step = TAU / count;
  for (let k = 0; k < count; k++) {
    const a = k * step;
    const tier = k % 4 === 0 ? 0 : (k % 2 === 0 ? 1 : 2);
    const fStart = tier === 0 ? 0.0 : tier === 1 ? 0.34 : 0.62;
    const r0 = lerp(rIn, rOut, fStart);
    const y0 = lerp(yIn, yOut, fStart);
    const dScale = tier === 0 ? 1.0 : tier === 1 ? 0.84 : 0.62;
    const ca = Math.cos(a), sa = Math.sin(a);
    const rMid = lerp(r0, rOut, 0.56), yMid = lerp(y0, yOut, 0.56);
    const p0 = V3(ca * r0, y0, sa * r0).applyMatrix4(M);
    const p1 = V3(ca * rOut, yOut, sa * rOut).applyMatrix4(M);
    const p2 = V3(ca * rMid, yMid - drop * dScale, sa * rMid).applyMatrix4(M);
    const p3 = V3(ca * r0, y0 - drop * (tier === 0 ? 0.68 : 0.22), sa * r0).applyMatrix4(M);
    const cCrev = [col[0] * 0.42, col[1] * 0.40, col[2] * 0.37];
    const cEdge = [col[0] * 1.04, col[1] * 1.02, col[2] * 0.96];
    const v0 = B.vert(p0, k / count, 0.08, cCrev);
    const v1 = B.vert(p1, k / count, 0.98, cEdge);
    const v2 = B.vert(p2, k / count, 0.56, cEdge);
    const v3 = B.vert(p3, k / count, 0.14, cEdge);
    const i0 = B.i.length;
    B.tri(v0, v1, v2); B.tri(v0, v2, v3);
    B.normals(i0);
  }
}

/* ---------- 1. Amanita muscaria (Fly Agaric — photo-matched cuticle, craggy veil warts, draped pleated skirt & dense radial gills) ---------- */
function growAmanita(C) {
  const { plant, rng, season } = C;
  const S = C.size;
  addForestMound(C, 0.28 * S, 0.26 * S, 0.028 * S);

  const capTex = fungusTexture('amanita_cap');
  const gillTex = fungusTexture('gills_cream');
  const stipeTex = fungusTexture('stipe_white');
  const wartTex = fungusTexture('veil_wart');
  const skirtTex = fungusTexture('annulus_skirt');

  /* satin vermilion-amber cuticle with OpenPBR terminator SSS & mip-antialiased micro-grain */
  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 1.48,
    clearcoat: 0.28, clearcoatRough: 0.32, diffRough: 0.55, trans: 0.46, transTint: new THREE.Color(1.48, 0.48, 0.12),
    microBump: 0.26, microFreq: 260, treeH: 1.2, side: THREE.FrontSide, env: 0.78, groundAO: 0.25, groundAOH: 0.07,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: gillTex.map, normal: gillTex.normal, roughMap: gillTex.rough, rough: 1.0, normalScale: 1.55,
    diffRough: 0.72, trans: 0.52, transTint: new THREE.Color(1.18, 1.06, 0.78), microBump: 0.18, microFreq: 300,
    treeH: 1.2, side: THREE.DoubleSide, env: 0.62, groundAO: 0.28, groundAOH: 0.07,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    map: stipeTex.map, normal: stipeTex.normal, roughMap: stipeTex.rough, rough: 1.0, normalScale: 1.65,
    diffRough: 0.86, fuzz: 0.34, fuzzColor: 0xf4ecdc, microBump: 0.32, microFreq: 240,
    treeH: 1.2, side: THREE.DoubleSide, env: 0.52, groundAO: 0.56, groundAOH: 0.09,
  }));
  const skirtB = plant.wood('skirt', makeMaterial({
    map: skirtTex.map, normal: skirtTex.normal, roughMap: skirtTex.rough, rough: 1.0, normalScale: 1.6,
    diffRough: 0.78, fuzz: 0.24, fuzzColor: 0xf0e4cc, trans: 0.58, transTint: new THREE.Color(1.22, 1.08, 0.72),
    microBump: 0.22, microFreq: 280, treeH: 1.2, side: THREE.DoubleSide, env: 0.52, groundAO: 0.24,
  }));
  const wartB = plant.wood('warts', makeMaterial({
    map: wartTex.map, normal: wartTex.normal, roughMap: wartTex.rough, rough: 1.0, normalScale: 1.65,
    diffRough: 0.92, fuzz: 0.42, fuzzColor: 0xf8f3e6, microBump: 0.38, microFreq: 340,
    treeH: 1.2, side: THREE.FrontSide, env: 0.48, groundAO: 0.24,
  }));

  const count = Math.round(lerp(4, 6, clamp((C.density - 0.25) / 1.25)));
  const ultra = C.detail === 'ultra', low = C.detail === 'baja';
  const wartCol = rgb('#f2ece0');

  for (let i = 0; i < count; i++) {
    /* natural multi-stage family: 0 = tall mature umbrella front-center revealing dense gills & draped skirt, 1 = classic dome left, 2 = crusty orange egg-button right, 3+ = rear/side companions */
    const stage = i === 0 ? 1.0 : i === 1 ? 0.66 : i === 2 ? 0.32 : rng.range(0.42, 0.78);
    let base, out;
    if (i === 0) {
      base = V3(0.005 * S, 0.005 * S, 0.015 * S);
      out = V3(0.14 + rng.jit(0.18), 0, -0.25 + rng.jit(0.18)).normalize();
    } else if (i === 1) {
      base = V3((-0.118 + rng.jit(0.014)) * S, 0.004 * S, (0.048 + rng.jit(0.016)) * S);
      out = V3(-0.88, 0, 0.36).normalize();
    } else if (i === 2) {
      base = V3((0.142 + rng.jit(0.016)) * S, 0.004 * S, (0.062 + rng.jit(0.016)) * S);
      out = V3(0.86, 0, 0.42).normalize();
    } else {
      /* keep extra companions in the rear/side semicircle so they never block the hero mushroom's gills & draped skirt */
      const ang = lerp(-2.65, -0.45, (i - 2.5) / Math.max(1, count - 2)) + rng.jit(0.28);
      const dist = rng.range(0.115, 0.185) * S;
      base = V3(Math.cos(ang) * dist, 0.004 * S, Math.sin(ang) * dist);
      out = V3(Math.cos(ang), 0, Math.sin(ang));
    }
    const t0 = lerp(0.04, 0.54, i / Math.max(1, count - 1));
    const h = lerp(0.082, 0.228, stage) * S * rng.range(0.92, 1.08);
    const capR = lerp(0.040, 0.114, Math.pow(stage, 0.84)) * S * rng.range(0.92, 1.08);
    const lean = (i === 0 ? 0.11 : i === 2 ? 0.09 : rng.range(0.14, 0.28)) * (0.55 + C.chaos * 0.45);
    const top = V3().copy(base).addScaledVector(out, h * lean).add(V3(0, h, 0));
    const mid1 = V3().copy(base).addScaledVector(out, h * lean * 0.16).add(V3(0, h * 0.36, 0));
    const mid2 = V3().copy(base).addScaledVector(out, h * lean * 0.72).add(V3(0, h * 0.74, 0));
    const stemPts = bezier3(base, mid1, mid2, top, 16);
    const rBase = capR * lerp(0.44, 0.23, stage), rTop = capR * lerp(0.32, 0.148, stage);
    const seed = rng() * 30;
    const radii = stemPts.map((_, k) => {
      const t = k / 16;
      const bulb = Math.exp(-t * t * 14) * rBase * 0.58;
      return lerp(rBase, rTop, Math.pow(t, 0.72)) + bulb;
    });
    const stStart = stipeB.count;
    tube(stipeB, stemPts, radii, low ? 12 : 22, {
      uRep: 2, vScale: h, cap: true,
      shape: (a, t) => 1 + (noise3(Math.cos(a) * 2.5 + seed, Math.sin(a) * 2.5, t * 6) - 0.5) * 0.11,
      color: (t) => {
        const k = lerp(0.76, 1.0, smooth(0.0, 0.28, t));
        return [0.95 * k, 0.93 * k, 0.89 * k];
      },
    });
    stipeB.tagSprout(stStart, t0, base);

    /* shaggy concentric cottony veil scales & floccose ridges wrapping the bulbous volva & lower third of the stem */
    const vStart0 = wartB.count;
    const nVolva = low ? 10 : 22;
    for (let k = 0; k < nVolva; k++) {
      const band = k % 3;
      const tV = lerp(0.04, 0.30, band / 2.4) + rng.jit(0.025);
      const sv = alongPath(stemPts, clamp(tV, 0.02, 0.38));
      const rv = radii[Math.min(16, Math.round(clamp(tV) * 16))] * 0.96;
      const va = k * GOLDEN + rng.jit(0.3);
      const vn = V3(Math.cos(va), 0.22, Math.sin(va)).normalize();
      const vp = V3().copy(sv.p).addScaledVector(vn, rv * 0.92);
      const fw = rBase * rng.range(0.32, 0.56), fh = fw * rng.range(0.45, 0.85);
      sculptLathe(wartB, orient(vp, vn, UP, rng() * TAU), [[fw, -fh * 0.15], [fw * 0.88, fh * 0.4], [fw * 0.45, fh * 0.85], [0.0005, fh]], 7, {
        rFn: (a, v) => 1 + (noise3(Math.cos(a) * 3 + k, Math.sin(a) * 3, v * 3 + i) - 0.5) * 0.55,
        col: rgb(band === 0 ? '#b8a68a' : '#ddd2ba'),
      });
    }
    wartB.tagSprout(vStart0, t0, base);

    /* graceful draped pleated papery skirt annulus hugging downward along the upper stipe (just like real Amanita photos) */
    if (stage > 0.45) {
      const ringS = alongPath(stemPts, 0.84);
      const rRing = lerp(rBase, rTop, 0.84);
      const drop = h * lerp(0.20, 0.27, stage);
      const skProf = [
        [rRing * 1.03, 0.002 * S],
        [rRing * 1.16, -drop * 0.18],
        [rRing * 1.32, -drop * 0.48],
        [rRing * 1.50, -drop * 0.78],
        [rRing * 1.62, -drop * 0.96],
        [rRing * 1.54, -drop * 1.02],
      ];
      const rStart = skirtB.count;
      sculptLathe(skirtB, orient(ringS.p, ringS.d, UP), skProf, low ? 18 : 34, {
        uvU: 1, uvV: 1,
        rFn: (a, v) => 1 + Math.sin(a * 24 + seed) * 0.065 * v + (noise3(Math.cos(a) * 3 + seed, Math.sin(a) * 3, v * 3) - 0.5) * 0.16 * v,
        yFn: (a, v) => Math.sin(a * 9 + seed) * drop * 0.12 * v * v + (noise3(Math.cos(a) * 5 + seed, Math.sin(a) * 5, 2) - 0.5) * drop * 0.14 * v * v,
        color: (a, v) => {
          const edge = smooth(0.68, 1.0, v);
          return [lerp(0.95, 0.84, edge), lerp(0.93, 0.77, edge), lerp(0.86, 0.62, edge)];
        },
      });
      skirtB.tagSprout(rStart, t0 + 0.02, base);
    }

    /* cap orientation: hero mature cap tilts gently slightly back/up so dense cream gills show clearly at macro eye-level */
    const capDir = V3().subVectors(top, stemPts[13]).addScaledVector(out, i === 0 ? -0.06 : 0.1).add(V3(0, 0.45 - C.droop * 0.25, i === 0 ? 0.16 : 0.06)).normalize();
    const capM = orient(top, capDir, V3(1, 0, 0), rng() * TAU);
    const domeH = capR * lerp(1.06, 0.42, stage);
    const lipY = -domeH * lerp(0.46, 0.06, stage);
    const wave = (0.04 + 0.075 * stage) * C.chaos;
    const capProf = [];
    const nCR = 14;
    for (let q = 0; q <= nCR; q++) {
      if (q === 0) capProf.push([capR * 0.96, lipY - 0.0028 * S]);
      else {
        const phi = ((q - 1) / (nCR - 1)) * (Math.PI * 0.5);
        const rr = Math.max(0.001, Math.cos(phi) * capR);
        const yy = lerp(lipY + 0.0012 * S, domeH, Math.pow(Math.sin(phi), 0.90));
        capProf.push([rr, yy]);
      }
    }
    const capRMod = (a, v) => 1 + (noise3(Math.cos(a) * 1.9 + seed, Math.sin(a) * 1.9, v * 2) - 0.5) * 0.13 * C.chaos;
    const capYMod = (a, v) => Math.sin(a * 3 + seed) * domeH * wave * (1 - v) + Math.cos(a * 5 + seed * 1.7) * domeH * wave * 0.4 * (1 - v) + Math.sin(a * 64) * 0.0009 * S * smooth(0.22, 0.01, v);
    /* young egg-button tends slightly warmer orange-vermilion, matching real photographs */
    const capTint = stage < 0.4 ? rgb('#ffdfd0') : season === 'invierno' ? rgb('#e8c8c0') : WHITE;
    const cStart = capB.count;
    sculptLathe(capB, capM, capProf, low ? 22 : ultra ? 56 : 46, {
      uvU: 1, uvV: 1, rFn: capRMod, yFn: capYMod, col: capTint,
    });
    capB.tagSprout(cStart, t0, base);

    /* underside concave hymenium + dense razor-sharp 3D multi-tier radial cream gills */
    const gStart = gillB.count;
    const underProf = [[rTop * 0.92, -0.006 * S], [lerp(rTop, capR, 0.48), lipY + domeH * 0.14], [capR * 0.96, lipY - 0.0015 * S]];
    sculptLathe(gillB, capM, underProf, low ? 22 : 46, { uvU: 1, uvV: 1, flip: true, rFn: capRMod, yFn: (a, v) => capYMod(a, 1 - v), col: rgb('#e8dfd0') });
    if (stage > 0.24) {
      const gillCount = low ? 36 : ultra ? 136 : 104;
      addRadialGills(gillB, capM, rTop * 1.03, capR * 0.96, -0.003 * S, lipY + 0.0015 * S, Math.min(0.0165 * S, domeH * 0.34), gillCount, rgb('#f0e7d6'));
    }
    gillB.tagSprout(gStart, t0 + 0.02, base);

    /* dense irregular craggy cottony universal veil warts + secondary crumbs + ragged crumbling rim veil fringe */
    const wStart = wartB.count;
    const nWarts = Math.round((low ? 34 : ultra ? 150 : 108) * (0.72 + (1 - stage) * 0.38));
    for (let w = 0; w < nWarts; w++) {
      const f = Math.pow((w + 0.35 + rng.jit(0.28)) / nWarts, 0.56);
      if (f > 0.97) continue;
      const wa = w * GOLDEN + rng.jit(0.45);
      const tProf = lerp(0.97, 0.09, clamp(f, 0.01, 0.97));
      const idxF = tProf * (capProf.length - 1), k0 = Math.min(capProf.length - 2, Math.floor(idxF)), fr = idxF - k0;
      const rr = lerp(capProf[k0][0], capProf[k0 + 1][0], fr) * capRMod(wa, tProf);
      const yy = lerp(capProf[k0][1], capProf[k0 + 1][1], fr) + capYMod(wa, tProf);
      const localPos = V3(Math.cos(wa) * rr, yy, Math.sin(wa) * rr);
      const slopeN = V3(Math.cos(wa) * f * 0.96, lerp(1.0, 0.25, f), Math.sin(wa) * f * 0.96).normalize();
      /* wide organic size variation: chunky craggy pyramidal peaks mixed with crumbly irregular shreds & tiny flecks */
      const isCrumb = w % 3 === 2;
      const baseSz = isCrumb ? lerp(0.036, 0.018, f) : lerp(0.088, 0.042, f);
      const ws = capR * baseSz * rng.range(0.55, 1.45) * (stage < 0.45 ? 1.22 : 1.0);
      const wh = Math.max(0.0032 * S, ws * lerp(0.76, 0.38, f) * rng.range(0.72, 1.28));
      const wM = orient(localPos.clone().addScaledVector(slopeN, -wh * 0.06), slopeN, UP, rng() * TAU).premultiply(capM);
      const elong = rng.range(0.75, 1.45);
      sculptLathe(wartB, wM, [[ws * 1.05, -0.0012 * S], [ws * 0.98, wh * 0.34], [ws * 0.78, wh * 0.72], [ws * 0.42, wh * 0.96], [0.0002, wh * 1.04]], 9, {
        rFn: (a, v) => (1 + Math.cos(a * 2) * (elong - 1) * 0.35) * (1 + (noise3(Math.cos(a) * 3.0 + w, Math.sin(a) * 3.0, v * 3.5 + i) - 0.5) * 0.58),
        yFn: (a, v) => (noise3(Math.cos(a) * 3.5 + w, Math.sin(a) * 3.5, v * 3) - 0.5) * wh * 0.22 * v,
        color: (a, v) => {
          const baseAO = lerp(0.78, 1.04, smooth(0.0, 0.4, v));
          const toast = smooth(0.72, 1.0, v) * (0.20 + (w % 4) * 0.06);
          return [wartCol[0] * baseAO * lerp(1, 0.90, toast), wartCol[1] * baseAO * lerp(1, 0.82, toast), wartCol[2] * baseAO * lerp(1, 0.68, toast)];
        },
      });
    }
    /* ragged crumbling cottony veil flakes clinging directly to the thin lower cap margin */
    const nRim = Math.round((low ? 12 : ultra ? 46 : 32) * (stage < 0.5 ? 1.45 : 0.95));
    for (let k = 0; k < nRim; k++) {
      const wa = (k / nRim) * TAU + rng.jit(0.18);
      const tProf = rng.range(0.05, 0.14);
      const idxF = tProf * (capProf.length - 1), k0 = Math.min(capProf.length - 2, Math.floor(idxF)), fr = idxF - k0;
      const rr = lerp(capProf[k0][0], capProf[k0 + 1][0], fr) * capRMod(wa, tProf);
      const yy = lerp(capProf[k0][1], capProf[k0 + 1][1], fr) + capYMod(wa, tProf);
      const localPos = V3(Math.cos(wa) * rr, yy - 0.001 * S, Math.sin(wa) * rr);
      const rimN = V3(Math.cos(wa), -0.35, Math.sin(wa)).normalize();
      const ws = capR * rng.range(0.032, 0.072) * (stage < 0.5 ? 1.35 : 0.9);
      const wh = ws * rng.range(0.55, 1.05);
      const wM = orient(localPos, rimN, UP, rng() * TAU).premultiply(capM);
      sculptLathe(wartB, wM, [[ws, 0], [ws * 0.82, wh * 0.45], [ws * 0.35, wh * 0.88], [0.0003, wh]], 7, {
        rFn: (a, v) => 1 + (noise3(Math.cos(a) * 3 + k, Math.sin(a) * 3, v * 3 + seed) - 0.5) * 0.65,
        col: rgb('#e0d5bc'),
      });
    }
    wartB.tagSprout(wStart, t0, base);
    plant.info.caps++;
  }
}

/* ---------- 2. Boletus edulis (Porcini / Hongo calabaza) ---------- */
function growBoletus(C) {
  const { plant, rng } = C;
  const S = C.size;
  addForestMound(C, 0.27 * S, 0.25 * S, 0.03 * S);

  const capTex = fungusTexture('boletus_cap');
  const poreTex = fungusTexture('boletus_pores');
  const stipeTex = fungusTexture('stipe_retic');

  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 1.35,
    clearcoat: 0.14, clearcoatRough: 0.42, diffRough: 0.78, fuzz: 0.28, fuzzColor: 0xcfa97e, microBump: 0.26, microFreq: 240,
    treeH: 1.2, side: THREE.FrontSide, env: 0.72, groundAO: 0.25, groundAOH: 0.07,
  }));
  const poreB = plant.wood('pores', makeMaterial({
    map: poreTex.map, normal: poreTex.normal, roughMap: poreTex.rough, rough: 1.0, normalScale: 1.65,
    diffRough: 0.88, fuzz: 0.26, fuzzColor: 0xe2dc8c, microBump: 0.28, microFreq: 320,
    treeH: 1.2, side: THREE.DoubleSide, groundAO: 0.25, groundAOH: 0.07,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    map: stipeTex.map, normal: stipeTex.normal, roughMap: stipeTex.rough, rough: 1.0, normalScale: 1.45,
    diffRough: 0.86, fuzz: 0.26, fuzzColor: 0xeee2cc, microBump: 0.28, microFreq: 240,
    treeH: 1.2, side: THREE.FrontSide, groundAO: 0.55, groundAOH: 0.08,
  }));

  const count = Math.round(lerp(3, 6, clamp((C.density - 0.25) / 1.25)));
  const sides = C.detail === 'baja' ? 18 : 34;

  for (let i = 0; i < count; i++) {
    const stage = i === 0 ? 1.0 : i === 1 ? 0.58 : rng.range(0.28, 0.78);
    const ang = i === 0 ? 0 : i * GOLDEN + rng.jit(0.4);
    const dist = i === 0 ? 0 : rng.range(0.068, 0.145) * S;
    const base = V3(Math.cos(ang) * dist, 0.008 * S, Math.sin(ang) * dist);
    const h = lerp(0.07, 0.185, stage) * S * rng.range(0.88, 1.12);
    const capR = lerp(0.036, 0.102, Math.pow(stage, 0.8)) * S * rng.range(0.88, 1.12);
    const out = i === 0 ? V3(rng.jit(0.4), 0, rng.jit(0.4)).normalize() : V3(Math.cos(ang), 0, Math.sin(ang));
    const lean = (i === 0 ? 0.08 : rng.range(0.14, 0.3)) * (0.5 + C.chaos * 0.5);
    const top = V3().copy(base).addScaledVector(out, h * lean).add(V3(0, h, 0));
    const pts = bezier3(base, V3().copy(base).addScaledVector(out, h * lean * 0.2).add(V3(0, h * 0.36, 0)), V3().copy(base).addScaledVector(out, h * lean * 0.72).add(V3(0, h * 0.72, 0)), top, 14);
    const belly = capR * lerp(0.76, 0.52, stage);
    const radii = pts.map((_, k) => {
      const t = k / 14;
      /* iconic plump barrel-bellied porcini stem */
      const bulge = Math.sin(Math.PI * Math.pow(t, 0.72));
      return belly * (0.48 + 0.58 * bulge) * lerp(1.05, 0.62, t);
    });
    const seed = rng() * 25;
    const t0 = lerp(0.04, 0.56, i / Math.max(1, count - 1));
    const bs0 = stipeB.count;
    tube(stipeB, pts, radii, C.detail === 'baja' ? 12 : 24, {
      uRep: 2, vScale: h, cap: true,
      shape: (a, t) => 1 + (noise3(Math.cos(a) * 2.2 + seed, Math.sin(a) * 2.2, t * 3.5) - 0.5) * 0.14,
    });
    stipeB.tagSprout(bs0, t0, base);

    const capDir = V3().subVectors(top, pts[11]).add(V3(0, 0.5, 0)).normalize();
    const capM = orient(V3().copy(top).addScaledVector(capDir, -0.012 * S), capDir, V3(1, 0, 0), rng() * TAU);
    const bunH = capR * lerp(0.95, 0.62, stage);
    const capProf = [];
    const nBR = 13;
    for (let q = 0; q <= nBR; q++) {
      if (q === 0) capProf.push([capR * 0.9, -0.009 * S]);
      else {
        const phi = ((q - 1) / (nBR - 1)) * (Math.PI * 0.5);
        const rr = Math.max(0.001, Math.pow(Math.cos(phi), 0.86) * capR);
        const yy = lerp(-0.001 * S, bunH, Math.pow(Math.sin(phi), 0.88));
        capProf.push([rr, yy]);
      }
    }
    const rMod = (a, v) => 1 + (noise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, v * 2.4) - 0.5) * 0.14 * C.chaos;
    const yMod = (a, v) => (noise3(Math.cos(a) * 3 + seed, Math.sin(a) * 3, v * 3) - 0.5) * bunH * 0.12 * C.chaos;
    const bc0 = capB.count, bp0 = poreB.count;
    sculptLathe(capB, capM, capProf, C.detail === 'baja' ? 22 : 44, { uvU: 1, uvV: 1, rFn: rMod, yFn: yMod });

    /* plump spongy yellow-olive tubular pore cushion visibly protruding beneath the cap */
    const rStem = radii[13] * 0.9;
    const poreProf = [
      [rStem, 0.002 * S],
      [lerp(rStem, capR, 0.35), -0.028 * S * (0.65 + stage * 0.55)],
      [lerp(rStem, capR, 0.72), -0.026 * S * (0.6 + stage * 0.5)],
      [capR * 0.95, -0.01 * S],
    ];
    const poreTint = stage < 0.45 ? rgb('#eeeac0') : rgb('#cfd86c');
    sculptLathe(poreB, capM, poreProf, C.detail === 'baja' ? 22 : 44, { uvU: 2.2, uvV: 2.2, flip: true, rFn: rMod, col: poreTint });
    capB.tagSprout(bc0, t0, base);
    poreB.tagSprout(bp0, t0 + 0.02, base);
    plant.info.caps++;
  }
}

/* ---------- 3. Cantharellus cibarius (Rebozuelo / Chantarela) ---------- */
function growChanterelle(C) {
  const { plant, rng } = C;
  const S = C.size;
  addForestMound(C, 0.24 * S, 0.22 * S, 0.024 * S);

  const capTex = fungusTexture('chanterelle');
  const ridgeTex = fungusTexture('gills_gold');

  const topB = plant.wood('top', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 1.15,
    sheen: 0.18, sheenRough: 0.78, sheenColor: 0xd88820,
    trans: 0.34, transTint: new THREE.Color(1.3, 0.7, 0.12),
    treeH: 1.0, side: THREE.DoubleSide, env: 0.85, groundAO: 0.45, groundAOH: 0.07,
  }));
  const underB = plant.wood('under', makeMaterial({
    map: ridgeTex.map, normal: ridgeTex.normal, roughMap: ridgeTex.rough, rough: 1.0, normalScale: 1.65,
    sheen: 0.15, sheenRough: 0.8, sheenColor: 0xd27e18,
    trans: 0.32, transTint: new THREE.Color(1.25, 0.65, 0.12),
    treeH: 1.0, side: THREE.DoubleSide, env: 0.8, groundAO: 0.5, groundAOH: 0.07,
  }));

  const count = Math.round(lerp(7, 15, clamp((C.density - 0.25) / 1.25)));
  const sides = C.detail === 'baja' ? 22 : 44;

  for (let i = 0; i < count; i++) {
    const stage = i < 3 ? rng.range(0.75, 1.0) : rng.range(0.36, 0.88);
    const a = i * GOLDEN + rng.jit(0.45);
    const rDist = Math.sqrt(i / count) * 0.13 * S;
    const base = V3(Math.cos(a) * rDist, 0.008 * S, Math.sin(a) * rDist);
    const h = lerp(0.07, 0.155, stage) * S * rng.range(0.86, 1.14);
    const capR = lerp(0.024, 0.062, stage) * S * rng.range(0.86, 1.14);
    const lean = rng.range(0.14, 0.42) * (0.5 + C.chaos * 0.5);
    const dir = V3(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
    const M = orient(base, dir, V3(1, 0, 0), rng() * TAU);
    const seed = rng() * 40;
    const flutes = rng.int(4, 6);
    const ridgeFreq = C.detail === 'baja' ? 18 : 30;

    /* smooth curved trumpet/goblet exterior with gentle organic curved spine & rolled rim */
    const extProf = [
      [capR * 0.14, 0],
      [capR * 0.19, h * 0.24],
      [capR * 0.25, h * 0.5],
      [capR * 0.38, h * 0.7],
      [capR * 0.64, h * 0.84],
      [capR * 0.92, h * 0.94],
      [capR * 1.03, h * 0.99],
      [capR * 0.98, h * 1.035],
      [capR * 0.88, h * 1.03],
    ];
    const bendX = Math.cos(seed) * capR * 0.32, bendZ = Math.sin(seed) * capR * 0.32;
    const curveOff = (an, v) => {
      const k = Math.sin(v * Math.PI * 0.85);
      return [bendX * k, bendZ * k];
    };
    const ruffleR = (an, v) => {
      const flare = smooth(0.45, 1.0, v);
      const wave = Math.sin(an * flutes + seed) * 0.12 * flare * C.chaos + (noise3(Math.cos(an) * 1.8 + seed, Math.sin(an) * 1.8, v * 2) - 0.5) * 0.14 * flare;
      const gillRidge = Math.abs(Math.sin(an * ridgeFreq + Math.sin(v * 7) * 0.65)) * 0.052 * smooth(0.28, 0.86, v);
      return 1 + wave + gillRidge;
    };
    const ruffleY = (an, v) => Math.sin(an * flutes + seed + 0.8) * capR * 0.14 * smooth(0.55, 1.0, v) * C.chaos;
    const u0 = underB.count, tp0 = topB.count;
    sculptLathe(underB, M, extProf, sides, {
      uvU: 2, uvV: 1, rFn: ruffleR, yFn: ruffleY, offFn: curveOff,
      color: (an, v) => {
        const k = lerp(0.8, 1.06, v);
        return [k, k * 0.94, k * 0.86];
      },
    });

    /* smooth recessed funnel upper cap matching the rolled rim */
    const inProf = [
      [capR * 0.88, h * 1.03],
      [capR * 0.64, h * 0.98],
      [capR * 0.32, h * 0.89],
      [0.001, h * 0.83],
    ];
    sculptLathe(topB, M, inProf, sides, {
      uvU: 1, uvV: 1, flip: true,
      rFn: (an, v) => ruffleR(an, 1 - v * 0.45),
      yFn: (an, v) => ruffleY(an, 1 - v * 0.42),
      offFn: (an, v) => curveOff(an, 1 - v * 0.12),
      col: rgb('#efbe6e'),
    });
    const tCh = lerp(0.06, 0.56, i / Math.max(1, count - 1));
    underB.tagSprout(u0, tCh, base);
    topB.tagSprout(tp0, tCh + 0.04, base);
    plant.info.caps++;
  }
}

/* ---------- 4. Shiitake (Lentinula edodes on decaying mossy oak log) ---------- */
function growShiitake(C) {
  const { plant, rng } = C;
  const S = C.size;
  const log = addMossyLog(C, 0.66 * S, 0.095 * S, false);

  const capTex = fungusTexture('shiitake_cap');
  const gillTex = fungusTexture('gills_cream');
  const stipeTex = fungusTexture('stipe_white');

  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 1.6,
    sheen: 0.16, sheenRough: 0.82, sheenColor: 0x9c7858, treeH: 1.2, side: THREE.FrontSide, env: 0.82, groundAO: 0.22,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: gillTex.map, normal: gillTex.normal, roughMap: gillTex.rough, rough: 1.0, normalScale: 1.35,
    trans: 0.38, transTint: new THREE.Color(1.1, 0.98, 0.72), treeH: 1.2, side: THREE.DoubleSide, groundAO: 0.2,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    map: stipeTex.map, normal: stipeTex.normal, roughMap: stipeTex.rough, rough: 1.0, normalScale: 1.2,
    treeH: 1.2, side: THREE.FrontSide, groundAO: 0.3,
  }));

  const count = Math.round(lerp(10, 20, clamp((C.density - 0.25) / 1.25)));
  const sides = C.detail === 'baja' ? 16 : 28;
  const seg = log.pts.length - 1;

  for (let i = 0; i < count; i++) {
    const t = lerp(0.14, 0.86, (i + rng() * 0.65) / count);
    const s = alongPath(log.pts, t);
    const rLog = log.radii[Math.min(seg, Math.round(t * seg))];
    const ang = rng.range(-1.25, 1.25);
    const nrm = V3(rng.jit(0.15), Math.cos(ang), Math.sin(ang)).normalize();
    const base = V3().copy(s.p).addScaledVector(nrm, rLog * 0.88);
    const stage = rng.range(0.38, 1.0);
    const capR = lerp(0.025, 0.068, stage) * S * rng.range(0.85, 1.15);
    const stLen = lerp(0.042, 0.095, stage) * S;
    /* phototropic upward curve from the side of the oak log */
    const top = V3().copy(base).addScaledVector(nrm, stLen * 0.58).add(V3(rng.jit(0.015), stLen * 0.82, rng.jit(0.015)));
    const pts = bezier3(base, V3().copy(base).addScaledVector(nrm, stLen * 0.55), V3().copy(top).add(V3(0, -stLen * 0.35, 0)), top, 9);
    const sr = capR * 0.22;
    const tSh = lerp(0.05, 0.62, i / Math.max(1, count - 1));
    const ss0 = stipeB.count;
    tube(stipeB, pts, pts.map((_, k) => lerp(sr * 1.1, sr * 0.78, k / 9)), 10, { uRep: 1, vScale: stLen, cap: true, color: () => rgb('#d8c4a4') });
    stipeB.tagSprout(ss0, tSh, base);

    const capDir = V3(nrm.x * 0.25, 1, nrm.z * 0.25).normalize();
    const capM = orient(top, capDir, V3(1, 0, 0), rng() * TAU);
    const hCap = capR * lerp(0.68, 0.42, stage);
    const seed = rng() * 35;
    const prof = [
      [capR * 0.88, -0.006 * S],
      [capR * 0.99, 0.002 * S],
      [capR * 0.95, hCap * 0.35],
      [capR * 0.74, hCap * 0.74],
      [capR * 0.4, hCap * 0.95],
      [0.001, hCap],
    ];
    const rMod = (a, v) => 1 + (noise3(Math.cos(a) * 2.1 + seed, Math.sin(a) * 2.1, v * 2.5) - 0.5) * 0.16 * C.chaos;
    const yMod = (a, v) => (noise3(Math.cos(a) * 3.2 + seed, Math.sin(a) * 3.2, v * 3) - 0.5) * hCap * 0.14;
    const sc0 = capB.count, sg0 = gillB.count;
    sculptLathe(capB, capM, prof, sides, { uvU: 1, uvV: 1, rFn: rMod, yFn: yMod });

    sculptLathe(gillB, capM, [[sr * 0.8, -0.005 * S], [lerp(sr, capR, 0.5), 0.003 * S], [capR * 0.9, -0.005 * S]], sides, { uvU: 1, uvV: 1, flip: true, rFn: rMod, col: rgb('#f2e6cf') });
    addRadialGills(gillB, capM, sr * 0.9, capR * 0.9, -0.003 * S, -0.003 * S, 0.0075 * S, C.detail === 'baja' ? 20 : 42, rgb('#f4e8d2'));
    capB.tagSprout(sc0, tSh, base);
    gillB.tagSprout(sg0, tSh + 0.02, base);
    plant.info.caps++;
  }
}

/* ---------- 5. Pleurotus ostreatus (Seta de ostra — Smooth Rounded Kidney-Shell Oyster Brackets) ---------- */
function makeOysterBracket(BTop, BGill, M, len, wid, seed, detail) {
  /* True closed polar oyster-shell dome: smooth rounded kidney contour, inrolled margin, eccentric short stem & decurrent gills */
  const nu = detail === 'baja' ? 22 : 38;
  const nvTop = detail === 'baja' ? 7 : 12;
  const nvBot = detail === 'baja' ? 5 : 8;
  const rCap = wid * 0.52, lCap = len * 0.52;
  const centerZ = len * 0.54;
  const domeH = len * 0.24;

  /* smooth kidney/oyster outline radius at angle a (a = -PI/2 is stem attachment, +PI/2 is rounded front edge) */
  const outline = (a) => {
    const front = Math.sin(a); /* -1 at base stem, +1 at front rim */
    const kidney = 1 - 0.36 * Math.pow(Math.max(0, -front), 1.6);
    const wave = (noise3(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, seed) - 0.5) * 0.14 * smooth(-0.6, 0.4, front);
    return kidney + wave;
  };

  /* top convex glossy dome with smooth inrolled rim */
  const topS = BTop.count, topI0 = BTop.i.length;
  for (let j = 0; j <= nvTop; j++) {
    const t = j / nvTop; /* 0 = crown center (offset toward stem), 1 = inrolled outer lip */
    const phi = t * Math.PI * 0.56;
    const radF = Math.sin(Math.min(Math.PI * 0.5, phi));
    const lipRoll = t > 0.85 ? (t - 0.85) / 0.15 : 0;
    const yBase = Math.cos(phi) * domeH - lipRoll * len * 0.04;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, a = (i % nu) / nu * TAU - Math.PI * 0.5;
      const out = outline(a);
      const rScale = radF * (1 - lipRoll * 0.04) * out;
      const x = Math.cos(a) * rCap * rScale;
      /* eccentric attachment: crown sits slightly behind geometric center */
      const z = lerp(centerZ * 0.62, centerZ + Math.sin(a) * lCap * out, radF * (1 - lipRoll * 0.04));
      /* gentle shell dip right above stem + soft organic margin undulation */
      const dip = -Math.exp(-t * t * 14) * domeH * 0.25;
      const und = Math.sin(a * 3 + seed) * len * 0.025 * smooth(0.35, 1.0, t);
      const y = yBase + dip + und;
      _d.set(x, y, z).applyMatrix4(M);
      BTop.vert(_d, u, 1 - t, WHITE);
    }
  }
  const row = nu + 1;
  for (let j = 0; j < nvTop; j++) for (let i = 0; i < nu; i++) {
    const a = topS + j * row + i, b = a + 1, c = a + row, d = c + 1;
    BTop.tri(a, b, c); BTop.tri(b, d, c);
  }
  BTop.normals(topI0);
  for (let j = 0; j <= nvTop; j++) {
    const a = (topS + j * row) * 3, b = (topS + j * row + nu) * 3;
    for (let q = 0; q < 3; q++) { const s = BTop.n[a + q] + BTop.n[b + q]; BTop.n[a + q] = s; BTop.n[b + q] = s; }
  }

  /* decurrent cream gills tapering smoothly from the outer rim down into the short eccentric stubby stem */
  const gilS = BGill.count, gilI0 = BGill.i.length;
  for (let j = 0; j <= nvBot; j++) {
    const t = j / nvBot; /* 0 = outer rim, 1 = eccentric stem attachment base */
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, a = (i % nu) / nu * TAU - Math.PI * 0.5;
      const out = outline(a);
      const rEdge = 0.96 * out;
      const xEdge = Math.cos(a) * rCap * rEdge;
      const zEdge = centerZ + Math.sin(a) * lCap * rEdge;
      const yEdge = Math.cos(Math.PI * 0.56) * domeH - len * 0.04 + Math.sin(a * 3 + seed) * len * 0.025;
      /* taper toward eccentric stubby stem at (0, -len*0.24, len*0.04) */
      const f = Math.pow(t, 0.78);
      const x = lerp(xEdge, Math.cos(a) * len * 0.09, f);
      const z = lerp(zEdge, len * 0.04 + Math.sin(a) * len * 0.06, f);
      const arch = Math.sin(t * Math.PI) * len * 0.04;
      const gillGroove = Math.abs(Math.sin(u * TAU * 28)) * len * 0.01 * (1 - t * 0.6);
      const y = lerp(yEdge, -len * 0.24, Math.pow(t, 1.15)) + arch - gillGroove;
      _d.set(x, y, z).applyMatrix4(M);
      BGill.vert(_d, u * 1.5, 1 - t, rgb('#efe6d6'));
    }
  }
  for (let j = 0; j < nvBot; j++) for (let i = 0; i < nu; i++) {
    const a = gilS + j * row + i, b = a + 1, c = a + row, d = c + 1;
    BGill.tri(a, b, c); BGill.tri(b, d, c);
  }
  BGill.normals(gilI0);
  for (let j = 0; j <= nvBot; j++) {
    const a = (gilS + j * row) * 3, b = (gilS + j * row + nu) * 3;
    for (let q = 0; q < 3; q++) { const s = BGill.n[a + q] + BGill.n[b + q]; BGill.n[a + q] = s; BGill.n[b + q] = s; }
  }
}

function growOyster(C) {
  const { plant, rng } = C;
  const S = C.size;
  const log = addMossyLog(C, 0.44 * S, 0.105 * S, true);

  const capTex = fungusTexture('oyster_cap');
  const gillTex = fungusTexture('gills_cream');
  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 1.25,
    sheen: 0.14, sheenRough: 0.65, sheenColor: 0xa49ea0,
    trans: 0.28, transTint: new THREE.Color(1.0, 0.96, 0.85),
    treeH: 1.2, side: THREE.DoubleSide, env: 0.88, groundAO: 0.22,
  }));
  const gillB = plant.wood('gills', makeMaterial({
    map: gillTex.map, normal: gillTex.normal, roughMap: gillTex.rough, rough: 1.0, normalScale: 1.65,
    trans: 0.35, transTint: new THREE.Color(1.05, 1.0, 0.85),
    treeH: 1.2, side: THREE.DoubleSide, groundAO: 0.25,
  }));

  /* dense overlapping shelf rosettes arranged facing the front & sides of the mossy stump */
  const clusters = [
    { t: 0.48, az: 1.15, n: 10 },
    { t: 0.64, az: 0.25, n: 8 },
    { t: 0.32, az: 2.05, n: 7 },
  ];
  const seg = log.pts.length - 1;
  const dens = clamp(C.density, 0.35, 1.5);
  for (const cl of clusters) {
    const s = alongPath(log.pts, cl.t);
    const rLog = log.radii[Math.min(seg, Math.round(cl.t * seg))];
    const n = Math.max(4, Math.round(cl.n * dens));
    for (let i = 0; i < n; i++) {
      const tier = i / Math.max(1, n - 1);
      const a = cl.az + rng.jit(0.8);
      const out = V3(Math.cos(a), 0, Math.sin(a));
      const base = V3().copy(s.p).addScaledVector(out, rLog * 0.8).add(V3(0, (tier - 0.5) * 0.14 * S + rng.jit(0.01), 0));
      const len = lerp(0.115, 0.052, tier * 0.65) * S * rng.range(0.84, 1.16);
      const wid = len * rng.range(1.05, 1.38);
      const tilt = lerp(0.04, 0.36, tier) - C.droop * 0.28;
      const fwd = V3(out.x, tilt, out.z).normalize();
      const side = V3().crossVectors(UP, fwd).normalize();
      const up = V3().crossVectors(fwd, side).normalize();
      const M = new THREE.Matrix4().makeBasis(side, up, fwd).setPosition(base);
      const ot0 = capB.count, og0 = gillB.count;
      makeOysterBracket(capB, gillB, M, len, wid, rng() * 50, C.detail);
      const tOy = lerp(0.08, 0.72, tier) + rng() * 0.08;
      capB.tagSprout(ot0, tOy, base);
      gillB.tagSprout(og0, tOy + 0.02, base);
      plant.info.caps++;
    }
  }
}

/* ---------- 6. Morchella esculenta (Colmenilla / Honeycomb Morel) ---------- */
function growMorel(C) {
  const { plant, rng } = C;
  const S = C.size;
  addForestMound(C, 0.24 * S, 0.22 * S, 0.028 * S);

  const capTex = fungusTexture('morel_cap');
  const stipeTex = fungusTexture('stipe_white');
  const capB = plant.wood('cap', makeMaterial({
    map: capTex.map, normal: capTex.normal, roughMap: capTex.rough, rough: 1.0, normalScale: 2.0,
    sheen: 0.35, sheenRough: 0.84, sheenColor: 0xe8cfa0,
    treeH: 1.0, side: THREE.FrontSide, env: 0.85, groundAO: 0.3, groundAOH: 0.07,
  }));
  const stipeB = plant.wood('stipe', makeMaterial({
    map: stipeTex.map, normal: stipeTex.normal, roughMap: stipeTex.rough, rough: 1.0, normalScale: 1.45,
    sheen: 0.3, sheenRough: 0.82, sheenColor: 0xf4ecd8,
    treeH: 1.0, side: THREE.FrontSide, groundAO: 0.52, groundAOH: 0.07,
  }));

  /* 2D periodic honeycomb Voronoi for true 3D vertex ridge/pit silhouette displacement */
  const vor = makeVoronoi(12, 16, 881);
  const vr = [0, 0, 0];
  const count = Math.round(lerp(4, 9, clamp((C.density - 0.25) / 1.25)));
  const sides = C.detail === 'baja' ? 20 : 38;

  for (let i = 0; i < count; i++) {
    const stage = i === 0 ? 1.0 : rng.range(0.45, 0.94);
    const ang = i === 0 ? 0 : i * GOLDEN + rng.jit(0.4);
    const dist = i === 0 ? 0 : rng.range(0.048, 0.145) * S;
    const base = V3(Math.cos(ang) * dist, 0.008 * S, Math.sin(ang) * dist);
    const stH = lerp(0.042, 0.088, stage) * S * rng.range(0.85, 1.15);
    const capH = lerp(0.068, 0.132, stage) * S * rng.range(0.85, 1.15);
    const capR = lerp(0.024, 0.048, stage) * S * rng.range(0.86, 1.14);
    const lean = (i === 0 ? 0.08 : rng.range(0.1, 0.26)) * (0.5 + C.chaos * 0.5);
    const out = V3(Math.cos(ang), 0, Math.sin(ang));
    const dir = V3(out.x * lean, 1, out.z * lean).normalize();
    const M = orient(base, dir, V3(1, 0, 0), rng() * TAU);
    const seed = rng() * 30;

    /* vertically furrowed granular cream stipe */
    const stProf = [
      [capR * 0.68, -0.004 * S],
      [capR * 0.56, stH * 0.22],
      [capR * 0.44, stH * 0.58],
      [capR * 0.46, stH * 0.95],
      [capR * 0.42, stH * 1.08],
    ];
    const ms0 = stipeB.count, mc0 = capB.count;
    const tMr = lerp(0.06, 0.52, i / Math.max(1, count - 1));
    sculptLathe(stipeB, M, stProf, C.detail === 'baja' ? 14 : 24, {
      uvU: 2, uvV: 1,
      rFn: (a, v) => 1 + Math.sin(a * 7 + seed) * 0.12 * (1 - v * 0.4) + (noise3(Math.cos(a) * 3 + seed, Math.sin(a) * 3, v * 5) - 0.5) * 0.14,
      col: rgb('#eee2c8'),
    });
    stipeB.tagSprout(ms0, tMr, base);

    /* conical honeycomb cap with genuine 3D displaced pits & ridges */
    const capProf = [];
    const nRows = C.detail === 'baja' ? 14 : 26;
    for (let k = 0; k <= nRows; k++) {
      const t = k / nRows;
      const r = capR * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.66) * 0.96), 0.72) * lerp(1.06, 0.22, Math.pow(t, 1.45)) + (t === 1 ? 0.001 : capR * 0.08 * (1 - t));
      capProf.push([t === 0 ? capR * 0.45 : t === 1 ? 0.001 : r, stH * 0.96 + t * capH]);
    }
    sculptLathe(capB, M, capProf, sides, {
      uvU: 1, uvV: 1,
      rFn: (a, v) => {
        const u = a / TAU;
        const wu = u + (pfbm(u, v, 8, 8, 2) - 0.5) * 0.08;
        const wv = v + (pfbm(u + 0.3, v + 0.6, 8, 8, 2) - 0.5) * 0.08;
        vor(wu, wv, vr);
        const ridge = 1 - smooth(0.03, 0.28, vr[1] - vr[0]);
        const env = Math.sin(v * Math.PI);
        const asym = (noise3(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, v * 2.2) - 0.5) * 0.18 * C.chaos;
        return 1 + asym + (ridge - 0.42) * 0.24 * env;
      },
    });
    capB.tagSprout(mc0, tMr + 0.02, base);
    plant.info.caps++;
  }
}

Object.assign(SPECIES, {
  amanita: { group: 'Hongos', biome: 'forest', name: 'Amanita muscaria', latin: 'Amanita muscaria', family: 'Amanitaceae', grow: growAmanita },
  boletus: { group: 'Hongos', biome: 'forest', name: 'Boletus edulis', latin: 'Boletus edulis', family: 'Boletaceae', grow: growBoletus },
  rebozuelo: { group: 'Hongos', biome: 'forest', name: 'Rebozuelo', latin: 'Cantharellus cibarius', family: 'Cantharellaceae', grow: growChanterelle },
  shiitake: { group: 'Hongos', biome: 'forest', name: 'Shiitake', latin: 'Lentinula edodes', family: 'Omphalotaceae', grow: growShiitake },
  ostra: { group: 'Hongos', biome: 'forest', name: 'Seta de ostra', latin: 'Pleurotus ostreatus', family: 'Pleurotaceae', grow: growOyster },
  colmenilla: { group: 'Hongos', biome: 'forest', name: 'Colmenilla', latin: 'Morchella esculenta', family: 'Morchellaceae', grow: growMorel },
});
