'use strict';
/* Photorealistic procedural PBR textures (albedo, normal, roughness) for fruits, vegetables and fungi. */

/* Periodic 2D Voronoi cell distances (f1, f2, cellId) */
function makeVoronoi(cx, cy, seed) {
  const rng = makeRng(seed), pts = new Float32Array(cx * cy * 3);
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const k = (j * cx + i) * 3;
    pts[k] = (i + rng.range(0.14, 0.86)) / cx;
    pts[k + 1] = (j + rng.range(0.14, 0.86)) / cy;
    pts[k + 2] = rng();
  }
  return (u, v, out) => {
    const uu = ((u % 1) + 1) % 1, vv = ((v % 1) + 1) % 1;
    const gx = Math.floor(uu * cx), gy = Math.floor(vv * cy);
    let f1 = 9, f2 = 9, id = 0;
    for (let j = gy - 1; j <= gy + 1; j++) {
      const wj = ((j % cy) + cy) % cy, oy = Math.floor(j / cy);
      for (let i = gx - 1; i <= gx + 1; i++) {
        const wi = ((i % cx) + cx) % cx, ox = Math.floor(i / cx);
        const k = (wj * cx + wi) * 3;
        const dx = (uu - (pts[k] + ox)) * cx, dy = (vv - (pts[k + 1] + oy)) * cy;
        const d = Math.hypot(dx, dy);
        if (d < f1) { f2 = f1; f1 = d; id = pts[k + 2]; } else if (d < f2) f2 = d;
      }
    }
    out[0] = f1; out[1] = f2; out[2] = id;
  };
}

/* ---------- photorealistic 512px fruit & vegetable skin PBR textures ---------- */
function fruitTexture(kind) {
  return cached('fruit-' + kind, () => {
    const S = 512, rng = makeRng(kind.charCodeAt(0) * 131 + kind.length * 41);
    const rough = new Float32Array(S * S);
    const t1 = [0, 0, 0], vr = [0, 0, 0];
    let strength = 2.0, paint;

    if (kind === 'orange' || kind === 'lemon') {
      /* real Citrus flavedo: dense fine oil-gland dimples */
      const vor = makeVoronoi(48, 48, kind === 'orange' ? 211 : 317);
      const baseA = kind === 'orange' ? [224, 82, 8] : [232, 194, 14];
      const baseB = kind === 'orange' ? [246, 128, 20] : [250, 222, 48];
      const tip = kind === 'orange' ? [174, 88, 16] : [162, 182, 40];
      strength = 3.6;
      paint = (u, v, o) => {
        vor(u, v, vr);
        const dimple = smooth(0.08, 0.36, vr[0]);
        const n = pfbm(u, v, 6, 6, 3), f = pfbm(u + 0.3, v + 0.2, 40, 40, 2);
        mix3(baseA, baseB, clamp(n * 1.3 - 0.15 + (f - 0.5) * 0.25), t1);
        const end = smooth(0.84, 1.0, v) + smooth(0.12, 0.0, v) * 0.65;
        mix3(t1, tip, clamp(end * 0.55), t1);
        const ao = 0.84 + dimple * 0.16;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = dimple * 0.65 + f * 0.18;
      };
    } else if (kind === 'apple') {
      /* real Malus domestica: vertical crimson blush striping, pale circular lenticels & subtle stem russeting */
      strength = 1.6;
      paint = (u, v, o) => {
        const stripe = pfbm(u, v, 28, 3, 3);
        const blush = smooth(0.26, 0.78, pfbm(u + 0.15, v + 0.4, 3, 3, 3) + (1 - v) * 0.22);
        const speck = smooth(0.77, 0.87, pnoise(u * 64, v * 64, 64, 64));
        const russet = smooth(0.82, 0.96, v) * smooth(0.45, 0.75, pfbm(u, v, 16, 16, 3));
        mix3([208, 182, 70], [182, 26, 20], clamp(blush * 0.86 + stripe * 0.55 - 0.24), t1);
        mix3(t1, [112, 16, 16], smooth(0.54, 0.88, stripe * blush) * 0.58, t1);
        const basin = smooth(0.84, 1.0, v) + smooth(0.14, 0.0, v);
        mix3(t1, [148, 162, 56], clamp(basin * 0.76), t1);
        mix3(t1, [132, 96, 52], russet * 0.65, t1);
        mix3(t1, [240, 226, 180], speck * 0.62, t1);
        const f = pfbm(u, v, 24, 24, 2);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = 0.5 + f * 0.2 - speck * 0.18 + russet * 0.25;
      };
    } else if (kind === 'peach') {
      strength = 1.8;
      paint = (u, v, o) => {
        const m = pfbm(u + 0.2, v, 4, 4, 4), f = pfbm(u, v, 64, 64, 2);
        const blush = smooth(0.25, 0.78, m + (0.5 - Math.abs(u - 0.5)) * 0.35);
        mix3([244, 182, 82], [214, 58, 44], blush * 0.9, t1);
        mix3(t1, [176, 36, 36], smooth(0.6, 0.88, m) * 0.45, t1);
        const fuzz = (f - 0.5) * 18;
        o[0] = clamp(t1[0] + fuzz, 0, 255); o[1] = clamp(t1[1] + fuzz, 0, 255); o[2] = clamp(t1[2] + fuzz * 0.8, 0, 255);
        o[3] = f * 0.55 + m * 0.2;
      };
    } else if (kind === 'pear') {
      strength = 1.8;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 5, 5, 4), rus = pfbm(u + 0.4, v + 0.2, 18, 18, 3);
        const lent = smooth(0.75, 0.87, pnoise(u * 52, v * 52, 52, 52));
        mix3([166, 186, 56], [216, 198, 66], clamp(m * 1.4 - 0.2), t1);
        /* warm sunlit cheek */
        mix3(t1, [206, 94, 52], smooth(0.56, 0.82, pfbm(u + 0.7, v + 0.1, 3, 3, 3)) * smooth(0.15, 0.6, v) * 0.62, t1);
        /* russet brown patches near crown & lenticels */
        const rusMask = clamp(smooth(0.56, 0.76, rus) * (0.4 + smooth(0.7, 1.0, v) * 0.6) + lent * 0.55);
        mix3(t1, [132, 92, 46], rusMask * 0.65, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = 0.5 + rus * 0.35 - lent * 0.2;
      };
    } else if (kind === 'cherry') {
      strength = 0.7;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 4, 4, 3), f = pfbm(u + 0.2, v, 24, 24, 2);
        mix3([112, 8, 18], [186, 22, 32], clamp(m * 1.4 - 0.25 + (1 - v) * 0.18), t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.5 + f * 0.15;
      };
    } else if (kind === 'fig') {
      /* real Ficus carica syconium: matte puberulent violet-plum skin with tiny scattered pale lenticel flecks & ribbed neck */
      strength = 2.8;
      paint = (u, v, o) => {
        const ribs = Math.pow(Math.abs(Math.sin(u * TAU * 14 + (pfbm(u, v, 4, 4, 2) - 0.5) * 0.8)), 0.7);
        const bloom = pfbm(u + 0.3, v + 0.6, 7, 7, 4);
        const fleck = smooth(0.79, 0.88, pnoise(u * 68, v * 68, 68, 68));
        const neck = smooth(0.68, 0.98, v);
        mix3([48, 22, 48], [92, 44, 74], clamp(ribs * 0.52 + bloom * 0.48), t1);
        mix3(t1, [118, 140, 52], neck * 0.88, t1);
        mix3(t1, [182, 178, 194], smooth(0.48, 0.8, bloom) * (1 - neck * 0.5) * 0.26, t1);
        mix3(t1, [218, 212, 198], fleck * 0.45, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = ribs * 0.45 + pfbm(u, v, 36, 36, 2) * 0.22;
      };
    } else if (kind === 'tomato') {
      strength = 1.0;
      paint = (u, v, o) => {
        const loc = Math.sin(u * TAU * 5) * 0.06;
        const m = pfbm(u, v, 5, 5, 3), f = pfbm(u + 0.5, v, 36, 36, 2);
        const sh = smooth(0.76, 0.98, v);
        mix3([186, 20, 14], [228, 42, 20], clamp(0.45 + m * 0.6 - v * 0.15 + loc), t1);
        mix3(t1, [122, 134, 34], sh * 0.45, t1);
        const speck = smooth(0.78, 0.9, pnoise(u * 64, v * 64, 64, 64));
        mix3(t1, [242, 168, 92], speck * 0.18, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = 0.5 + loc + f * 0.12;
      };
    } else if (kind === 'pepper_red' || kind === 'pepper_yellow' || kind === 'pepper_green') {
      const cols = {
        pepper_red: [[164, 14, 14], [226, 34, 20]],
        pepper_yellow: [[220, 148, 8], [248, 204, 26]],
        pepper_green: [[34, 88, 24], [64, 128, 36]],
      }[kind];
      strength = 1.1;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 4, 4, 3), rip = pfbm(u, v, 10, 22, 2);
        mix3(cols[0], cols[1], clamp(m * 1.4 - 0.2), t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.5 + rip * 0.22;
      };
    } else if (kind === 'eggplant') {
      strength = 0.8;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 4, 5, 3), f = pfbm(u, v, 24, 24, 2);
        mix3([26, 8, 32], [68, 20, 74], clamp(m * 1.2 - 0.1 + smooth(0.75, 1.0, v) * 0.3), t1);
        mix3(t1, [142, 134, 96], smooth(0.9, 1.0, v) * 0.5, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.5 + f * 0.12;
      };
    } else if (kind === 'pumpkin') {
      strength = 3.4;
      paint = (u, v, o) => {
        const ribWave = Math.abs(Math.sin(u * TAU * 6));
        const crease = smooth(0.0, 0.28, ribWave);
        const m = pfbm(u, v, 6, 6, 4), speck = pfbm(u + 0.3, v + 0.7, 26, 26, 3);
        const wart = smooth(0.74, 0.88, pfbm(u + 0.6, v + 0.2, 18, 18, 3));
        mix3([172, 64, 14], [228, 108, 22], clamp(crease * 0.65 + m * 0.55 - 0.15), t1);
        mix3(t1, [112, 82, 26], (1 - crease) * 0.45 + smooth(0.66, 0.84, m) * 0.22, t1);
        mix3(t1, [202, 152, 74], wart * 0.45, t1);
        const ao = 0.72 + crease * 0.28;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = crease * 0.55 + speck * 0.25 + wart * 0.45;
      };
    } else if (kind === 'carrot') {
      strength = 3.8;
      paint = (u, v, o) => {
        const rings = pfbm(u, v, 4, 42, 3);
        const groove = smooth(0.28, 0.58, rings);
        const m = pfbm(u + 0.2, v, 6, 8, 3), f = pfbm(u, v, 32, 64, 2);
        mix3([192, 68, 14], [238, 104, 22], clamp(groove * 0.7 + m * 0.45), t1);
        /* earthy soil traces in horizontal lenticel creases */
        mix3(t1, [82, 46, 24], (1 - groove) * 0.55, t1);
        /* green-violet crown shoulder at top */
        mix3(t1, [92, 118, 42], smooth(0.86, 1.0, v) * 0.75, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = groove * 0.65 + f * 0.22;
      };
    } else if (kind === 'corn_cob') {
      strength = 5.2;
      paint = (u, v, o) => {
        const cols = 16, rows = 28;
        const cu = u * cols, cv = v * rows + (Math.floor(cu) % 2) * 0.35;
        const fu = (cu - Math.floor(cu)) * 2 - 1, fv = (cv - Math.floor(cv)) * 2 - 1;
        const d2 = fu * fu * 0.92 + fv * fv * 1.05;
        const dome = Math.sqrt(Math.max(0, 1 - Math.min(1, d2)));
        const id = hash2(Math.floor(cu), Math.floor(cv));
        const pale = smooth(0.82, 0.98, v);
        mix3([224, 152, 18], [250, 214, 62], clamp(id * 0.7 + dome * 0.45), t1);
        mix3(t1, [248, 236, 156], pale * 0.55, t1);
        const ao = 0.45 + smooth(0.05, 0.55, dome) * 0.55;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = dome * 0.92;
      };
    } else if (kind === 'broccoli') {
      const vor = makeVoronoi(46, 46, 509);
      strength = 5.6;
      paint = (u, v, o) => {
        vor(u, v, vr);
        const bud = Math.sqrt(Math.max(0, 1 - Math.min(1, (vr[0] * 1.55) ** 2)));
        const m = pfbm(u, v, 8, 8, 3);
        mix3([18, 54, 22], [48, 102, 38], clamp(bud * 0.65 + vr[2] * 0.35 + (m - 0.5) * 0.45), t1);
        mix3(t1, [58, 114, 62], smooth(0.55, 0.95, bud) * 0.22, t1);
        const ao = 0.34 + smooth(0.05, 0.55, bud) * 0.66;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = bud * 0.92;
      };
    } else { /* cabbage_leaf */
      strength = 3.0;
      paint = (u, v, o) => {
        const blister = pfbm(u, v, 20, 20, 4);
        const rib = 1 - smooth(0.0, 0.055 * (1 - v * 0.55) + 0.01, Math.abs(u - 0.5));
        const lat = Math.pow(Math.max(0, Math.sin((v * 7.5 - Math.abs(u - 0.5) * 4.2) * TAU)), 7) * (1 - smooth(0.45, 0.5, Math.abs(u - 0.5)));
        const veinH = clamp(rib + lat * 0.48);
        const m = pfbm(u + 0.3, v + 0.2, 5, 5, 3);
        mix3([56, 106, 54], [98, 148, 86], clamp(m * 1.2 + (blister - 0.5) * 0.36), t1);
        /* subtle blue-green glaucous bloom */
        mix3(t1, [104, 142, 118], smooth(0.35, 0.85, m) * 0.28, t1);
        /* pale sage-ivory central rib & side veins */
        mix3(t1, [202, 218, 174], veinH * 0.78, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = blister * 0.5 + veinH * 0.5;
      };
    }

    const { canvas, height } = paintPixels(S, S, paint);
    const glossy = kind === 'cherry' || kind === 'tomato' || kind === 'eggplant' || kind.startsWith('pepper');
    const waxy = kind === 'apple' || kind === 'orange' || kind === 'lemon' || kind === 'corn_cob';
    const fuzzy = kind === 'peach' || kind === 'broccoli';
    for (let i = 0; i < S * S; i++) {
      const h = clamp(height[i], 0, 1);
      rough[i] = glossy ? lerp(0.28, 0.14, h)
        : waxy ? lerp(0.46, 0.22, h)
        : fuzzy ? lerp(0.92, 0.72, h)
        : kind === 'pumpkin' ? lerp(0.64, 0.34, h)
        : kind === 'cabbage_leaf' ? lerp(0.68, 0.42, h)
        : lerp(0.76, 0.48, h);
    }
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, strength), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}

/* ---------- photorealistic 768px/512px fungi / mushroom PBR textures ---------- */
function fungusTexture(kind) {
  return cached('fungi-' + kind, () => {
    const hi = kind === 'amanita_cap' || kind === 'stipe_white' || kind === 'gills_cream';
    const S = hi ? 768 : 512, rough = new Float32Array(S * S);
    const t1 = [0, 0, 0], vr = [0, 0, 0];
    let strength = 2.6, paint;

    if (kind === 'amanita_cap') {
      /* real Amanita muscaria: satin vermilion-scarlet dome warming to vivid orange-amber rim with radial fibrils & crisp pectinate margin striations */
      strength = 3.6;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 6, 6, 4);
        const radFib = pfbm(u, v, 92, 5, 3);
        const micro = pfbm(u + 0.31, v + 0.17, 112, 96, 2);
        const stria = Math.pow(Math.sin(u * TAU * 84 + (m - 0.5) * 1.2) * 0.5 + 0.5, 0.72);
        const margin = smooth(0.26, 0.0, v);
        /* rich natural vermilion-scarlet -> orange-red -> warm golden-amber outer edge (never flat plastic crimson) */
        mix3([216, 42, 12], [146, 14, 9], smooth(0.16, 0.88, v + (m - 0.5) * 0.24), t1);
        mix3(t1, [238, 102, 18], margin * (0.48 + stria * 0.42), t1);
        mix3(t1, [242, 158, 42], smooth(0.10, 0.0, v) * (0.45 + stria * 0.55), t1);
        /* subtle organic dark mottling & radial fibrous sheen variation */
        const ao = (1 - margin * (1 - stria) * 0.28) * (0.86 + radFib * 0.22);
        o[0] = clamp(t1[0] * ao, 0, 255); o[1] = clamp(t1[1] * ao, 0, 255); o[2] = clamp(t1[2] * ao, 0, 255);
        o[3] = clamp(0.42 + radFib * 0.34 + (micro - 0.5) * 0.18 + margin * stria * 0.52, 0, 1.2);
      };
    } else if (kind === 'veil_wart') {
      /* crumbly cottony-floccose universal veil warts: warm cream-ivory body, toasted buff-ochre tips & earthy contact shadow base */
      strength = 5.4;
      paint = (u, v, o) => {
        const floc = pfbm(u, v, 14, 14, 4);
        const crag = pfbm(u + 0.41, v + 0.23, 64, 64, 3);
        const grit = pnoise(u * 192, v * 192, 192, 192);
        const h = clamp(floc * 0.52 + crag * 0.34 + grit * 0.22);
        mix3([214, 206, 188], [242, 236, 220], clamp(h * 1.25 - 0.15), t1);
        /* toasted warm buff-tan crest tips & dirty crevice shading at base */
        mix3(t1, [176, 142, 96], smooth(0.54, 0.94, v + (floc - 0.5) * 0.35) * 0.68, t1);
        mix3(t1, [96, 76, 56], smooth(0.24, 0.0, v) * 0.62, t1);
        const ao = 0.68 + smooth(0.15, 0.72, h) * 0.36;
        o[0] = clamp(t1[0] * ao, 0, 255); o[1] = clamp(t1[1] * ao, 0, 255); o[2] = clamp(t1[2] * ao, 0, 255);
        o[3] = h;
      };
    } else if (kind === 'annulus_skirt') {
      /* delicate hanging tissue-papery pleated skirt annulus: fine vertical striae, warm cream body & ochraceous tattered lower margin */
      strength = 4.4;
      paint = (u, v, o) => {
        const pleat = Math.pow(Math.sin(u * TAU * 36) * 0.5 + 0.5, 0.75);
        const fib = pfbm(u, v, 56, 10, 3);
        const speck = smooth(0.68, 0.84, pfbm(u + 0.23, v + 0.61, 32, 32, 3));
        mix3([206, 196, 172], [238, 232, 214], clamp(pleat * 0.72 + fib * 0.35), t1);
        /* warm buff-ochre lower fringe with tiny brownish tattered veil flecks */
        const edge = smooth(0.62, 0.98, v);
        mix3(t1, [196, 168, 118], edge * 0.68, t1);
        mix3(t1, [112, 82, 48], edge * speck * 0.72, t1);
        const ao = 0.76 + pleat * 0.24;
        o[0] = clamp(t1[0] * ao, 0, 255); o[1] = clamp(t1[1] * ao, 0, 255); o[2] = clamp(t1[2] * ao, 0, 255);
        o[3] = pleat * 0.68 + fib * 0.32;
      };
    } else if (kind === 'boletus_cap') {
      /* real Boletus edulis: velvety-waxy warm chestnut-mahogany bun with thin pale-cream rim */
      strength = 2.6;
      paint = (u, v, o) => {
        const m = pfbm(u, v, 5, 5, 4), leather = pfbm(u + 0.4, v + 0.2, 36, 36, 3);
        const rim = smooth(0.13, 0.0, v);
        mix3([102, 58, 26], [52, 26, 12], smooth(0.12, 0.88, v + (m - 0.5) * 0.32), t1);
        mix3(t1, [146, 98, 54], smooth(0.55, 0.85, leather) * 0.28, t1);
        mix3(t1, [208, 186, 142], rim * 0.76, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = leather * 0.55 + m * 0.25;
      };
    } else if (kind === 'chanterelle') {
      /* real Cantharellus cibarius: dry matte velvety apricot-egg-yolk surface */
      strength = 2.2;
      paint = (u, v, o) => {
        const flow = pfbm(u, v, 28, 4, 3), m = pfbm(u + 0.2, v, 6, 6, 3);
        mix3([190, 98, 12], [232, 158, 28], clamp(0.32 + m * 0.55 + (1 - v) * 0.18), t1);
        mix3(t1, [154, 72, 10], smooth(0.58, 0.9, flow) * 0.3, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = flow * 0.4 + m * 0.25;
      };
    } else if (kind === 'shiitake_cap') {
      const vor = makeVoronoi(9, 9, 733);
      strength = 4.8;
      paint = (u, v, o) => {
        const wu = u + (pfbm(u, v, 6, 6, 3) - 0.5) * 0.09, wv = v + (pfbm(u + 0.5, v, 6, 6, 3) - 0.5) * 0.09;
        vor(wu, wv, vr);
        const crack = 1 - smooth(0.014, 0.1, vr[1] - vr[0]);
        const fiber = pfbm(u, v, 48, 10, 3), m = pfbm(u, v, 6, 6, 4);
        mix3([48, 26, 15], [104, 62, 34], clamp(m * 1.4 - 0.2 + (fiber - 0.5) * 0.4), t1);
        const crackVis = crack * smooth(0.3, 0.8, v) * smooth(0.4, 0.82, vr[2]);
        mix3(t1, [196, 174, 138], crackVis * 0.72, t1);
        const rimScale = smooth(0.24, 0.03, v) * smooth(0.68, 0.86, pfbm(u, v, 28, 18, 2));
        mix3(t1, [196, 178, 146], rimScale * 0.58, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = (1 - crackVis * 0.75) * (0.55 + fiber * 0.34) + rimScale * 0.22;
      };
    } else if (kind === 'oyster_cap') {
      /* real Pleurotus ostreatus: silky slate-blue-grey / charcoal-taupe transitioning to pearl-beige margin */
      strength = 2.2;
      paint = (u, v, o) => {
        const fibril = pfbm(u, v, 56, 5, 3), m = pfbm(u + 0.3, v, 5, 5, 3);
        mix3([72, 72, 78], [164, 158, 150], smooth(0.02, 0.9, (1 - v) * 0.65 + m * 0.42), t1);
        mix3(t1, [48, 48, 56], smooth(0.52, 1.0, v) * 0.62, t1);
        mix3(t1, [196, 190, 178], smooth(0.14, 0.0, v) * 0.55, t1);
        const k = 0.88 + fibril * 0.22;
        o[0] = clamp(t1[0] * k, 0, 255); o[1] = clamp(t1[1] * k, 0, 255); o[2] = clamp(t1[2] * k, 0, 255);
        o[3] = fibril * 0.5 + m * 0.22;
      };
    } else if (kind === 'morel_cap') {
      const vor = makeVoronoi(12, 16, 881);
      strength = 7.2;
      paint = (u, v, o) => {
        const wu = u + (pfbm(u, v, 8, 8, 3) - 0.5) * 0.09;
        const wv = v + (pfbm(u + 0.3, v + 0.6, 8, 8, 3) - 0.5) * 0.09;
        vor(wu, wv, vr);
        /* sinuous honeycomb ridge vs deep recessed dark pit */
        const ridge = 1 - smooth(0.03, 0.28, vr[1] - vr[0]);
        const grain = pfbm(u, v, 48, 48, 2);
        const pit = smooth(0.0, 0.55, vr[0]);
        const h = clamp(ridge * 0.85 + grain * 0.22 - (1 - ridge) * 0.25);
        mix3([46, 32, 20], [186, 146, 92], clamp(ridge * 0.9 + pit * 0.15 + (grain - 0.5) * 0.25), t1);
        mix3(t1, [224, 194, 138], smooth(0.65, 0.95, ridge) * 0.55, t1);
        const ao = 0.38 + smooth(0.08, 0.65, h) * 0.62;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = h;
      };
    } else if (kind === 'gills_cream' || kind === 'gills_gold' || kind === 'gills_dark') {
      strength = 6.2;
      const base = kind === 'gills_gold' ? [232, 168, 38] : kind === 'gills_dark' ? [126, 92, 68] : [230, 222, 200];
      const deep = kind === 'gills_gold' ? [146, 82, 14] : kind === 'gills_dark' ? [48, 32, 22] : [76, 64, 48];
      paint = (u, v, o) => {
        const g1 = Math.pow(Math.abs(Math.sin(u * TAU * 56)), 0.48);
        const g2 = Math.pow(Math.abs(Math.sin(u * TAU * 112 + 0.5)), 0.46) * smooth(0.36, 0.68, v);
        const blade = Math.max(g1, g2 * 0.88);
        const f = pfbm(u, v, 28, 12, 2);
        mix3(deep, base, clamp(blade * 0.88 + 0.12), t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = blade * 0.9 + f * 0.1;
      };
    } else if (kind === 'boletus_pores') {
      const vor = makeVoronoi(46, 46, 619);
      strength = 4.8;
      paint = (u, v, o) => {
        vor(u, v, vr);
        const wall = smooth(0.18, 0.45, vr[0]);
        const m = pfbm(u, v, 6, 6, 3);
        mix3([124, 114, 48], [216, 204, 124], clamp(wall * 0.8 + m * 0.35), t1);
        const ao = 0.42 + wall * 0.58;
        o[0] = t1[0] * ao; o[1] = t1[1] * ao; o[2] = t1[2] * ao;
        o[3] = wall * 0.85;
      };
    } else if (kind === 'stipe_retic') {
      /* real Boletus edulis stipe: fine raised pale white reticulation netting on upper 55% over warm buff-brown stem */
      const vor = makeVoronoi(24, 28, 419);
      strength = 3.6;
      paint = (u, v, o) => {
        const fiber = pfbm(u, v, 48, 6, 3), m = pfbm(u + 0.2, v, 5, 5, 3);
        vor(u, v, vr);
        const net = (1 - smooth(0.015, 0.1, vr[1] - vr[0])) * smooth(0.38, 0.72, v);
        mix3([166, 134, 98], [224, 206, 174], clamp(m * 0.9 + (fiber - 0.5) * 0.3), t1);
        mix3(t1, [88, 62, 38], smooth(0.24, 0.0, v) * 0.78, t1);
        mix3(t1, [244, 238, 224], net * 0.82, t1);
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = fiber * 0.4 + net * 0.65;
      };
    } else if (kind === 'moss') {
      /* ultra-fine velvety woodland moss & dark humus with micro-frond depth */
      strength = 3.4;
      paint = (u, v, o) => {
        const patch = pfbm(u, v, 5, 5, 4);
        const mid = pfbm(u + 0.31, v + 0.17, 28, 28, 3);
        const fine = pfbm(u + 0.71, v + 0.43, 112, 112, 2);
        const humus = smooth(0.52, 0.78, pfbm(u + 0.12, v + 0.63, 7, 7, 3));
        mix3([24, 44, 14], [66, 98, 24], clamp(patch * 0.85 + mid * 0.55 - 0.15), t1);
        mix3(t1, [92, 120, 32], smooth(0.58, 0.9, fine * mid) * 0.52, t1);
        mix3(t1, [38, 28, 18], humus * 0.82, t1);
        const micro = 0.58 + fine * 0.58;
        o[0] = clamp(t1[0] * micro, 0, 255);
        o[1] = clamp(t1[1] * micro, 0, 255);
        o[2] = clamp(t1[2] * micro, 0, 255);
        o[3] = mid * 0.42 + fine * 0.68 - humus * 0.25;
      };
    } else { /* stipe_white: floccose fibrous warm ivory stem with horizontal shaggy veil bands & earthy soil-stained base */
      strength = 3.8;
      paint = (u, v, o) => {
        const fiber = pfbm(u, v, 84, 6, 3);
        const band = pfbm(u + 0.25, v, 10, 34, 3);
        const floc = smooth(0.56, 0.8, pfbm(u + 0.6, v + 0.2, 18, 26, 3)) * smooth(0.65, 0.12, v);
        const k = 0.86 + (fiber - 0.5) * 0.28 + (band - 0.5) * 0.18;
        t1[0] = 220 * k; t1[1] = 213 * k; t1[2] = 198 * k;
        /* warm pale buff fibrous scales & dirty woodland humus staining climbing the lower stem */
        mix3(t1, [190, 174, 146], floc * 0.55, t1);
        mix3(t1, [82, 62, 42], smooth(0.26, 0.0, v + (fiber - 0.5) * 0.1) * 0.78, t1);
        o[0] = clamp(t1[0], 0, 255); o[1] = clamp(t1[1], 0, 255); o[2] = clamp(t1[2], 0, 255);
        o[3] = clamp(fiber * 0.55 + band * 0.28 + floc * 0.35, 0, 1.2);
      };
    }

    const { canvas, height } = paintPixels(S, S, paint);
    const moist = kind === 'amanita_cap';
    const satin = kind === 'boletus_cap' || kind === 'oyster_cap';
    const matte = kind === 'morel_cap' || kind === 'moss' || kind === 'veil_wart' || kind === 'stipe_white' || kind === 'annulus_skirt';
    for (let i = 0; i < S * S; i++) {
      const h = clamp(height[i], 0, 1.1);
      rough[i] = moist ? lerp(0.52, 0.24, h)
        : satin ? lerp(0.62, 0.38, h)
        : matte ? lerp(0.98, 0.80, h)
        : lerp(0.86, 0.62, h);
    }
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, strength), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}
