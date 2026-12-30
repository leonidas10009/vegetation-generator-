'use strict';
/* Photorealistic fruit trees: apple, orange, peach, pear, fig (plus upgraded lemon & cherry). */

/* Sculpted hanging fruit geometry with stem, calyx/sepals, optional cleft or lobes */
function makeDetailedFruit(profile, sides, o = {}) {
  const B = new Builder();
  const stemL = o.stemL ?? 0.028, stemR = o.stemR ?? 0.0028;
  const stemCol = o.stemCol || rgb('#4e381c');
  tube(B, [V3(0, stemL, 0), V3(0.002, stemL * 0.45, 0), V3(0, o.stemEnd ?? -0.005, 0)], [stemR, stemR * 0.85, stemR * 1.15], 5, { color: () => stemCol });
  if (o.calyx) {
    const cy = o.calyxY ?? -0.002, cr = o.calyxR ?? 0.011;
    const cCol = o.calyxCol || rgb('#3e5a22');
    for (let k = 0; k < o.calyx; k++) {
      const a = k / o.calyx * TAU;
      blade(B, orient(V3(Math.cos(a) * cr * 0.25, cy, Math.sin(a) * cr * 0.25), V3(Math.cos(a), o.calyxTilt ?? -0.25, Math.sin(a)), UP), { len: cr, wid: cr * 0.46, seg: 2, prof: PROFILE.lance, color: cCol });
    }
  }
  if (o.bottomTuft) {
    const by = profile[0][1];
    const tCol = rgb('#4a341e');
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU;
      blade(B, orient(V3(Math.cos(a) * 0.003, by, Math.sin(a) * 0.003), V3(Math.cos(a) * 0.55, -1, Math.sin(a) * 0.55), UP), { len: 0.007, wid: 0.0032, seg: 2, prof: PROFILE.lance, color: tCol });
    }
  }
  sculptLathe(B, new THREE.Matrix4(), profile, sides, {
    uvU: o.uvU ?? 1, uvV: 1,
    rFn: (a, v) => {
      let s = 1;
      if (o.lobes) s += Math.cos(a * o.lobes) * (o.lobeAmp || 0.04) * Math.sin(v * Math.PI);
      if (o.cleft) {
        const da = Math.atan2(Math.sin(a), Math.cos(a));
        s -= o.cleft * Math.exp(-(da * da) * 5.5) * Math.sin(v * Math.PI);
      }
      if (o.rNoise) s += Math.sin(a * 3 + v * 5) * o.rNoise * Math.sin(v * Math.PI);
      return s;
    },
    yFn: o.yFn || null,
  });
  const g = B.build();
  g.userData.fruits = 1;
  return g;
}

/* Twin glossy cherries hanging from curved paired pedicels */
function makeCherryPair() {
  const B = new Builder();
  const cherryProf = [[0.0008, -0.025], [0.009, -0.024], [0.0155, -0.018], [0.0165, -0.010], [0.013, -0.003], [0.006, -0.001], [0.001, -0.004]];
  const stalkC = rgb('#5d7e2a');
  for (const s of [-1, 1]) {
    const end = V3(s * 0.018, -0.044 - (s > 0 ? 0.007 : 0), s * 0.004);
    const pts = bezier3(V3(0, 0.008, 0), V3(s * 0.008, -0.008, 0), V3(s * 0.016, -0.026, s * 0.002), end, 6);
    tube(B, pts, pts.map(() => 0.0013), 4, { color: () => stalkC });
    sculptLathe(B, orient(end, V3(s * 0.14, 1, 0), V3(1, 0, 0)), cherryProf, 12, {
      rFn: (a, v) => 1 - 0.08 * Math.exp(-Math.pow(Math.atan2(Math.sin(a), Math.cos(a)), 2) * 5) * Math.sin(v * Math.PI),
    });
  }
  const g = B.build();
  g.userData.fruits = 2;
  return g;
}

/* Deeply lobed palmate fig leaf outline */
const FIG_PTS = [
  [-180, 0.22], [-150, 0.34], [-126, 0.56], [-104, 0.7], [-86, 0.54], [-74, 0.38],
  [-62, 0.76], [-48, 0.92], [-34, 0.74], [-22, 0.44], [-13, 0.78], [0, 1.0],
  [13, 0.78], [22, 0.44], [34, 0.74], [48, 0.92], [62, 0.76], [74, 0.38],
  [86, 0.54], [104, 0.7], [126, 0.56], [150, 0.34], [180, 0.22],
];

function makeFigSprig(rng, L) {
  const B = new Builder();
  const len = L.len, tip = V3(rng.jit(len * 0.15), len, rng.jit(len * 0.1));
  const path = [V3(), V3(rng.jit(len * 0.1), len * 0.5, rng.jit(len * 0.08)), tip];
  tube(B, path, [0.006, 0.0045, 0.003], 4, { color: () => [0.36, 0.34, 0.28] });
  const n = L.leaves;
  for (let i = 0; i < n; i++) {
    const t = i === n - 1 ? 1 : (i + 0.35) / n;
    const { p } = alongPath(path, t);
    const side = i % 2 ? 1 : -1;
    const sp = i === n - 1 ? rng.jit(0.22) : side * (1.05 + rng.jit(0.3));
    const dir = V3(Math.sin(sp), Math.cos(sp), rng.jit(0.35));
    const base = V3().copy(p).addScaledVector(dir.clone().normalize(), 0.045);
    const v = 1 + rng.jit(0.12);
    palmate(B, orient(base, dir, V3(rng.jit(0.4), rng.jit(0.4), 1), rng.jit(0.3), rng.range(0.78, 1.15)), {
      len: L.leafLen, pts: FIG_PTS, color: [v, v, v], droop: -0.18 + rng.jit(0.1), fold: 0.14 + rng.jit(0.08),
    });
  }
  const g = B.build();
  g.userData.leaves = n;
  return g;
}

const FRUIT_TREES = {
  manzano: {
    height: 5.8, radius: 0.24, bark: 'orchard', shape: 'round', texM: 0.66, gnarlAmp: 0.26, leafLevel: 2, leafStep: 0.16, maxSprigs: 2900, roots: 5, leader: false,
    trunk: { len: 0.38, gnarl: 0.24, up: 0.32, taper: 0.65, flare: 0.5 },
    levels: [
      { count: 9, start: 0.55, end: 1.0, angle: 56, angleVar: 24, len: 0.52, rad: 0.64, segs: 9, gnarl: 0.52, up: 0.52, droop: 0.18, taper: 0.2 },
      { perM: 2.3, min: 3, start: 0.2, end: 0.96, angle: 52, angleVar: 30, len: 0.44, rad: 0.54, segs: 5, gnarl: 0.54, up: 0.24, droop: 0.12, taper: 0.24 },
      { perM: 3.1, min: 2, start: 0.15, end: 0.95, angle: 50, angleVar: 36, len: 0.45, rad: 0.58, segs: 3, gnarl: 0.48, up: 0.18 },
    ],
    sprig: { leaves: 6, len: 0.18, leafLen: 0.115, leafWid: 0.068, prof: PROFILE.serrate, seg: 8, fold: 0.26, curl: 0.42, petiole: 0.02 },
    colors: {
      primavera: ['#7eab34', '#8eb83c', '#6e9a2c'],
      verano: ['#3e6e24', '#4b7c2b', '#33601d', '#548532'],
      otono: ['#c69624', '#b47420', '#8d8c28', '#d4ae30'],
    },
    amount: { primavera: 0.45, otono: 0.8 },
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'manzano', stops: [[0, '#e588a4'], [0.35, '#fce1ea'], [0.8, '#fff9fb'], [1, '#ffffff']], count: 2200, flowers: 5, size: 0.032, spread: 0.085 });
      } else if (C.season === 'verano' || C.season === 'otono') {
        const appleProf = [[0.001, -0.072], [0.011, -0.078], [0.029, -0.074], [0.043, -0.056], [0.047, -0.036], [0.043, -0.017], [0.03, -0.003], [0.013, -0.002], [0.001, -0.011]];
        const t = fruitTexture('apple');
        const g = makeDetailedFruit(appleProf, 18, { lobes: 5, lobeAmp: 0.045, bottomTuft: true, stemL: 0.026, stemEnd: -0.012 });
        addFruits(C, T, {
          count: C.season === 'otono' ? 115 : 85, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough,
          normalScale: 0.85, clearcoat: 0.62, clearcoatRough: 0.18, trans: 0.1,
          colors: C.season === 'verano' ? ['#e8f2a8', '#fff0d4', '#f8d2c6'] : ['#ffffff', '#ffe4d8', '#f5ccb8'],
        });
      }
    },
  },
  naranjo: {
    height: 4.5, radius: 0.17, bark: 'citrus', shape: 'round', texM: 0.65, gnarlAmp: 0.16, leafLevel: 2, leafStep: 0.13, maxSprigs: 3300, roots: 5,
    trunk: { len: 0.68, gnarl: 0.12, up: 0.45, taper: 0.26, flare: 0.35 },
    levels: [
      { count: 13, start: 0.36, end: 0.98, angle: 48, angleVar: 20, len: 0.44, rad: 0.56, segs: 8, gnarl: 0.34, up: 0.62, droop: 0.14, taper: 0.24 },
      { perM: 3.1, min: 2, start: 0.18, end: 0.96, angle: 50, angleVar: 28, len: 0.46, rad: 0.54, segs: 5, gnarl: 0.4, up: 0.24, droop: 0.12 },
      { perM: 3.6, min: 2, start: 0.15, end: 0.95, angle: 48, angleVar: 30, len: 0.48, rad: 0.58, segs: 3, gnarl: 0.36, up: 0.14 },
    ],
    sprig: { leaves: 6, len: 0.19, leafLen: 0.12, leafWid: 0.062, prof: PROFILE.elliptic, seg: 7, fold: 0.32, curl: 0.36, wave: 0.06, petiole: 0.018, twigColor: [0.16, 0.26, 0.06] },
    leafMat: { rough: 0.78, clearcoat: 0.14, clearcoatRough: 0.42, env: 0.85, trans: 0.68 },
    colors: {
      primavera: ['#285c1c', '#346c22', '#4d862c', '#214e17'],
      verano: ['#245219', '#2e611e', '#1d4414', '#396e25'],
      otono: ['#25501a', '#305e20', '#1e4214'],
      invierno: ['#234a1a', '#2c5620', '#1c3e15'],
    },
    gain: 1.32,
    extras(C, T) {
      const orangeProf = [[0.001, -0.092], [0.02, -0.09], [0.038, -0.078], [0.048, -0.058], [0.049, -0.039], [0.042, -0.019], [0.025, -0.006], [0.009, -0.001], [0.001, -0.003]];
      const t = fruitTexture('orange');
      const g = makeDetailedFruit(orangeProf, 18, { calyx: 5, calyxR: 0.015, stemL: 0.02, rNoise: 0.03 });
      addFruits(C, T, {
        count: C.season === 'primavera' ? 35 : 108, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough,
        normalScale: 1.3, clearcoat: 0.42, clearcoatRough: 0.28, trans: 0.12, scale: 1.08,
        colors: C.season === 'verano' ? ['#b8cc42', '#e8b648', '#8eb036'] : ['#ffffff', '#ffe6cc', '#ffd8b0'],
      });
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'azahar', stops: [[0, '#dce0b2'], [0.35, '#fdfcf4'], [1, '#ffffff']], vein: 'rgba(150,150,120,0.12)', count: 650, flowers: 4, size: 0.026, spread: 0.065 });
      }
    },
  },
  melocotonero: {
    height: 4.8, radius: 0.19, bark: 'cherry', shape: 'vase', texM: 0.72, gnarlAmp: 0.22, leafLevel: 2, leafStep: 0.15, maxSprigs: 2800, roots: 5, leader: false,
    trunk: { len: 0.34, gnarl: 0.2, up: 0.3, taper: 0.68, flare: 0.42 },
    levels: [
      { count: 7, start: 0.58, end: 1.0, angle: 48, angleVar: 22, len: 0.54, rad: 0.64, segs: 9, gnarl: 0.44, up: 0.55, droop: 0.22, taper: 0.2 },
      { perM: 2.5, min: 3, start: 0.2, end: 0.96, angle: 50, angleVar: 28, len: 0.45, rad: 0.52, segs: 5, gnarl: 0.48, up: 0.2, droop: 0.18 },
      { perM: 3.2, min: 2, start: 0.15, end: 0.95, angle: 46, angleVar: 34, len: 0.46, rad: 0.56, segs: 3, gnarl: 0.42, up: 0.12, droop: 0.22 },
    ],
    sprig: { leaves: 7, len: 0.22, leafLen: 0.155, leafWid: 0.036, prof: PROFILE.lance, seg: 7, fold: 0.28, curl: 0.65, petiole: 0.014, spread: 0.88, zJit: 0.65 },
    colors: {
      primavera: ['#8ab636', '#9cc242'],
      verano: ['#4d7f29', '#5a8c30', '#427022'],
      otono: ['#d89e24', '#c96c22', '#e4ba36', '#a87e26'],
    },
    amount: { primavera: 0.22, otono: 0.78 },
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'melocoton', stops: [[0, '#c8346c'], [0.35, '#ee7ca8'], [0.8, '#fbc4da'], [1, '#ffe4ee']], count: 2900, flowers: 5, size: 0.036, spread: 0.095 });
      } else if (C.season === 'verano' || C.season === 'otono') {
        const peachProf = [[0.001, -0.079], [0.008, -0.076], [0.028, -0.068], [0.042, -0.05], [0.044, -0.031], [0.038, -0.014], [0.023, -0.003], [0.009, -0.002], [0.001, -0.009]];
        const t = fruitTexture('peach');
        const g = makeDetailedFruit(peachProf, 20, { cleft: 0.16, stemL: 0.014, stemEnd: -0.009, rNoise: 0.025 });
        addFruits(C, T, {
          count: C.season === 'verano' ? 92 : 42, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough,
          normalScale: 0.75, sheen: 0.42, sheenRough: 0.72, sheenColor: 0xf4c49a, trans: 0.16, transTint: new THREE.Color(1.3, 0.55, 0.22),
          colors: ['#ffffff', '#ffecd8', '#ffd8cc'],
        });
      }
    },
  },
  peral: {
    height: 6.8, radius: 0.23, bark: 'orchard', shape: 'oval', texM: 0.68, gnarlAmp: 0.18, leafLevel: 2, leafStep: 0.16, maxSprigs: 2900, roots: 5,
    trunk: { len: 0.62, gnarl: 0.14, up: 0.48, taper: 0.28, flare: 0.46 },
    levels: [
      { count: 14, start: 0.34, end: 0.97, angle: 46, angleVar: 20, len: 0.38, rad: 0.54, segs: 9, gnarl: 0.34, up: 0.72, droop: 0.14, taper: 0.2 },
      { perM: 2.3, min: 2, start: 0.2, end: 0.95, angle: 48, angleVar: 26, len: 0.42, rad: 0.52, segs: 5, gnarl: 0.4, up: 0.28, droop: 0.12 },
      { perM: 3.0, min: 2, start: 0.15, end: 0.95, angle: 46, angleVar: 30, len: 0.44, rad: 0.58, segs: 3, gnarl: 0.38, up: 0.18 },
    ],
    sprig: { leaves: 6, len: 0.18, leafLen: 0.11, leafWid: 0.068, prof: PROFILE.ovate, seg: 7, fold: 0.26, curl: 0.38, petiole: 0.028 },
    leafMat: { rough: 0.78, clearcoat: 0.14, clearcoatRough: 0.44, env: 0.85, trans: 0.75 },
    colors: {
      primavera: ['#80ae32', '#92be3c', '#729e2a'],
      verano: ['#3c6c22', '#477a28', '#315d1b'],
      otono: ['#c4361c', '#d8761c', '#e0a826', '#9e261a'],
    },
    amount: { primavera: 0.36, otono: 0.85 },
    extras(C, T) {
      if (C.season === 'primavera') {
        addBlossoms(C, T, { key: 'peral', stops: [[0, '#e0dfca'], [0.3, '#fafaf5'], [1, '#ffffff']], vein: 'rgba(140,140,130,0.12)', count: 2400, flowers: 5, size: 0.032, spread: 0.085 });
      } else if (C.season === 'verano' || C.season === 'otono') {
        const pearProf = [[0.001, -0.106], [0.015, -0.108], [0.034, -0.098], [0.043, -0.078], [0.039, -0.056], [0.026, -0.036], [0.019, -0.019], [0.012, -0.006], [0.003, 0]];
        const t = fruitTexture('pear');
        const g = makeDetailedFruit(pearProf, 18, { bottomTuft: true, stemL: 0.032, stemEnd: -0.002, rNoise: 0.03 });
        addFruits(C, T, {
          count: C.season === 'otono' ? 105 : 78, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough,
          normalScale: 0.9, clearcoat: 0.2, clearcoatRough: 0.38, trans: 0.1,
          colors: C.season === 'verano' ? ['#d4e898', '#e6f0a8', '#f0e2a4'] : ['#ffffff', '#ffefc4', '#f8dca8'],
        });
      }
    },
  },
  higuera: {
    height: 4.8, radius: 0.28, bark: 'fig', shape: 'vase', texM: 0.85, gnarlAmp: 0.44, leafLevel: 2, leafStep: 0.22, maxSprigs: 1800, roots: 6, leader: false,
    trunk: { len: 0.3, gnarl: 0.34, up: 0.25, taper: 0.72, flare: 0.62 },
    levels: [
      { count: 6, start: 0.52, end: 1.0, angle: 54, angleVar: 26, len: 0.58, rad: 0.68, segs: 10, gnarl: 0.62, up: 0.42, droop: 0.22, taper: 0.24 },
      { perM: 1.9, min: 2, start: 0.24, end: 0.96, angle: 52, angleVar: 32, len: 0.46, rad: 0.58, segs: 6, gnarl: 0.52, up: 0.28, droop: 0.12 },
      { perM: 2.3, min: 2, start: 0.2, end: 0.95, angle: 48, angleVar: 34, len: 0.44, rad: 0.62, segs: 3, gnarl: 0.44, up: 0.22 },
    ],
    sprig: { leaves: 4, len: 0.24, leafLen: 0.24, tex: 'palmate', customFig: true },
    leafMat: { rough: 0.92, trans: 0.55 },
    colors: {
      primavera: ['#4c7c1e', '#5c8c26', '#406e18'],
      verano: ['#295216', '#33601c', '#204412', '#3a6820'],
      otono: ['#8e6212', '#7a5210', '#64661a', '#a27418'],
    },
    amount: { primavera: 0.62, otono: 0.72 },
    extras(C, T) {
      if (C.season === 'invierno' || C.season === 'primavera') return;
      const figProf = [[0.001, -0.088], [0.02, -0.084], [0.036, -0.068], [0.038, -0.048], [0.027, -0.025], [0.015, -0.009], [0.006, 0]];
      const t = fruitTexture('fig');
      const g = makeDetailedFruit(figProf, 18, { stemL: 0.014, stemEnd: -0.001, lobes: 10, lobeAmp: 0.035 });
      addFruits(C, T, {
        count: C.season === 'verano' ? 115 : 140, geos: [g], map: t.map, normal: t.normal, roughMap: t.rough,
        normalScale: 1.05, sheen: 0.22, sheenRough: 0.78, sheenColor: 0x9084a8, trans: 0.08,
        colors: C.season === 'verano' ? ['#c4d88c', '#d8b4cc', '#e8d4e0'] : ['#ffffff', '#ead8f0', '#d8c4d8'],
      });
    },
  },
};

function growFruitTree(C, key) {
  const P = FRUIT_TREES[key];
  const { plant, rng, season } = C;
  if (!P.sprig.customFig) {
    const T = growBroadleaf(C, P);
    if (P.extras) P.extras(C, T);
    return;
  }
  /* custom deeply lobed palmate fig foliage */
  const H = P.height * C.size, R = P.radius * Math.pow(C.size, 1.2);
  const bark = woodMaterial(P.bark, H, P.barkExtra);
  const sites = branchSystem(C, P, H, R, bark);
  const crown = crownOf(sites);
  const S = detailScale(C.detail);
  const leafPal = P.colors[season];
  const amount = P.amount?.[season] ?? (leafPal ? 1 : 0);
  const want = Math.round(P.maxSprigs * DETAIL[C.detail] * clamp(C.density, 0.15, 1.7) * (0.45 + 0.55 * C.size));
  if (leafPal && amount > 0) {
    const L = Object.assign({}, P.sprig);
    if (C.detail === 'baja') L.leaves = 3;
    const mat = leafMaterial('palmate', H, Object.assign({ crown: crown.c, canopy: 0.58 }, P.leafMat));
    plant.pool('leaf', Array.from({ length: 4 }, () => makeFigSprig(rng, L)), mat);
    for (const s of pickSites(rng, sites, Math.round(want * amount))) {
      const bLeaf = clamp((s.birth ?? 0.5) + 0.07 + rng() * 0.08, 0.35, 0.84);
      plant.add('leaf', rng.int(0, 3), sprigMatrix(rng, s, crown, 0.16 + C.droop * 0.4, S * rng.range(0.8, 1.2)), clusterColor(rng, leafPal, s.p, aoAt(crown, s.p), 1.06), bLeaf);
    }
  }
  if (P.extras) P.extras(C, { sites, crown, H, R, S, want });
}

/* Reassign existing limonero & cerezo into the dedicated Árboles frutales group and add new fruit trees */
SPECIES.limonero.group = 'Árboles frutales';
SPECIES.cerezo.group = 'Árboles frutales';
SPECIES.cerezo.latin = 'Prunus avium';

Object.assign(SPECIES, {
  manzano: { group: 'Árboles frutales', name: 'Manzano', latin: 'Malus domestica', family: 'Rosaceae', grow: (C) => growFruitTree(C, 'manzano') },
  naranjo: { group: 'Árboles frutales', name: 'Naranjo', latin: 'Citrus × sinensis', family: 'Rutaceae', grow: (C) => growFruitTree(C, 'naranjo') },
  melocotonero: { group: 'Árboles frutales', name: 'Melocotonero', latin: 'Prunus persica', family: 'Rosaceae', grow: (C) => growFruitTree(C, 'melocotonero') },
  peral: { group: 'Árboles frutales', name: 'Peral', latin: 'Pyrus communis', family: 'Rosaceae', grow: (C) => growFruitTree(C, 'peral') },
  higuera: { group: 'Árboles frutales', name: 'Higuera', latin: 'Ficus carica', family: 'Moraceae', grow: (C) => growFruitTree(C, 'higuera') },
});
