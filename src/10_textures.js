/* All textures are painted at runtime: no image files. */
const TEX = new Map();
const cached = (key, fn) => { if (!TEX.has(key)) TEX.set(key, fn()); return TEX.get(key); };
let MAX_ANISO = 8;

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function toTex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = MAX_ANISO;
  return t;
}

function normalFromHeight(height, w, h, strength) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w, yp = ((y + 1) % h) * w, yo = y * w;
    for (let x = 0; x < w; x++) {
      const dx = (height[yo + ((x + 1) % w)] - height[yo + ((x - 1 + w) % w)]) * strength;
      const dy = (height[yp + x] - height[ym + x]) * strength;
      const l = Math.hypot(dx, dy, 1), i = (yo + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255;
      d[i + 1] = (dy / l * 0.5 + 0.5) * 255;
      d[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/* fn(u, v, out) writes out = [r,g,b,height] */
function paintPixels(w, h, fn) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const height = new Float32Array(w * h), out = [0, 0, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      fn(x / w, y / h, out);
      const i = (y * w + x) * 4;
      d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = 255;
      height[y * w + x] = out[3];
    }
  }
  g.putImageData(img, 0, 0);
  return { canvas: c, ctx: g, height };
}
const mix3 = (a, b, t, out) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };

function roughFromArray(arr, w, h, repeat = false) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  for (let i = 0; i < w * h; i++) {
    const v = clamp(arr[i], 0.04, 1) * 255;
    const o = i * 4;
    d[o] = v; d[o + 1] = v; d[o + 2] = v; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return toTex(c, { srgb: false, repeat });
}

/* ---------- leaves: high-res 512px botanical venation (pinnate, palmate, parallel, brassica, cucurbit) ---------- */
function leafTexture(kind) {
  return cached('leaf-' + kind, () => {
    const W = 512, H = 512, rng = makeRng(kind.length * 771 + 19);
    const rough = new Float32Array(W * H);
    const { canvas, ctx: g } = paintPixels(W, H, (u, v, o) => {
      const n = pfbm(u, v, 5, 8, 4), f = pfbm(u + 0.37, v + 0.11, 44, 56, 3);
      const cell = pfbm(u + 0.13, v + 0.71, 112, 128, 2);
      const edge = smooth(0.36, 0.5, Math.abs(u - 0.5));
      const k = 0.8 + (n - 0.5) * 0.36 + (f - 0.5) * 0.18 + (cell - 0.5) * 0.09;
      if (kind === 'brassica') {
        /* waxy blue-green glaucous lamina base for cabbage/broccoli */
        o[0] = clamp(188 * k, 0, 255);
        o[1] = clamp(218 * k, 0, 255);
        o[2] = clamp(192 * k, 0, 255);
      } else {
        o[0] = clamp(214 * k + edge * 12, 0, 255);
        o[1] = clamp(224 * k - edge * 4, 0, 255);
        o[2] = clamp(192 * k - edge * 18, 0, 255);
      }
      o[3] = 0;
    });
    const hc = makeCanvas(W, H), hg = hc.getContext('2d');
    hg.fillStyle = '#767676'; hg.fillRect(0, 0, W, H);
    const vein = (pts, w0, w1, alpha, col = '246,250,206') => {
      const [p0, p1, p2] = pts;
      const N = 18;
      let px = p0[0], py = p0[1];
      for (let i = 1; i <= N; i++) {
        const t = i / N, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
        const x = a * p0[0] + b * p1[0] + c * p2[0], y = a * p0[1] + b * p1[1] + c * p2[1];
        const lw = lerp(w0, w1, t);
        g.strokeStyle = `rgba(${col},${alpha * (1 - t * 0.38)})`;
        g.lineWidth = lw; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        hg.strokeStyle = `rgba(255,255,255,${0.84 * alpha})`;
        hg.lineWidth = lw * 1.65; hg.lineCap = 'round';
        hg.beginPath(); hg.moveTo(px, py); hg.lineTo(x, y); hg.stroke();
        px = x; py = y;
      }
    };
    const cx = W * 0.5;
    if (kind === 'parallel') {
      for (let i = -14; i <= 14; i++) {
        const x = cx + i * 16.5 + rng.jit(2);
        vein([[cx + i * 3.5, H], [x, H * 0.55], [cx + i * 2.2, 0]], i === 0 ? 11 : 2.2, 0.85, i === 0 ? 0.9 : 0.38);
      }
    } else if (kind === 'palmate' || kind === 'cucurbit') {
      const base = [cx, H * 0.87];
      const rays = kind === 'cucurbit'
        ? [[0, 0.98], [-44, 0.88], [44, 0.88], [-92, 0.72], [92, 0.72], [-132, 0.44], [132, 0.44]]
        : [[0, 0.99], [-50, 0.86], [50, 0.86], [-112, 0.62], [112, 0.62]];
      rays.forEach(([ang, rr]) => {
        const a = ang * DEG, cy = H * 0.6;
        const tip = [cx + Math.sin(a) * rr * 245, cy - Math.cos(a) * rr * H * 0.58];
        const mid = [lerp(base[0], tip[0], 0.48), lerp(base[1], tip[1], 0.52)];
        vein([base, mid, tip], 12, 1.3, 0.9);
        for (let k = 1; k < 7; k++) {
          const t = k / 7.2, bx = lerp(base[0], tip[0], t), by = lerp(base[1], tip[1], t);
          [-1, 1].forEach((s) => {
            const q = a + s * 0.78;
            const span = (1 - t * 0.4) * 78;
            vein([[bx, by], [bx + Math.sin(q) * span * 0.48, by - Math.cos(q) * span * 0.48], [bx + Math.sin(q) * span, by - Math.cos(q) * span]], 3.2, 0.6, 0.48);
          });
        }
      });
    } else if (kind === 'brassica') {
      /* real Brassica oleracea (cabbage/broccoli): thick fleshy ivory central rib + curved branching lateral veins + organic tertiary anastomosing web */
      const col = '238,244,212';
      vein([[cx, H], [cx + 3, H * 0.52], [cx, 24]], 24, 2.4, 0.96, col);
      const pairs = 9;
      for (let k = 0; k < pairs; k++) {
        const y0 = H - (k + 0.55) * (H / (pairs + 1.1));
        const arch = 1 - Math.pow(k / pairs, 1.8) * 0.42;
        [-1, 1].forEach((s) => {
          const yy = y0 + (s > 0 ? 14 : -4) + rng.jit(6);
          const x1 = cx + s * 105 * arch, y1 = yy - 28 * arch;
          const x2 = cx + s * 238 * arch, y2 = yy - 118 * arch;
          vein([[cx, yy], [x1, y1], [x2, y2]], lerp(8.5, 3.6, k / pairs), 0.9, 0.8, col);
          /* organic dichotomous forks arching into the ruffled margin */
          for (let j = 0; j < 4; j++) {
            const t = 0.28 + j * 0.2, bx = lerp(cx, x2, t), by = lerp(yy, y2, t * 0.9);
            const dir = j % 2 ? -1 : 1;
            vein([[bx, by], [bx + s * 24, by - (26 + dir * 16)], [bx + s * 56, by - (52 + dir * 24)]], 2.6, 0.6, 0.45, col);
          }
        });
      }
      /* subtle organic reticulated web between ribs */
      g.strokeStyle = 'rgba(226,236,204,0.16)'; g.lineWidth = 1.0;
      hg.strokeStyle = 'rgba(235,235,235,0.28)'; hg.lineWidth = 1.4;
      for (let i = 0; i < 220; i++) {
        const x = rng.range(24, W - 24), y = rng.range(24, H - 24), a = rng() * TAU, l = rng.range(16, 44);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rng.jit(6), y + Math.sin(a) * l * 0.5 + rng.jit(6), x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hg.stroke();
      }
    } else {
      /* classic dicot reticulate venation with anastomosing arched secondary veins & tertiary web */
      vein([[cx, H], [cx + 4, H * 0.5], [cx, 6]], 14, 1.6, 0.92);
      const n = 12;
      for (let k = 0; k < n; k++) {
        const y0 = H - (k + 0.65) * (H / (n + 1.1));
        [-1, 1].forEach((s) => {
          const yy = y0 + (s > 0 ? 10 : 0) + rng.jit(5);
          const sp = 1 - Math.pow(k / n, 2) * 0.5;
          vein([[cx, yy], [cx + s * 124 * sp, yy - 24], [cx + s * 246 * sp, yy - 92 * sp]], 4.8, 0.7, 0.66);
          for (let j = 0; j < 5; j++) {
            const t = 0.16 + j * 0.19, bx = cx + s * 228 * sp * t, by = yy - 72 * sp * t * t - 14 * t;
            vein([[bx, by], [bx + s * 16, by - 18], [bx + s * rng.range(6, 36), by - 40]], 1.8, 0.5, 0.32);
          }
        });
      }
      g.strokeStyle = 'rgba(220,232,185,0.13)'; g.lineWidth = 0.9;
      hg.strokeStyle = 'rgba(232,232,232,0.24)'; hg.lineWidth = 1.2;
      for (let i = 0; i < 180; i++) {
        const x = rng.range(24, W - 24), y = rng.range(24, H - 24), a = rng() * TAU, l = rng.range(16, 40);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hg.stroke();
      }
    }
    /* subtle natural blemishes / tiny organic chlorophyll freckles */
    for (let i = 0; i < 38; i++) {
      const x = rng() * W, y = rng() * H, r = rng.range(1.4, 7);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(116,78,24,0.36)'); grd.addColorStop(1, 'rgba(165,126,48,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    const hd = hg.getImageData(0, 0, W, H).data, height = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const u = (i % W) / W, v = Math.floor(i / W) / H;
      const vn = hd[i * 4] / 255;
      const blister = kind === 'brassica' ? pfbm(u, v, 18, 18, 4) * 0.45 : 0;
      const micro = pfbm(u, v, 36, 48, 2);
      height[i] = vn * 0.95 + blister + micro * 0.3;
      rough[i] = kind === 'brassica'
        ? clamp(0.56 + (micro - 0.5) * 0.14 - smooth(0.55, 0.95, vn) * 0.14, 0.36, 0.78)
        : clamp(0.42 + smooth(0.48, 0.9, vn) * 0.28 + (micro - 0.5) * 0.14, 0.3, 0.85);
    }
    return {
      map: toTex(canvas),
      normal: toTex(normalFromHeight(height, W, H, kind === 'brassica' ? 3.2 : 2.6), { srgb: false }),
      rough: roughFromArray(rough, W, H),
    };
  });
}

/* ---------- petals (now with delicate micro-pleated normal & velvety roughness) ---------- */
function petalTexture(key, stops, veinColor = 'rgba(120,20,40,0.18)') {
  return cached('petal-' + key, () => {
    const W = 192, H = 256, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(key.length * 97);
    const gr = g.createLinearGradient(0, H, 0, 0);
    stops.forEach(([t, col]) => gr.addColorStop(t, col));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const hc = makeCanvas(W, H), hg = hc.getContext('2d');
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
    for (let i = 0; i < 48; i++) {
      const x = rng.range(4, W - 4), lw = rng.range(0.5, 1.8), mx = x + rng.jit(14), ex = x + rng.jit(10), ey = rng.range(0, H * 0.28);
      g.strokeStyle = veinColor; g.lineWidth = lw;
      g.beginPath(); g.moveTo(W / 2 + (x - W / 2) * 0.12, H); g.quadraticCurveTo(mx, H * 0.55, ex, ey); g.stroke();
      hg.strokeStyle = 'rgba(255,255,255,0.45)'; hg.lineWidth = lw * 1.8;
      hg.beginPath(); hg.moveTo(W / 2 + (x - W / 2) * 0.12, H); hg.quadraticCurveTo(mx, H * 0.55, ex, ey); hg.stroke();
    }
    for (let i = 0; i < 950; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.045)';
      g.fillRect(rng() * W, rng() * H, 2, 2);
    }
    const hd = hg.getImageData(0, 0, W, H).data, height = new Float32Array(W * H), rough = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const u = (i % W) / W, v = Math.floor(i / W) / H;
      const pleat = Math.sin((u - 0.5) * 38) * 0.12 * (1 - v * 0.4);
      const cell = pfbm(u, v, 32, 48, 2);
      height[i] = hd[i * 4] / 255 * 0.7 + pleat + cell * 0.2;
      rough[i] = clamp(0.56 + (cell - 0.5) * 0.16 + v * 0.1, 0.45, 0.85);
    }
    return { map: toTex(c), normal: toTex(normalFromHeight(height, W, H, 1.5), { srgb: false }), rough: roughFromArray(rough, W, H) };
  });
}

/* ---------- photorealistic procedural PBR bark (anastomosing ridged fissures, craggy flakes, curvature frosted rims & cavity AO) ---------- */
const texTier = () => (typeof state !== 'undefined' && state.quality) || 'alta';
function barkTexture(kind) {
  return cached('bark-' + kind, () => {
    const hiRes = kind === 'oak' || kind === 'willow' || kind === 'olive' || kind === 'pine' || kind === 'orchard';
    const q = texTier();
    const S = q === 'ultra' ? (hiRes ? 1024 : 768) : q === 'alta' ? (hiRes ? 768 : 512) : 512;
    const rng = makeRng(kind.charCodeAt(0) * 31 + kind.length * 17);
    let paint, strength = 4.2, curvCfg = null;
    const t1 = [0, 0, 0];

    if (kind === 'oak' || kind === 'willow' || kind === 'olive' || kind === 'orchard' || kind === 'citrus' || kind === 'rotten') {
      const cfg = {
        oak:     { dark: [22, 18, 17], mid: [62, 55, 52], light: [108, 100, 96],  fx: 28, fx2: 52, fy: 3, fy2: 7,  horizF: 26, horizStr: 0.32, depth: 1.0,  frost: 0.86, frostCol: [204, 200, 196], chipCol: [148, 104, 76], moss: 0.20, lich: 0.28, str: 5.4, ao: 1.85 },
        willow:  { dark: [26, 20, 16], mid: [74, 63, 52], light: [120, 106, 90],  fx: 24, fx2: 44, fy: 2, fy2: 5,  horizF: 18, horizStr: 0.22, depth: 0.96, frost: 0.56, frostCol: [178, 170, 156], chipCol: [126, 92, 62],  moss: 0.34, lich: 0.26, str: 5.0, ao: 1.70 },
        olive:   { dark: [36, 33, 29], mid: [96, 92, 84], light: [154, 149, 140], fx: 30, fx2: 56, fy: 2, fy2: 5,  horizF: 16, horizStr: 0.14, depth: 0.88, frost: 0.62, frostCol: [208, 204, 196], chipCol: [124, 108, 86], moss: 0.14, lich: 0.42, str: 4.5, ao: 1.55 },
        orchard: { dark: [28, 22, 19], mid: [74, 64, 55], light: [122, 110, 97],  fx: 24, fx2: 46, fy: 5, fy2: 10, horizF: 28, horizStr: 0.42, depth: 0.90, frost: 0.60, frostCol: [188, 182, 172], chipCol: [134, 96, 68],  moss: 0.26, lich: 0.56, str: 4.8, ao: 1.65 },
        citrus:  { dark: [42, 38, 30], mid: [82, 78, 66], light: [118, 114, 98],  fx: 28, fx2: 52, fy: 4, fy2: 8,  horizF: 18, horizStr: 0.16, depth: 0.46, frost: 0.26, frostCol: [164, 160, 146], chipCol: [110, 96, 70],  moss: 0.20, lich: 0.34, str: 3.0, ao: 1.25 },
        rotten:  { dark: [18, 13, 9],  mid: [56, 42, 28], light: [96, 76, 54],    fx: 26, fx2: 48, fy: 3, fy2: 6,  horizF: 22, horizStr: 0.30, depth: 1.0,  frost: 0.34, frostCol: [152, 138, 118], chipCol: [108, 70, 42],  moss: 0.82, lich: 0.24, str: 5.5, ao: 1.85 },
      }[kind];
      strength = cfg.str;
      curvCfg = { frost: cfg.frost, frostCol: cfg.frostCol, aoStr: cfg.ao };
      const fx = cfg.fx, fx2 = cfg.fx2, fy = cfg.fy, fy2 = cfg.fy2, hf = cfg.horizF;
      paint = (u, v, o) => {
        /* subtle organic vertical meander (zero shear so U & V tile 100% seamlessly) */
        const wx = (pfbm(u, v, 8, 3, 3) - 0.5) * 0.036 + (pfbm(u + 0.31, v + 0.17, 20, 8, 2) - 0.5) * 0.01;
        const wy = (pfbm(u + 0.53, v + 0.29, 10, 6, 3) - 0.5) * 0.022;
        const wu = u + wx, wv = v + wy;
        /* pure anisotropic multi-octave vertical ridge fBm (no contour-line U-loops!) */
        const vMain = pfbm(wu, wv, fx, fy, 4);
        const vSub = pfbm(wu + 0.37, wv + 0.53, fx2, fy2, 3);
        const vField = vMain * 0.68 + vSub * 0.32;
        const rawRidge = smooth(0.26, 0.58, vField);
        const ridge = lerp(1.0, rawRidge, cfg.depth);
        /* staggered horizontal transverse bark fractures breaking tall ridges into stacked flaky blocks */
        const rPhase = pnoise(wu * fx, wv * 2, fx, 2) * 0.32;
        const hField = pfbm(wu + 0.19, wv + rPhase, 20, hf, 3);
        const horiz = smooth(0.24, 0.46, hField);
        const plateH = ridge * (1 - cfg.horizStr + cfg.horizStr * horiz);
        /* tiered flaky delamination + crisp high-frequency craggy bark grain */
        const flake = pfbm(wu + 0.41, wv + 0.13, 56, 40, 3);
        const stepFlake = Math.floor(flake * 4.5) / 4.5 * 0.42 + flake * 0.58;
        const crag = pfbm(u + 0.73, v + 0.29, 120, 96, 2);
        const fiber = pnoise(wu * 184, wv * 44, 184, 44);
        const grit = pnoise(u * 248, v * 248, 248, 248);
        const h = clamp(
          plateH * (0.58 + stepFlake * 0.32)
          + (crag - 0.5) * 0.28 * (0.30 + 0.70 * plateH)
          + (fiber - 0.5) * 0.13
          + (grit - 0.5) * 0.12,
          0, 1.25
        );
        const tone = clamp(plateH * 0.76 + (stepFlake - 0.44) * 0.44 + (crag - 0.5) * 0.34 + (grit - 0.5) * 0.20);
        if (tone < 0.45) mix3(cfg.dark, cfg.mid, tone / 0.45, t1);
        else mix3(cfg.mid, cfg.light, (tone - 0.45) / 0.55, t1);
        /* occasional tiny warm inner-bark chips exposed where outer scales broke away */
        const chipSpot = smooth(0.76, 0.87, pfbm(u + 0.61, v + 0.83, 28, 22, 3)) * smooth(0.42, 0.78, ridge);
        mix3(t1, cfg.chipCol, chipSpot * 0.62, t1);
        /* subtle warm umber depth inside deep vertical fissures */
        const inFiss = (1 - rawRidge) * smooth(0.32, 0.75, flake) * cfg.depth;
        mix3(t1, [54, 36, 24], inFiss * 0.34, t1);
        /* understated crusty lichen colonies on weathered outer plates */
        const lichPatch = smooth(0.68, 0.81, pfbm(u + 0.21, v + 0.67, 8, 8, 4)) * smooth(0.45, 0.8, ridge) * cfg.lich;
        mix3(t1, [142, 148, 132], lichPatch * 0.48, t1);
        /* realistic damp crevice moss (only strong on decaying logs) */
        const mossPatch = smooth(kind === 'rotten' ? 0.44 : 0.68, 0.82, pfbm(u + 0.77, v + 0.14, 5, 5, 4)) * cfg.moss;
        const mossInCrevice = mossPatch * lerp(1.0, 0.28, rawRidge);
        mix3(t1, kind === 'rotten' ? [46, 82, 26] : [58, 76, 34], mossInCrevice * 0.70, t1);
        o[0] = clamp(t1[0], 0, 255);
        o[1] = clamp(t1[1], 0, 255);
        o[2] = clamp(t1[2], 0, 255);
        o[3] = h + lichPatch * 0.05 + mossInCrevice * 0.08;
      };
    } else if (kind === 'pine') {
      /* authentic Pinus pinea bark: exfoliating flaky ash-grey plates over deep warm cinnamon-terracotta fissures (zero U-loops) */
      strength = 5.4;
      curvCfg = { frost: 0.56, frostCol: [188, 178, 168], aoStr: 1.60 };
      paint = (u, v, o) => {
        const wx = (pfbm(u, v, 7, 4, 3) - 0.5) * 0.045;
        const wy = (pfbm(u + 0.43, v + 0.19, 7, 5, 3) - 0.5) * 0.038;
        const wu = u + wx, wv = v + wy;
        const pMain = pfbm(wu, wv, 14, 5, 4);
        const pSub = pfbm(wu + 0.37, wv + 0.59, 28, 12, 3);
        const pField = pMain * 0.70 + pSub * 0.30;
        const plate = smooth(0.32, 0.58, pField);
        const hField = pfbm(wu + 0.23, wv + 0.11, 14, 18, 3);
        const horiz = smooth(0.24, 0.46, hField);
        const flake = pfbm(wu + 0.17, wv + 0.53, 44, 36, 4);
        const layer = Math.floor(flake * 5) / 5 * 0.54 + flake * 0.46;
        const crag = pfbm(u + 0.71, v + 0.31, 116, 96, 2);
        const grit = pnoise(u * 232, v * 232, 232, 232);
        const plateMask = plate * (0.72 + 0.28 * horiz);
        const h = clamp(plateMask * (0.56 + layer * 0.36) + (crag - 0.5) * 0.24 + (grit - 0.5) * 0.09, 0, 1.25);
        /* rich cinnamon-terracotta inner fissures -> sienna peeling edge -> weathered ash-grey outer crust */
        const fisMix = smooth(0.18, 0.48, pField * 0.7 + flake * 0.35);
        const fisR = lerp(46, 134, fisMix);
        const fisG = lerp(24, 62, fisMix);
        const fisB = lerp(16, 34, fisMix);
        mix3([148, 78, 46], [176, 114, 78], clamp(layer * 0.8 + (crag - 0.5) * 0.35), t1);
        const weather = smooth(0.30, 0.68, pfbm(u + 0.31, v + 0.64, 8, 8, 3) + (layer - 0.42) * 0.55) * plateMask;
        mix3(t1, [118, 108, 104], weather * 0.84, t1);
        mix3(t1, [152, 144, 138], smooth(0.58, 0.84, layer) * weather * 0.50, t1);
        t1[0] = lerp(fisR, t1[0], plate);
        t1[1] = lerp(fisG, t1[1], plate);
        t1[2] = lerp(fisB, t1[2], plate);
        o[0] = clamp(t1[0], 0, 255); o[1] = clamp(t1[1], 0, 255); o[2] = clamp(t1[2], 0, 255); o[3] = h;
      };
    } else if (kind === 'birch') {
      /* chalky white papery Betula bark with horizontal curling strips & amber-tan underbark */
      strength = 2.8;
      paint = (u, v, o) => {
        const n = pfbm(u, v, 6, 6, 4), band = pfbm(u, v, 3, 46, 3), grain = pfbm(u, v, 84, 48, 2);
        const peel = smooth(0.68, 0.82, pfbm(u + 0.2, v + 0.4, 4, 22, 3));
        mix3([188, 184, 174], [238, 235, 226], clamp(n * 1.6 - 0.3), t1);
        mix3(t1, [178, 134, 96], peel * 0.78, t1);
        mix3(t1, [156, 136, 116], smooth(0.58, 0.76, band) * 0.42, t1);
        const k = 0.92 + grain * 0.14;
        o[0] = clamp(t1[0] * k, 0, 255); o[1] = clamp(t1[1] * k, 0, 255); o[2] = clamp(t1[2] * k, 0, 255);
        o[3] = 0.55 + band * 0.28 + grain * 0.12 - peel * 0.28;
      };
    } else if (kind === 'cherry') {
      /* satiny coppery-mahogany Prunus bark with crisp horizontal lenticel bands */
      strength = 3.2;
      paint = (u, v, o) => {
        const n = pfbm(u, v, 6, 8, 4), band = pfbm(u, v, 3, 56, 3), grain = pfbm(u, v, 84, 48, 2);
        mix3([56, 34, 28], [122, 82, 66], clamp(n * 1.8 - 0.4), t1);
        mix3(t1, [146, 134, 128], smooth(0.58, 0.74, pfbm(u + 0.6, v, 4, 5, 4)) * 0.52, t1);
        const k = 0.85 + grain * 0.3;
        o[0] = clamp(t1[0] * k, 0, 255); o[1] = clamp(t1[1] * k, 0, 255); o[2] = clamp(t1[2] * k, 0, 255);
        o[3] = band * 0.55 + grain * 0.22;
      };
    } else if (kind === 'fig') {
      /* smooth ash-grey Ficus carica elephant-skin bark with vertical sinews & horizontal leaf-scar rings */
      strength = 2.8;
      paint = (u, v, o) => {
        const sinew = pfbm(u, v, 9, 2, 4), m = pfbm(u + 0.3, v + 0.5, 6, 6, 4);
        const grain = pfbm(u, v, 72, 72, 2);
        const ring = Math.pow(Math.abs(Math.sin(v * TAU * 7 + (m - 0.5) * 1.4)), 14);
        mix3([98, 94, 86], [174, 168, 156], clamp(sinew * 0.85 + m * 0.45 - 0.15), t1);
        mix3(t1, [146, 156, 132], smooth(0.62, 0.76, pfbm(u + 0.18, v + 0.72, 5, 5, 4)) * 0.48, t1);
        mix3(t1, [74, 70, 64], ring * 0.45, t1);
        const k = 0.88 + grain * 0.22;
        o[0] = clamp(t1[0] * k, 0, 255); o[1] = clamp(t1[1] * k, 0, 255); o[2] = clamp(t1[2] * k, 0, 255);
        o[3] = sinew * 0.5 + grain * 0.25 - ring * 0.28;
      };
    } else if (kind === 'fiber') {
      strength = 4.6;
      paint = (u, v, o) => {
        const s = pfbm(u, v, 108, 6, 3), n = pfbm(u, v, 8, 8, 4), f = pfbm(u + 0.2, v, 144, 18, 2);
        const h = clamp(s * 0.75 + f * 0.35);
        const ao = smooth(0.08, 0.48, h) * 0.55 + 0.45;
        mix3([48, 34, 20], [154, 122, 82], clamp(s * 1.7 - 0.45 + (n - 0.5) * 0.6), t1);
        o[0] = clamp(t1[0] * ao, 0, 255); o[1] = clamp(t1[1] * ao, 0, 255); o[2] = clamp(t1[2] * ao, 0, 255); o[3] = h;
      };
    } else if (kind === 'cane') {
      strength = 1.2;
      paint = (u, v, o) => {
        const s = pfbm(u, v, 96, 2, 2), n = pfbm(u, v, 4, 8, 4);
        const k = 0.9 + (s - 0.5) * 0.25 + (n - 0.5) * 0.3;
        o[0] = clamp(225 * k, 0, 255); o[1] = clamp(228 * k, 0, 255); o[2] = clamp(205 * k, 0, 255); o[3] = s * 0.4;
      };
    } else { /* smooth (maple, etc.) with fine vertical hairline fissures & pale lichen */
      strength = 3.2;
      curvCfg = { frost: 0.34, frostCol: [182, 178, 170], aoStr: 1.25 };
      paint = (u, v, o) => {
        const wu = u + (pfbm(u, v, 6, 4, 3) - 0.5) * 0.04;
        const cA = Math.abs(pnoise(wu * 20, v * 4, 20, 4) * 2 - 1);
        const jagged = (pfbm(wu + 0.2, v + 0.5, 48, 32, 2) - 0.5) * 0.22;
        const crack = smooth(0.015, 0.22, cA + jagged * 0.5);
        const n = pfbm(u, v, 6, 8, 4), grain = pfbm(u, v, 72, 96, 3);
        const h = clamp(0.42 + crack * 0.36 + (grain - 0.5) * 0.24 + (n - 0.5) * 0.14, 0, 1.15);
        mix3([74, 66, 56], [148, 140, 126], clamp(n * 1.5 - 0.28 + (crack - 0.5) * 0.25), t1);
        mix3(t1, [126, 134, 112], smooth(0.62, 0.78, pfbm(u + 0.4, v + 0.2, 6, 6, 4)) * 0.54, t1);
        const k = 0.86 + grain * 0.28;
        o[0] = clamp(t1[0] * k, 0, 255); o[1] = clamp(t1[1] * k, 0, 255); o[2] = clamp(t1[2] * k, 0, 255); o[3] = h;
      };
    }
    const { canvas, ctx: g, height } = paintPixels(S, S, paint);
    const scaleS = S / 512;
    if (kind === 'birch' || kind === 'cherry') {
      const dash = (x, y, w, h, col, dh) => {
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
          g.fillStyle = col; g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, TAU); g.fill();
        }
        for (let yy = Math.floor(y - h); yy <= y + h; yy++) for (let xx = Math.floor(x - w); xx <= x + w; xx++) {
          if (((xx - x) / w) ** 2 + ((yy - y) / h) ** 2 <= 1) height[((yy + S) % S) * S + ((xx + S) % S)] += dh;
        }
      };
      if (kind === 'birch') {
        for (let i = 0; i < 620; i++) dash(rng() * S, rng() * S, rng.range(3, 28) * scaleS, rng.range(0.7, 2.5) * scaleS, `rgba(42,34,28,${rng.range(0.4, 0.9)})`, -0.34);
        for (let i = 0; i < 9; i++) {
          const x = rng() * S, y = rng() * S;
          for (let k = 0; k < 56; k++) {
            const t = rng.jit(1);
            dash(x + t * 50 * scaleS, y + Math.abs(t) * 20 * scaleS + rng.jit(10), rng.range(3, 14) * scaleS, rng.range(1.5, 6) * scaleS, `rgba(22,18,16,${rng.range(0.65, 0.96)})`, -0.18);
          }
        }
      } else {
        for (let i = 0; i < 380; i++) {
          const x = rng() * S, y = rng() * S, w = rng.range(5, 24) * scaleS;
          dash(x, y, w, rng.range(1.4, 3.4) * scaleS, `rgba(196,144,104,${rng.range(0.5, 0.88)})`, 0.42);
          dash(x, y + 3.5 * scaleS, w * 0.9, 1.2 * scaleS, 'rgba(32,16,14,0.65)', -0.25);
        }
      }
    } else if (kind === 'fig' || kind === 'orchard') {
      const nDash = kind === 'fig' ? 160 : 220;
      for (let i = 0; i < nDash; i++) {
        const x = rng() * S, y = rng() * S, w = rng.range(kind === 'fig' ? 14 : 4, kind === 'fig' ? 48 : 14) * scaleS, h = rng.range(1.0, 2.2) * scaleS;
        const col = kind === 'fig' ? `rgba(76,70,64,${rng.range(0.32, 0.62)})` : `rgba(168,154,136,${rng.range(0.28, 0.56)})`;
        for (const ox of [-S, 0, S]) { g.fillStyle = col; g.beginPath(); g.ellipse(x + ox, y, w, h, 0, 0, TAU); g.fill(); }
      }
    }
    /* multi-scale Laplacian curvature pass: crisp frosted edge wear on broken bark flakes + deep cavity AO in fissures */
    if (curvCfg) {
      const img = g.getImageData(0, 0, S, S), d = img.data;
      const { frost, frostCol, aoStr } = curvCfg;
      const r2 = S >= 1024 ? 4 : 3, r3 = S >= 1024 ? 12 : 9;
      for (let y = 0; y < S; y++) {
        const yo = y * S;
        const ym1 = ((y - 1 + S) % S) * S, yp1 = ((y + 1) % S) * S;
        const ym2 = ((y - r2 + S) % S) * S, yp2 = ((y + r2) % S) * S;
        const ym3 = ((y - r3 + S) % S) * S, yp3 = ((y + r3) % S) * S;
        for (let x = 0; x < S; x++) {
          const h0 = height[yo + x];
          const xm1 = (x - 1 + S) % S, xp1 = (x + 1) % S;
          const xm2 = (x - r2 + S) % S, xp2 = (x + r2) % S;
          const xm3 = (x - r3 + S) % S, xp3 = (x + r3) % S;
          const avg1 = (height[yo + xm1] + height[yo + xp1] + height[ym1 + x] + height[yp1 + x]) * 0.25;
          const avg2 = (height[yo + xm2] + height[yo + xp2] + height[ym2 + x] + height[yp2 + x]) * 0.25;
          const avg3 = (height[yo + xm3] + height[yo + xp3] + height[ym3 + x] + height[yp3 + x]) * 0.25;
          const fineCurv = h0 - avg1;
          const medCurv = h0 - avg2;
          const cavity = Math.max(0, avg3 - h0) * aoStr + Math.max(0, -medCurv) * 1.15;
          const ao = clamp(1.0 - cavity, 0.22, 1.02);
          const edgeHi = clamp((Math.max(0, fineCurv) * 5.6 + Math.max(0, medCurv) * 2.3) * smooth(0.24, 0.72, h0), 0, 0.86) * frost;
          const idx = (yo + x) * 4;
          const r = d[idx] * ao, gr = d[idx + 1] * ao, b = d[idx + 2] * ao;
          d[idx]     = clamp(r + (frostCol[0] - r) * edgeHi, 0, 255);
          d[idx + 1] = clamp(gr + (frostCol[1] - gr) * edgeHi, 0, 255);
          d[idx + 2] = clamp(b + (frostCol[2] - b) * edgeHi, 0, 255);
        }
      }
      g.putImageData(img, 0, 0);
    }
    /* paired roughness map: rough dry matte bark (0.85..0.99), subtly satiny on birch/cherry/cane */
    const rough = new Float32Array(S * S);
    const satiny = kind === 'cherry' || kind === 'birch' || kind === 'cane' || kind === 'fig';
    for (let i = 0; i < S * S; i++) {
      const h = clamp(height[i], 0, 1.2);
      rough[i] = satiny ? lerp(0.92, 0.58, smooth(0.1, 0.85, h))
        : kind === 'rotten' ? lerp(0.76, 0.98, smooth(0.15, 0.85, h))
        : lerp(0.99, 0.85, smooth(0.14, 0.9, h));
    }
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, strength), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}

/* ---------- ground: meadow, woodland humus (fungi), tilled garden loam (vegetables), or enchanted midnight moss ---------- */
function groundTexture(theme = 'meadow') {
  return cached('ground-' + theme, () => {
    const q = texTier();
    const S = q === 'ultra' ? 1024 : q === 'alta' ? 768 : 512;
    const sArea = (S / 1024) * (S / 1024);
    const rng = makeRng(4242 + theme.length * 91), t = [0, 0, 0];
    const { canvas, ctx: g, height } = paintPixels(S, S, (u, v, o) => {
      const n = pfbm(u, v, 8, 8, 5), f = pfbm(u + 0.31, v + 0.17, 96, 96, 2), m = pfbm(u + 0.6, v + 0.4, 5, 5, 4);
      if (theme === 'enchanted') {
        mix3([14, 18, 28], [32, 48, 54], clamp(n * 1.6 - 0.35 + (f - 0.5) * 0.7), t);
        mix3(t, [22, 68, 56], smooth(0.38, 0.64, m) * (0.65 + f * 0.45), t);
        const myc = smooth(0.73, 0.86, pfbm(u + 0.18, v + 0.72, 18, 18, 3));
        mix3(t, [48, 178, 166], myc * 0.42, t);
      } else if (theme === 'forest') {
        mix3([36, 26, 18], [76, 54, 34], clamp(n * 1.8 - 0.45 + (f - 0.5) * 0.8), t);
        mix3(t, [44, 78, 28], smooth(0.38, 0.62, m) * (0.65 + f * 0.5), t);
        mix3(t, [84, 62, 34], smooth(0.62, 0.78, pfbm(u + 0.15, v + 0.75, 12, 12, 3)) * 0.5, t);
      } else if (theme === 'desert') {
        const rip = Math.sin(u * TAU * 7 + (n - 0.5) * 2.2) * 0.14;
        mix3([166, 128, 84], [218, 178, 122], clamp(n * 1.45 - 0.2 + rip + (f - 0.5) * 0.45), t);
        mix3(t, [142, 92, 58], smooth(0.58, 0.84, m) * 0.45, t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = n * 0.55 + rip * 1.5 + f * 0.35;
        return;
      } else if (theme === 'wetland') {
        mix3([24, 34, 24], [52, 64, 42], clamp(n * 1.5 - 0.25 + (f - 0.5) * 0.6), t);
        mix3(t, [34, 72, 36], smooth(0.36, 0.68, m) * 0.65, t);
      } else if (theme === 'garden') {
        const furrow = Math.sin(u * TAU * 4) * 0.08;
        const clod = pfbm(u, v, 36, 36, 3);
        mix3([34, 24, 17], [74, 56, 38], clamp(n * 1.6 - 0.35 + (clod - 0.5) * 1.0 + furrow), t);
        mix3(t, [54, 42, 28], (f - 0.5) * 0.5 + 0.25, t);
        o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = n * 0.6 + clod * 0.85 + f * 0.4 + furrow * 1.8;
        return;
      } else {
        mix3([60, 46, 32], [126, 104, 74], clamp(n * 1.9 - 0.55 + (f - 0.5) * 0.9), t);
        mix3(t, [84, 100, 42], smooth(0.44, 0.62, m) * (0.55 + f * 0.6), t);
      }
      o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = n * 0.8 + f * 0.6;
    });
    const wrapDraw = (x, y, fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox > -40 && x + ox < S + 40 && y + oy > -40 && y + oy < S + 40) fn(x + ox, y + oy); } };
    const pebbles = Math.round((theme === 'garden' ? 3600 : 2600) * sArea);
    for (let i = 0; i < pebbles; i++) {
      const x = rng() * S, y = rng() * S, r = rng.range(1.1, theme === 'garden' ? 5.5 : 4.5);
      const l = theme === 'garden' ? rng.range(40, 108) : rng.range(70, 165);
      wrapDraw(x, y, (a, b) => {
        g.fillStyle = 'rgba(10,6,2,0.5)'; g.beginPath(); g.ellipse(a + 1.5, b + 2, r, r * 0.75, 0, 0, TAU); g.fill();
        g.fillStyle = `rgb(${l},${l * 0.88},${l * 0.74})`; g.beginPath(); g.ellipse(a, b, r, r * 0.72, rng() * 3, 0, TAU); g.fill();
      });
      height[Math.floor(y) * S + Math.floor(x)] += 0.65;
    }
    g.lineCap = 'round';
    if (theme === 'enchanted') {
      const nStrokes = Math.round(6500 * sArea);
      for (let i = 0; i < nStrokes; i++) {
        const x = rng() * S, y = rng() * S, a = rng() * TAU, len = rng.range(6, 20);
        const glow = rng() < 0.08;
        const col = glow ? `rgba(${rng.int(60, 110)},${rng.int(220, 255)},${rng.int(180, 240)},0.65)`
          : `rgba(${rng.int(24, 56)},${rng.int(64, 112)},${rng.int(58, 96)},0.82)`;
        wrapDraw(x, y, (p, q) => {
          g.strokeStyle = col; g.lineWidth = rng.range(0.9, 2.2);
          g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + Math.cos(a) * len * 0.5 + 2, q + Math.sin(a) * len * 0.5, p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke();
        });
      }
    } else if (theme === 'forest') {
      const nStrokes = Math.round(6500 * sArea);
      for (let i = 0; i < nStrokes; i++) {
        const x = rng() * S, y = rng() * S, a = rng() * TAU, len = rng.range(6, 22);
        const moss = pfbm(x / S + 0.6, y / S + 0.4, 5, 5, 4) > 0.48;
        const col = moss ? `rgba(${rng.int(44, 88)},${rng.int(84, 134)},${rng.int(22, 46)},0.85)` : `rgba(${rng.int(90, 146)},${rng.int(60, 96)},${rng.int(30, 52)},0.75)`;
        wrapDraw(x, y, (p, q) => {
          g.strokeStyle = col; g.lineWidth = rng.range(1.0, 2.4);
          g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + Math.cos(a) * len * 0.5 + 2, q + Math.sin(a) * len * 0.5, p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke();
        });
      }
    } else if (theme === 'desert') {
      const nStrokes = Math.round(2400 * sArea);
      for (let i = 0; i < nStrokes; i++) {
        const x = rng() * S, y = rng() * S, a = rng() * TAU, len = rng.range(4, 14);
        wrapDraw(x, y, (p, q) => {
          g.strokeStyle = `rgba(${rng.int(120, 172)},${rng.int(92, 134)},${rng.int(58, 84)},0.45)`;
          g.lineWidth = rng.range(0.8, 1.8); g.beginPath(); g.moveTo(p, q); g.lineTo(p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke();
        });
      }
    } else if (theme === 'garden') {
      const nStrokes = Math.round(3200 * sArea);
      for (let i = 0; i < nStrokes; i++) {
        const x = rng() * S, y = rng() * S, a = rng() * TAU, len = rng.range(4, 14);
        const col = `rgba(${rng.int(70, 128)},${rng.int(52, 92)},${rng.int(32, 56)},0.65)`;
        wrapDraw(x, y, (p, q) => {
          g.strokeStyle = col; g.lineWidth = rng.range(1.0, 2.6);
          g.beginPath(); g.moveTo(p, q); g.lineTo(p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke();
        });
      }
    } else {
      const nStrokes = Math.round(9000 * sArea);
      for (let i = 0; i < nStrokes; i++) {
        const x = rng() * S, y = rng() * S, a = rng() * TAU, len = rng.range(5, 18);
        const green = pfbm(x / S + 0.6, y / S + 0.4, 5, 5, 4) > 0.5;
        const col = green ? `rgba(${rng.int(70, 130)},${rng.int(105, 165)},${rng.int(30, 62)},0.9)` : `rgba(${rng.int(135, 200)},${rng.int(108, 160)},${rng.int(62, 100)},0.62)`;
        wrapDraw(x, y, (p, q) => {
          g.strokeStyle = col; g.lineWidth = rng.range(0.9, 2.3);
          g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + Math.cos(a) * len * 0.5 + 2, q + Math.sin(a) * len * 0.5, p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke();
        });
      }
    }
    const rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      rough[i] = theme === 'garden' ? lerp(0.76, 0.96, clamp(height[i] * 0.7))
        : theme === 'forest' ? lerp(0.74, 0.95, clamp(height[i] * 0.75))
        : lerp(0.88, 0.98, clamp(height[i] * 0.6));
    }
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, theme === 'garden' ? 2.4 : 1.8), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}

/* dedicated 512px cloddy tilled garden loam for planar-mapped vegetable soil mounds */
function soilMoundTexture() {
  return cached('soil-mound', () => {
    const S = 512, rng = makeRng(7123), t = [0, 0, 0];
    const vor = makeVoronoi(28, 28, 7129), vr = [0, 0, 0];
    const { canvas, ctx: g, height } = paintPixels(S, S, (u, v, o) => {
      vor(u, v, vr);
      const clod = smooth(0.06, 0.58, 1 - vr[0]);
      const n = pfbm(u, v, 8, 8, 4), f = pfbm(u + 0.25, v + 0.6, 64, 64, 3);
      mix3([30, 20, 14], [82, 58, 39], clamp(clod * 0.5 + n * 0.65 + (f - 0.5) * 0.68), t);
      const ao = 0.5 + smooth(0.06, 0.55, clod) * 0.5;
      o[0] = t[0] * ao; o[1] = t[1] * ao; o[2] = t[2] * ao;
      o[3] = clod * 0.65 + n * 0.45 + f * 0.45;
    });
    for (let i = 0; i < 2600; i++) {
      const x = rng() * S, y = rng() * S, r = rng.range(0.7, 3.4), l = rng.range(38, 118);
      g.fillStyle = `rgb(${l},${l * 0.85},${l * 0.7})`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.72, rng() * 3, 0, TAU); g.fill();
      height[Math.floor(y) * S + Math.floor(x)] += 0.55;
    }
    /* tiny organic compost fibers & dried root flecks */
    g.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const x = rng() * S, y = rng() * S, a = rng() * TAU, l = rng.range(3, 10);
      g.strokeStyle = `rgba(${rng.int(90, 152)},${rng.int(72, 118)},${rng.int(44, 76)},0.55)`;
      g.lineWidth = rng.range(0.7, 1.5);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    const rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) rough[i] = lerp(0.74, 0.98, clamp(height[i] * 0.7));
    return {
      map: toTex(canvas, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, 3.8), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
    };
  });
}

/* ---------- monstera: alpha-cut fenestrated leaf ---------- */
function monsteraTexture() {
  return cached('monstera', () => {
    const S = 512, rng = makeRng(88);
    const c = makeCanvas(S, S), g = c.getContext('2d');
    const base = paintPixels(S, S, (u, v, o) => {
      const n = pfbm(u, v, 6, 6, 4), f = pfbm(u + 0.2, v + 0.5, 40, 40, 2);
      const k = 0.8 + (n - 0.5) * 0.45 + (f - 0.5) * 0.2;
      o[0] = 208 * k; o[1] = 220 * k; o[2] = 196 * k; o[3] = 0;
    }).canvas;
    /* outline: heart shape, petiole notch at bottom centre */
    g.beginPath();
    g.moveTo(256, 438);
    g.bezierCurveTo(215, 505, 40, 500, 22, 350);
    g.bezierCurveTo(-4, 180, 130, 50, 256, 6);
    g.bezierCurveTo(382, 50, 516, 180, 490, 350);
    g.bezierCurveTo(472, 500, 297, 505, 256, 438);
    g.closePath();
    g.save(); g.clip(); g.drawImage(base, 0, 0);
    const hc = makeCanvas(S, S), hg = hc.getContext('2d');
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
    const stroke = (ctx, col, w, fn) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); fn(ctx); ctx.stroke(); };
    const mid = (x) => { x.moveTo(256, 442); x.quadraticCurveTo(262, 240, 256, 8); };
    stroke(g, 'rgba(240,248,200,0.9)', 11, mid); stroke(hg, '#fff', 14, mid);
    const lat = [[420, 30, 455], [372, 4, 330], [305, 14, 212], [232, 50, 118], [160, 112, 62], [96, 190, 30]];
    lat.forEach(([y0, x1, y1]) => {
      [1, -1].forEach((s) => {
        const ex = s > 0 ? x1 : S - x1;
        const f = (x) => { x.moveTo(256, y0); x.quadraticCurveTo(256 - s * 110, y0 - 40, ex, y1); };
        stroke(g, 'rgba(232,244,196,0.6)', 5, f); stroke(hg, 'rgba(255,255,255,0.8)', 8, f);
      });
    });
    g.restore();
    /* slits from the margin between lateral veins, plus oval holes near the midrib */
    g.globalCompositeOperation = 'destination-out';
    const slits = [[382, 400], [316, 300], [244, 205], [178, 134]];
    slits.forEach(([ym, ye], i) => {
      [1, -1].forEach((s) => {
        const inner = 256 - s * (rng.range(70, 105) - i * 6), edge = 256 - s * 290, yo = ym + rng.jit(10);
        g.beginPath();
        g.moveTo(inner, yo);
        g.quadraticCurveTo((inner + edge) / 2, yo - 24, edge, ye - 34 + rng.jit(8));
        g.lineTo(edge, ye + 14 + rng.jit(8));
        g.quadraticCurveTo((inner + edge) / 2, yo + 4, inner, yo + 3);
        g.closePath(); g.fill();
      });
    });
    [[212, 340, 13, 30], [304, 270, 12, 28], [216, 198, 9, 22], [296, 362, 10, 20]].forEach(([x, y, rx, ry]) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, x < 256 ? -0.95 : 0.95, 0, TAU); g.fill();
    });
    g.globalCompositeOperation = 'source-over';
    const hd = hg.getImageData(0, 0, S, S).data, height = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) height[i] = hd[i * 4] / 255 + pfbm((i % S) / S, Math.floor(i / S) / S, 24, 24, 3) * 0.5;
    return { map: toTex(c), normal: toTex(normalFromHeight(height, S, S, 2.4), { srgb: false }) };
  });
}

/* ---------- agave skin ---------- */
function agaveTexture() {
  return cached('agave', () => {
    const W = 256, H = 512, t = [0, 0, 0];
    const { canvas, height } = paintPixels(W, H, (u, v, o) => {
      const n = pfbm(u, v, 5, 8, 4), f = pfbm(u + 0.3, v, 48, 96, 2), bloom = pfbm(u + 0.7, v + 0.2, 7, 9, 4);
      mix3([142, 160, 146], [196, 210, 202], clamp(bloom * 1.8 - 0.4), t);
      const margin = smooth(0.4, 0.47, Math.abs(u - 0.5));
      mix3(t, [222, 214, 160], margin, t);
      const imp = Math.abs(u - 0.5) - (0.3 - 0.2 * v + (pfbm(u, v, 3, 14, 2) - 0.5) * 0.06);
      const line = 1 - smooth(0.0, 0.012, Math.abs(imp));
      const k = 0.9 + (n - 0.5) * 0.3 + (f - 0.5) * 0.14 - line * 0.13;
      o[0] = t[0] * k; o[1] = t[1] * k; o[2] = t[2] * k; o[3] = f * 0.25 - line * 0.4;
    });
    return { map: toTex(canvas), normal: toTex(normalFromHeight(height, W, H, 1.6), { srgb: false }) };
  });
}

/* soft round sprite for snow and pollen */
function dotTexture() {
  return cached('dot', () => {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return toTex(c);
  });
}
