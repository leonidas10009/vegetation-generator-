'use strict';
/* Bioluminescent & enchanted forest procedural PBR textures:
   albedo + normal + roughness + selective HDR emissive maps for realistic glowing fantasy flora. */

function fantasyTexture(kind) {
  return cached('fantasy-' + kind, () => {
    const hi = kind === 'silver_elder' || kind === 'crystal_oak' || kind === 'braid_bark' || kind === 'mycena_cap' || kind === 'faerie_cap' || kind === 'giant_cyan_cap';
    const S = hi ? 768 : 512;
    const rough = new Float32Array(S * S);
    const emC = makeCanvas(S, S), emG = emC.getContext('2d'), emImg = emG.createImageData(S, S), ed = emImg.data;
    const t1 = [0, 0, 0], e1 = [0, 0, 0];
    let strength = 3.2, paint;

    if (kind === 'silver_elder') {
      /* Pale silvery-ivory gnarled Tree of Souls bark with bioluminescent lavender-cyan sap fissures */
      strength = 5.0;
      paint = (u, v, o, em) => {
        const wx = (pfbm(u, v, 8, 3, 3) - 0.5) * 0.04;
        const wy = (pfbm(u + 0.4, v + 0.2, 10, 6, 3) - 0.5) * 0.024;
        const wu = u + wx, wv = v + wy;
        const vField = pfbm(wu, wv, 26, 3, 4) * 0.7 + pfbm(wu + 0.37, wv + 0.51, 48, 7, 3) * 0.3;
        const ridge = smooth(0.24, 0.56, vField);
        const crag = pfbm(u + 0.71, v + 0.29, 112, 84, 2);
        const h = clamp(ridge * 0.78 + (crag - 0.5) * 0.26, 0, 1.15);
        mix3([48, 42, 68], [186, 180, 198], clamp(ridge * 0.85 + (crag - 0.5) * 0.3), t1);
        mix3(t1, [232, 226, 240], smooth(0.62, 0.92, h) * 0.55, t1);
        /* glowing violet-cyan sap pulsing deep inside narrow vertical fissures */
        const vein = (1 - smooth(0.16, 0.36, vField)) * smooth(0.22, 0.78, pfbm(u + 0.15, v + 0.65, 10, 4, 3));
        mix3([96, 210, 255], [228, 128, 255], pfbm(u, v, 6, 6, 3), e1);
        em[0] = e1[0] * vein; em[1] = e1[1] * vein; em[2] = e1[2] * vein;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = h;
      };
    } else if (kind === 'crystal_oak') {
      /* Ancient obsidian-charcoal enchanted oak bark threaded with emerald-cyan & warm gold runic sap cracks */
      strength = 5.4;
      paint = (u, v, o, em) => {
        const wx = (pfbm(u, v, 8, 3, 3) - 0.5) * 0.038;
        const wy = (pfbm(u + 0.5, v + 0.3, 10, 6, 3) - 0.5) * 0.024;
        const wu = u + wx, wv = v + wy;
        const vField = pfbm(wu, wv, 28, 3, 4) * 0.68 + pfbm(wu + 0.33, wv + 0.57, 52, 7, 3) * 0.32;
        const ridge = smooth(0.26, 0.58, vField);
        const flake = pfbm(wu + 0.4, wv + 0.14, 56, 40, 3);
        const crag = pfbm(u + 0.7, v + 0.25, 120, 96, 2);
        const h = clamp(ridge * (0.62 + flake * 0.3) + (crag - 0.5) * 0.28, 0, 1.2);
        mix3([16, 15, 22], [74, 70, 84], clamp(ridge * 0.8 + (crag - 0.5) * 0.32), t1);
        mix3(t1, [126, 134, 148], smooth(0.68, 0.95, h) * 0.45, t1);
        const glowFiss = (1 - smooth(0.18, 0.35, vField)) * smooth(0.32, 0.72, pfbm(u + 0.2, v + 0.7, 8, 4, 3));
        const goldBit = smooth(0.55, 0.82, pfbm(u + 0.6, v + 0.1, 6, 6, 3));
        mix3([36, 245, 204], [255, 198, 72], goldBit, e1);
        em[0] = e1[0] * glowFiss; em[1] = e1[1] * glowFiss; em[2] = e1[2] * glowFiss;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = h;
      };
    } else if (kind === 'mycena_cap') {
      /* Real Mycena chlorophos (525nm bioluminescence): watery pale jade fluted cap glowing intensely at striate margin & veins */
      strength = 4.2;
      paint = (u, v, o, em) => {
        const m = pfbm(u, v, 6, 6, 3);
        const grooves = Math.pow(Math.sin(u * TAU * 46 + (m - 0.5) * 0.8) * 0.5 + 0.5, 0.68);
        const micro = pfbm(u + 0.2, v + 0.4, 64, 64, 2);
        const rim = smooth(0.58, 0.0, v);
        const crown = smooth(0.55, 0.98, v);
        mix3([76, 168, 128], [48, 96, 74], crown, t1);
        mix3(t1, [168, 252, 212], rim * (0.45 + grooves * 0.55), t1);
        /* realistic Mycena glow: brightest at the thin fluted rim & radial gill-vein lines shining through the cap */
        const gGlow = clamp(rim * (0.55 + grooves * 0.45) + (1 - crown) * grooves * 0.35 + 0.18, 0, 1);
        em[0] = 68 * gGlow; em[1] = 255 * gGlow; em[2] = 166 * gGlow;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = clamp(0.35 + grooves * 0.48 * (1 - crown * 0.7) + (micro - 0.5) * 0.18, 0, 1.1);
      };
    } else if (kind === 'mycena_gills') {
      /* Intense 525nm emerald-mint glowing hymenium membranes of Mycena chlorophos */
      strength = 5.4;
      paint = (u, v, o, em) => {
        const g1 = Math.pow(Math.abs(Math.sin(u * TAU * 46)), 0.48);
        const g2 = Math.pow(Math.abs(Math.sin(u * TAU * 92 + 0.5)), 0.5) * smooth(0.38, 0.7, v);
        const blade = Math.max(g1, g2 * 0.85);
        mix3([38, 138, 96], [198, 255, 224], blade, t1);
        const g = 0.42 + blade * 0.58;
        em[0] = 88 * g; em[1] = 255 * g; em[2] = 178 * g;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = blade * 0.9;
      };
    } else if (kind === 'faerie_cap') {
      /* Enchanted sapphire-indigo fantasy mushroom cap with glowing cyan-violet veined lattice & starlight rim */
      strength = 3.8;
      paint = (u, v, o, em) => {
        const m = pfbm(u, v, 6, 6, 4), fib = pfbm(u, v, 68, 6, 3);
        const grooves = Math.pow(Math.sin(u * TAU * 38) * 0.5 + 0.5, 0.7);
        const rim = smooth(0.32, 0.0, v);
        const spot = smooth(0.71, 0.84, pfbm(u + 0.37, v + 0.21, 18, 18, 3)) * smooth(0.15, 0.85, v);
        mix3([36, 98, 214], [22, 18, 64], smooth(0.12, 0.9, v + (m - 0.5) * 0.24), t1);
        mix3(t1, [112, 236, 255], rim * (0.45 + grooves * 0.55), t1);
        mix3(t1, [232, 148, 255], spot * 0.85, t1);
        const eAmt = clamp(rim * (0.65 + grooves * 0.35) + spot * 0.95 + smooth(0.62, 0.88, fib) * (1 - v) * 0.35, 0, 1);
        mix3([46, 218, 255], [238, 112, 255], clamp(spot * 0.85 + v * 0.5), e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = clamp(0.4 + fib * 0.3 + rim * grooves * 0.4 + spot * 0.25, 0, 1.15);
      };
    } else if (kind === 'faerie_gills') {
      strength = 5.4;
      paint = (u, v, o, em) => {
        const g1 = Math.pow(Math.abs(Math.sin(u * TAU * 42)), 0.48);
        const g2 = Math.pow(Math.abs(Math.sin(u * TAU * 84 + 0.4)), 0.5) * smooth(0.35, 0.72, v);
        const blade = Math.max(g1, g2 * 0.85);
        mix3([44, 62, 142], [176, 238, 255], blade, t1);
        mix3([56, 216, 255], [224, 118, 255], smooth(0.2, 0.9, v), e1);
        const g = 0.35 + blade * 0.65;
        em[0] = e1[0] * g; em[1] = e1[1] * g; em[2] = e1[2] * g;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = blade * 0.88;
      };
    } else if (kind === 'enchanted_bark') {
      /* Wet dark woodland log threaded with glowing turquoise-green fox-fire mycelium veins */
      strength = 5.4;
      paint = (u, v, o, em) => {
        const vField = pfbm(u, v, 22, 3, 4) * 0.7 + pfbm(u + 0.3, v + 0.5, 44, 7, 3) * 0.3;
        const ridge = smooth(0.24, 0.56, vField);
        const crag = pfbm(u + 0.6, v + 0.2, 96, 72, 2);
        const h = clamp(ridge * 0.76 + (crag - 0.5) * 0.28, 0, 1.15);
        mix3([14, 16, 20], [52, 48, 44], clamp(ridge * 0.85 + (crag - 0.5) * 0.25), t1);
        const moss = smooth(0.56, 0.78, pfbm(u + 0.7, v + 0.2, 5, 5, 4));
        mix3(t1, [24, 62, 42], moss * 0.7, t1);
        const myc = (1 - smooth(0.18, 0.34, vField)) * smooth(0.45, 0.78, pfbm(u + 0.2, v + 0.7, 9, 6, 3));
        em[0] = 48 * myc; em[1] = 248 * myc; em[2] = 176 * myc;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = h;
      };
    } else if (kind === 'crystal_quartz') {
      /* Faceted prismatic glowing mana crystal with internal mineral planes */
      strength = 3.2;
      paint = (u, v, o, em) => {
        const frac = pfbm(u, v, 14, 18, 3), fine = pfbm(u + 0.3, v + 0.6, 56, 56, 2);
        const core = smooth(0.05, 0.85, 1 - v * 0.55) * (0.65 + frac * 0.35);
        mix3([34, 148, 212], [178, 246, 255], clamp(core * 0.8 + fine * 0.3), t1);
        mix3(t1, [162, 92, 238], smooth(0.45, 0.85, pfbm(u + 0.5, v, 5, 5, 3)) * 0.5, t1);
        const g = clamp(core * 0.78 + smooth(0.65, 0.9, frac) * 0.35, 0, 1);
        mix3([48, 224, 255], [198, 128, 255], smooth(0.3, 0.8, v), e1);
        em[0] = e1[0] * g; em[1] = e1[1] * g; em[2] = e1[2] * g;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = frac * 0.65 + fine * 0.3;
      };
    } else if (kind === 'moon_petal') {
      /* Opalescent midnight-indigo to pearl-lavender blossom petal with glowing cyan-gold veins */
      strength = 2.4;
      paint = (u, v, o, em) => {
        const vein = Math.pow(Math.abs(Math.sin((u - 0.5) * TAU * 7 + Math.sin(v * 8) * 0.35)), 10);
        const midRib = 1 - smooth(0.0, 0.045 * (1 - v * 0.5) + 0.008, Math.abs(u - 0.5));
        const heart = smooth(0.45, 0.0, v);
        const tip = smooth(0.65, 1.0, v);
        const m = pfbm(u, v, 8, 8, 3);
        mix3([34, 42, 108], [186, 198, 242], smooth(0.1, 0.92, v + (m - 0.5) * 0.2), t1);
        mix3(t1, [238, 242, 255], tip * 0.65, t1);
        const eAmt = clamp(heart * 0.92 + midRib * 0.78 + vein * 0.45 + tip * 0.3, 0, 1);
        mix3([255, 228, 118], [96, 228, 255], smooth(0.15, 0.75, v), e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.4 + midRib * 0.45 + vein * 0.25;
      };
    } else if (kind === 'pandora_frond') {
      /* Helicoradian marine-coral inspired spiral plume: deep crimson-magenta ribbed frond with glowing electric-coral/violet margin */
      strength = 3.2;
      paint = (u, v, o, em) => {
        const ribs = Math.pow(Math.sin(v * TAU * 28) * 0.5 + 0.5, 0.65);
        const edge = smooth(0.55, 0.98, Math.abs(u - 0.5) * 2);
        const tip = smooth(0.58, 1.0, v);
        const m = pfbm(u, v, 8, 12, 3);
        mix3([142, 18, 62], [238, 66, 108], clamp(ribs * 0.55 + v * 0.45 + (m - 0.5) * 0.25), t1);
        mix3(t1, [255, 138, 86], edge * 0.72, t1);
        const eAmt = clamp(edge * 0.85 + tip * 0.65 + ribs * 0.22, 0, 1);
        mix3([255, 76, 152], [255, 168, 84], edge, e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = ribs * 0.65 + m * 0.3;
      };
    } else if (kind === 'star_fern') {
      /* Bioluminescent twilight woodland fern: deep blue-emerald lamina with glowing cyan midrib & golden-teal marginal spore tips */
      strength = 2.8;
      paint = (u, v, o, em) => {
        const rib = 1 - smooth(0.0, 0.055 * (1 - v * 0.4) + 0.01, Math.abs(u - 0.5));
        const edge = smooth(0.32, 0.49, Math.abs(u - 0.5));
        const tip = smooth(0.66, 1.0, v);
        const m = pfbm(u, v, 8, 16, 3);
        mix3([14, 52, 46], [28, 92, 74], clamp(0.35 + m * 0.55 + edge * 0.25), t1);
        const sori = edge * smooth(0.45, 0.85, Math.sin(v * TAU * 18) * 0.5 + 0.5);
        const eAmt = clamp(rib * 0.85 + sori * 0.88 + tip * 0.75, 0, 1);
        mix3([48, 242, 224], [255, 224, 96], sori * 0.65, e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.4 + rib * 0.5 + m * 0.25;
      };
    } else if (kind === 'braid_bark') {
      /* Helically twisted ancient mossy bark threaded with glowing turquoise & violet sap rivers */
      strength = 5.6;
      paint = (u, v, o, em) => {
        const wx = (pfbm(u, v, 8, 3, 3) - 0.5) * 0.042;
        const wy = (pfbm(u + 0.4, v + 0.2, 10, 6, 3) - 0.5) * 0.025;
        const wu = u + wx, wv = v + wy;
        const vField = pfbm(wu, wv, 24, 3, 4) * 0.68 + pfbm(wu + 0.31, wv + 0.53, 48, 7, 3) * 0.32;
        const ridge = smooth(0.25, 0.58, vField);
        const crag = pfbm(u + 0.68, v + 0.24, 110, 88, 2);
        const h = clamp(ridge * 0.78 + (crag - 0.5) * 0.26, 0, 1.18);
        mix3([20, 26, 32], [78, 72, 62], clamp(ridge * 0.82 + (crag - 0.5) * 0.28), t1);
        const moss = smooth(0.52, 0.78, pfbm(u + 0.62, v + 0.19, 6, 6, 4)) * smooth(0.35, 0.82, ridge);
        mix3(t1, [34, 84, 52], moss * 0.72, t1);
        const river = (1 - smooth(0.14, 0.34, vField)) * smooth(0.24, 0.74, pfbm(u + 0.18, v + 0.62, 7, 4, 3));
        mix3([38, 236, 255], [164, 118, 255], smooth(0.35, 0.78, pfbm(u + 0.4, v, 5, 5, 3)), e1);
        em[0] = e1[0] * river; em[1] = e1[1] * river; em[2] = e1[2] * river;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = h;
      };
    } else if (kind === 'giant_cyan_cap') {
      /* Giant luminous turquoise spotted mushroom cap with constellation flecks & bright glowing edge */
      strength = 4.0;
      paint = (u, v, o, em) => {
        const m = pfbm(u, v, 6, 6, 4);
        const grooves = Math.pow(Math.sin(u * TAU * 44 + (m - 0.5) * 0.6) * 0.5 + 0.5, 0.68);
        const rim = smooth(0.36, 0.0, v);
        const spot = smooth(0.66, 0.80, pfbm(u + 0.29, v + 0.41, 16, 16, 3)) * smooth(0.12, 0.86, v);
        mix3([24, 158, 178], [16, 64, 92], smooth(0.18, 0.94, v + (m - 0.5) * 0.22), t1);
        mix3(t1, [148, 255, 250], clamp(rim * (0.55 + grooves * 0.45) + spot * 0.92), t1);
        const g = clamp(0.28 + rim * (0.55 + grooves * 0.45) + spot * 0.95, 0, 1);
        em[0] = 44 * g; em[1] = 248 * g; em[2] = 255 * g;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2];
        o[3] = clamp(0.36 + grooves * 0.42 * (1 - v * 0.6) + spot * 0.24, 0, 1.12);
      };
    } else if (kind === 'giant_cyan_gills') {
      /* Intense neon-cyan radiating gills underneath giant enchanted mushrooms */
      strength = 5.4;
      paint = (u, v, o, em) => {
        const g1 = Math.pow(Math.abs(Math.sin(u * TAU * 44)), 0.48);
        const g2 = Math.pow(Math.abs(Math.sin(u * TAU * 88 + 0.4)), 0.5) * smooth(0.34, 0.72, v);
        const blade = Math.max(g1, g2 * 0.85);
        mix3([18, 134, 158], [182, 255, 255], blade, t1);
        const g = 0.46 + blade * 0.54;
        em[0] = 62 * g; em[1] = 252 * g; em[2] = 255 * g;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = blade * 0.9;
      };
    } else if (kind === 'arcane_wisteria') {
      /* Cascading Gothic conservatory wisteria: deep royal-violet base fading to luminous orchid-lilac tips */
      strength = 2.6;
      paint = (u, v, o, em) => {
        const m = pfbm(u, v, 8, 10, 3);
        const vein = Math.pow(Math.abs(Math.sin((u - 0.5) * TAU * 6)), 8);
        const tip = smooth(0.45, 1.0, v);
        mix3([72, 34, 132], [186, 114, 248], smooth(0.08, 0.9, v + (m - 0.5) * 0.22), t1);
        mix3(t1, [234, 194, 255], tip * 0.65, t1);
        const eAmt = clamp(0.24 + tip * 0.72 + vein * 0.32, 0, 1);
        mix3([152, 86, 255], [228, 166, 255], tip, e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.38 + vein * 0.35 + m * 0.25;
      };
    } else if (kind === 'amethyst_lotus') {
      /* Radiant Gothic conservatory crystal lotus petal: deep indigo-violet base glowing into bright magenta-orchid tips */
      strength = 2.6;
      paint = (u, v, o, em) => {
        const mid = 1 - smooth(0.0, 0.05 * (1 - v * 0.45) + 0.01, Math.abs(u - 0.5));
        const vein = Math.pow(Math.abs(Math.sin((u - 0.5) * TAU * 7)), 10);
        const heart = smooth(0.46, 0.0, v);
        const tip = smooth(0.62, 1.0, v);
        const m = pfbm(u, v, 8, 8, 3);
        mix3([68, 28, 118], [218, 92, 238], smooth(0.08, 0.92, v + (m - 0.5) * 0.2), t1);
        mix3(t1, [252, 186, 255], tip * 0.62, t1);
        const eAmt = clamp(heart * 0.95 + mid * 0.75 + vein * 0.42 + tip * 0.45, 0, 1);
        mix3([255, 192, 134], [226, 98, 255], smooth(0.18, 0.75, v), e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.4 + mid * 0.42 + vein * 0.25;
      };
    } else if (kind === 'amethyst_fern') {
      /* Conservatory arched purple-tipped fern frond: deep indigo-emerald base fading into glowing violet-plum pinnae */
      strength = 2.8;
      paint = (u, v, o, em) => {
        const rib = 1 - smooth(0.0, 0.055 * (1 - v * 0.4) + 0.01, Math.abs(u - 0.5));
        const tip = smooth(0.32, 0.98, v);
        const m = pfbm(u, v, 8, 16, 3);
        mix3([22, 54, 48], [134, 48, 162], clamp(tip * 0.88 + (m - 0.5) * 0.22), t1);
        mix3(t1, [208, 108, 242], smooth(0.65, 1.0, v) * 0.72, t1);
        const eAmt = clamp(rib * 0.72 + smooth(0.45, 1.0, v) * 0.65, 0, 1);
        mix3([142, 82, 232], [234, 122, 255], tip, e1);
        em[0] = e1[0] * eAmt; em[1] = e1[1] * eAmt; em[2] = e1[2] * eAmt;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = 0.4 + rib * 0.45 + m * 0.25;
      };
    } else { /* enchanted_moss */
      strength = 3.4;
      paint = (u, v, o, em) => {
        const patch = pfbm(u, v, 5, 5, 4), fine = pfbm(u + 0.4, v + 0.3, 96, 96, 2);
        const speck = smooth(0.75, 0.88, pfbm(u + 0.17, v + 0.63, 22, 22, 3));
        mix3([14, 34, 30], [38, 76, 54], clamp(patch * 0.85 + fine * 0.45 - 0.15), t1);
        em[0] = 44 * speck; em[1] = 244 * speck; em[2] = 202 * speck;
        o[0] = t1[0]; o[1] = t1[1]; o[2] = t1[2]; o[3] = patch * 0.4 + fine * 0.6;
      };
    }

    const c = makeCanvas(S, S), g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
    const height = new Float32Array(S * S), out = [0, 0, 0, 0], emOut = [0, 0, 0];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        emOut[0] = emOut[1] = emOut[2] = 0;
        paint(x / S, y / S, out, emOut);
        const idx = y * S + x, i = idx * 4;
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = 255;
        ed[i] = clamp(emOut[0], 0, 255); ed[i + 1] = clamp(emOut[1], 0, 255); ed[i + 2] = clamp(emOut[2], 0, 255); ed[i + 3] = 255;
        height[idx] = out[3];
      }
    }
    g.putImageData(img, 0, 0);
    emG.putImageData(emImg, 0, 0);

    const glassy = kind === 'crystal_quartz';
    const wet = kind === 'mycena_cap' || kind === 'faerie_cap' || kind === 'giant_cyan_cap' || kind === 'enchanted_bark';
    for (let i = 0; i < S * S; i++) {
      const h = clamp(height[i], 0, 1.1);
      rough[i] = glassy ? lerp(0.24, 0.08, h)
        : wet ? lerp(0.54, 0.24, h)
        : kind === 'silver_elder' || kind === 'crystal_oak' || kind === 'braid_bark' ? lerp(0.96, 0.78, h)
        : lerp(0.86, 0.56, h);
    }
    return {
      map: toTex(c, { repeat: true }),
      normal: toTex(normalFromHeight(height, S, S, strength), { srgb: false, repeat: true }),
      rough: roughFromArray(rough, S, S, true),
      emissive: toTex(emC, { repeat: true }),
    };
  });
}
