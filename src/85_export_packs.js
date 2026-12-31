'use strict';
/* Multi-LOD generator (LOD0/LOD1/LOD2 + 3-angle Crossed Billboard Impostor with pull-push alpha dilation
   & tangent normal atlas, inspired by SeedThree) and Engine Export Packs (Unity, Unreal Engine 5,
   Godot 4, Blender 4+, and Universal Wavefront OBJ + PBR Textures, inspired by ProcThreeTree). */

/* ---------- Fast O(border) BFS pull-push RGB dilation into transparent edge pixels (prevents dark mipmap halos) ---------- */
function dilateRGBA(data, W, H, passes = 16) {
  const N = W * H;
  const mask = new Uint8Array(N);
  let frontier = [];
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const i = row + x;
      if (data[i * 4 + 3] > 6) mask[i] = 1;
    }
  }
  const dx = [-1, 1, 0, 0, -1, 1, -1, 1], dy = [0, 0, -1, 1, -1, -1, 1, 1];
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const i = row + x;
      if (mask[i]) continue;
      for (let k = 0; k < 4; k++) {
        const nx = x + dx[k], ny = y + dy[k];
        if (nx >= 0 && nx < W && ny >= 0 && ny < H && mask[ny * W + nx]) {
          mask[i] = 2; frontier.push(i); break;
        }
      }
    }
  }
  for (let p = 0; p < passes && frontier.length; p++) {
    const next = [];
    const write = [];
    for (let f = 0; f < frontier.length; f++) {
      const i = frontier[f], x = i % W, y = (i - x) / W;
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let k = 0; k < 8; k++) {
        const nx = x + dx[k], ny = y + dy[k];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const ni = ny * W + nx;
        if (mask[ni] === 1) {
          const o = ni * 4;
          sr += data[o]; sg += data[o + 1]; sb += data[o + 2]; cnt++;
        } else if (mask[ni] === 0) {
          mask[ni] = 2; next.push(ni);
        }
      }
      if (cnt > 0) write.push(i, Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt));
    }
    for (let w = 0; w < write.length; w += 4) {
      const i = write[w], o = i * 4;
      data[o] = write[w + 1]; data[o + 1] = write[w + 2]; data[o + 2] = write[w + 3];
      mask[i] = 1;
    }
    frontier = next;
  }
}

/* ---------- 3-View Crossed Billboard Impostor (LOD3: 12 triangles + 1536x512 Albedo & Normal Atlas) ---------- */
async function captureBillboardImpostor(targetPlant = plant) {
  const exp = exportTree(false, targetPlant);
  const { root } = exp;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) box.set(V3(-0.5, 0, -0.5), V3(0.5, 1, 0.5));
  const minY = box.min.y, maxY = box.max.y;
  const H = Math.max(0.16, maxY - minY);
  const cx = (box.min.x + box.max.x) * 0.5, cz = (box.min.z + box.max.z) * 0.5;
  const rad = Math.max(box.max.x - cx, cx - box.min.x, box.max.z - cz, cz - box.min.z, H * 0.24);
  const W = rad * 2.08;
  const cy = minY + H * 0.5;
  const dist = Math.max(4, W * 2.6 + H);

  const S = 512, views = 3;
  const atlasW = S * views, atlasH = S;
  const rt = new THREE.WebGLRenderTarget(S, S, {
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
  });

  const impScene = new THREE.Scene();
  impScene.environment = world.scene.environment;
  impScene.add(root);
  const amb = new THREE.HemisphereLight(0xeef6ff, 0x524c3e, 1.05);
  const keyL = new THREE.DirectionalLight(0xfff6e6, 1.35);
  keyL.position.set(4, 7, 5);
  const fillL = new THREE.DirectionalLight(0xb8d4ff, 0.55);
  fillL.position.set(-5, 3, -4);
  impScene.add(amb, keyL, fillL);

  const cam = new THREE.OrthographicCamera(-W * 0.5, W * 0.5, H * 0.5, -H * 0.5, 0.01, dist * 3);
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];

  const colCanvas = makeCanvas(atlasW, atlasH), colCtx = colCanvas.getContext('2d', { willReadFrequently: true });
  const nrmCanvas = makeCanvas(atlasW, atlasH), nrmCtx = nrmCanvas.getContext('2d', { willReadFrequently: true });
  const colImg = colCtx.createImageData(atlasW, atlasH), cd = colImg.data;
  const nrmImg = nrmCtx.createImageData(atlasW, atlasH), nd = nrmImg.data;
  const pxCol = new Uint8Array(S * S * 4), pxNrm = new Uint8Array(S * S * 4);
  const nrmMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

  const prevRT = renderer.getRenderTarget();
  const prevEnc = renderer.outputEncoding;
  const prevTM = renderer.toneMapping;
  const prevExp = renderer.toneMappingExposure;
  const prevCol = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();

  try {
    renderer.setRenderTarget(rt);
    for (let v = 0; v < views; v++) {
      const ang = angles[v];
      cam.position.set(cx + Math.sin(ang) * dist, cy, cz + Math.cos(ang) * dist);
      cam.lookAt(cx, cy, cz);
      cam.updateProjectionMatrix();

      /* Albedo sRGB ACES pass */
      impScene.overrideMaterial = null;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(impScene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, S, S, pxCol);

      /* Camera-space tangent Normal linear pass */
      impScene.overrideMaterial = nrmMat;
      renderer.outputEncoding = THREE.LinearEncoding;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setClearColor(0x8080ff, 0);
      renderer.clear(true, true, true);
      renderer.render(impScene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, S, S, pxNrm);

      /* Flip Y from WebGL bottom-up into atlas panel v */
      const xOff = v * S;
      for (let y = 0; y < S; y++) {
        const srcRow = (S - 1 - y) * S * 4;
        const dstRow = (y * atlasW + xOff) * 4;
        for (let x = 0; x < S; x++) {
          const si = srcRow + x * 4, di = dstRow + x * 4;
          const a = pxCol[si + 3];
          cd[di] = pxCol[si]; cd[di + 1] = pxCol[si + 1]; cd[di + 2] = pxCol[si + 2]; cd[di + 3] = a;
          if (a > 6) {
            nd[di] = pxNrm[si]; nd[di + 1] = pxNrm[si + 1]; nd[di + 2] = Math.max(128, pxNrm[si + 2]); nd[di + 3] = 255;
          } else {
            nd[di] = 128; nd[di + 1] = 128; nd[di + 2] = 255; nd[di + 3] = 255;
          }
        }
      }
    }
  } finally {
    impScene.overrideMaterial = null;
    renderer.setRenderTarget(prevRT);
    renderer.outputEncoding = prevEnc;
    renderer.toneMapping = prevTM;
    renderer.toneMappingExposure = prevExp;
    renderer.setClearColor(prevCol, prevAlpha);
    rt.dispose();
    nrmMat.dispose();
    exp.dispose();
  }

  /* Pull-push RGB dilation into transparent border pixels for clean mipmaps in Unity / Unreal / Godot */
  dilateRGBA(cd, atlasW, atlasH, 16);
  colCtx.putImageData(colImg, 0, 0);
  nrmCtx.putImageData(nrmImg, 0, 0);

  const albedoTex = new THREE.CanvasTexture(colCanvas);
  albedoTex.encoding = THREE.sRGBEncoding;
  albedoTex.needsUpdate = true;
  const normalTex = new THREE.CanvasTexture(nrmCanvas);
  normalTex.needsUpdate = true;

  /* Build 12-triangle 3-card crossed star billboard geometry */
  const pos = [], nrm = [], uvs = [], col = [], idx = [];
  for (let v = 0; v < views; v++) {
    const ang = angles[v];
    const rx = Math.cos(ang) * W * 0.5, rz = -Math.sin(ang) * W * 0.5;
    const nx = Math.sin(ang), nz = Math.cos(ang);
    const u0 = v / views, u1 = (v + 1) / views;
    const base = v * 4;
    const corners = [
      [cx - rx, minY, cz - rz, u0, 0],
      [cx + rx, minY, cz + rz, u1, 0],
      [cx + rx, maxY, cz + rz, u1, 1],
      [cx - rx, maxY, cz - rz, u0, 1],
    ];
    for (const [x, y, z, u, tv] of corners) {
      pos.push(x, y, z);
      nrm.push(nx, 0.15, nz);
      uvs.push(u, tv);
      col.push(1, 1, 1);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /* Normalize billboard normals */
  for (let i = 0; i < nrm.length; i += 3) {
    const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
    nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({
    map: albedoTex, normalMap: normalTex, alphaTest: 0.38,
    roughness: 0.82, metalness: 0, side: THREE.DoubleSide,
  });
  mat.name = `mat_${baseName()}_impostor`;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `mesh_impostor_billboard`;
  const group = new THREE.Group();
  group.name = `SM_${baseName().replace(/[^a-z0-9_]+/gi, '_')}_LOD3_Billboard`;
  group.add(mesh);

  const albedoPNG = await new Promise((res) => colCanvas.toBlob((b) => b.arrayBuffer().then((a) => res(new Uint8Array(a))), 'image/png'));
  const normalPNG = await new Promise((res) => nrmCanvas.toBlob((b) => b.arrayBuffer().then((a) => res(new Uint8Array(a))), 'image/png'));
  return { group, mesh, albedoTex, normalTex, albedoPNG, normalPNG, width: W, height: H, tris: 6 };
}

/* ---------- PBR Channel Packers: DirectX Normal (-Y flip) & Packed ORM (R=AO, G=Rough, B=Metal) ---------- */
async function packORMBytes(roughTex, fallbackRough = 0.78) {
  const S = roughTex?.image ? Math.min(512, roughTex.image.width || 512) : 64;
  const c = makeCanvas(S, S), ctx = c.getContext('2d', { willReadFrequently: true });
  if (roughTex?.image) {
    ctx.drawImage(roughTex.image, 0, 0, S, S);
    const img = ctx.getImageData(0, 0, S, S), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const rVal = d[i + 1]; // green channel roughness
      d[i] = 255;     // R = AO (1.0)
      d[i + 1] = rVal; // G = Roughness
      d[i + 2] = 0;   // B = Metallic (0.0)
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } else {
    const rv = Math.round(clamp(fallbackRough, 0.04, 1) * 255);
    ctx.fillStyle = `rgb(255,${rv},0)`;
    ctx.fillRect(0, 0, S, S);
  }
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

async function normalPNGBytes(normalTex, directX = false) {
  if (!normalTex?.image) return null;
  if (!directX) return texToPNGBytes(normalTex, 1024);
  const img = normalTex.image;
  const W = Math.min(1024, img.width || 512), H = Math.min(1024, img.height || 512);
  const c = makeCanvas(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const id = ctx.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) d[i + 1] = 255 - d[i + 1];
  ctx.putImageData(id, 0, 0);
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

async function extractPBRTextures(root, { directXNormals = false, texDir = 'textures' } = {}) {
  const files = [];
  const matRefs = new Map();
  const seenUUID = new Map();
  const pushTex = async (cacheKey, fileKey, fn) => {
    if (seenUUID.has(cacheKey)) return seenUUID.get(cacheKey);
    const bytes = await fn();
    if (!bytes) return null;
    const path = `${texDir}/${fileKey}.png`;
    files.push({ name: path, bytes });
    seenUUID.set(cacheKey, path);
    return path;
  };
  let idx = 0;
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.material || matRefs.has(o.material)) return;
    const clean = (o.material.name || o.name || `mat_${idx}`).replace(/[^a-z0-9_]+/gi, '_');
    matRefs.set(o.material, { name: `${clean}_${idx++}` });
    mats.push(o.material);
  });
  for (const m of mats) {
    const info = matRefs.get(m);
    const k = info.name;
    info.albedo = m.map ? await pushTex(`a_${m.map.uuid}`, `${k}_Albedo`, () => texToPNGBytes(m.map, 1024)) : null;
    info.normal = m.normalMap ? await pushTex(`n_${m.normalMap.uuid}_${directXNormals ? 'dx' : 'gl'}`, `${k}_${directXNormals ? 'NormalDX' : 'NormalGL'}`, () => normalPNGBytes(m.normalMap, directXNormals)) : null;
    info.roughness = m.roughnessMap ? await pushTex(`r_${m.roughnessMap.uuid}`, `${k}_Roughness`, () => texToPNGBytes(m.roughnessMap, 1024)) : null;
    const ormKey = m.roughnessMap ? `orm_${m.roughnessMap.uuid}` : `orm_v_${Math.round((m.roughness ?? 0.78) * 100)}`;
    info.orm = await pushTex(ormKey, `${k}_ORM`, () => packORMBytes(m.roughnessMap, m.roughness ?? 0.78));
    info.emissive = m.emissiveMap ? await pushTex(`e_${m.emissiveMap.uuid}`, `${k}_Emissive`, () => texToPNGBytes(m.emissiveMap, 1024)) : null;
  }
  return { files, matRefs };
}

/* ---------- Wavefront OBJ + MTL Serializer ---------- */
function encodeOBJMTL(root, mtlFilename, matRefs, texPrefix = '') {
  const obj = [`# Exported by Herbario vivo — ${SPECIES[state.species].latin} (${state.species}-${state.seed})`, `mtllib ${mtlFilename}`];
  const mtl = [`# Materials for ${mtlFilename}`];
  const writtenMats = new Set();
  const f3 = (a, b, c) => `${a.toFixed(5)} ${b.toFixed(5)} ${c.toFixed(5)}`;
  const rel = (p) => (p ? `${texPrefix}${p}` : null);

  let vOff = 1, vtOff = 1, vnOff = 1;
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nMat = new THREE.Matrix3();
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });

  for (const m of meshes) {
    const geo = m.geometry;
    const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
    const info = matRefs.get(m.material) || { name: (m.material.name || m.name || 'mat').replace(/[^a-z0-9_]+/gi, '_') };
    const mName = info.name;
    if (!writtenMats.has(mName)) {
      writtenMats.add(mName);
      const mat = m.material;
      mtl.push(`newmtl ${mName}`);
      mtl.push(`Kd ${f3(mat.color.r, mat.color.g, mat.color.b)}`);
      mtl.push('Ks 0.04000 0.04000 0.04000');
      mtl.push(`Ns ${Math.round(lerp(400, 12, clamp(mat.roughness ?? 0.75)))}`);
      mtl.push(`Pr ${clamp(mat.roughness ?? 0.75).toFixed(4)}`);
      mtl.push('Pm 0.0000');
      mtl.push('d 1.0000');
      if (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.005) {
        mtl.push(`Ke ${f3(mat.emissive.r, mat.emissive.g, mat.emissive.b)}`);
      }
      if (info.albedo) mtl.push(`map_Kd ${rel(info.albedo)}`);
      if (info.normal) mtl.push(`map_Bump -bm 1.0 ${rel(info.normal)}`);
      if (info.roughness) mtl.push(`map_Pr ${rel(info.roughness)}`);
      if (info.emissive) mtl.push(`map_Ke ${rel(info.emissive)}`);
      mtl.push('');
    }
    obj.push(`g ${(m.name || mName).replace(/[^a-z0-9_]+/gi, '_')}`);
    obj.push(`usemtl ${mName}`);
    nMat.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      obj.push(`v ${v.x.toFixed(5)} ${v.y.toFixed(5)} ${v.z.toFixed(5)}`);
    }
    if (uv) {
      for (let i = 0; i < uv.count; i++) obj.push(`vt ${uv.getX(i).toFixed(5)} ${uv.getY(i).toFixed(5)}`);
    }
    if (nrm) {
      for (let i = 0; i < nrm.count; i++) {
        n.fromBufferAttribute(nrm, i).applyMatrix3(nMat).normalize();
        obj.push(`vn ${n.x.toFixed(4)} ${n.y.toFixed(4)} ${n.z.toFixed(4)}`);
      }
    }
    const fCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    for (let f = 0; f < fCount; f++) {
      const a = idx ? idx.getX(f * 3) : f * 3;
      const b = idx ? idx.getX(f * 3 + 1) : f * 3 + 1;
      const c = idx ? idx.getX(f * 3 + 2) : f * 3 + 2;
      const fmtV = (i) => {
        const vi = vOff + i;
        if (uv && nrm) return `${vi}/${vtOff + i}/${vnOff + i}`;
        if (uv) return `${vi}/${vtOff + i}`;
        if (nrm) return `${vi}//${vnOff + i}`;
        return `${vi}`;
      };
      obj.push(`f ${fmtV(a)} ${fmtV(b)} ${fmtV(c)}`);
    }
    vOff += pos.count;
    if (uv) vtOff += uv.count;
    if (nrm) vnOff += nrm.count;
  }
  return { obj: obj.join('\n') + '\n', mtl: mtl.join('\n') + '\n' };
}

/* ---------- Helper: export any THREE.Object3D + clips to GLB Uint8Array ---------- */
function toGLBBytes(root, animations = [], maxTextureSize = 1024) {
  return new Promise((resolve, reject) => {
    new THREE.GLTFExporter().parse(root, (buf) => resolve(new Uint8Array(buf)), reject, {
      binary: true, trs: true, maxTextureSize, animations,
    });
  });
}

function countGroupTris(obj) {
  let tris = 0;
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const g = m.geometry;
    tris += g.index ? Math.floor(g.index.count / 3) : Math.floor(g.attributes.position.count / 3);
  });
  return tris;
}

/* ---------- Build complete 4-tier LOD pyramid: LOD0 (hero) + LOD1 (mid) + LOD2 (far) + LOD3 (12-tri Billboard) ---------- */
async function buildLODPyramid(withAnim = state.exportAnim, includeLODs = true) {
  const safeBase = baseName().replace(/[^a-z0-9_]+/gi, '_');
  const lod0 = exportTree(withAnim, plant);
  lod0.root.name = `SM_${safeBase}_LOD0`;
  const levels = [{ id: 'LOD0', root: lod0.root, animations: withAnim ? lod0.animations : [], tris: countGroupTris(lod0.root) }];

  let billboard = null;
  if (includeLODs) {
    const baseOpts = {
      seed: state.seed, season: state.season, size: state.size,
      chaos: state.chaos, droop: state.droop, support: state.support,
      seeds: state.seeds, onlyManual: state.onlyManual,
    };
    const p1 = growPlant(state.species, Object.assign({}, baseOpts, {
      detail: state.quality === 'baja' ? 'baja' : 'media',
      density: clamp(state.density * 0.68, 0.25, 1.5),
    }));
    const lod1 = exportTree(false, p1);
    lod1.root.name = `SM_${safeBase}_LOD1`;
    disposeGroup(p1.group);
    levels.push({ id: 'LOD1', root: lod1.root, animations: [], tris: countGroupTris(lod1.root) });

    const p2 = growPlant(state.species, Object.assign({}, baseOpts, {
      detail: 'baja',
      density: clamp(state.density * 0.40, 0.25, 1.5),
    }));
    const lod2 = exportTree(false, p2);
    lod2.root.name = `SM_${safeBase}_LOD2`;
    disposeGroup(p2.group);
    levels.push({ id: 'LOD2', root: lod2.root, animations: [], tris: countGroupTris(lod2.root) });

    billboard = await captureBillboardImpostor(plant);
    levels.push({ id: 'LOD3_Billboard', root: billboard.group, animations: [], tris: billboard.tris });
  }
  return { safeBase, levels, billboard };
}

/* ---------- Single unified Multi-LOD GLB (LOD0 + LOD1 + LOD2 + LOD3_Billboard in one .glb) ---------- */
async function buildMultiLODGLB(withAnim = state.exportAnim) {
  const { safeBase, levels } = await buildLODPyramid(withAnim, true);
  const master = new THREE.Group();
  master.name = `SM_${safeBase}_MultiLOD`;
  for (const lv of levels) master.add(lv.root);
  const bytes = await toGLBBytes(master, levels[0].animations);
  const summary = levels.map((l) => ({ id: l.id, tris: l.tris }));
  for (const lv of levels) disposeGroup(lv.root);
  return { bytes, summary };
}

/* ---------- Ready-to-Drop Engine Pack Builder (Unity, Unreal Engine 5, Godot 4, Blender 4+, OBJ+PBR) ---------- */
async function buildEnginePack(engine = 'unity', includeLODs = true, withAnim = state.exportAnim) {
  const { safeBase, levels, billboard } = await buildLODPyramid(withAnim, includeLODs);
  const files = [];
  const sp = SPECIES[state.species];
  const isUE = engine === 'unreal5';
  const texDir = (engine === 'unity' || isUE) ? 'Textures' : 'textures';
  const meshDir = engine === 'unity' ? 'Models' : isUE ? 'Meshes' : engine === 'obj' ? '' : 'models';
  const prefix = meshDir ? `${meshDir}/` : '';

  /* Extract standalone PBR textures (+ DirectX normals for UE5, ORM packed maps for UE5/Godot/Unity) */
  const { files: texFiles, matRefs } = await extractPBRTextures(levels[0].root, { directXNormals: isUE, texDir });
  files.push(...texFiles);
  if (billboard) {
    files.push({ name: `${texDir}/${safeBase}_impostor_albedo.png`, bytes: billboard.albedoPNG });
    files.push({ name: `${texDir}/${safeBase}_impostor_normal.png`, bytes: billboard.normalPNG });
  }

  const lodMeta = [];
  if (engine === 'obj') {
    const byMatName = new Map();
    for (const [m, info] of matRefs.entries()) byMatName.set(m.name || info.name, info);
    for (const lv of levels) {
      const mRefs = new Map(matRefs);
      if (lv.id !== 'LOD0' && lv.id !== 'LOD3_Billboard') {
        lv.root.traverse((o) => {
          if (!o.isMesh || !o.material || mRefs.has(o.material)) return;
          const hit = byMatName.get(o.material.name);
          if (hit) mRefs.set(o.material, hit);
        });
      }
      if (lv.id === 'LOD3_Billboard' && billboard) {
        mRefs.set(billboard.mesh.material, {
          name: `${safeBase}_impostor`,
          albedo: `${texDir}/${safeBase}_impostor_albedo.png`,
          normal: `${texDir}/${safeBase}_impostor_normal.png`,
        });
      }
      const base = `${safeBase}_${lv.id}`;
      const { obj, mtl } = encodeOBJMTL(lv.root, `${base}.mtl`, mRefs, '');
      files.push({ name: `${base}.obj`, bytes: obj });
      files.push({ name: `${base}.mtl`, bytes: mtl });
      lodMeta.push({ id: lv.id, file: `${base}.obj`, tris: lv.tris });
    }
  } else {
    const filePrefix = isUE ? `SM_${safeBase}` : safeBase;
    for (const lv of levels) {
      const fname = `${prefix}${filePrefix}_${lv.id}.glb`;
      const texCap = lv.id === 'LOD0' ? 1024 : lv.id === 'LOD1' ? 512 : lv.id === 'LOD2' ? 256 : 1536;
      const glbBytes = await toGLBBytes(lv.root, lv.animations, texCap);
      files.push({ name: fname, bytes: glbBytes });
      lodMeta.push({ id: lv.id, file: fname, tris: lv.tris, animations: lv.animations.map((a) => a.name) });
    }
    if (isUE && includeLODs) {
      const allRoot = new THREE.Group();
      allRoot.name = `SM_${safeBase}_AllLODs`;
      for (const lv of levels) allRoot.add(lv.root);
      files.push({ name: `${prefix}SM_${safeBase}_AllLODs.glb`, bytes: await toGLBBytes(allRoot, levels[0].animations, 1024) });
    }
  }

  if (engine === 'blender4') {
    files.push({ name: `${safeBase}.mtlx`, bytes: buildMTLX() });
  }

  const metadata = {
    generator: 'Herbario vivo',
    engine,
    species: state.species,
    latin: sp.latin,
    name: sp.name,
    seed: state.seed,
    season: state.season,
    health: state.health,
    recovery: state.recover,
    dimensionsMeters: { height: Number(plant.info.height.toFixed(3)), radius: Number(plant.info.radius.toFixed(3)) },
    normalConvention: isUE ? 'DirectX (-Y)' : 'OpenGL (+Y)',
    ormPacking: 'R=AO, G=Roughness, B=Metallic',
    lods: lodMeta,
    screenThresholds: { LOD0: '100%..50%', LOD1: '50%..22%', LOD2: '22%..8%', LOD3_Billboard: '8%..1%' },
  };
  files.push({ name: 'metadata.json', bytes: JSON.stringify(metadata, null, 2) + '\n' });

  /* Engine-specific importer helper scripts + concise Spanish setup guide */
  if (engine === 'unity') {
    files.push({
      name: 'Editor/HerbarioLODSetup.cs',
      bytes: [
        '// Unity Editor Helper — Herbario vivo (requiere com.unity.cloud.gltfast)',
        '// Coloca esta carpeta en Assets/HerbarioVivo/ y ejecuta: Tools -> Herbario vivo -> Crear Prefab LODGroup',
        'using UnityEditor;',
        'using UnityEngine;',
        'using System.Collections.Generic;',
        '',
        'public static class HerbarioLODSetup {',
        '    [MenuItem("Tools/Herbario vivo/Crear Prefab LODGroup")]',
        '    public static void BuildLODPrefab() {',
        `        string baseName = "${safeBase}";`,
        '        string[] suffixes = { "_LOD0", "_LOD1", "_LOD2", "_LOD3_Billboard" };',
        '        float[] heights = { 0.50f, 0.22f, 0.08f, 0.01f };',
        '        var root = new GameObject(baseName + "_LODGroup");',
        '        var lodGroup = root.AddComponent<LODGroup>();',
        '        var lods = new List<LOD>();',
        '        for (int i = 0; i < suffixes.Length; i++) {',
        '            string[] guids = AssetDatabase.FindAssets(baseName + suffixes[i] + " t:GameObject");',
        '            if (guids.Length == 0) continue;',
        '            var asset = AssetDatabase.LoadAssetAtPath<GameObject>(AssetDatabase.GUIDToAssetPath(guids[0]));',
        '            var inst = (GameObject)PrefabUtility.InstantiatePrefab(asset, root.transform);',
        '            inst.name = baseName + suffixes[i];',
        '            lods.Add(new LOD(heights[i], inst.GetComponentsInChildren<Renderer>()));',
        '        }',
        '        lodGroup.SetLODs(lods.ToArray());',
        '        lodGroup.RecalculateBounds();',
        '        Selection.activeGameObject = root;',
        '        Debug.Log("[Herbario vivo] LODGroup creado con " + lods.Count + " niveles.");',
        '    }',
        '}',
        '',
      ].join('\n'),
    });
    files.push({
      name: 'README_Unity.txt',
      bytes: [
        `HERBARIO VIVO — PACK UNITY (glTFast + LODGroup)`,
        `Especie: ${sp.name} (${sp.latin}) | Semilla: ${state.seed} | Estado: ${state.health}`,
        '',
        '1. Instala "glTFast" (com.unity.cloud.gltfast) en Unity Package Manager.',
        '2. Descomprime esta carpeta dentro de Assets/HerbarioVivo/.',
        '3. Los modelos GLB en Models/ incluyen texturas PBR/emisivas y clips glTF 2.0 (Crecimiento, Viento y Recuperacion).',
        '4. Ejecuta el menu: Tools -> Herbario vivo -> Crear Prefab LODGroup para montar automaticamente LOD0..LOD3.',
        '5. En URP/HDRP activa Post-Processing Bloom si usas especies bioluminiscentes o estado Corrompido.',
        '',
      ].join('\n'),
    });
  } else if (isUE) {
    files.push({
      name: 'Scripts/import_unreal5.py',
      bytes: [
        '# Unreal Engine 5 Editor Python Importer — Herbario vivo (Interchange)',
        '# Ejecutar en UE5: Tools -> Execute Python Script -> import_unreal5.py',
        'import os',
        'import unreal',
        '',
        'PACK_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))',
        `DEST_PATH = "/Game/HerbarioVivo/${safeBase}"`,
        'asset_tools = unreal.AssetToolsHelpers.get_asset_tools()',
        'tasks = []',
        '',
        'for sub, folder in (("Meshes", "Meshes"), ("Textures", "Textures")):',
        '    src_dir = os.path.join(PACK_DIR, sub)',
        '    if not os.path.isdir(src_dir): continue',
        '    for fn in sorted(os.listdir(src_dir)):',
        '        if not fn.lower().endswith((".glb", ".png")): continue',
        '        t = unreal.AssetImportTask()',
        '        t.filename = os.path.join(src_dir, fn)',
        '        t.destination_path = f"{DEST_PATH}/{folder}"',
        '        t.automated = True',
        '        t.save = True',
        '        tasks.append(t)',
        '',
        'asset_tools.import_asset_tasks(tasks)',
        '# Asegurar sRGB=False en mapas ORM (R=AO, G=Roughness, B=Metallic) y NormalDX',
        'for asset_path in unreal.EditorAssetLibrary.list_assets(f"{DEST_PATH}/Textures"):',
        '    tex = unreal.EditorAssetLibrary.load_asset(asset_path)',
        '    if isinstance(tex, unreal.Texture2D):',
        '        n = tex.get_name()',
        '        if n.endswith("_ORM") or n.endswith("_Roughness"):',
        '            tex.srgb = False',
        '            tex.compression_settings = unreal.TextureCompressionSettings.TC_MASKS',
        '        elif n.endswith("_NormalDX") or n.endswith("_impostor_normal"):',
        '            tex.srgb = False',
        '            tex.compression_settings = unreal.TextureCompressionSettings.TC_NORMALMAP',
        '        unreal.EditorAssetLibrary.save_loaded_asset(tex)',
        'unreal.log(f"[Herbario vivo] Pack importado en {DEST_PATH} ({len(tasks)} activos).")',
        '',
      ].join('\n'),
    });
    files.push({
      name: 'README_Unreal5.txt',
      bytes: [
        `HERBARIO VIVO — PACK UNREAL ENGINE 5 (Interchange + ORM + NormalDX)`,
        `Especie: ${sp.name} (${sp.latin}) | Semilla: ${state.seed} | Estado: ${state.health}`,
        '',
        '1. Arrastra los .glb de Meshes/ al Content Browser (o ejecuta Scripts/import_unreal5.py desde UE5).',
        '2. Las texturas en Textures/ ya vienen en formato DirectX (*_NormalDX.png, canal Y invertido) y ORM (*_ORM.png: R=AO, G=Roughness, B=Metallic).',
        '3. Para bosques grandes usa SM_*_LOD0..LOD3_Billboard (o activa Nanite en LOD0 en UE 5.4+).',
        '4. En UE 5.6+ las curvas de Morph Targets (Crecimiento / Recuperacion) se importan de forma nativa desde glTF.',
        '',
      ].join('\n'),
    });
  } else if (engine === 'godot4') {
    files.push({
      name: 'scripts/herbario_lod_controller.gd',
      bytes: [
        '# Godot 4 HLOD & Animation Controller — Herbario vivo',
        'extends Node3D',
        '',
        '@export var lod0_distance: float = 18.0',
        '@export var lod1_distance: float = 42.0',
        '@export var lod2_distance: float = 85.0',
        '@export var billboard_max_distance: float = 220.0',
        '',
        'func _ready() -> void:',
        '    _apply_visibility_range("LOD0", 0.0, lod0_distance)',
        '    _apply_visibility_range("LOD1", lod0_distance, lod1_distance)',
        '    _apply_visibility_range("LOD2", lod1_distance, lod2_distance)',
        '    _apply_visibility_range("LOD3_Billboard", lod2_distance, billboard_max_distance)',
        '',
        'func _apply_visibility_range(token: String, begin_m: float, end_m: float) -> void:',
        '    for child in get_children():',
        '        if token in child.name:',
        '            for mi in child.find_children("*", "MeshInstance3D", true, false):',
        '                mi.visibility_range_begin = begin_m',
        '                mi.visibility_range_end = end_m',
        '                mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF',
        '',
        'func play_clip(clip_name: String) -> void:',
        '    for ap in find_children("*", "AnimationPlayer", true, false):',
        '        if ap.has_animation(clip_name):',
        '            ap.play(clip_name)',
        '',
      ].join('\n'),
    });
    files.push({
      name: 'README_Godot4.txt',
      bytes: [
        `HERBARIO VIVO — PACK GODOT 4 (GLB + ORM + HLOD)`,
        `Especie: ${sp.name} (${sp.latin}) | Semilla: ${state.seed} | Estado: ${state.health}`,
        '',
        '1. Copia esta carpeta en res://assets/herbario/.',
        '2. Godot 4 importa automaticamente los .glb con sus Shape Keys (Blend Shapes), materiales PBR y AnimationPlayer.',
        '3. Las texturas *_ORM.png cumplen el estandar nativo de StandardMaterial3D (R=AO, G=Roughness, B=Metallic) y *_NormalGL.png usa OpenGL (+Y).',
        '4. Adjunta scripts/herbario_lod_controller.gd a un Node3D padre con LOD0..LOD3_Billboard para activar HLOD por distancia.',
        '',
      ].join('\n'),
    });
  } else if (engine === 'blender4') {
    files.push({
      name: 'import_herbario_blender.py',
      bytes: [
        '# Blender 4+ Auto-Importer — Herbario vivo (Colecciones LOD0..LOD3 + Shape Keys + Actions)',
        '# Ejecutar en Blender: Scripting -> Open -> import_herbario_blender.py -> Run Script',
        'import os',
        'import bpy',
        '',
        'PACK_DIR = os.path.dirname(os.path.abspath(__file__))',
        'MODELS_DIR = os.path.join(PACK_DIR, "models")',
        `BASE = "${safeBase}"`,
        '',
        'for lod, hide_vp in (("LOD0", False), ("LOD1", True), ("LOD2", True), ("LOD3_Billboard", True)):',
        '    path = os.path.join(MODELS_DIR, f"{BASE}_{lod}.glb")',
        '    if not os.path.isfile(path): continue',
        '    col = bpy.data.collections.new(f"{BASE}_{lod}")',
        '    bpy.context.scene.collection.children.link(col)',
        '    before = set(bpy.data.objects)',
        '    bpy.ops.import_scene.gltf(filepath=path)',
        '    for obj in set(bpy.data.objects) - before:',
        '        for c in list(obj.users_collection): c.objects.unlink(obj)',
        '        col.objects.link(obj)',
        '    col.hide_viewport = hide_vp',
        '    col.hide_render = hide_vp',
        'print(f"[Herbario vivo] {BASE} importado con colecciones LOD y animaciones.")',
        '',
      ].join('\n'),
    });
    files.push({
      name: 'README_Blender.txt',
      bytes: [
        `HERBARIO VIVO — PACK BLENDER 4+ (GLB + MaterialX OpenPBR + LODs)`,
        `Especie: ${sp.name} (${sp.latin}) | Semilla: ${state.seed} | Estado: ${state.health}`,
        '',
        '1. Importa models/*_LOD0.glb desde File -> Import -> glTF 2.0 (o ejecuta import_herbario_blender.py para crear colecciones LOD0..LOD3).',
        '2. En Action Editor / NLA encontraras los clips Crecimiento, Viento y (si aplica) Recuperacion.',
        '3. Incluye tambien el archivo MaterialX (.mtlx) OpenPBR y los mapas PNG OpenGL (+Y) en textures/.',
        '',
      ].join('\n'),
    });
  } else {
    files.push({
      name: 'README_OBJ.txt',
      bytes: [
        `HERBARIO VIVO — PACK UNIVERSAL OBJ + MTL + PBR`,
        `Especie: ${sp.name} (${sp.latin}) | Semilla: ${state.seed} | Estado: ${state.health}`,
        '',
        'Incluye mallas Wavefront .obj + .mtl para cada nivel LOD y todas las texturas PBR en textures/',
        '(Albedo, NormalGL, Roughness, ORM empaquetado, Emissive y Billboard Impostor RGBA + Normal).',
        '',
      ].join('\n'),
    });
  }

  for (const lv of levels) disposeGroup(lv.root);
  if (billboard) { billboard.albedoTex.dispose(); billboard.normalTex.dispose(); }
  return { blob: zipMany(files), fileCount: files.length, metadata };
}

async function saveEnginePack() {
  if (!plant || saveEnginePack.busy) return;
  saveEnginePack.busy = true;
  const btn = $('#savePack');
  const engine = $('#engineTarget')?.value || 'unity';
  const includeLODs = $('#exportLODs')?.checked ?? true;
  btn.disabled = true; btn.textContent = 'Generando pack…';
  try {
    await new Promise((r) => setTimeout(r, 30));
    const { blob, fileCount, metadata } = await buildEnginePack(engine, includeLODs, state.exportAnim);
    await saveFile(`${baseName()}-${engine}.zip`, blob);
    const lodTxt = includeLODs ? `${metadata.lods.length} LODs + Impostor` : 'LOD0';
    toast(`Pack ${engine.toUpperCase()} exportado (${fileCount} archivos, ${lodTxt}).`);
  } catch (e) {
    console.error(e);
    toast('No se ha podido generar el pack de motor. Prueba con calidad «Media» o «Ligera».');
  }
  btn.disabled = false; btn.textContent = 'Pack motor (.zip)';
  saveEnginePack.busy = false;
}

async function saveMultiLOD() {
  if (!plant || saveMultiLOD.busy) return;
  saveMultiLOD.busy = true;
  const btn = $('#saveMultiLOD');
  btn.disabled = true; btn.textContent = 'Horneando LODs…';
  try {
    await new Promise((r) => setTimeout(r, 30));
    const { bytes, summary } = await buildMultiLODGLB(state.exportAnim);
    const fname = `${baseName()}-multiLOD.glb`;
    if (window.claude?.use) await saveFile(`${baseName()}-multiLOD-glb.zip`, zip(fname, bytes));
    else await saveFile(fname, new Blob([bytes], { type: 'model/gltf-binary' }));
    const info = summary.map((s) => `${s.id}: ${fmt(s.tris)}`).join(' · ');
    toast(`GLB Multi-LOD exportado (${info} triángulos).`);
  } catch (e) {
    console.error(e);
    toast('No se ha podido exportar el GLB Multi-LOD. Prueba con calidad «Media» o «Ligera».');
  }
  btn.disabled = false; btn.textContent = 'GLB Multi-LOD';
  saveMultiLOD.busy = false;
}

/* Bind new export buttons synchronously (80_app.js main() has already initialized DOM and window.__flora) */
$('#savePack')?.addEventListener('click', saveEnginePack);
$('#saveMultiLOD')?.addEventListener('click', saveMultiLOD);
if (window.__flora) {
  Object.assign(window.__flora, { buildEnginePack, buildMultiLODGLB, captureBillboardImpostor });
}
