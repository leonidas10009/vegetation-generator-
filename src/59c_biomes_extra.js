'use strict';
/* Expanded Botanical Biomes (16 new photorealistic procedural species):
   - Desierto y suculentas: Saguaro, Nopal/Chumbera, Árbol de Josué, Aloe vera
   - Arbustos y matorrales: Hortensia, Zarzamora, Enebro alpino, Rosal de jardín
   - Vegetación acuática y ribera: Espadaña, Nenúfar blanco, Papiro egipcio, Hierba de la Pampa
   - Árboles singulares y exóticos: Abeto alpino, Baobab africano, Secuoya gigante, Bonsái de arce japonés */

/* ---------- Procedural textures for cacti, desert sand, water mirror & ceramic bonsai trays ---------- */
function biomeExtraTexture(kind) {
  return cached('bextra-' + kind, () => {
    const S = 512, rough = new Float32Array(S * S), t = [0, 0, 0];
    let strength = 3.0, paint;
    if (kind === 'cactus_rib') {
      strength = 4.8;
      paint = (u, v, o) => {
        /* cos(u * TAU * 16) aligns phase 1:1 with 3D geometry cos(a * 16) so areoles sit dead-center on rib crests */
        const pleat = Math.cos(u * TAU * 16) * 0.5 + 0.5;
        const crest = Math.pow(pleat, 0.78);
        const micro = pfbm(u, v, 44, 44, 3), speck = pfbm(u + 0.3, v + 0.7, 96, 96, 2);
        const wxy = pfbm(u, v, 16, 10, 3);
        const areole = smooth(0.92, 0.995, pleat) * smooth(0.84, 0.98, Math.cos(v * TAU * 18) * 0.5 + 0.5);
        const areoleCore = smooth(0.96, 0.999, pleat) * smooth(0.93, 0.995, Math.cos(v * TAU * 18) * 0.5 + 0.5);
        /* rich Sonoran jade-olive troughs to glaucous sunlit green flanks */
        mix3([30, 66, 36], [76, 124, 68], clamp(crest * 0.74 + (micro - 0.5) * 0.22 + (wxy - 0.5) * 0.14), t);
        mix3(t, [104, 146, 94], smooth(0.55, 0.92, crest) * 0.24, t);
        /* wooly tan-cream felted areole pad + tiny dark spine-base center */
        mix3(t, [202, 188, 152], areole * 0.92, t);
        mix3(t, [74, 62, 46], areoleCore * 0.72, t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2];
        o[3] = clamp(crest * 0.82 + areole * 0.32 + (speck - 0.5) * 0.12, 0, 1.18);
      };
    } else if (kind === 'baobab_bark') {
      strength = 3.1;
      paint = (u, v, o) => {
        /* Authentic Adansonia digitata elephant-skin pachycaul bark: soft horizontal skin folds + warm silvery-taupe lobes */
        const warp = (pfbm(u, v, 5, 5, 3) - 0.5) * 0.22;
        const horizFold = Math.sin((v + warp) * TAU * 8) * 0.5 + 0.5;
        const fold = pfbm(u, v, 5, 12, 4), crag = pfbm(u + 0.31, v + 0.53, 36, 36, 3);
        const lichen = smooth(0.68, 0.86, pfbm(u + 0.7, v + 0.2, 14, 14, 3));
        const h = clamp(fold * 0.62 + horizFold * 0.14 + crag * 0.24, 0, 1.08);
        mix3([120, 106, 96], [176, 160, 146], clamp(h * 1.06 - 0.08), t);
        mix3(t, [202, 188, 174], smooth(0.64, 0.96, h) * 0.42, t);
        mix3(t, [150, 152, 128], lichen * 0.20, t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = h;
      };
    } else if (kind === 'sequoia_bark') {
      strength = 5.8;
      paint = (u, v, o) => {
        /* Authentic velvety-fibrous Sierra cinnamon-brown Sequoia bark (matched directly to real bark macro):
           deep chocolate-charcoal vertical canyons + stringy russet-tan shredded fibers + subtle horizontal stress cracks */
        const wx = (pfbm(u, v, 5, 2, 3) - 0.5) * 0.026;
        const canyon = pfbm(u + wx, v, 18, 2, 4) * 0.68 + pfbm(u + 0.31, v + 0.47, 46, 5, 3) * 0.32;
        const ridge = smooth(0.24, 0.58, canyon);
        const shred = pfbm(u + wx * 0.4, v, 140, 12, 3);
        const micro = pfbm(u + 0.6, v + 0.2, 85, 85, 2);
        const xCrack = smooth(0.76, 0.94, pfbm(u, v, 18, 72, 2)) * (1 - smooth(0.35, 0.6, canyon) * 0.5);
        const darkVein = smooth(0.72, 0.92, pfbm(u * 1.1 + 0.42, v * 0.4, 7, 2, 3));
        const h = clamp(ridge * 0.78 + (shred - 0.5) * 0.28 - xCrack * 0.16, 0, 1.16);
        /* Dark chocolate-charcoal canyons -> warm fibrous russet-cinnamon -> sunlit golden-tan fibers */
        mix3([44, 26, 20], [134, 78, 48], clamp(ridge * 0.85 + (shred - 0.5) * 0.32), t);
        mix3(t, [178, 118, 78], smooth(0.62, 0.96, h) * 0.52, t);
        mix3(t, [54, 34, 26], darkVein * 0.55 + xCrack * 0.38, t);
        mix3(t, [104, 62, 40], (micro - 0.5) * 0.18, t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = h;
      };
    } else if (kind === 'water_pond') {
      strength = 1.6;
      paint = (u, v, o) => {
        const r = Math.hypot(u - 0.5, v - 0.5) * 2;
        const rip = Math.sin(r * 42) * 0.08 * (1 - clamp(r)) + (pfbm(u, v, 10, 10, 3) - 0.5) * 0.22;
        mix3([18, 46, 48], [38, 82, 76], clamp(0.45 + rip + (1 - clamp(r)) * 0.35), t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = clamp(0.5 + rip * 1.4, 0, 1);
      };
    } else { /* bonsai_glaze */
      strength = 1.2;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 12, 12, 3), speck = pfbm(u + 0.4, v + 0.2, 72, 72, 2);
        mix3([30, 44, 62], [58, 86, 108], clamp(m * 0.85 + (speck - 0.5) * 0.25), t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = clamp(0.5 + (m - 0.5) * 0.3 + (speck - 0.5) * 0.15, 0, 1);
      };
    }
    const { canvas, height } = paintPixels(S, S, paint);
    for (let i = 0; i < S * S; i++) {
      const h = clamp(height[i], 0, 1);
      rough[i] = kind === 'water_pond' ? 0.07
        : kind === 'bonsai_glaze' ? lerp(0.28, 0.16, h)
        : kind === 'cactus_rib' ? lerp(0.68, 0.44, h)
        : lerp(0.94, 0.78, h);
    }
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, strength), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}

/* Shared reflective pond disc for aquatic & wetland flora */
function addWaterPond(C, rad) {
  const { plant, rng } = C;
  const wt = biomeExtraTexture('water_pond');
  const wB = plant.wood('water', makeMaterial({
    map: wt.map, normal: wt.normal, roughMap: wt.rough, rough: 1.0,
    clearcoat: 0.92, clearcoatRough: 0.06, normalScale: 0.55,
    treeH: 4, side: THREE.FrontSide, env: 1.35, snowAmt: 0.2,
  }));
  sculptLathe(wB, new THREE.Matrix4().makeTranslation(0, 0.012, 0), [[rad, -0.01], [rad * 0.98, 0.004], [rad * 0.4, 0.006], [0.001, 0.006]], 36, { col: WHITE, amp: 0.03, freq: 5, phase: rng() * 6 });
  wB.tagStatic(0);
  const stTex = surfaceTexture('stone');
  const stB = plant.wood('stone', makeMaterial({ map: stTex.map, normal: stTex.normal, rough: 0.72, clearcoat: 0.22, clearcoatRough: 0.35, treeH: 4, side: THREE.FrontSide }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rng.jit(0.35), rr = rad * rng.range(0.76, 1.02);
    const sw = rng.range(0.06, 0.14) * C.size, sh = sw * rng.range(0.35, 0.55);
    sculptLathe(stB, new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, sh * 0.25, Math.sin(a) * rr), [[sw, -sh * 0.5], [sw * 0.85, sh * 0.35], [0.001, sh * 0.5]], 9, { col: rgb('#6e726a'), amp: 0.14, freq: 3, phase: i * 2.1 });
  }
  stB.tagStatic(0);
}

/* ---------- 1. Cactus Saguaro (Carnegiea gigantea) ---------- */
function growSaguaro(C) {
  const { plant, rng } = C;
  const S = C.size, H = 5.6 * S;
  const low = C.detail === 'baja';
  const ct = biomeExtraTexture('cactus_rib');
  const bodyB = plant.wood('cactus', makeMaterial({
    map: ct.map, normal: ct.normal, roughMap: ct.rough, rough: 1.0, normalScale: 1.85,
    diffRough: 0.65, treeH: H, side: THREE.FrontSide, env: 0.62, groundAO: 0.46, groundAOH: 0.38,
  }));
  const spineB = plant.wood('teeth', makeMaterial({
    rough: 0.65, treeH: H, side: THREE.DoubleSide, env: 0.6,
  }));
  const flB = plant.wood('flower', makeMaterial({
    rough: 0.52, sheen: 0.38, treeH: H, side: THREE.DoubleSide, env: 0.72,
  }));

  const corkCol = rgb('#8a785c');
  const apexCol = rgb('#c2b692');
  const mixCol = (c1, c2, k) => [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)];

  /* Append a true hemispherical dome of 7 rings onto any column shaft so tips are broad & smooth (never bullet-pointed) */
  const appendDome = (pts, radii, domeHFactor = 0.88) => {
    const n = pts.length;
    const tipBase = pts[n - 1].clone();
    const tipDir = V3().subVectors(pts[n - 1], pts[n - 2]).normalize();
    const rTop = radii[n - 1];
    const dSteps = 7;
    const shaftFrac = (n - 1) / (n - 1 + dSteps);
    for (let k = 1; k <= dSteps; k++) {
      const phi = (k / dSteps) * (Math.PI * 0.492);
      pts.push(V3().copy(tipBase).addScaledVector(tipDir, rTop * Math.sin(phi) * domeHFactor));
      radii.push(Math.max(0.005 * S, rTop * Math.cos(phi)));
    }
    return { shaftFrac, tipCenter: tipBase, tipDir, rTop, apex: pts[pts.length - 1].clone() };
  };

  /* Place delicate 3D radiating straw-silver spine tufts strictly along the physical 3D rib crests */
  const addCrestSpines = (pts, radii, shaftFrac, ribAmpFn, birthRange, skipStartFrac = 0.1) => {
    if (low) return;
    const n = pts.length;
    const tang = [];
    for (let i = 0; i < n; i++) tang.push(V3().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize());
    let nrm = Math.abs(tang[0].y) < 0.95 ? V3(0, 1, 0).cross(tang[0]).normalize() : V3(1, 0, 0).cross(tang[0]).normalize();
    const q = new THREE.Quaternion(), sBase = rgb('#5a503e'), sTip = rgb('#e4ddc4');
    for (let i = 0; i < n; i++) {
      if (i > 0) { q.setFromUnitVectors(tang[i - 1], tang[i]); nrm.applyQuaternion(q); }
      const frac = i / (n - 1);
      if (frac < skipStartFrac || frac > shaftFrac * 0.98 || i % 2 !== 0) continue;
      const bin = V3().crossVectors(tang[i], nrm).normalize();
      const amp = ribAmpFn(frac);
      if (amp < 0.04) continue;
      const bt = lerp(birthRange[0], birthRange[1], frac);
      for (let rIdx = 0; rIdx < 16; rIdx += 2) {
        const a = (rIdx / 16) * TAU;
        const out = V3().copy(nrm).multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
        const rSurf = radii[i] * (1 + amp);
        const pos = V3().copy(pts[i]).addScaledVector(out, rSurf * 0.99);
        const sideV = V3().crossVectors(tang[i], out).normalize();
        const s0 = spineB.count;
        for (let k = -1; k <= 1; k++) {
          const dir = V3().copy(out).addScaledVector(tang[i], k === 0 ? 0.22 : -0.18).addScaledVector(sideV, k * 0.42).normalize();
          const len = (k === 0 ? 0.042 : 0.032) * S;
          const tipP = V3().copy(pos).addScaledVector(dir, len);
          const perp = V3().crossVectors(dir, k === 0 ? sideV : tang[i]).normalize().multiplyScalar(0.0024 * S);
          const v0 = spineB.vert(V3().copy(pos).add(perp), 0, 0, sBase);
          const v1 = spineB.vert(V3().copy(pos).sub(perp), 1, 0, sBase);
          const v2 = spineB.vert(tipP, 0.5, 1, sTip);
          const i0 = spineB.i.length;
          spineB.tri(v0, v1, v2);
          spineB.normals(i0);
        }
        spineB.tagSprout(s0, bt, pos);
      }
    }
  };

  /* Main 16-rib accordion trunk (64 circumferential segments = 4 exact verts per rib: crest/flank/trough/flank!) */
  const segMain = low ? 32 : 64;
  const leanX = rng.jit(0.16) * S, leanZ = rng.jit(0.16) * S;
  const mainShaft = bezier3(
    V3(0, -0.06 * S, 0),
    V3(leanX * 0.25, H * 0.34, leanZ * 0.25),
    V3(leanX * 0.72, H * 0.72, leanZ * 0.72),
    V3(leanX, H * 0.96, leanZ), 26
  );
  const mainRAt = (t) => {
    const baseFlare = t < 0.14 ? 1 + 0.16 * Math.pow(1 - t / 0.14, 2) : 1;
    const belly = 0.92 + 0.14 * Math.sin(t * Math.PI * 0.92);
    return S * lerp(0.285, 0.245, t) * belly * baseFlare;
  };
  const mainRad = mainShaft.map((_, k) => mainRAt(k / 26));
  const mainDome = appendDome(mainShaft, mainRad, 0.85);
  const mainRibAmp = (frac) => 0.115 * (1 - smooth(mainDome.shaftFrac, 0.995, frac));
  tube(bodyB, mainShaft, mainRad, segMain, {
    uRep: 1, vScale: 0.92 * S, birth: [0.01, 0.56], cap: true, capLen: 0.08,
    shape: (a, frac) => 1 + mainRibAmp(frac) * Math.cos(a * 16),
    color: (frac) => {
      /* Mature woody-corky calloused epidermis near the desert floor + pale felted apex meristem */
      if (frac < 0.13) return mixCol(corkCol, WHITE, smooth(0.01, 0.13, frac));
      if (frac > mainDome.shaftFrac + 0.04) return mixCol(WHITE, apexCol, smooth(mainDome.shaftFrac + 0.04, 1.0, frac) * 0.65);
      return WHITE;
    },
  });
  addCrestSpines(mainShaft, mainRad, mainDome.shaftFrac, mainRibAmp, [0.02, 0.56], 0.12);

  /* Anatomically authentic single-manifold Saguaro arms:
     - Anchored deep inside the trunk vascular core with an integrated smooth corky callus lip at the trunk wall
     - Pinches cleanly into a narrow constricted woody neck (~30% of full arm diameter) before smoothly curving up and inflating
     - Broad hemispherical dome crowns capped harmoniously near the main trunk height */
  const nArms = Math.round(lerp(2, 5, clamp((C.density - 0.25) / 1.25)));
  const crowns = [mainDome];
  const segArm = low ? 32 : 48;
  for (let i = 0; i < nArms; i++) {
    const hT = clamp(lerp(0.32, 0.58, i / Math.max(1, nArms - 1)) + rng.jit(0.04), 0.28, 0.62);
    const sp = alongPath(mainShaft, hT * mainDome.shaftFrac);
    const rTrunk = mainRAt(hT);
    const az = i * GOLDEN + rng.jit(0.32);
    const out = V3(Math.cos(az), 0, Math.sin(az));
    const reach = rng.range(0.64, 0.96) * S;
    const maxArmH = Math.max(1.25 * S, (H * 0.98 - sp.p.y) * rng.range(0.72, 0.98));
    const armH = Math.min(rng.range(1.45, 2.55) * S, maxArmH);
    const fullArmR = rng.range(0.185, 0.212) * S;
    const armBirth0 = clamp(hT * 0.52 + 0.16, 0.24, 0.52);

    /* Single continuous manifold arm: starts inside trunk -> horizontal corky neck -> gentle outward dip -> smooth elbow -> vertical column */
    const p0 = V3().copy(sp.p).addScaledVector(out, rTrunk * 0.42);
    const p1 = V3().copy(sp.p).addScaledVector(out, rTrunk + reach * 0.54).add(V3(0, -0.07 * S, 0));
    const p2 = V3().copy(sp.p).addScaledVector(out, rTrunk + reach * 1.05).add(V3(0, armH * 0.22, 0));
    const p3 = V3().copy(sp.p).addScaledVector(out, rTrunk + reach * 0.98).add(V3(0, armH, 0));
    const aShaft = bezier3(p0, p1, p2, p3, 28);
    const aRad = aShaft.map((_, k) => {
      const t = k / 28;
      /* Subtle integrated woody callus lip right where the neck exits the trunk wall (~t=0.05..0.10), then narrow neck -> plump column */
      const callusLip = 0.038 * S * Math.exp(-Math.pow((t - 0.065) / 0.038, 2));
      const neck = lerp(0.28, 1.0, smooth(0.08, 0.44, t));
      const belly = 0.94 + 0.10 * Math.sin(clamp((t - 0.26) / 0.74) * Math.PI);
      return fullArmR * neck * belly * lerp(1.0, 0.91, Math.max(0, t - 0.48)) + callusLip;
    });
    const armDome = appendDome(aShaft, aRad, 0.86);
    const armRibAmp = (frac) => 0.112 * smooth(0.10, 0.30, frac) * (1 - smooth(armDome.shaftFrac, 0.995, frac));
    tube(bodyB, aShaft, aRad, segArm, {
      uRep: 1, vScale: 0.92 * S, birth: [armBirth0, 0.86], cap: true, capLen: 0.08,
      shape: (a, frac) => 1 + armRibAmp(frac) * Math.cos(a * 16),
      color: (frac) => {
        if (frac < 0.20) return mixCol(corkCol, WHITE, smooth(0.06, 0.20, frac));
        if (frac > armDome.shaftFrac + 0.04) return mixCol(WHITE, apexCol, smooth(armDome.shaftFrac + 0.04, 1.0, frac) * 0.62);
        return WHITE;
      },
    });
    addCrestSpines(aShaft, aRad, armDome.shaftFrac, armRibAmp, [armBirth0, 0.86], 0.24);
    crowns.push(armDome);
  }

  /* Iconic wreath of creamy-white waxy funnel blossoms + golden stamen centers encircling the upper crown domes */
  if (C.season === 'primavera' || C.season === 'verano') {
    const stamCol = rgb('#e8ba2e');
    const cupCol = rgb('#5d7438');
    crowns.forEach((cr, idx) => {
      const nFl = idx === 0 ? (low ? 7 : 11) : (low ? 5 : 8);
      for (let k = 0; k < nFl; k++) {
        const a = (k / nFl) * TAU + rng.jit(0.24);
        const phi = rng.range(0.55, 1.02); /* natural ring just around the broad crown shoulder */
        const radRing = cr.rTop * Math.cos(phi) * 1.03;
        const p = V3(
          cr.tipCenter.x + Math.cos(a) * radRing,
          cr.tipCenter.y + cr.rTop * Math.sin(phi) * 0.86,
          cr.tipCenter.z + Math.sin(a) * radRing
        );
        const outDir = V3(Math.cos(a) * 0.55, 0.85, Math.sin(a) * 0.55).normalize();
        const f0 = flB.count;
        /* green scaly floral tube anchoring into the areole */
        tube(flB, [V3().copy(p).addScaledVector(outDir, -0.025 * S), V3().copy(p).addScaledVector(outDir, 0.032 * S)], [0.012 * S, 0.022 * S], 5, { color: () => cupCol });
        const headP = V3().copy(p).addScaledVector(outDir, 0.03 * S);
        const e1 = V3(1, 0, 0).cross(outDir).lengthSq() < 0.02 ? V3(0, 0, 1).cross(outDir).normalize() : V3(1, 0, 0).cross(outDir).normalize();
        const e2 = V3().crossVectors(outDir, e1).normalize();
        for (let pt = 0; pt < 9; pt++) {
          const pa = (pt / 9) * TAU;
          const pDir = V3().copy(outDir).multiplyScalar(0.55).addScaledVector(e1, Math.cos(pa) * 0.85).addScaledVector(e2, Math.sin(pa) * 0.85).normalize();
          blade(flB, orient(headP, pDir, outDir), { len: 0.072 * S, wid: 0.034 * S, seg: 4, prof: PROFILE.obovate, cup: 0.36, curl: 0.38, color: rgb('#f7f2d6') });
        }
        /* dense golden-yellow stamen ring in flower center */
        lathe(flB, orient(headP, outDir, e1), [[0.002 * S, 0], [0.022 * S, 0.012 * S], [0.016 * S, 0.026 * S], [0.001 * S, 0.022 * S]], 7, stamCol);
        flB.tagSprout(f0, 0.82, p);
        plant.info.flowers++;
      }
    });
  }
}

/* ---------- 2. Nopal / Chumbera (Opuntia ficus-indica) ---------- */
function growNopal(C) {
  const { plant, rng } = C;
  const S = C.size, H = 1.85 * S;
  const ct = biomeExtraTexture('cactus_rib');
  const padB = plant.wood('pads', makeMaterial({
    map: ct.map, normal: ct.normal, roughMap: ct.rough, rough: 1.0, normalScale: 1.1,
    treeH: H, side: THREE.FrontSide, env: 0.7, groundAO: 0.45, groundAOH: 0.18,
  }));
  const ft = fruitTexture('tomato');
  const fruitB = plant.wood('fruit', makeMaterial({
    map: ft.map, normal: ft.normal, roughMap: ft.rough, rough: 1.0, clearcoat: 0.25,
    treeH: H, side: THREE.FrontSide, env: 0.75,
  }));
  const flB = C.season === 'primavera' ? plant.wood('flower', makeMaterial({
    rough: 0.42, trans: 0.52, transTint: new THREE.Color(1.3, 0.9, 0.2), treeH: H, side: THREE.DoubleSide, env: 0.85,
  })) : null;

  const addPad = (M, pw, ph, pt, birth, origin) => {
    const start = padB.count;
    const prof = [
      [0.001, 0], [pw * 0.42, ph * 0.06], [pw * 0.82, ph * 0.26], [pw, ph * 0.56],
      [pw * 0.92, ph * 0.84], [pw * 0.58, ph * 0.97], [0.001, ph],
    ];
    const flatM = new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().makeScale(1, 1, pt / pw));
    sculptLathe(padB, flatM, prof, C.detail === 'baja' ? 12 : 18, { col: rgb('#5c9648'), amp: 0.05, freq: 5, phase: rng() * 6 });
    padB.tagSprout(start, birth, origin);
    plant.info.leaves++;
  };

  const queue = [{ p: V3(0, 0.02 * S, 0), d: V3(rng.jit(0.15), 1, rng.jit(0.15)).normalize(), gen: 0, az: rng() * TAU }];
  const maxGen = C.detail === 'baja' ? 3 : 4;
  while (queue.length) {
    const cur = queue.shift();
    const pw = lerp(0.18, 0.11, cur.gen / maxGen) * S * rng.range(0.88, 1.14);
    const ph = pw * rng.range(1.55, 1.95);
    const pt = pw * 0.26;
    const face = V3(Math.cos(cur.az), 0, Math.sin(cur.az));
    const M = orient(cur.p, cur.d, face);
    const b = clamp(0.04 + cur.gen * 0.19, 0.04, 0.78);
    addPad(M, pw, ph, pt, b, cur.p);

    const nChild = cur.gen >= maxGen ? 0 : (cur.gen === 0 ? 3 : rng() < clamp(C.density * 0.72, 0.35, 0.92) ? 2 : 1);
    for (let k = 0; k < nChild; k++) {
      const f = nChild === 1 ? rng.jit(0.25) : lerp(-0.62, 0.62, k / (nChild - 1)) + rng.jit(0.12);
      const localAttach = V3(f * pw * 0.62, ph * (0.88 - Math.abs(f) * 0.18), 0);
      const attach = localAttach.clone().applyMatrix4(M);
      const dir = V3(cur.d.x + Math.cos(cur.az + Math.PI * 0.5) * f * 0.75 + rng.jit(0.25), rng.range(0.45, 0.95), cur.d.z + Math.sin(cur.az + Math.PI * 0.5) * f * 0.75 + rng.jit(0.25)).normalize();
      queue.push({ p: attach, d: dir, gen: cur.gen + 1, az: cur.az + rng.jit(0.9) });
    }
    /* Spring flowering stage (Opuntia ficus-indica): golden-orange cup-shaped cactus flowers on terminal pad rims */
    if (cur.gen >= maxGen - 1 && C.season === 'primavera' && flB) {
      for (let f = -1; f <= 1; f++) {
        if (rng() > 0.72) continue;
        const fp = V3(f * pw * 0.5, ph * 0.95, 0).applyMatrix4(M);
        const f0 = flB.count, fr = 0.032 * S;
        sculptLathe(flB, orient(fp, cur.d, face), [[0.001, 0], [fr * 0.58, fr * 0.42], [fr * 0.65, fr * 0.85], [fr * 0.45, fr * 0.95]], 8, { col: rgb('#5e8a3c') });
        const cupTop = V3().copy(fp).addScaledVector(cur.d, fr * 0.88);
        const pCol = rng() < 0.7 ? rgb('#f8c422') : rgb('#f0821c');
        for (let p = 0; p < 10; p++) {
          const pa = p / 10 * TAU + rng.jit(0.15);
          const pd = V3(Math.cos(pa) * 0.65, 0.85, Math.sin(pa) * 0.65).normalize();
          blade(flB, orient(cupTop, pd, UP, rng.jit(0.2)), { len: 0.044 * S, wid: 0.028 * S, seg: 3, prof: PROFILE.obovate, cup: 0.35, color: pCol });
        }
        sculptLathe(flB, orient(cupTop, cur.d, face), [[0.001, 0], [0.015 * S, 0.008 * S], [0.008 * S, 0.018 * S], [0.001, 0.02 * S]], 7, { col: rgb('#e8a414') });
        flB.tagSprout(f0, 0.78, fp);
        plant.info.flowers++;
      }
    }
    /* Prickly pear fruits (higos chumbos) crowning terminal pads */
    if (cur.gen >= maxGen - 1 && (C.season === 'verano' || C.season === 'otono')) {
      for (let f = -1; f <= 1; f++) {
        if (rng() > 0.65) continue;
        const fp = V3(f * pw * 0.5, ph * 0.94, 0).applyMatrix4(M);
        const f0 = fruitB.count, fr = 0.036 * S;
        sculptLathe(fruitB, orient(fp, cur.d, face), [[0.001, 0], [fr * 0.72, fr * 0.45], [fr, fr * 1.15], [fr * 0.82, fr * 1.85], [0.001, fr * 2.0]], 10, { col: rgb(rng() < 0.5 ? '#d9482a' : '#e89624') });
        fruitB.tagSprout(f0, 0.82, fp);
        plant.info.fruits++;
      }
    }
  }
}

/* ---------- 3. Árbol de Josué (Yucca brevifolia — Dichotomous Desert L-System, inspired by SeedThree) ---------- */
function growJoshuaTree(C) {
  const { plant, rng } = C;
  const S = C.size, H = 4.6 * S;
  const bark = woodMaterial('fiber', H, { barkMoss: 0, normalScale: 1.8, groundAO: 0.45, groundAOH: 0.28 });
  const W = plant.wood('bark', bark);
  const leafB = plant.wood('blades', makeMaterial({ rough: 0.66, treeH: H, side: THREE.DoubleSide, trans: 0.22, env: 0.7 }));
  const flB = C.season === 'primavera' ? plant.wood('flower', makeMaterial({
    rough: 0.52, trans: 0.45, transTint: new THREE.Color(1.1, 1.05, 0.85), treeH: H, side: THREE.DoubleSide, env: 0.8,
  })) : null;

  const addRosette = (tip, dir, rad, birth) => {
    const n = C.detail === 'baja' ? 26 : 48;
    const start = leafB.count;
    for (let i = 0; i < n; i++) {
      const t = i / n, a = i * GOLDEN;
      const el = lerp(-0.48, 1.35, t);
      const d = radial(a, el);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      d.applyQuaternion(q);
      const len = rad * rng.range(0.76, 1.08);
      const col = t < 0.22 ? rgb('#8a764c') : rgb('#4a6e38');
      blade(leafB, orient(tip, d, V3(0, 1, 0), 0), { len, wid: len * 0.14, seg: 4, prof: PROFILE.lance, fold: 0.42, curl: -0.08, color: col });
      plant.info.leaves++;
    }
    leafB.tagSprout(start, birth, tip);
    /* Spring flowering stage (Yucca brevifolia): dense terminal panicles of creamy-white bell flowers */
    if (flB && rng() < 0.78) {
      const f0 = flB.count;
      const panL = rad * rng.range(0.75, 1.15);
      const pBase = V3().copy(tip).addScaledVector(dir, rad * 0.22);
      const pTop = V3().copy(pBase).addScaledVector(dir, panL);
      tube(flB, [pBase, pTop], [0.018 * S, 0.008 * S], 5, { cap: true, color: () => rgb('#a6a868') });
      const nBells = C.detail === 'baja' ? 12 : 24;
      const qDir = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      for (let b = 0; b < nBells; b++) {
        const u = lerp(0.18, 0.96, b / nBells);
        const ba = b * GOLDEN, br = Math.sin(u * Math.PI) * 0.095 * S + 0.025 * S;
        const off = V3(Math.cos(ba) * br, u * panL, Math.sin(ba) * br).applyQuaternion(qDir);
        const bp = V3().copy(pBase).add(off);
        const bellR = 0.022 * S * rng.range(0.82, 1.18);
        sculptLathe(flB, orient(bp, V3(Math.cos(ba), -0.35, Math.sin(ba)).normalize(), UP), [
          [0.002, 0], [bellR * 0.9, bellR * 0.45], [bellR, bellR * 1.1], [bellR * 0.78, bellR * 1.5], [bellR * 0.35, bellR * 1.6],
        ], 7, { col: rgb('#f4f0dc') });
        plant.info.flowers++;
      }
      flB.tagSprout(f0, clamp(birth + 0.08, 0.65, 0.88), pBase);
    }
  };

  const growBranch = (base, dir, len, r0, depth, b0) => {
    const end = V3().copy(base).addScaledVector(dir, len);
    const mid1 = V3().lerpVectors(base, end, 0.35).add(V3(rng.jit(0.18), rng.jit(0.1), rng.jit(0.18)).multiplyScalar(len * 0.35));
    const mid2 = V3().lerpVectors(base, end, 0.72).add(V3(rng.jit(0.22), rng.jit(0.12), rng.jit(0.22)).multiplyScalar(len * 0.35));
    const pts = bezier3(base, mid1, mid2, end, 10);
    const b1 = Math.min(0.82, b0 + 0.22);
    tube(W, pts, pts.map((_, k) => lerp(r0, r0 * 0.76, k / 10)), depth === 0 ? 10 : 7, { uRep: 2, vScale: 0.5, birth: [b0, b1], cap: true, color: () => rgb('#8c7054') });

    if (depth >= 3 || (depth >= 2 && rng() < 0.4)) {
      addRosette(end, dir, rng.range(0.32, 0.48) * S, b1 + 0.04);
      return;
    }
    const nFork = depth === 0 ? 3 : 2;
    const baseAz = rng() * TAU;
    for (let k = 0; k < nFork; k++) {
      const a = baseAz + (k / nFork) * TAU + rng.jit(0.45);
      const spread = rng.range(0.42, 0.78) * (0.65 + C.chaos * 0.35);
      const nd = V3(dir.x + Math.cos(a) * spread, Math.max(0.25, dir.y + rng.range(0.15, 0.48)), dir.z + Math.sin(a) * spread).normalize();
      growBranch(end, nd, len * rng.range(0.62, 0.82), r0 * 0.76, depth + 1, b1);
    }
  };
  growBranch(V3(0, -0.04, 0), V3(rng.jit(0.08), 1, rng.jit(0.08)).normalize(), H * 0.42, 0.17 * S, 0, 0.01);
}

/* ---------- 4. Aloe vera (Aloe barbadensis) ---------- */
function growAloe(C) {
  const { plant, rng } = C;
  const S = C.size, H = 0.72 * S;
  const ct = biomeExtraTexture('cactus_rib');
  const leafB = plant.wood('blades', makeMaterial({
    map: ct.map, normal: ct.normal, roughMap: ct.rough, rough: 1.0, clearcoat: 0.24, clearcoatRough: 0.32,
    normalScale: 0.85, treeH: H, side: THREE.DoubleSide, env: 0.82, groundAO: 0.42, groundAOH: 0.1,
  }));
  const count = Math.round(lerp(14, 24, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < count; i++) {
    const t = i / count, a = i * GOLDEN + rng.jit(0.16);
    const el = lerp(0.26, 1.38, t);
    const len = H * lerp(0.95, 0.36, t) * rng.range(0.9, 1.1);
    const wid = len * lerp(0.22, 0.16, t);
    const l0 = leafB.count;
    blade(leafB, orient(V3(Math.cos(a) * 0.025 * S, 0.01 * S, Math.sin(a) * 0.025 * S), radial(a, el), V3(-Math.cos(a), 0.7, -Math.sin(a))), {
      len, wid, seg: C.detail === 'baja' ? 7 : 12, cross: 4, prof: PROFILE.lance, cup: 0.45, curl: lerp(0.28, -0.05, t), color: rgb('#6da068'),
    });
    leafB.tagSprout(l0, clamp(0.05 + (1 - t) * 0.45, 0.05, 0.68), V3(0, 0.02 * S, 0));
    plant.info.leaves++;
  }
  /* Tall coral-orange desert flower spike */
  if (C.season === 'primavera' || C.season === 'verano') {
    const stB = plant.wood('stem', makeMaterial({ rough: 0.65, treeH: H * 1.6, side: THREE.FrontSide }));
    const flB = plant.wood('flower', makeMaterial({ rough: 0.55, trans: 0.45, treeH: H * 1.6, side: THREE.DoubleSide }));
    const sh = H * 1.45;
    tube(stB, [V3(0, 0.02, 0), V3(0.02 * S, sh * 0.5, 0), V3(0.01 * S, sh, 0)], [0.016 * S, 0.012 * S, 0.006 * S], 7, { birth: [0.42, 0.78], cap: true, color: () => rgb('#668c48') });
    for (let k = 0; k < 28; k++) {
      const u = k / 28, y = lerp(sh * 0.68, sh * 0.99, u), a = k * GOLDEN;
      const p = V3(Math.cos(a) * 0.018 * S, y, Math.sin(a) * 0.018 * S);
      const f0 = flB.count;
      tube(flB, [p, V3(p.x + Math.cos(a) * 0.042 * S, y - 0.022 * S, p.z + Math.sin(a) * 0.042 * S)], [0.007 * S, 0.004 * S], 5, { cap: true, color: () => rgb(u > 0.6 ? '#f4b438' : '#e85a2e') });
      flB.tagSprout(f0, lerp(0.68, 0.90, u), p);
    }
    plant.info.flowers += 28;
  }
}

/* ---------- 5. Hortensia (Hydrangea macrophylla — Lush Flowering Garden Shrub) ---------- */
function growHydrangea(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 1.45 * S;
  const low = C.detail === 'baja';
  const W = plant.wood('stem', woodMaterial('smooth', H, { barkMoss: 0.15, groundAO: 0.48, groundAOH: 0.18 }));
  const leafPal = season === 'otono' ? ['#8a6a2a', '#a84828', '#5c6b26'] : ['#2f6824', '#3d7c2c', '#26561e', '#4c8e34'];
  const lGeo = Array.from({ length: 4 }, () => {
    const B = new Builder();
    blade(B, orient(V3(), UP, V3(0, 0, 1)), { len: 0.15 * S, wid: 0.11 * S, seg: low ? 5 : 8, prof: PROFILE.serrate, fold: 0.25, cup: 0.18, curl: rng.range(0.1, 0.4) });
    const g = B.build(); g.userData.leaves = 1; return g;
  });
  plant.pool('leaf', lGeo, leafMaterial('pinnate', H, { rough: 0.48, trans: 0.72, flutter: 0.06, env: 0.85 }));

  /* Sumptuous spherical mophead flower clusters */
  const hasBloom = season !== 'invierno';
  if (hasBloom) {
    const makeMophead = () => {
      const B = new Builder(), n = low ? 22 : 44, R = 0.105 * S;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 1.45, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLDEN;
        const dir = V3(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
        const at = V3().copy(dir).multiplyScalar(R * rng.range(0.84, 1.06));
        for (let k = 0; k < 4; k++) {
          const pa = (k / 4) * TAU + i, e1 = V3(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), e2 = V3().crossVectors(dir, e1);
          const pd = V3().addScaledVector(e1, Math.cos(pa)).addScaledVector(e2, Math.sin(pa)).addScaledVector(dir, 0.25).normalize();
          blade(B, orient(at, pd, dir), { len: 0.028 * S, wid: 0.026 * S, seg: 2, prof: PROFILE.obovate, cup: 0.22, color: [1, 1, 1] });
        }
      }
      const g = B.build(); g.userData.flowers = 1; return g;
    };
    const ft = petalTexture('hortensia', [[0, '#5a82e0'], [0.55, '#8cb0f8'], [1, '#d8c4ff']]);
    plant.pool('flower', [makeMophead(), makeMophead()], makeMaterial({
      map: ft.map, normal: ft.normal, roughMap: ft.rough, rough: 1.0, sheen: 0.45, sheenColor: 0xdce6ff,
      trans: 0.65, transTint: new THREE.Color(0.8, 0.95, 1.4), treeH: H, flutter: 0.03, side: THREE.DoubleSide,
    }));
  }

  const stems = Math.round(lerp(9, 18, clamp((C.density - 0.25) / 1.25)));
  const bloomCols = season === 'otono' ? ['#8aa488', '#a896a8', '#b89496'] : ['#6fa0ff', '#8eb6ff', '#a896ff', '#c89ef0', '#e0a8dc'];
  for (let i = 0; i < stems; i++) {
    const a = i * GOLDEN + rng.jit(0.3), spread = rng.range(0.28, 0.72) * S;
    const sh = H * rng.range(0.58, 1.02);
    const tip = V3(Math.cos(a) * spread, sh, Math.sin(a) * spread);
    const pts = bezier3(V3(Math.cos(a) * 0.06 * S, 0, Math.sin(a) * 0.06 * S), V3(Math.cos(a) * spread * 0.3, sh * 0.42, Math.sin(a) * spread * 0.3), V3(Math.cos(a) * spread * 0.75, sh * 0.78, Math.sin(a) * spread * 0.75), tip, 9);
    tube(W, pts, pts.map((_, k) => lerp(0.015, 0.005, k / 9) * S), 5, { birth: [0.02, 0.48], cap: true, color: () => rgb('#66543c') });
    for (let k = 1; k <= 6; k++) {
      const sp = alongPath(pts, lerp(0.22, 0.92, k / 6));
      for (const sgn of [-1, 1]) {
        const ld = V3(Math.cos(a + sgn * 1.1 + k), rng.range(0.15, 0.65), Math.sin(a + sgn * 1.1 + k)).normalize();
        plant.add('leaf', rng.int(0, 3), orient(sp.p, ld, UP, rng.jit(0.3), rng.range(0.8, 1.25)), clusterColor(rng, leafPal, sp.p, 1, 1.3), clamp(0.34 + k * 0.07, 0.3, 0.76));
      }
    }
    if (hasBloom && i < stems * 0.78) {
      plant.add('flower', rng.int(0, 1), new THREE.Matrix4().compose(tip, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(1, 1, 1).multiplyScalar(rng.range(0.85, 1.28))), lin(rng.pick(bloomCols)), clamp(0.68 + rng() * 0.16, 0.64, 0.88));
    }
  }
}

/* ---------- 6. Zarzamora silvestre (Rubus fruticosus — Arching Woodland Bramble & Blackberries) ---------- */
function growBlackberry(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 1.6 * S;
  const low = C.detail === 'baja';
  const W = plant.wood('cane', makeMaterial({ rough: 0.72, treeH: H, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.14 }));
  const leafPal = season === 'otono' ? ['#96381c', '#b86220', '#5a5e22'] : ['#2e6420', '#3d782a', '#245218'];
  const lGeo = Array.from({ length: 3 }, () => {
    const B = new Builder();
    for (const a of [-0.95, 0, 0.95]) {
      blade(B, orient(V3(0, 0.02 * S, 0), V3(Math.sin(a), Math.cos(a), 0.15).normalize(), V3(0, 0, 1)), { len: (a === 0 ? 0.105 : 0.075) * S, wid: 0.055 * S, seg: 5, prof: PROFILE.serrate, fold: 0.24 });
    }
    const g = B.build(); g.userData.leaves = 3; return g;
  });
  plant.pool('leaf', lGeo, leafMaterial('pinnate', H, { rough: 0.56, trans: 0.68, flutter: 0.07 }));

  /* Glossy aggregated blackberry drupelets */
  const bB = new Builder();
  for (let i = 0; i < 14; i++) {
    const y = lerp(-0.014, 0.014, i / 13) * S, r = Math.cos((i / 13 - 0.5) * Math.PI) * 0.011 * S, a = i * GOLDEN;
    sculptLathe(bB, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r), [[0.0005, -0.005 * S], [0.0055 * S, 0], [0.0005, 0.005 * S]], 6, { col: WHITE });
  }
  const berryGeo = bB.build(); berryGeo.userData.fruits = 1;
  plant.pool('fruit', [berryGeo], makeMaterial({ rough: 0.22, clearcoat: 0.85, clearcoatRough: 0.12, treeH: H, side: THREE.FrontSide }));

  /* Spring flowering stage (Rubus fruticosus): 5-petal white & pale blush-pink bramble blossoms */
  if (season === 'primavera' || season === 'verano') {
    const flB = new Builder();
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU;
      blade(flB, orient(V3(), V3(Math.cos(a), 0.22, Math.sin(a)), UP), { len: 0.022 * S, wid: 0.017 * S, seg: 3, prof: PROFILE.obovate, cup: 0.22, color: WHITE });
    }
    lathe(flB, new THREE.Matrix4(), [[0.005 * S, 0], [0.006 * S, 0.004 * S], [0.002 * S, 0.007 * S]], 6, rgb('#e4c838'), 1);
    const flGeo = flB.build(); flGeo.userData.flowers = 1;
    plant.pool('flower', [flGeo], makeMaterial({ rough: 0.56, treeH: H, trans: 0.58, flutter: 0.05, side: THREE.DoubleSide }));
  }

  const nCanes = Math.round(lerp(8, 16, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nCanes; i++) {
    const a = i * GOLDEN + rng.jit(0.4), reach = rng.range(1.1, 1.95) * S, peak = H * rng.range(0.55, 1.05);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const pts = bezier3(V3(out.x * 0.08 * S, 0, out.z * 0.08 * S), V3(out.x * reach * 0.28, peak * 1.15, out.z * reach * 0.28), V3(out.x * reach * 0.72, peak * 0.92, out.z * reach * 0.72), V3(out.x * reach, rng.range(0.08, 0.42) * S, out.z * reach), 14);
    tube(W, pts, pts.map((_, k) => lerp(0.014, 0.003, k / 14) * S), 5, { birth: [0.02, 0.54], cap: true, color: () => rgb('#4c3824') });
    const nodes = low ? 5 : 9;
    for (let k = 1; k < nodes; k++) {
      const sp = alongPath(pts, k / nodes);
      const ld = V3(out.x + rng.jit(0.6), rng.range(0.2, 0.8), out.z + rng.jit(0.6)).normalize();
      plant.add('leaf', rng.int(0, 2), orient(sp.p, ld, UP, rng.jit(0.5), rng.range(0.85, 1.25)), clusterColor(rng, leafPal, sp.p, 1, 1.3), clamp(0.32 + (k / nodes) * 0.4, 0.3, 0.78));
      if (season === 'primavera' && k > 1 && rng() < 0.85) {
        const nf = low ? 1 : 2;
        for (let f = 0; f < nf; f++) {
          const fp = V3().copy(sp.p).add(V3(rng.jit(0.05) * S, rng.range(0.01, 0.05) * S, rng.jit(0.05) * S));
          plant.add('flower', 0, orient(fp, V3(out.x + rng.jit(0.5), 0.7, out.z + rng.jit(0.5)).normalize(), UP, rng() * TAU, rng.range(0.85, 1.25)), lin(rng() < 0.65 ? '#fffaf8' : '#fbdde6'), clamp(0.62 + rng() * 0.18, 0.6, 0.86));
        }
      } else if (season === 'verano' && k > 4 && rng() < 0.22) {
        const fp = V3().copy(sp.p).add(V3(rng.jit(0.04) * S, 0.03 * S, rng.jit(0.04) * S));
        plant.add('flower', 0, orient(fp, UP, V3(1, 0, 0), rng() * TAU, rng.range(0.85, 1.1)), lin('#fffaf8'), 0.74);
      }
      if ((season === 'verano' || season === 'otono') && k > 2 && rng() < 0.72) {
        const bp = V3().copy(sp.p).add(V3(rng.jit(0.04) * S, -0.028 * S, rng.jit(0.04) * S));
        plant.add('fruit', 0, new THREE.Matrix4().compose(bp, new THREE.Quaternion(), V3(1, 1, 1).multiplyScalar(rng.range(0.85, 1.35))), lin(rng() < 0.7 ? '#181220' : '#a81c2e'), clamp(0.70 + rng() * 0.16, 0.66, 0.88));
      }
    }
  }
}

/* ---------- 7. Enebro alpino (Juniperus communis — Windswept Mountain Evergreen Shrub) ---------- */
function growJuniper(C) {
  const { plant, rng } = C;
  const S = C.size, H = 1.35 * S;
  const W = plant.wood('bark', woodMaterial('fiber', H, { barkMoss: 0.35, groundAO: 0.48, groundAOH: 0.2 }));
  plant.pool('leaf', Array.from({ length: 4 }, () => makeScaleSpray(rng, C.detail)), makeMaterial({ rough: 0.66, treeH: H, foliage: true, trans: 0.32, flutter: 0.04, env: 0.75 }));
  const jB = new Builder();
  sculptLathe(jB, new THREE.Matrix4(), [[0.0005, -0.011 * S], [0.011 * S, 0], [0.0005, 0.011 * S]], 7, { col: WHITE });
  const berryG = jB.build();
  berryG.userData.fruits = 1;
  plant.pool('fruit', [berryG], makeMaterial({ rough: 0.42, sheen: 0.4, sheenColor: 0x9ab8d8, treeH: H, side: THREE.FrontSide }));

  const pal = ['#2a4e3c', '#355e4a', '#244234', '#3d6854'];
  const nMain = Math.round(lerp(5, 9, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nMain; i++) {
    const a = i * GOLDEN + rng.jit(0.35), reach = rng.range(0.72, 1.42) * S, h = H * rng.range(0.42, 0.98);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const pts = bezier3(V3(0, 0, 0), V3(out.x * reach * 0.35, h * 0.28, out.z * reach * 0.35), V3(out.x * reach * 0.7, h * 0.76, out.z * reach * 0.7), V3(out.x * reach, h, out.z * reach), 10);
    tube(W, pts, pts.map((_, k) => lerp(0.055, 0.012, k / 10) * S), 6, { birth: [0.02, 0.48], cap: true, color: () => rgb('#6e4e38') });
    for (let k = 2; k <= 9; k++) {
      const sp = alongPath(pts, k / 9);
      for (let m = 0; m < (C.detail === 'baja' ? 2 : 4); m++) {
        const lp = V3().copy(sp.p).add(V3(rng.jit(0.18), rng.range(-0.04, 0.14), rng.jit(0.18)).multiplyScalar(S));
        plant.add('leaf', rng.int(0, 3), orient(lp, V3(out.x + rng.jit(0.5), rng.range(0.2, 0.9), out.z + rng.jit(0.5)).normalize(), UP, rng.jit(0.6), rng.range(0.65, 1.15) * S), clusterColor(rng, pal, lp, 1, 1.25), clamp(0.35 + (k / 9) * 0.42, 0.3, 0.82));
      }
      if (k > 4 && rng() < 0.55) {
        plant.add('fruit', 0, new THREE.Matrix4().makeTranslation(sp.p.x + rng.jit(0.08) * S, sp.p.y + 0.03 * S, sp.p.z + rng.jit(0.08) * S), lin('#4a668a'), 0.78);
      }
    }
  }
}

/* ---------- 8. Rosal de jardín (Rosa gallica — Compact Multi-Stem Garden Rose Bush) ---------- */
function growRoseBush(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 1.28 * S;
  const W = plant.wood('stem', makeMaterial({ rough: 0.58, treeH: H, side: THREE.FrontSide, groundAO: 0.44, groundAOH: 0.14 }));
  const leafPal = ['#2c5e22', '#3a722c', '#244e1c', '#584828'];
  const lGeo = Array.from({ length: 3 }, () => {
    const B = new Builder();
    for (const [ox, oz, s] of [[-0.035, 0.02, 0.72], [0.035, 0.02, 0.72], [0, 0.06, 1.0]]) {
      blade(B, orient(V3(ox * S, 0, oz * S), V3(ox * 2, 0.25, 1).normalize(), UP), { len: 0.068 * s * S, wid: 0.044 * s * S, seg: 4, prof: PROFILE.serrate, fold: 0.2 });
    }
    const g = B.build(); g.userData.leaves = 3; return g;
  });
  plant.pool('leaf', lGeo, leafMaterial('pinnate', H, { rough: 0.36, clearcoat: 0.22, trans: 0.65, flutter: 0.05 }));

  if (season !== 'invierno') {
    const ft = petalTexture('rosal_arb', [[0, '#7c0a24'], [0.45, '#d61a44'], [1, '#ff6884']]);
    plant.pool('flower', Array.from({ length: 3 }, () => makeRose(rng)), makeMaterial({
      map: ft.map, normal: ft.normal, roughMap: ft.rough, rough: 1.0, sheen: 0.52, sheenColor: 0xff98aa,
      trans: 0.68, transTint: new THREE.Color(1.4, 0.45, 0.55), treeH: H, flutter: 0.02, side: THREE.DoubleSide,
    }));
  }
  const nCanes = Math.round(lerp(9, 17, clamp((C.density - 0.25) / 1.25)));
  const rCols = ['#ffffff', '#ffd8e0', '#ffe4d8', '#ffc4d4'];
  for (let i = 0; i < nCanes; i++) {
    const a = i * GOLDEN + rng.jit(0.3), r = rng.range(0.24, 0.62) * S, h = H * rng.range(0.55, 1.02);
    const tip = V3(Math.cos(a) * r, h, Math.sin(a) * r);
    const pts = bezier3(V3(Math.cos(a) * 0.04 * S, 0, Math.sin(a) * 0.04 * S), V3(Math.cos(a) * r * 0.25, h * 0.4, Math.sin(a) * r * 0.25), V3(Math.cos(a) * r * 0.72, h * 0.76, Math.sin(a) * r * 0.72), tip, 8);
    tube(W, pts, pts.map((_, k) => lerp(0.012, 0.004, k / 8) * S), 5, { birth: [0.02, 0.48], cap: true, color: () => rgb('#3f5824') });
    for (let k = 1; k <= 5; k++) {
      const sp = alongPath(pts, lerp(0.22, 0.88, k / 5));
      plant.add('leaf', rng.int(0, 2), orient(sp.p, V3(Math.cos(a + k * 2.1), 0.35, Math.sin(a + k * 2.1)).normalize(), UP, rng.jit(0.3), rng.range(0.85, 1.25)), clusterColor(rng, leafPal, sp.p, 1, 1.25), clamp(0.32 + k * 0.08, 0.3, 0.76));
    }
    if (season !== 'invierno' && i < nCanes * 0.82) {
      plant.add('flower', rng.int(0, 2), orient(tip, V3(Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25).normalize(), UP, rng() * TAU, rng.range(1.15, 1.65) * S), lin(rng.pick(rCols)), clamp(0.68 + rng() * 0.16, 0.64, 0.88));
    }
  }
}

/* ---------- 9. Espadaña / Junco de río (Typha latifolia — Wetland Cattails) ---------- */
function growCattail(C) {
  const { plant, rng } = C;
  const S = C.size, H = 1.95 * S;
  addWaterPond(C, 0.72 * S);

  const leafB = plant.wood('blades', leafMaterial('parallel', H, { rough: 0.56, trans: 0.76, flutter: 0.11, env: 0.8 }));
  const stalkB = plant.wood('stalk', makeMaterial({ rough: 0.64, treeH: H, side: THREE.FrontSide }));
  const spikeB = plant.wood('cattail', makeMaterial({ rough: 0.94, sheen: 0.65, sheenColor: 0x7a4824, fuzz: 0.45, fuzzColor: 0x6a3c1c, treeH: H, side: THREE.FrontSide }));

  const nBlades = Math.round(lerp(28, 56, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nBlades; i++) {
    const a = i * GOLDEN + rng.jit(0.3), rr = Math.sqrt(rng()) * 0.34 * S;
    const base = V3(Math.cos(a) * rr, 0.0, Math.sin(a) * rr);
    const len = H * rng.range(0.62, 1.04);
    const l0 = leafB.count;
    blade(leafB, orient(base, V3(Math.cos(a) * rng.range(0.08, 0.34), 1, Math.sin(a) * rng.range(0.08, 0.34)).normalize(), V3(-Math.cos(a), 0.3, -Math.sin(a))), {
      len, wid: 0.028 * S, seg: 8, prof: PROFILE.strap, fold: 0.35, curl: rng.range(0.18, 0.68), color: rgb(rng() < 0.7 ? '#3d6e2e' : '#588238'),
    });
    leafB.tagSprout(l0, clamp(0.05 + rng() * 0.32, 0.04, 0.52), base);
    plant.info.leaves++;
  }
  const nSpikes = Math.round(lerp(5, 11, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nSpikes; i++) {
    const a = i * GOLDEN + 0.5, rr = rng.range(0.04, 0.26) * S;
    const base = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const sh = H * rng.range(0.76, 1.05);
    const top = V3(base.x + Math.cos(a) * 0.14 * S, sh, base.z + Math.sin(a) * 0.14 * S);
    const pts = bezier3(base, V3(base.x, sh * 0.4, base.z), V3(top.x * 0.85, sh * 0.75, top.z * 0.85), top, 10);
    tube(stalkB, pts, pts.map((_, k) => lerp(0.011, 0.004, k / 10) * S), 6, { birth: [0.18, 0.68], cap: true, color: () => rgb('#4a7230') });
    const spPos = alongPath(pts, 0.78);
    const c0 = spikeB.count, cH = 0.22 * S, cR = 0.024 * S;
    sculptLathe(spikeB, orient(spPos.p, spPos.d, UP), [[0.001, 0], [cR * 0.88, cH * 0.08], [cR, cH * 0.5], [cR * 0.9, cH * 0.92], [0.001, cH]], 12, { col: rgb('#4e2b14') });
    spikeB.tagSprout(c0, 0.72, spPos.p);
    plant.info.flowers++;
  }
}

/* ---------- 10. Nenúfar blanco (Nymphaea alba — Floating Pond Lily Pads & Ivory Water Lilies) ---------- */
function growWaterLily(C) {
  const { plant, rng } = C;
  const S = C.size, H = 0.28 * S;
  addWaterPond(C, 0.82 * S);

  const padB = plant.wood('pads', leafMaterial('palmate', 2, { rough: 0.32, clearcoat: 0.38, clearcoatRough: 0.22, trans: 0.48, flutter: 0.01, env: 0.95 }));
  const ptTex = petalTexture('nenufar', [[0, '#f4eed8'], [0.35, '#fffdf8'], [1, '#ffffff']]);
  const petB = plant.wood('petals', makeMaterial({ map: ptTex.map, normal: ptTex.normal, roughMap: ptTex.rough, rough: 1.0, sheen: 0.45, trans: 0.75, transTint: new THREE.Color(1.2, 1.15, 0.8), treeH: 2, side: THREE.DoubleSide }));
  const heartB = plant.wood('heart', makeMaterial({ rough: 0.55, treeH: 2, side: THREE.DoubleSide }));

  /* Notched floating lily pads */
  const nPads = Math.round(lerp(7, 13, clamp((C.density - 0.25) / 1.25)));
  const placed = [];
  for (let i = 0; i < nPads; i++) {
    const a = i * GOLDEN + rng.jit(0.25), rr = Math.sqrt((i + 0.3) / nPads) * 0.58 * S;
    const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, pr = rng.range(0.11, 0.19) * S;
    const p0 = padB.count, i0 = padB.i.length;
    const notch = rng() * TAU, seg = 22;
    const col = rgb(rng.pick(['#2d6828', '#387a30', '#245822', '#447e2c']));
    const cVert = padB.vert(V3(cx, 0.022, cz), 0.5, 0.5, col, clamp(0.08 + i * 0.04, 0.08, 0.58), V3(cx, 0.022, cz));
    const ring = [];
    for (let k = 0; k <= seg; k++) {
      const th = notch + 0.26 + (k / seg) * (TAU - 0.52);
      const vx = cx + Math.cos(th) * pr, vz = cz + Math.sin(th) * pr;
      const rimLift = 0.008 * S;
      ring.push(padB.vert(V3(vx, 0.022 + rimLift, vz), 0.5 + Math.cos(th) * 0.48, 0.5 + Math.sin(th) * 0.48, col, clamp(0.1 + i * 0.04, 0.08, 0.62), V3(cx, 0.022, cz)));
    }
    padB.hasGrowth = true;
    for (let k = 0; k < seg; k++) padB.tri(cVert, ring[k], ring[k + 1]);
    padB.normals(i0);
    placed.push({ x: cx, z: cz, r: pr });
    plant.info.leaves++;
  }

  /* Sculptural multi-tiered ivory water lilies floating between pads */
  const nFl = C.season === 'invierno' ? 1 : 4;
  for (let i = 0; i < nFl; i++) {
    const a = i * GOLDEN + 0.8, rr = i === 0 ? 0.05 * S : rng.range(0.16, 0.44) * S;
    const at = V3(Math.cos(a) * rr, 0.026, Math.sin(a) * rr);
    const flR = rng.range(0.095, 0.135) * S;
    const f0 = petB.count, h0 = heartB.count;
    for (const [nP, tilt, sc] of [[10, 1.18, 1.0], [9, 0.82, 0.84], [8, 0.46, 0.64]]) {
      for (let k = 0; k < nP; k++) {
        const pa = (k / nP) * TAU + tilt;
        const pDir = V3(Math.cos(pa) * Math.sin(tilt), Math.cos(tilt), Math.sin(pa) * Math.sin(tilt)).normalize();
        const pFace = V3(-Math.cos(pa) * Math.cos(tilt), Math.sin(tilt), -Math.sin(pa) * Math.cos(tilt)).normalize();
        blade(petB, orient(at, pDir, pFace), { len: flR * sc, wid: flR * sc * 0.42, seg: 5, prof: PROFILE.lance, cup: 0.42, color: WHITE });
      }
    }
    for (let k = 0; k < 16; k++) {
      const sa = (k / 16) * TAU, r = flR * 0.22;
      tube(heartB, [V3(at.x + Math.cos(sa) * r * 0.4, at.y, at.z + Math.sin(sa) * r * 0.4), V3(at.x + Math.cos(sa) * r, at.y + flR * 0.34, at.z + Math.sin(sa) * r)], [0.003 * S, 0.002 * S], 4, { cap: true, color: () => rgb('#f4be28') });
    }
    petB.tagSprout(f0, 0.56 + i * 0.07, at);
    heartB.tagSprout(h0, 0.60 + i * 0.07, at);
    plant.info.flowers++;
  }
}

/* ---------- 11. Papiro egipcio (Cyperus papyrus — Sunburst Wetland Umbels) ---------- */
function growPapyrus(C) {
  const { plant, rng } = C;
  const S = C.size, H = 2.05 * S;
  addWaterPond(C, 0.68 * S);

  const stalkB = plant.wood('stalk', makeMaterial({ rough: 0.52, treeH: H, side: THREE.FrontSide }));
  const bractB = plant.wood('fronds', leafMaterial('parallel', H, { rough: 0.55, trans: 0.82, flutter: 0.14 }));

  const nStems = Math.round(lerp(9, 18, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nStems; i++) {
    const a = i * GOLDEN + rng.jit(0.3), rr = Math.sqrt(rng()) * 0.28 * S;
    const base = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const sh = H * rng.range(0.56, 1.04);
    const tip = V3(base.x + Math.cos(a) * sh * 0.22, sh, base.z + Math.sin(a) * sh * 0.22);
    const pts = bezier3(base, V3(base.x, sh * 0.38, base.z), V3(lerp(base.x, tip.x, 0.65), sh * 0.74, lerp(base.z, tip.z, 0.65)), tip, 10);
    const b0 = clamp(0.04 + (i / nStems) * 0.28, 0.04, 0.42), b1 = Math.min(0.76, b0 + 0.34);
    tube(stalkB, pts, pts.map((_, k) => lerp(0.015, 0.0065, k / 10) * S), 4, { birth: [b0, b1], cap: true, color: () => rgb('#3f782c') });

    const rays = C.detail === 'baja' ? 24 : 44, uR = rng.range(0.18, 0.29) * S;
    const f0 = bractB.count;
    for (let k = 0; k < rays; k++) {
      const ra = k * GOLDEN, el = rng.range(-0.35, 1.08);
      blade(bractB, orient(tip, radial(ra, el), UP), { len: uR * rng.range(0.72, 1.12), wid: 0.0065 * S, seg: 5, prof: PROFILE.strap, curl: rng.range(0.65, 1.45), color: rgb('#5a9834') });
    }
    bractB.tagSprout(f0, b1, tip);
    plant.info.leaves += rays;
  }
}

/* ---------- 12. Hierba de la Pampa (Cortaderia selloana — Fountain Grass & Silky Plumes) ---------- */
function growPampasGrass(C) {
  const { plant, rng } = C;
  const S = C.size, H = 2.35 * S;
  const bladeB = plant.wood('blades', leafMaterial('parallel', H, { rough: 0.62, trans: 0.75, flutter: 0.14 }));
  const stalkB = plant.wood('stalk', makeMaterial({ rough: 0.7, treeH: H, side: THREE.FrontSide }));
  const plumeB = plant.wood('plume', makeMaterial({ rough: 0.88, sheen: 0.75, sheenColor: 0xfff4dc, fuzz: 0.55, fuzzColor: 0xf8ebd0, trans: 0.55, treeH: H, flutter: 0.08, side: THREE.DoubleSide }));

  const nBlades = Math.round(lerp(65, 130, clamp((C.density - 0.25) / 1.25)) * (C.detail === 'baja' ? 0.55 : 1));
  for (let i = 0; i < nBlades; i++) {
    const a = i * GOLDEN + rng.jit(0.35), rr = Math.sqrt(rng()) * 0.24 * S;
    const base = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const len = H * rng.range(0.45, 0.78);
    const b0 = bladeB.count;
    blade(bladeB, orient(base, V3(Math.cos(a) * rng.range(0.32, 0.82), 1, Math.sin(a) * rng.range(0.32, 0.82)).normalize(), V3(-Math.cos(a), 0.35, -Math.sin(a))), {
      len, wid: 0.015 * S, seg: 7, prof: PROFILE.strap, fold: 0.4, curl: rng.range(1.15, 2.25), color: rgb(rng() < 0.6 ? '#6b8648' : '#8a985c'), tipColor: rgb('#c6b47e'),
    });
    bladeB.tagSprout(b0, clamp(0.04 + rng() * 0.32, 0.04, 0.48), base);
    plant.info.leaves++;
  }
  const nPlumes = Math.round(lerp(6, 13, clamp((C.density - 0.25) / 1.25)));
  for (let i = 0; i < nPlumes; i++) {
    const a = i * GOLDEN + 0.4, rr = rng.range(0.04, 0.2) * S;
    const base = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const sh = H * rng.range(0.76, 1.06);
    const top = V3(base.x + Math.cos(a) * 0.28 * S, sh, base.z + Math.sin(a) * 0.28 * S);
    const pts = bezier3(base, V3(base.x, sh * 0.45, base.z), V3(lerp(base.x, top.x, 0.6), sh * 0.8, lerp(base.z, top.z, 0.6)), top, 10);
    tube(stalkB, pts, pts.map((_, k) => lerp(0.009, 0.003, k / 10) * S), 5, { birth: [0.22, 0.66], cap: true, color: () => rgb('#989062') });
    const pStart = plumeB.count, pBase = alongPath(pts, 0.68).p;
    for (let k = 0; k < (C.detail === 'baja' ? 20 : 38); k++) {
      const u = k / (C.detail === 'baja' ? 20 : 38);
      const sp = alongPath(pts, lerp(0.68, 0.99, u));
      const pa = k * GOLDEN, spread = (1 - u * 0.78) * 0.14 * S;
      blade(plumeB, orient(sp.p, V3(Math.cos(pa) * 0.55, 0.85, Math.sin(pa) * 0.55).normalize(), UP), { len: spread * 1.45, wid: spread * 0.42, seg: 3, prof: PROFILE.lance, curl: 0.45, color: rgb(rng() < 0.5 ? '#f2e8cf' : '#e6d8bc') });
    }
    plumeB.tagSprout(pStart, 0.68, pBase);
    plant.info.flowers++;
  }
}

/* ---------- 13. Abeto alpino (Picea abies — Tiered Conical Mountain Spruce) ---------- */
function growAlpineSpruce(C) {
  const { plant, rng } = C;
  const S = C.size, H = 9.4 * S;
  const low = C.detail === 'baja';
  const W = plant.wood('bark', woodMaterial('pine', H, { barkMoss: 0.4, groundAO: 0.46, groundAOH: 0.45 }));
  const pal = ['#1c4424', '#24522c', '#16381e', '#2e5e32'];
  plant.pool('leaf', Array.from({ length: 4 }, () => makeTuft(rng, { shoots: low ? 3 : 4, needles: low ? 14 : 26, len: 0.18, needleLen: 0.14, needleWid: low ? 0.02 : 0.009 })), makeMaterial({ rough: 0.58, treeH: H, foliage: true, trans: 0.34, flutter: 0.05, env: 0.7, snowAmt: 1.3 }));

  const trunkPts = bezier3(V3(0, -0.06, 0), V3(rng.jit(0.08) * S, H * 0.35, rng.jit(0.08) * S), V3(rng.jit(0.12) * S, H * 0.7, rng.jit(0.12) * S), V3(rng.jit(0.06) * S, H, rng.jit(0.06) * S), 20);
  tube(W, trunkPts, trunkPts.map((_, k) => lerp(0.28, 0.015, Math.pow(k / 20, 0.78)) * S), low ? 8 : 12, { uRep: 2, vScale: 0.42, birth: [0.01, 0.48], cap: true, color: () => WHITE });

  const whorls = low ? 10 : 17;
  for (let w = 0; w < whorls; w++) {
    const t = lerp(0.14, 0.96, w / (whorls - 1));
    const sp = alongPath(trunkPts, t);
    const maxLen = H * 0.31 * Math.pow(1 - t, 0.88) * rng.range(0.88, 1.12);
    const nBr = Math.max(4, Math.round(lerp(7, 4, t) * clamp(C.density, 0.5, 1.3)));
    for (let k = 0; k < nBr; k++) {
      const a = (k / nBr) * TAU + w * 0.7 + rng.jit(0.25);
      const out = V3(Math.cos(a), 0, Math.sin(a));
      const drop = lerp(-0.34, 0.14, t) - C.droop * 0.28;
      const tip = V3().copy(sp.p).addScaledVector(out, maxLen).add(V3(0, maxLen * drop, 0));
      const mid = V3().lerpVectors(sp.p, tip, 0.55).add(V3(0, -maxLen * 0.14, 0));
      const bPts = bezier3(sp.p, mid, V3().lerpVectors(mid, tip, 0.6), tip, 7);
      tube(W, bPts, bPts.map((_, j) => lerp(0.042 * (1 - t * 0.7), 0.008, j / 7) * S), 4, { birth: [t * 0.45 + 0.08, Math.min(0.82, t * 0.45 + 0.32)], cap: true, color: () => WHITE });
      const tufts = Math.max(2, Math.round(lerp(6, 2, t) * (low ? 0.6 : 1)));
      for (let j = 1; j <= tufts; j++) {
        const u = j / tufts, tp = alongPath(bPts, u).p;
        plant.add('leaf', rng.int(0, 3), orient(tp, V3(out.x, 0.22, out.z).normalize(), UP, rng.jit(0.4), lerp(1.35, 0.7, t) * S), clusterColor(rng, pal, tp, 1, 1.3), clamp(0.36 + t * 0.35 + u * 0.14, 0.32, 0.88));
      }
    }
  }
}

/* ---------- 14. Baobab africano (Adansonia digitata — Multi-Lobed Pachycaul Savanna Giant) ---------- */
function makeBaobabSprig(rng, low) {
  /* Authentic 5-leaflet digitate palmate compound leaves of Adansonia digitata (optimized crisp tri budget) */
  const B = new Builder();
  const len = 0.30;
  const path = [V3(), V3(rng.jit(0.03), len * 0.5, rng.jit(0.02)), V3(rng.jit(0.05), len, rng.jit(0.03))];
  tube(B, path, [0.0055, 0.0038, 0.002], 3, { color: () => [0.36, 0.30, 0.22] });
  const nComp = low ? 3 : 4;
  let totalLeaflets = 0;
  for (let i = 0; i < nComp; i++) {
    const t = i === nComp - 1 ? 0.98 : (i + 0.28) / nComp;
    const base = alongPath(path, t).p;
    const side = i % 2 ? 1 : -1;
    const petDir = V3(i === nComp - 1 ? rng.jit(0.25) : side * rng.range(0.55, 0.95), rng.range(0.4, 0.85), rng.jit(0.45)).normalize();
    const hub = V3().copy(base).addScaledVector(petDir, 0.048);
    tube(B, [base, hub], [0.0022, 0.0016], 3, { color: () => [0.28, 0.36, 0.14] });
    const nFingers = 5;
    for (let f = 0; f < nFingers; f++) {
      const fan = lerp(-1.25, 1.25, f / (nFingers - 1));
      const e1 = V3(0, 1, 0).cross(petDir).lengthSq() < 0.02 ? V3(1, 0, 0) : V3(0, 1, 0).cross(petDir).normalize();
      const lDir = V3().copy(petDir).multiplyScalar(Math.cos(fan)).addScaledVector(e1, Math.sin(fan)).add(V3(0, -0.15, rng.jit(0.18))).normalize();
      const centerScale = 1.0 - 0.30 * Math.abs(fan / 1.25);
      const v = 0.92 + rng.jit(0.14);
      blade(B, orient(hub, lDir, UP, rng.jit(0.25)), {
        len: 0.155 * centerScale, wid: 0.056 * centerScale, seg: low ? 2 : 3,
        prof: PROFILE.obovate, fold: 0.24, curl: 0.28 + rng.jit(0.15), color: [v, v, v],
      });
      totalLeaflets++;
    }
  }
  const g = B.build();
  g.userData.leaves = totalLeaflets;
  return g;
}

function growBaobab(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 9.6 * S;
  const low = C.detail === 'baja';
  const bt = biomeExtraTexture('baobab_bark');
  const W = plant.wood('bark', makeMaterial({
    map: bt.map, normal: bt.normal, roughMap: bt.rough, rough: 1.0, normalScale: 1.45,
    diffRough: 0.85, treeH: H, side: THREE.FrontSide, env: 0.56, groundAO: 0.48, groundAOH: 0.62,
  }));

  /* Plan primary boughs BEFORE building trunk so the trunk physically flows into rising bifurcating shoulders!
     Note: tube() with vertical start has nrm=(0,0,1), bin=(1,0,0), so angle `a` points to (sin(a), 0, cos(a))! */
  const tH = H * 0.52;
  const lobeSeed = rng() * TAU;
  const nLat = low ? 5 : 7;
  const primarySpecs = [];
  for (let i = 0; i < nLat; i++) {
    const az = (i / nLat) * TAU + rng.jit(0.24);
    const hT = clamp(lerp(0.76, 0.90, (i % 3) / 2) + rng.jit(0.03), 0.74, 0.91);
    const rad0 = rng.range(0.42, 0.52) * S;
    primarySpecs.push({ az, hT, rad0, isCrown: false, len: H * rng.range(0.48, 0.64), pitch: rng.range(0.42, 0.64) });
  }
  const nCent = low ? 1 : 2;
  for (let i = 0; i < nCent; i++) {
    const az = lobeSeed + i * Math.PI + rng.jit(0.55);
    primarySpecs.push({ az, hT: 0.92 + i * 0.02, rad0: rng.range(0.46, 0.54) * S, isCrown: true, len: H * rng.range(0.46, 0.58), pitch: rng.range(0.84, 1.08) });
  }

  /* Sculpted multi-lobed, fluted pachycaul trunk with sweeping root buttresses, rising shoulder lobes & organic domed crest */
  const trunkRings = 36;
  const tPts = [];
  const tRad = [];
  const leanX = rng.jit(0.20) * S, leanZ = rng.jit(0.20) * S;
  for (let k = 0; k <= trunkRings; k++) {
    const t = k / trunkRings;
    const y = t <= 0.86
      ? lerp(-0.18 * S, tH, t / 0.86)
      : tH + 0.68 * S * Math.sin(((t - 0.86) / 0.14) * Math.PI * 0.5);
    const sw = k <= 1 ? 0 : smooth(0.05, 0.9, t);
    tPts.push(V3(leanX * sw + Math.sin(t * Math.PI) * 0.08 * S, y, leanZ * sw));
    const belly = 1.0 + 0.22 * Math.sin(clamp(t / 0.86) * Math.PI * 0.88);
    const taper = lerp(1.26, 0.88, clamp(t / 0.86));
    const dome = t > 0.84 ? Math.max(0.18, Math.cos(((t - 0.84) / 0.16) * Math.PI * 0.48)) : 1.0;
    tRad.push(S * 1.12 * belly * taper * dome);
  }
  const trunkShape = (a, t) => {
    const bodyFade = 1 - smooth(0.84, 0.99, t);
    const lobes = (
      0.135 * Math.cos(a * 6 + lobeSeed + t * 0.32)
      + 0.075 * Math.cos(a * 4 - lobeSeed * 0.7 - t * 0.24)
      + 0.040 * Math.cos(a * 11 + lobeSeed * 1.3)
    ) * (0.35 + 0.65 * bodyFade);
    const butt = Math.pow(1 - clamp(t / 0.24), 2.0) * (0.24 + 0.38 * Math.pow(Math.max(0, Math.cos(a * 3 + lobeSeed * 0.5)), 2));
    /* Broad vertically elongated muscular shoulders rising seamlessly into every lateral primary bough */
    let shoulder = 0;
    for (const sp of primarySpecs) {
      if (sp.isCrown) continue;
      const dA = Math.atan2(Math.sin(a - sp.az), Math.cos(a - sp.az));
      const dT = t - sp.hT * 0.86;
      shoulder += 0.30 * Math.exp(-(dA * dA) / (2 * 0.44 * 0.44)) * Math.exp(-(dT * dT) / (2 * 0.14 * 0.14));
    }
    const folds = 0.018 * Math.sin(t * 26 + Math.cos(a * 3) * 1.1) * bodyFade;
    return 1 + lobes + butt + shoulder + folds;
  };
  tube(W, tPts, tRad, low ? 22 : 48, {
    uRep: 4, vScale: 1.25 * S, birth: [0.01, 0.35], cap: true, capLen: 0.15,
    shape: trunkShape,
    color: (t, p) => {
      const gAO = 0.64 + 0.36 * smooth(0, 1.3 * S, p.y);
      const topShade = 1.0 - 0.08 * smooth(0.82, 0.98, t);
      const k = gAO * topShade;
      return [k, k, k];
    },
  });

  /* Sweeping exposed savanna surface buttress roots gripping the earth */
  const nRoots = low ? 5 : 8;
  for (let i = 0; i < nRoots; i++) {
    const a = (i / nRoots) * TAU + lobeSeed * 0.5 + rng.jit(0.28);
    const out = V3(Math.sin(a), 0, Math.cos(a));
    const rLen = rng.range(2.0, 2.8) * S;
    const rPts = bezier3(
      V3(out.x * 0.85 * S, 0.95 * S, out.z * 0.85 * S),
      V3(out.x * 1.48 * S, 0.42 * S, out.z * 1.48 * S),
      V3(out.x * (rLen * 0.78), 0.12 * S, out.z * (rLen * 0.78)),
      V3(out.x * rLen, -0.16 * S, out.z * rLen), 8
    );
    tube(W, rPts, rPts.map((_, k) => lerp(0.42, 0.08, Math.pow(k / 8, 0.82)) * S), 7, {
      uRep: 1, vScale: 1.1 * S, birth: [0.01, 0.22], cap: true,
      color: (t) => { const k = lerp(0.88, 0.64, t); return [k, k, k]; },
    });
  }

  /* 4-order gnarled "upside-down root" branching skeleton with tangent-blended Y-crotches & deep surface collars */
  const leafAnchors = [];
  const fruitAnchors = [];
  const gnarlSeed = rng() * 50;

  const growLimb = (order, startPos, initDir, spreadDir, len, rStart, rEnd, b0, b1, azBase) => {
    const segs = order === 1 ? (low ? 10 : 16) : order === 2 ? (low ? 6 : 9) : 6;
    const pts = [startPos.clone()];
    const d = initDir.clone().normalize();
    const targetD = spreadDir.clone().normalize();
    const gnarlAmt = (order === 1 ? 0.30 : order === 2 ? 0.44 : 0.58) * (0.65 + C.chaos * 0.35);
    for (let s = 1; s <= segs; s++) {
      const u = s / segs;
      /* Smoothly bend from parent-tangent flow (u=0..0.3) into wide spreading umbrella architecture! */
      if (u < 0.35) {
        d.lerp(targetD, order === 1 ? 0.26 : 0.34);
      } else {
        d.addScaledVector(rng.unit(), gnarlAmt * Math.sqrt(1 / segs));
        if (order === 1) d.y += lerp(0.18, -0.14 - C.droop * 0.35, u) / segs * 2.0;
        else if (order === 2) d.y += lerp(0.24, 0.04 - C.droop * 0.4, u) / segs * 1.6;
        else d.y += (0.20 - C.droop * 0.3) / segs * 1.4;
      }
      d.normalize();
      pts.push(V3().copy(pts[s - 1]).addScaledVector(d, len / segs));
    }
    const radii = pts.map((_, k) => {
      const u = k / segs;
      /* Broad muscular bell-collar extending well past the parent bark wall (u=0..0.34) for seamless organic forks! */
      const collar = 1.0 + (order === 1 ? 0.88 * Math.pow(1 - u, 2.3) : order === 2 ? 0.52 * Math.pow(1 - u, 2.6) : 0.34 * Math.pow(1 - u, 2.8));
      const body = lerp(rStart, rEnd, Math.pow(u, order === 1 ? 0.72 : 0.82));
      return body * collar;
    });
    const sides = order === 1 ? (low ? 8 : 16) : order === 2 ? (low ? 6 : 10) : order === 3 ? 6 : 4;
    tube(W, pts, radii, sides, {
      uRep: order === 1 ? 2 : 1, vScale: 1.55 * S, birth: [b0, b1], cap: true, capLen: 0.35,
      shape: order <= 2 ? (a, t, l) => 1 + (noise3(Math.cos(a) * 2.0 + gnarlSeed, Math.sin(a) * 2.0, l * 1.2) - 0.5) * 0.14 * (1 - t * 0.4) : null,
      color: (t) => { const k = lerp(0.92, 1.02, smooth(0, 0.35, t)); return [k, k, k]; },
    });

    if (order === 1) {
      const nSub = low ? 3 : 5;
      for (let j = 0; j < nSub; j++) {
        const u = lerp(0.36, 0.96, j / Math.max(1, nSub - 1));
        const sp = alongPath(pts, u);
        const sideSign = j % 2 ? 1 : -1;
        const a2 = azBase + sideSign * rng.range(0.36, 0.88) + (j === nSub - 1 ? rng.jit(0.3) : 0);
        const spread2 = V3(Math.sin(a2) * 0.92, rng.range(0.28, 0.65), Math.cos(a2) * 0.92).normalize();
        /* Start tangent blends 60% parent flow + 40% child direction -> smooth organic Y-crotch with zero exposed butt! */
        const init2 = V3().copy(sp.d).multiplyScalar(0.62).addScaledVector(spread2, 0.38).normalize();
        const pRad = lerp(rStart, rEnd, Math.pow(u, 0.72));
        growLimb(2, sp.p.clone(), init2, spread2, len * rng.range(0.42, 0.64), pRad * 0.64, Math.max(0.032 * S, pRad * 0.18), lerp(b0, b1, u), Math.min(0.80, lerp(b0, b1, u) + 0.18), a2);
      }
    } else if (order === 2) {
      const nTert = low ? 2 : 3;
      for (let j = 0; j < nTert; j++) {
        const u = lerp(0.40, 0.96, j / Math.max(1, nTert - 1));
        const sp = alongPath(pts, u);
        const a3 = azBase + (j % 2 ? 1 : -1) * rng.range(0.38, 0.95);
        const spread3 = V3(Math.sin(a3) * 0.86, rng.range(0.32, 0.78), Math.cos(a3) * 0.86).normalize();
        const init3 = V3().copy(sp.d).multiplyScalar(0.58).addScaledVector(spread3, 0.42).normalize();
        const pRad = lerp(rStart, rEnd, Math.pow(u, 0.82));
        growLimb(3, sp.p.clone(), init3, spread3, len * rng.range(0.48, 0.72), pRad * 0.62, Math.max(0.015 * S, pRad * 0.22), lerp(b0, b1, u), Math.min(0.86, lerp(b0, b1, u) + 0.14), a3);
        if (u > 0.52 && u < 0.88) fruitAnchors.push({ p: sp.p.clone(), birth: lerp(b0, b1, u) + 0.12 });
      }
      leafAnchors.push({ p: pts[pts.length - 1].clone(), r: 1.05, birth: b1 });
    } else if (order === 3) {
      const nTw = low ? 2 : 3;
      for (let j = 0; j < nTw; j++) {
        const u = lerp(0.48, 0.98, j / Math.max(1, nTw - 1));
        const sp = alongPath(pts, u);
        const a4 = azBase + rng.jit(1.15);
        const dir4 = V3(Math.sin(a4) * 0.85, rng.range(0.35, 0.95), Math.cos(a4) * 0.85).normalize();
        const twEnd = V3().copy(sp.p).addScaledVector(dir4, rng.range(0.45, 0.88) * S);
        const twPts = bezier3(sp.p, V3().copy(sp.p).addScaledVector(sp.d, 0.28 * S), V3().lerpVectors(sp.p, twEnd, 0.72), twEnd, 4);
        tube(W, twPts, twPts.map((_, k) => lerp(rEnd * 0.88, 0.008 * S, k / 4)), 4, { vScale: 1.4 * S, birth: [lerp(b0, b1, u), Math.min(0.88, b1 + 0.08)], cap: true });
        leafAnchors.push({ p: twEnd, r: 1.0, birth: Math.min(0.88, b1 + 0.06) });
      }
      leafAnchors.push({ p: alongPath(pts, 0.72).p.clone(), r: 0.82, birth: b1 });
    }
  };

  /* Spawn primary boughs flowing UPWARD out of the trunk lobes first (70° tangent!) then gracefully arching outward */
  for (const sp of primarySpecs) {
    const out = V3(Math.sin(sp.az), 0, Math.cos(sp.az));
    const trunkSample = alongPath(tPts, sp.hT * 0.86);
    const trunkR = lerp(1.18, 0.88, sp.hT) * S;
    const startP = sp.isCrown
      ? V3().copy(alongPath(tPts, 0.85).p).addScaledVector(out, 0.16 * S)
      : V3().copy(trunkSample.p).addScaledVector(out, trunkR * 0.36).add(V3(0, -0.35 * S, 0));
    /* Initial tangent rises steeply along the trunk lobe before bending smoothly out into the wide savanna crown! */
    const initD = sp.isCrown
      ? V3(out.x * 0.18, 0.98, out.z * 0.18).normalize()
      : V3(out.x * 0.44, 0.90, out.z * 0.44).normalize();
    const spreadD = V3(out.x * Math.cos(sp.pitch), Math.sin(sp.pitch), out.z * Math.cos(sp.pitch)).normalize();
    growLimb(1, startP, initD, spreadD, sp.len, sp.rad0, sp.rad0 * 0.24, 0.26, 0.60, sp.az);
  }

  /* Lush umbrella-dome canopy of 5-leaflet digitate palmate Baobab foliage (~420k smooth tris, bare in invierno) */
  const hasLeaves = season !== 'invierno';
  const pal = season === 'otono'
    ? ['#a88c2c', '#c69e38', '#7d7a28', '#d6b042']
    : ['#2f5e20', '#3f742a', '#4e8432', '#264d1a'];
  if (hasLeaves && leafAnchors.length) {
    plant.pool('leaf', Array.from({ length: 4 }, () => makeBaobabSprig(rng, low)), leafMaterial('pinnate', H, {
      crown: V3(0, H * 0.82, 0), canopy: 0.66, rough: 0.56, trans: 0.72, flutter: 0.055,
    }));
    const want = Math.round(1280 * DETAIL[C.detail] * clamp(C.density, 0.25, 1.55));
    const dS = detailScale(C.detail);
    for (let i = 0; i < want; i++) {
      const anc = leafAnchors[i % leafAnchors.length];
      const spR = 0.86 * anc.r * S;
      const a = rng() * TAU, rr = Math.pow(rng(), 0.56) * spR;
      const dy = rng.range(-0.22, 0.46) * anc.r * S;
      const lp = V3(anc.p.x + Math.cos(a) * rr, anc.p.y + dy, anc.p.z + Math.sin(a) * rr);
      const dir = V3(Math.cos(a) * 0.65 + rng.jit(0.35), 0.72 + rng.jit(0.3), Math.sin(a) * 0.65 + rng.jit(0.35)).normalize();
      const domeAO = lerp(0.62, 1.12, smooth(-0.2 * S, 0.35 * S, dy));
      plant.add('leaf', rng.int(0, 3), orient(lp, dir, UP, rng.jit(0.6), rng.range(1.22, 1.92) * S * dS), clusterColor(rng, pal, lp, domeAO, 1.24), clamp(anc.birth + rng() * 0.14, 0.56, 0.89));
    }
  }

  /* Iconic large pendulous nocturnal creamy-white Baobab flowers (spring) or velvety hanging gourd fruits (summer/autumn) */
  if (season === 'primavera' && fruitAnchors.length) {
    const flB = plant.wood('flower', makeMaterial({
      rough: 0.48, trans: 0.52, transTint: new THREE.Color(1.2, 1.15, 0.9), treeH: H, side: THREE.DoubleSide, env: 0.85,
    }));
    const stemCol = rgb('#665c3e'), petCol = rgb('#f8f4e2'), stamCol = rgb('#ebd478');
    const nFl = Math.min(low ? 16 : 32, fruitAnchors.length);
    for (let i = 0; i < nFl; i++) {
      const anc = fruitAnchors[(i * 3) % fruitAnchors.length];
      const dropL = rng.range(0.24, 0.42) * S;
      const topP = anc.p.clone().add(V3(rng.jit(0.18) * S, -0.04 * S, rng.jit(0.18) * S));
      const botP = V3(topP.x + rng.jit(0.03) * S, topP.y - dropL, topP.z + rng.jit(0.03) * S);
      const f0 = flB.count;
      tube(flB, [topP, botP], [0.006 * S, 0.005 * S], 4, { color: () => stemCol });
      for (let p = 0; p < 5; p++) {
        const pa = p / 5 * TAU + rng.jit(0.15);
        blade(flB, orient(botP, V3(Math.cos(pa) * 0.85, -0.35, Math.sin(pa) * 0.85).normalize(), UP), {
          len: 0.11 * S, wid: 0.075 * S, seg: 4, prof: PROFILE.obovate, cup: -0.3, curl: -0.5, color: petCol,
        });
      }
      /* Prominent hanging golden-cream stamen ball & central style */
      sculptLathe(flB, new THREE.Matrix4().makeTranslation(botP.x, botP.y - 0.045 * S, botP.z), [
        [0.002 * S, 0.045 * S], [0.012 * S, 0.015 * S], [0.042 * S, -0.01 * S], [0.038 * S, -0.042 * S], [0.004 * S, -0.065 * S],
      ], 8, { col: stamCol });
      flB.tagSprout(f0, clamp(anc.birth + 0.12, 0.68, 0.88), topP);
      plant.info.flowers++;
    }
  } else if (season !== 'primavera' && fruitAnchors.length) {
    const frB = plant.wood('fruit', makeMaterial({
      rough: 0.88, sheen: 0.42, treeH: H, side: THREE.FrontSide, env: 0.55,
    }));
    const podCol = rgb('#7a704e'), stemCol = rgb('#5a503a');
    const nFr = Math.min(low ? 14 : 26, fruitAnchors.length);
    for (let i = 0; i < nFr; i++) {
      const anc = fruitAnchors[(i * 3) % fruitAnchors.length];
      const dropL = rng.range(0.28, 0.48) * S;
      const topP = anc.p.clone().add(V3(rng.jit(0.18) * S, -0.04 * S, rng.jit(0.18) * S));
      const botP = V3(topP.x + rng.jit(0.04) * S, topP.y - dropL, topP.z + rng.jit(0.04) * S);
      const f0 = frB.count;
      tube(frB, [topP, botP], [0.006 * S, 0.005 * S], 4, { color: () => stemCol });
      const podProf = [[0.002 * S, 0], [0.032 * S, -0.03 * S], [0.056 * S, -0.10 * S], [0.052 * S, -0.18 * S], [0.026 * S, -0.23 * S], [0.002 * S, -0.25 * S]];
      sculptLathe(frB, new THREE.Matrix4().makeTranslation(botP.x, botP.y, botP.z), podProf, 9, { col: podCol, amp: 0.08, freq: 5, phase: i * 1.7 });
      frB.tagSprout(f0, clamp(anc.birth + 0.14, 0.72, 0.90), topP);
      plant.info.fruits++;
    }
  }
}

/* ---------- 15. Secuoya gigante (Sequoiadendron giganteum — Monumental Fluted Organ-Pipe Pillar & High Crown) ---------- */
function makeSequoiaPlume(rng, detail) {
  /* Dense opaque 3D evergreen scale-frond cushion (~84 tris/puff -> 3,200 overlapping pillows at ~380k tris!) */
  const B = new Builder();
  const low = detail === 'baja';
  const mainLen = 0.28;
  tube(B, [V3(), V3(rng.jit(0.02), mainLen * 0.5, rng.jit(0.02)), V3(rng.jit(0.03), mainLen, rng.jit(0.02))], [0.0055, 0.0032, 0.0014], 3, { color: () => [0.24, 0.14, 0.08] });
  const nFronds = low ? 11 : 18;
  for (let i = 0; i < nFronds; i++) {
    const t = i / (nFronds - 1);
    const rot = i * GOLDEN * 1.35 + rng.jit(0.25);
    const rOff = Math.sin(t * Math.PI) * 0.12;
    const base = V3(Math.cos(rot) * rOff, t * mainLen + rng.jit(0.03), Math.sin(rot) * rOff);
    const elev = lerp(0.14, 0.88, t) + rng.jit(0.24);
    const dir = V3(Math.cos(rot) * (1 - t * 0.32), elev, Math.sin(rot) * (1 - t * 0.32)).normalize();
    const shade = 0.66 + t * 0.44 + rng.jit(0.1);
    blade(B, orient(base, dir, UP, rng.jit(0.55)), {
      len: rng.range(0.125, 0.175) * (1 - t * 0.20), wid: low ? 0.068 : 0.054, seg: 2,
      prof: PROFILE.lance, fold: 0.50, curl: 0.36, color: [shade, shade, shade],
    });
  }
  const g = B.build();
  g.userData.leaves = nFronds;
  return g;
}

function growSequoia(C) {
  const { plant, rng } = C;
  /* True monumental Sequoiadendron giganteum: towering clear fluted pillar (lower 55%) + dense high emerald dome (upper 45%) */
  const S = C.size, H = 23.5 * S;
  const low = C.detail === 'baja';
  const st = biomeExtraTexture('sequoia_bark');
  const W = plant.wood('bark', makeMaterial({
    map: st.map, normal: st.normal, roughMap: st.rough, rough: 1.0, normalScale: 2.35,
    diffRough: 0.90, barkMoss: 0.16, treeH: H, side: THREE.FrontSide, env: 0.52, groundAO: 0.52, groundAOH: 1.4,
  }));

  /* Plan high veteran crown limbs across the upper 46% (leaving a breathtaking 12.5m clear fluted cathedral pillar!) */
  const nBr = low ? 26 : 42;
  const boughSpecs = [];
  for (let i = 0; i < nBr; i++) {
    const u = i / Math.max(1, nBr - 1);
    const t = lerp(0.52, 0.972, Math.pow(u, 0.92));
    const az = i * GOLDEN + rng.jit(0.32);
    /* Compact, billowing, rounded high crown envelope sitting majestically atop the towering red pillar */
    const crownEnv = Math.sin(clamp((t - 0.45) / 0.62) * Math.PI * 0.90);
    const len = H * 0.135 * (0.34 + 0.72 * Math.pow(Math.max(0.08, crownEnv), 0.72)) * rng.range(0.80, 1.18);
    const r0 = S * lerp(0.30, 0.095, Math.pow(u, 0.82)) * rng.range(0.84, 1.18);
    boughSpecs.push({ t, u, az, len, r0 });
  }

  /* Monumental organ-pipe fluted cathedral pillar:
     Massive integrated vertical swollen buttress folds (NO thin spider-leg roots!) -> straight colossal column -> blunt dome apex */
  const trunkRings = 44;
  const leanX = rng.jit(0.14) * S, leanZ = rng.jit(0.14) * S;
  const pts = [];
  const tRad = [];
  const fSeed = rng() * TAU;
  for (let k = 0; k <= trunkRings; k++) {
    const t = k / trunkRings;
    const sw = k <= 1 ? 0 : smooth(0.04, 0.95, t);
    pts.push(V3(leanX * sw, lerp(-0.28 * S, H * 0.975, t), leanZ * sw));
    /* Broad sweeping elephant-foot buttress flare integrated seamlessly into the fluted pillar (t = 0..0.22) */
    const flare = t < 0.22 ? 1 + 0.82 * Math.pow(1 - t / 0.22, 2.15) : 1.0;
    const colR = t < 0.70
      ? lerp(1.24, 0.74, t / 0.70)
      : lerp(0.74, 0.18, Math.pow((t - 0.70) / 0.30, 1.25));
    tRad.push(S * colR * flare);
  }
  tube(W, pts, tRad, low ? 22 : 56, {
    uRep: 6, vScale: 1.35 * S, birth: [0.01, 0.42], cap: true, capLen: 0.45,
    shape: (a, t, len) => {
      /* Deep vertical organ-pipe bark flutes running all the way up the colossal pillar */
      const organPipes = (
        0.092 * Math.cos(a * 11 + fSeed + t * 0.22)
        + 0.054 * Math.cos(a * 19 - fSeed * 0.7 - t * 0.15)
        + 0.032 * Math.cos(a * 31 + fSeed * 1.4)
        + 0.048 * (noise3(Math.cos(a) * 2.6 + fSeed, Math.sin(a) * 2.6, len * 0.26) - 0.5)
      ) * (1 - t * 0.28);
      /* Heavy rounded vertical buttress folds plunging smoothly into the dark forest floor (matched to ref photos 2 & 3!) */
      const buttFolds = Math.pow(1 - clamp(t / 0.26), 1.75) * (
        0.24 * Math.pow(Math.max(0, Math.cos(a * 5.5 + fSeed * 0.6)), 1.6)
        + 0.16 * Math.pow(Math.max(0, Math.sin(a * 8 - fSeed)), 1.8)
      );
      let collarSwell = 0;
      for (let bi = 0; bi < Math.min(18, boughSpecs.length); bi++) {
        const bs = boughSpecs[bi];
        const dA = Math.atan2(Math.sin(a - bs.az), Math.cos(a - bs.az));
        const dT = t - bs.t;
        if (Math.abs(dT) < 0.07) collarSwell += 0.16 * Math.exp(-(dA * dA) / (2 * 0.28 * 0.28)) * Math.exp(-(dT * dT) / (2 * 0.028 * 0.028));
      }
      return 1 + organPipes + buttFolds + collarSwell;
    },
    color: (t, p) => {
      /* Authentic dark basal grounding + organic charred fire-scar pockets nestled in the lower fluted folds */
      const gAO = 0.58 + 0.42 * smooth(0, 2.8 * S, p.y);
      const fireNoise = noise3(p.x * 0.62 + fSeed, p.y * 0.34, p.z * 0.62 - fSeed);
      const scarZone = (1 - smooth(H * 0.08, H * 0.34, p.y)) * smooth(0.68, 0.84, fireNoise);
      const k = gAO * (1 - scarZone * 0.72);
      return [k, k * (1 - scarZone * 0.08), k * (1 - scarZone * 0.12)];
    },
  });

  /* 2 weathered ancient gnarled fire-scarred stubs tucked high near the base of the crown */
  for (let s = 0; s < 2; s++) {
    const stT = lerp(0.45, 0.50, s);
    const sp = alongPath(pts, stT);
    const az = s * GOLDEN * 1.9 + fSeed + 0.8;
    const out = V3(Math.sin(az), 0, Math.cos(az));
    const trunkR = tRad[Math.min(trunkRings, Math.round(stT * trunkRings))];
    const sPts = bezier3(
      V3().copy(sp.p).addScaledVector(out, trunkR * 0.38),
      V3().copy(sp.p).addScaledVector(out, trunkR + 0.55 * S).add(V3(0, -0.10 * S, 0)),
      V3().copy(sp.p).addScaledVector(out, trunkR + 0.92 * S).add(V3(0, -0.02 * S, 0)),
      V3().copy(sp.p).addScaledVector(out, trunkR + 1.12 * S).add(V3(0, 0.14 * S, 0)), 5
    );
    tube(W, sPts, sPts.map((_, k) => lerp(0.18, 0.045, k / 5) * (1 + 0.68 * Math.pow(1 - k / 5, 2.3)) * S), 6, {
      birth: [0.22, 0.36], cap: true, color: () => [0.58, 0.50, 0.46],
    });
  }

  /* High veteran primary boughs + forked secondary sub-boughs carrying dense billowing foliage clouds */
  const cloudSites = [];
  for (const bs of boughSpecs) {
    const { t, u, az, len, r0 } = bs;
    const sp = alongPath(pts, t);
    const out = V3(Math.sin(az), 0, Math.cos(az));
    const sideV = V3(Math.cos(az), 0, -Math.sin(az));
    const trunkR = tRad[Math.min(trunkRings, Math.round(t * trunkRings))];
    const p0 = V3().copy(sp.p).addScaledVector(out, trunkR * 0.34);
    const dip = lerp(-0.24, 0.16, u) - C.droop * 0.25;
    const lift = lerp(0.18, 0.68, u) - C.droop * 0.22;
    const p1 = V3().copy(sp.p).addScaledVector(out, trunkR + len * 0.35).add(V3(0, len * dip, 0));
    const p2 = V3().copy(sp.p).addScaledVector(out, trunkR + len * 0.72).addScaledVector(sideV, rng.jit(0.26) * S).add(V3(0, len * (dip * 0.20 + lift * 0.54), 0));
    const p3 = V3().copy(sp.p).addScaledVector(out, trunkR + len).addScaledVector(sideV, rng.jit(0.38) * S).add(V3(0, len * lift, 0));
    const bPts = bezier3(p0, p1, p2, p3, 9);
    const bBirth0 = t * 0.38 + 0.10, bBirth1 = Math.min(0.76, bBirth0 + 0.24);
    tube(W, bPts, bPts.map((_, k) => {
      const f = k / 9;
      const collar = 1.0 + 0.85 * Math.pow(1 - f, 2.3);
      return lerp(r0, Math.max(0.025 * S, r0 * 0.18), Math.pow(f, 0.82)) * collar;
    }), low ? 5 : 9, { uRep: 1, vScale: 1.2 * S, birth: [bBirth0, bBirth1], cap: true, color: (f) => { const k = lerp(0.84, 1.0, smooth(0, 0.3, f)); return [k, k, k]; } });

    const nSub = low ? 2 : (u < 0.72 ? 3 : 2);
    for (let j = 0; j < nSub; j++) {
      const su = lerp(0.36, 0.94, j / Math.max(1, nSub - 1));
      const sPt = alongPath(bPts, su);
      const sd = (j % 2 ? 1 : -1) * rng.range(0.42, 0.96);
      const subDir = V3().copy(out).multiplyScalar(Math.cos(sd)).addScaledVector(sideV, Math.sin(sd)).normalize();
      const sLen = len * rng.range(0.36, 0.58) * (1.1 - su * 0.28);
      const sEnd = V3().copy(sPt.p).addScaledVector(subDir, sLen).add(V3(0, sLen * rng.range(0.22, 0.58), 0));
      const sPts = bezier3(
        sPt.p.clone(),
        V3().copy(sPt.p).addScaledVector(sPt.d, sLen * 0.32).addScaledVector(subDir, sLen * 0.18),
        V3().lerpVectors(sPt.p, sEnd, 0.78).add(V3(0, sLen * 0.15, 0)),
        sEnd, 5
      );
      const sR0 = lerp(r0, r0 * 0.18, su) * 0.55;
      const sb0 = lerp(bBirth0, bBirth1, su), sb1 = Math.min(0.84, sb0 + 0.15);
      tube(W, sPts, sPts.map((_, k) => lerp(sR0, 0.015 * S, k / 5) * (1 + 0.48 * Math.pow(1 - k / 5, 2.5))), 5, { vScale: 1.15 * S, birth: [sb0, sb1], cap: true });
      cloudSites.push({ p: sEnd, out: subDir, rad: lerp(1.12, 0.78, u) * S, hFrac: t, birth: sb1 });
      cloudSites.push({ p: alongPath(sPts, 0.58).p.clone(), out: subDir, rad: lerp(0.92, 0.62, u) * S, hFrac: t, birth: lerp(sb0, sb1, 0.6) });
    }
    cloudSites.push({ p: p3.clone(), out, rad: lerp(1.24, 0.85, u) * S, hFrac: t, birth: bBirth1 });
    cloudSites.push({ p: alongPath(bPts, 0.60).p.clone(), out, rad: lerp(1.02, 0.72, u) * S, hFrac: t, birth: lerp(bBirth0, bBirth1, 0.62) });
    cloudSites.push({ p: alongPath(bPts, 0.34).p.clone(), out, rad: lerp(0.85, 0.62, u) * S, hFrac: t, birth: lerp(bBirth0, bBirth1, 0.38) });
  }

  /* Dense broad rounded veteran cloud dome completely crowning & wrapping the upper apex */
  const apexP = pts[pts.length - 1];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * TAU, rr = rng.range(0.15, 2.05) * S;
    cloudSites.push({
      p: V3(apexP.x + Math.cos(a) * rr, apexP.y + rng.range(-0.9, 1.35) * S, apexP.z + Math.sin(a) * rr),
      out: V3(Math.cos(a), 0.72, Math.sin(a)).normalize(),
      rad: 1.28 * S, hFrac: 0.98, birth: 0.72,
    });
  }

  /* Dense, opaque, billowing Sierra emerald-blue-green conifer clouds (~380k smooth tris!) */
  const pal = ['#153d21', '#1e4d29', '#295d34', '#102f19', '#346b3b'];
  plant.pool('leaf', Array.from({ length: 4 }, () => makeSequoiaPlume(rng, C.detail)), makeMaterial({
    rough: 0.64, treeH: H, foliage: true, trans: 0.32, canopy: 0.78, crown: V3(0, H * 0.76, 0), flutter: 0.022, env: 0.68, snowAmt: 1.15,
  }));
  const want = Math.round(3250 * DETAIL[C.detail] * clamp(C.density, 0.25, 1.55));
  const dS = detailScale(C.detail);
  for (let i = 0; i < want; i++) {
    const cs = cloudSites[i % cloudSites.length];
    const a = rng() * TAU;
    const rr = Math.pow(rng(), 0.56) * cs.rad;
    const dy = rng.range(-0.30, 0.64) * cs.rad;
    const lp = V3(cs.p.x + Math.cos(a) * rr, cs.p.y + dy, cs.p.z + Math.sin(a) * rr);
    const dir = V3(cs.out.x * 0.45 + Math.cos(a) * 0.55, 0.56 + rng.range(-0.15, 0.52), cs.out.z * 0.45 + Math.sin(a) * 0.55).normalize();
    const cloudAO = lerp(0.48, 1.14, smooth(-0.28 * cs.rad, 0.52 * cs.rad, dy)) * lerp(0.84, 1.08, cs.hFrac);
    plant.add('leaf', rng.int(0, 3), orient(lp, dir, UP, rng.jit(0.55), rng.range(1.75, 2.55) * S * dS), clusterColor(rng, pal, lp, cloudAO, 1.24), clamp(cs.birth + rng() * 0.14, 0.44, 0.89));
  }

  /* Woody egg-shaped Giant Sequoia cones nestled beneath the upper foliage clouds */
  const coneProf = [[0.001, -0.072], [0.020, -0.062], [0.032, -0.038], [0.030, -0.016], [0.016, -0.004], [0.004, 0]];
  plant.pool('fruit', [makeFruit(coneProf, 8, WHITE)], solidMaterial(H, { rough: 0.82, map: st.map }));
  const nCones = low ? 20 : 44;
  for (let i = 0; i < nCones; i++) {
    const cs = cloudSites[(i * 7) % cloudSites.length];
    const cp = cs.p.clone().add(V3(rng.jit(0.32) * S, -0.18 * S, rng.jit(0.32) * S));
    plant.add('fruit', 0, orient(cp, V3(rng.jit(0.3), 1, rng.jit(0.3)), V3(1, 0, 0), rng() * TAU, rng.range(1.1, 1.65) * S), lin('#8c5a34'), clamp(cs.birth + 0.14, 0.68, 0.90));
  }
}

/* ---------- 16. Bonsái de arce japonés (Acer palmatum 'Bonsai' — Ceramic Tray, Nebari Roots & Cloud Pads) ---------- */
function growBonsai(C) {
  const { plant, rng, season } = C;
  const S = C.size, H = 0.68 * S;
  const low = C.detail === 'baja';

  /* Glazed Tokoname ceramic bonsai pot + mossy soil + river accent stone */
  const gt = biomeExtraTexture('bonsai_glaze');
  const potB = plant.wood('pot', makeMaterial({
    map: gt.map, normal: gt.normal, roughMap: gt.rough, rough: 1.0, clearcoat: 0.72, clearcoatRough: 0.16,
    treeH: 4, side: THREE.DoubleSide, env: 1.15,
  }));
  const pW = 0.27 * S, pH = 0.105 * S;
  const potM = new THREE.Matrix4().makeScale(1.22, 1, 0.86);
  sculptLathe(potB, potM, [[pW * 0.82, 0.01 * S], [pW * 0.88, pH * 0.2], [pW * 0.96, pH * 0.86], [pW * 1.04, pH * 0.94], [pW * 1.04, pH], [pW * 0.92, pH], [pW * 0.88, pH * 0.78]], 28, { col: WHITE });
  potB.tagStatic(0);

  const mt = fungusTexture('moss');
  const mossB = plant.wood('moss', makeMaterial({ map: mt.map, normal: mt.normal, roughMap: mt.rough, rough: 1.0, normalScale: 1.6, treeH: 4, side: THREE.FrontSide }));
  sculptLathe(mossB, new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().makeTranslation(0, pH * 0.82, 0), potM), [[pW * 0.91, 0], [pW * 0.65, 0.025 * S], [0.001, 0.036 * S]], 20, { col: WHITE, amp: 0.06, freq: 5 });
  mossB.tagStatic(0);

  /* Sculptural S-curve bonsai trunk + exposed Nebari roots */
  const W = plant.wood('bark', woodMaterial('oak', H * 4, { barkMoss: 0.3, groundAO: 0.38, groundAOH: 0.12 }));
  const baseY = pH * 0.98;
  const pts = bezier3(
    V3(-0.04 * S, baseY, 0),
    V3(0.14 * S, baseY + H * 0.26, 0.04 * S),
    V3(-0.11 * S, baseY + H * 0.62, -0.03 * S),
    V3(0.05 * S, baseY + H * 0.92, 0.02 * S), 18
  );
  tube(W, pts, pts.map((_, k) => lerp(0.042, 0.011, Math.pow(k / 18, 0.72)) * S), low ? 8 : 12, { uRep: 1, vScale: 1.6, birth: [0.02, 0.44], cap: true, color: () => WHITE });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3, out = V3(Math.cos(a), 0, Math.sin(a));
    const rPts = bezier3(V3(-0.04 * S, baseY + 0.025 * S, 0), V3(-0.04 * S + out.x * 0.06 * S, baseY + 0.018 * S, out.z * 0.06 * S), V3(-0.04 * S + out.x * 0.13 * S, baseY + 0.002 * S, out.z * 0.13 * S), V3(-0.04 * S + out.x * 0.17 * S, baseY - 0.01 * S, out.z * 0.17 * S), 6);
    tube(W, rPts, rPts.map((_, k) => lerp(0.018, 0.003, k / 6) * S), 5, { birth: [0.01, 0.24], cap: true, color: () => WHITE });
  }

  /* Layered Japanese maple foliage cloud pads */
  const pal = season === 'primavera' ? ['#b82828', '#d44234', '#9e2024', '#e05842']
    : season === 'verano' ? ['#8c1c20', '#a82828', '#3e6e24', '#721a1e']
    : season === 'otono' ? ['#d4241a', '#eb4e1c', '#f08222', '#b01818']
    : null;
  if (pal) {
    const L = { leaves: low ? 5 : 8, len: 0.052 * S, leafLen: 0.036 * S, leafWid: 0.032 * S, prof: PROFILE.oak, seg: 3, fold: 0.22, curl: 0.2, spread: 0.9, zJit: 0.4 };
    plant.pool('leaf', sprigSet(rng, L, 4), leafMaterial('palmate', H * 2, { crown: V3(0, baseY + H * 0.72, 0), canopy: 0.45, rough: 0.46, trans: 0.8, flutter: 0.05 }));
  }
  const padDefs = [
    { u: 0.42, dir: V3(0.95, 0.12, 0.25), len: 0.22 },
    { u: 0.62, dir: V3(-0.92, 0.18, -0.32), len: 0.24 },
    { u: 0.78, dir: V3(0.32, 0.24, -0.88), len: 0.18 },
    { u: 0.88, dir: V3(-0.28, 0.28, 0.85), len: 0.16 },
    { u: 0.98, dir: V3(0.18, 0.85, 0.12), len: 0.14 },
  ];
  for (let i = 0; i < padDefs.length; i++) {
    const pd = padDefs[i], sp = alongPath(pts, pd.u);
    const d = pd.dir.clone().normalize(), end = V3().copy(sp.p).addScaledVector(d, pd.len * S);
    const bPts = bezier3(sp.p, V3().lerpVectors(sp.p, end, 0.45).add(V3(0, 0.02 * S, 0)), V3().lerpVectors(sp.p, end, 0.78), end, 6);
    tube(W, bPts, bPts.map((_, k) => lerp(0.015, 0.004, k / 6) * S), 5, { birth: [0.3 + i * 0.07, 0.62 + i * 0.05], cap: true, color: () => WHITE });
    if (pal) {
      const nL = low ? 10 : 20;
      for (let m = 0; m < nL; m++) {
        const a = m * GOLDEN, rr = Math.sqrt(m / nL) * 0.11 * S;
        const lp = V3(end.x + Math.cos(a) * rr, end.y + (1 - m / nL) * 0.045 * S + rng.jit(0.012) * S, end.z + Math.sin(a) * rr);
        plant.add('leaf', rng.int(0, 3), orient(lp, V3(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5).normalize(), UP, rng.jit(0.5), rng.range(0.85, 1.3)), clusterColor(rng, pal, lp, 1, 1.3), clamp(0.56 + i * 0.06 + rng() * 0.08, 0.52, 0.88));
      }
    }
  }
}

Object.assign(SPECIES, {
  /* Desierto y suculentas */
  saguaro:         { group: 'Desierto y suculentas', biome: 'desert', name: 'Cactus saguaro', latin: 'Carnegiea gigantea', family: 'Cactaceae', grow: growSaguaro },
  nopal:           { group: 'Desierto y suculentas', biome: 'desert', name: 'Nopal / Chumbera', latin: 'Opuntia ficus-indica', family: 'Cactaceae', grow: growNopal },
  arbol_josue:     { group: 'Desierto y suculentas', biome: 'desert', name: 'Árbol de Josué', latin: 'Yucca brevifolia', family: 'Asparagaceae', grow: growJoshuaTree },
  aloe:            { group: 'Desierto y suculentas', biome: 'desert', name: 'Aloe vera', latin: 'Aloe barbadensis', family: 'Asphodelaceae', grow: growAloe },
  /* Arbustos y matorrales */
  hortensia:       { group: 'Arbustos y matorrales', name: 'Hortensia', latin: 'Hydrangea macrophylla', family: 'Hydrangeaceae', grow: growHydrangea },
  zarzamora:       { group: 'Arbustos y matorrales', biome: 'forest', name: 'Zarzamora', latin: 'Rubus fruticosus', family: 'Rosaceae', grow: growBlackberry },
  enebro:          { group: 'Arbustos y matorrales', biome: 'forest', name: 'Enebro alpino', latin: 'Juniperus communis', family: 'Cupressaceae', grow: growJuniper },
  rosal_arbustivo: { group: 'Arbustos y matorrales', name: 'Rosal de jardín', latin: 'Rosa gallica', family: 'Rosaceae', grow: growRoseBush },
  /* Vegetación acuática y ribera */
  espadana:        { group: 'Acuáticas y ribera', biome: 'wetland', name: 'Espadaña', latin: 'Typha latifolia', family: 'Typhaceae', grow: growCattail },
  nenufar:         { group: 'Acuáticas y ribera', biome: 'wetland', name: 'Nenúfar blanco', latin: 'Nymphaea alba', family: 'Nymphaeaceae', grow: growWaterLily },
  papiro:          { group: 'Acuáticas y ribera', biome: 'wetland', name: 'Papiro egipcio', latin: 'Cyperus papyrus', family: 'Cyperaceae', grow: growPapyrus },
  hierba_pampa:    { group: 'Acuáticas y ribera', name: 'Hierba de la Pampa', latin: 'Cortaderia selloana', family: 'Poaceae', grow: growPampasGrass },
  /* Árboles singulares y exóticos */
  abeto_alpino:    { group: 'Árboles', biome: 'forest', name: 'Abeto alpino', latin: 'Picea abies', family: 'Pinaceae', grow: growAlpineSpruce },
  baobab:          { group: 'Árboles', biome: 'desert', name: 'Baobab africano', latin: 'Adansonia digitata', family: 'Malvaceae', grow: growBaobab },
  secuoya:         { group: 'Árboles', biome: 'forest', name: 'Secuoya gigante', latin: 'Sequoiadendron giganteum', family: 'Cupressaceae', grow: growSequoia },
  bonsai:          { group: 'Plantas', name: 'Bonsái de arce', latin: 'Acer palmatum', family: 'Sapindaceae', grow: growBonsai },
});
