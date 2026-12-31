'use strict';
/* SpeedTree-style Studio UI controller:
   - Tabbed Left Dock (68-species searchable/filterable Library + Parts Outliner)
   - Tabbed Right Inspector (Forma / Estado / Ambiente / Exportar)
   - Top Toolbar: Viewport Shading (PBR / Estilizado / Normales / Malla), Live LOD Preview (LOD0..LOD3 Billboard),
     JSON Recipe Save/Load, Live Telemetry & Dark/Light Theme toggle
   - Bottom Studio Timeline HUD (Crecimiento / Purificación / Viento) + Quick Camera Presets */

(() => {
  let shadingMode = 'pbr';
  let activeLOD = 'lod0';
  let previewObj = null;
  let previewBB = null;
  let tlChannel = 'growth';
  const origMaterials = new WeakMap();
  const normalDebugMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

  const PART_LABELS = {
    bark: 'Corteza y ramas', leaf: 'Follaje / Hojas', flower: 'Flores', fruit: 'Frutos',
    cap: 'Sombreros', gills: 'Láminas', stipe: 'Tallo / Pie', skirt: 'Anillo', warts: 'Verrugas',
    pores: 'Poros', top: 'Parte superior', under: 'Envés', moss: 'Musgo', grass: 'Hierba',
    twig: 'Ramitas', litter: 'Hojarasca', log: 'Tronco caído', soil: 'Sustrato / Tierra',
    stake: 'Tutor', stem: 'Tallo', stems: 'Tallos', vine: 'Enredadera', soporte: 'Soporte 3D',
    stone: 'Piedras', crystal: 'Cristales', shelves: 'Hongos en repisa', fronds: 'Frondes',
    petals: 'Pétalos', heart: 'Centro / Estambres', plume: 'Plumas', drapes: 'Guirnaldas',
    pearls: 'Perlas', tendril: 'Zarcillos', pot: 'Maceta', water: 'Estanque / Agua',
    cactus: 'Cuerpo cactus', pads: 'Palas / Hojas', blades: 'Hojas / Espadas', stalk: 'Tallos',
    cattail: 'Espigas', cane: 'Cañas', skin: 'Piel', teeth: 'Espinas', rachis: 'Raquis',
    boot: 'Base', cob: 'Mazorca', husk: 'Vaina', silk: 'Seda', carrot: 'Raíz',
    cabbage: 'Repollo', head: 'Cabeza', leaves: 'Hojas', pumpkin: 'Calabaza',
    calyx: 'Cáliz', pod: 'Vaina', disk: 'Disco', core: 'Centro', whip: 'Ramas colgantes', pollen: 'Estróbilos de polen',
  };
  const SUBSTRATE_KEYS = new Set(['moss', 'grass', 'litter', 'log', 'soil', 'stake', 'stone', 'pot', 'water', 'soporte']);

  /* ---------- Dock & Inspector Tab Switching ---------- */
  function bindTabs(tabBarId, attr) {
    const bar = $('#' + tabBarId);
    if (!bar) return;
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('button[role="tab"]');
      if (!btn) return;
      const target = btn.dataset[attr];
      bar.querySelectorAll('button[role="tab"]').forEach((b) => {
        const on = b === btn;
        b.setAttribute('aria-selected', String(on));
        const pane = $('#' + b.dataset[attr]);
        if (pane) pane.hidden = !on;
      });
      if (target === 'outlinerPane') rebuildOutliner();
    });
  }
  bindTabs('leftTabs', 'pane');
  bindTabs('inspTabs', 'tab');

  /* ---------- Dark / Light Studio Theme Toggle ---------- */
  const themeBtn = $('#themeToggle');
  themeBtn?.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    document.documentElement.setAttribute('data-theme', isLight ? 'dark' : 'light');
    themeBtn.textContent = isLight ? 'Claro' : 'Oscuro';
  });

  /* ---------- Searchable & Filterable 68-Species Library ---------- */
  const SHORT_CAT = {
    'Árboles': 'Árboles', 'Árboles frutales': 'Frutales', 'Fantasía y bosque encantado': 'Fantasía',
    'Hongos': 'Hongos', 'Verduras y hortalizas': 'Huerta', 'Hierbas y medicinales': 'Medicinales',
    'Desierto y suculentas': 'Desierto', 'Arbustos y matorrales': 'Arbustos', 'Acuáticas y ribera': 'Acuáticas',
    'Plantas': 'Plantas', 'Flores': 'Flores', 'Enredaderas': 'Enredaderas',
  };
  let activeCat = 'ALL';
  function initLibraryFilters() {
    const spBox = $('#species'), catBar = $('#catFilters'), libBtn = $('#libTabBtn');
    if (!spBox || !catBar) return;
    const totalCount = Object.keys(SPECIES).length;
    if (libBtn) libBtn.textContent = `Biblioteca (${totalCount})`;

    const groups = [];
    spBox.querySelectorAll('h3').forEach((h) => groups.push(h.textContent));
    const addPill = (val, label) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cat-pill'; b.dataset.cat = val; b.textContent = label;
      b.setAttribute('aria-pressed', String(val === 'ALL'));
      b.addEventListener('click', () => {
        activeCat = val;
        catBar.querySelectorAll('.cat-pill').forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.cat === val)));
        filterSpecies();
      });
      catBar.appendChild(b);
    };
    addPill('ALL', 'Todas');
    for (const g of groups) addPill(g, SHORT_CAT[g] || g);
    $('#spSearch')?.addEventListener('input', filterSpecies);
  }
  function filterSpecies() {
    const q = ($('#spSearch')?.value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const spBox = $('#species');
    if (!spBox) return;
    const heads = spBox.querySelectorAll('h3');
    heads.forEach((h) => {
      const row = h.nextElementSibling;
      const gName = h.textContent;
      const catOk = activeCat === 'ALL' || activeCat === gName;
      let vis = 0;
      row.querySelectorAll('.chip').forEach((btn) => {
        const sp = SPECIES[btn.dataset.key];
        const txt = `${sp?.name || ''} ${sp?.latin || ''} ${sp?.family || ''} ${gName}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const show = catOk && (!q || txt.includes(q));
        btn.hidden = !show;
        if (show) vis++;
      });
      h.hidden = vis === 0;
      row.hidden = vis === 0;
    });
  }

  /* ---------- SpeedTree / Blender Parts Outliner ---------- */
  function rebuildOutliner() {
    const list = $('#outlinerList');
    if (!list || !plant) return;
    list.innerHTML = '';
    const meshes = [], lights = [];
    plant.group.children.forEach((c) => {
      if (c.isMesh) meshes.push(c);
      else if (c.isLight) lights.push(c);
    });
    const makeRow = (obj, label, extra, tag) => {
      const row = document.createElement('label');
      row.className = 'out-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = obj.visible;
      cb.addEventListener('change', () => { obj.visible = cb.checked; draw(); });
      const nm = document.createElement('span');
      nm.className = 'out-name'; nm.textContent = label;
      row.append(cb, nm);
      if (tag) { const tg = document.createElement('span'); tg.className = 'out-tag'; tg.textContent = tag; row.appendChild(tg); }
      if (extra) { const tr = document.createElement('span'); tr.className = 'out-tris'; tr.textContent = extra; row.appendChild(tr); }
      list.appendChild(row);
    };
    meshes.forEach((m, idx) => {
      const raw = (m.name || `parte_${idx}`).split('_')[0];
      const lbl = PART_LABELS[raw] || m.name || `Parte ${idx + 1}`;
      const g = m.geometry;
      const baseT = g.index ? Math.floor(g.index.count / 3) : Math.floor(g.attributes.position.count / 3);
      const tris = m.isInstancedMesh ? baseT * m.count : baseT;
      const triTxt = tris >= 1000 ? `${(tris / 1000).toFixed(1)}k Δ` : `${tris} Δ`;
      const isSub = SUBSTRATE_KEYS.has(raw) || m === plant.support;
      makeRow(m, lbl, triTxt, isSub ? 'base' : (m.isInstancedMesh ? `×${m.count}` : ''));
    });
    lights.forEach((l, i) => makeRow(l, `Luz mágica #${i + 1}`, '', 'luz'));
  }
  $('#outShowAll')?.addEventListener('click', () => {
    if (!plant) return;
    plant.group.children.forEach((c) => (c.visible = true));
    rebuildOutliner(); draw();
  });
  $('#outOnlyPlant')?.addEventListener('click', () => {
    if (!plant) return;
    plant.group.children.forEach((c) => {
      if (!c.isMesh) return;
      const raw = (c.name || '').split('_')[0];
      c.visible = !(SUBSTRATE_KEYS.has(raw) || c === plant.support);
    });
    rebuildOutliner(); draw();
  });

  /* ---------- Viewport Shading Modes: PBR / Estilizado / Normales / Malla ---------- */
  function applyShadingToGroup(grp) {
    if (!grp) return;
    grp.traverse((o) => {
      if (!o.isMesh) return;
      if (!origMaterials.has(o)) origMaterials.set(o, o.material);
      const baseMat = origMaterials.get(o);
      if (shadingMode === 'normals') {
        o.material = normalDebugMat;
      } else {
        o.material = baseMat;
        if (baseMat && 'wireframe' in baseMat) baseMat.wireframe = shadingMode === 'wire';
      }
    });
  }
  function setShading(mode) {
    shadingMode = mode;
    SHARED.uStylized.value = mode === 'stylized' ? 1 : 0;
    $('#viewShading')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === mode)));
    applyShadingToGroup(plant?.group);
    applyShadingToGroup(previewObj);
    draw();
  }
  $('#viewShading')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-s]');
    if (b) setShading(b.dataset.s);
  });

  /* ---------- Live LOD Preview (LOD0 / LOD1 / LOD2 / Billboard Impostor in Viewport!) ---------- */
  function clearLODPreview() {
    if (previewObj) {
      world.scene.remove(previewObj);
      disposeGroup(previewObj);
      previewObj = null;
    }
    if (previewBB) {
      previewBB.albedoTex.dispose(); previewBB.normalTex.dispose();
      previewBB = null;
    }
    if (plant) plant.group.visible = true;
    const ban = $('#lodBanner');
    if (ban) ban.hidden = true;
    activeLOD = 'lod0';
    $('#viewLOD')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === 'lod0')));
    updateHudStats();
  }
  async function setLODPreview(level) {
    if (!plant || busy) return;
    if (level === activeLOD) return;
    clearLODPreview();
    if (level === 'lod0') { draw(); return; }
    activeLOD = level;
    $('#viewLOD')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === level)));
    const ban = $('#lodBanner');
    if (ban) { ban.hidden = false; ban.textContent = `Generando ${level.toUpperCase()}…`; }
    try {
      let tris = 0, label = level.toUpperCase();
      if (level === 'billboard') {
        previewBB = await captureBillboardImpostor(plant);
        previewObj = previewBB.group;
        tris = previewBB.tris;
        label = `LOD3 Billboard Impostor (${tris} Δ · 3 vistas)`;
      } else {
        const baseOpts = {
          seed: state.seed, season: state.season, size: state.size, chaos: state.chaos,
          droop: state.droop, support: state.support, seeds: state.seeds, onlyManual: state.onlyManual,
        };
        const pLod = growPlant(state.species, Object.assign({}, baseOpts,
          level === 'lod1'
            ? { detail: state.quality === 'baja' ? 'baja' : 'media', density: clamp(state.density * 0.68, 0.25, 1.5) }
            : { detail: 'baja', density: clamp(state.density * 0.40, 0.25, 1.5) }
        ));
        previewObj = pLod.group;
        tris = Math.round(pLod.info.tris);
        label = `${level.toUpperCase()} (${fmt(tris)} Δ)`;
      }
      plant.group.visible = false;
      world.scene.add(previewObj);
      applyShadingToGroup(previewObj);
      if (ban) ban.textContent = `Vista previa: ${label}`;
      updateHudStats(tris, level.toUpperCase());
      draw();
    } catch (err) {
      console.error(err);
      clearLODPreview();
      toast('No se ha podido generar la vista previa de LOD.');
    }
  }
  $('#viewLOD')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-l]');
    if (b) setLODPreview(b.dataset.l);
  });

  /* ---------- Live Telemetry HUD ---------- */
  function updateHudStats(overrideTris = null, lodTag = 'LOD0') {
    const el = $('#hudStats');
    if (!el || !plant) return;
    const tris = overrideTris ?? plant.info.tris;
    const tStr = tris >= 1e6 ? `${(tris / 1e6).toFixed(2)}M` : tris >= 1000 ? `${Math.round(tris / 1000)}k` : `${Math.round(tris)}`;
    const parts = plant.group.children.filter((c) => c.isMesh).length;
    el.textContent = `${lodTag} · ${tStr} Δ · ${parts} partes`;
  }

  /* ---------- Quick Camera Presets (SpeedTree style) ---------- */
  function setCameraPreset(preset) {
    if (!plant) return;
    if (preset === 'frame') { frame(); draw(); return; }
    const b = plant.info.box;
    const h = Math.max(0.18, b.max.y), w = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 2;
    const r = Math.max(h, w) * 0.85;
    if (preset === 'front') {
      controls.target.set(0, h * 0.48, 0);
      camera.position.set(0, h * 0.52, r * 2.15);
    } else if (preset === 'side') {
      controls.target.set(0, h * 0.48, 0);
      camera.position.set(r * 2.15, h * 0.52, 0);
    } else if (preset === 'top') {
      controls.target.set(0, h * 0.45, 0);
      camera.position.set(0, h + r * 2.1, r * 0.25);
    } else if (preset === 'macro') {
      controls.target.set(0, h * 0.42, 0);
      camera.position.set(r * 0.52, h * 0.46, r * 0.72);
    }
    controls.update();
    draw();
  }
  $('#camBar')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cam]');
    if (b) setCameraPreset(b.dataset.cam);
  });

  /* ---------- Bottom Studio Timeline HUD (synced 2-way with Crecimiento / Purificación / Viento) ---------- */
  function syncTimelineUI() {
    const scrub = $('#tlScrub'), val = $('#tlVal'), playBtn = $('#tlPlay'), loopBtn = $('#tlLoop');
    if (!scrub) return;
    $('#tlMode')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tl === tlChannel)));
    if (tlChannel === 'growth') {
      scrub.min = '0'; scrub.max = '1'; scrub.step = '0.005'; scrub.value = String(state.age);
      val.textContent = `${Math.round(state.age * 100)} %`;
      playBtn.disabled = false; playBtn.textContent = $('#play')?.textContent === 'Pausar' ? '⏸' : '▶';
      loopBtn.setAttribute('aria-pressed', String(state.loopAge));
    } else if (tlChannel === 'recover') {
      scrub.min = '0'; scrub.max = '1'; scrub.step = '0.005'; scrub.value = String(state.recover);
      val.textContent = state.health === 'sano' ? 'Sano' : `${Math.round(state.recover * 100)} %`;
      playBtn.disabled = false; playBtn.textContent = $('#playRecover')?.textContent === 'Pausar' ? '⏸' : '▶';
      loopBtn.setAttribute('aria-pressed', String(state.loopRecover));
    } else {
      scrub.min = '0'; scrub.max = '2.5'; scrub.step = '0.05'; scrub.value = String(state.wind);
      val.textContent = `${state.wind.toFixed(1)}×`;
      playBtn.disabled = true; playBtn.textContent = '≈';
      loopBtn.setAttribute('aria-pressed', 'false');
    }
  }
  $('#tlMode')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tl]');
    if (!b) return;
    tlChannel = b.dataset.tl;
    if (tlChannel === 'recover' && state.health === 'sano') setHealth('corrompido');
    syncTimelineUI();
  });
  $('#tlScrub')?.addEventListener('input', (e) => {
    const v = +e.target.value;
    if (tlChannel === 'growth') {
      setAge(v);
    } else if (tlChannel === 'recover') {
      if (state.health === 'sano') setHealth('corrompido');
      setRecover(v);
    } else {
      state.wind = v; SHARED.uWind.value = v;
      const w = $('#wind'); if (w) { w.value = v; w.dispatchEvent(new Event('input')); }
    }
    syncTimelineUI();
  });
  $('#tlPlay')?.addEventListener('click', () => {
    if (tlChannel === 'growth') $('#play')?.click();
    else if (tlChannel === 'recover') {
      if (state.health === 'sano') setHealth('corrompido');
      $('#playRecover')?.click();
    }
    syncTimelineUI();
  });
  $('#tlLoop')?.addEventListener('click', () => {
    if (tlChannel === 'growth') {
      state.loopAge = !state.loopAge;
      const c = $('#loopAge'); if (c) c.checked = state.loopAge;
    } else if (tlChannel === 'recover') {
      state.loopRecover = !state.loopRecover;
      const c = $('#loopRecover'); if (c) c.checked = state.loopRecover;
    }
    syncTimelineUI();
  });
  $('#tlReset')?.addEventListener('click', () => {
    if (tlChannel === 'growth') $('#resetAge')?.click();
    else if (tlChannel === 'recover') $('#resetRecover')?.click();
    else { state.wind = 0.7; SHARED.uWind.value = 0.7; const w = $('#wind'); if (w) { w.value = 0.7; w.dispatchEvent(new Event('input')); } }
    syncTimelineUI();
  });
  window.__syncTimeline = syncTimelineUI;
  syncTimelineUI();

  /* ---------- Reproducible JSON Recipe Save / Load (inspired by ProcThreeTree) ---------- */
  function exportRecipe() {
    return {
      format: 'herbario-vivo-recipe',
      version: 1,
      species: state.species, seed: state.seed, season: state.season,
      hour: state.hour, wind: state.wind, size: state.size, density: state.density,
      chaos: state.chaos, droop: state.droop, mode: state.mode, quality: state.quality,
      health: state.health, recover: state.recover, age: state.age,
      support: state.support, seeds: state.seeds, onlyManual: state.onlyManual,
      shading: shadingMode,
    };
  }
  function importRecipe(data) {
    if (!data || !SPECIES[data.species]) throw new Error('Especie no reconocida en la receta JSON');
    const keys = ['species', 'seed', 'season', 'hour', 'wind', 'size', 'density', 'chaos', 'droop', 'mode', 'quality', 'support', 'seeds', 'onlyManual'];
    for (const k of keys) if (data[k] !== undefined) state[k] = data[k];
    if ($('#seed')) $('#seed').value = state.seed;
    for (const id of ['size', 'density', 'chaos', 'droop', 'wind', 'hour']) {
      const el = $('#' + id);
      if (el) { el.value = state[id]; }
    }
    SHARED.uWind.value = state.wind;
    world.setTime(state.hour);
    syncHourUI();
    $('#species')?.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.key === state.species)));
    $('#season')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.season)));
    $('#mode')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.mode)));
    $('#quality')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.quality)));
    setHealth(data.health || 'sano');
    if (data.health && data.health !== 'sano' && data.recover !== undefined) setRecover(data.recover);
    if (data.shading) setShading(data.shading);
    regenerate({ reframe: true, animate: false });
    if (data.age !== undefined) setTimeout(() => setAge(data.age), 80);
    toast(`Receta cargada: ${SPECIES[state.species].name} (#${state.seed}).`);
  }
  $('#saveRecipe')?.addEventListener('click', () => {
    const json = JSON.stringify(exportRecipe(), null, 2) + '\n';
    saveFile(`${baseName()}.herbario.json`, new Blob([json], { type: 'application/json' }));
  });
  async function openRecipeDialog() {
    if (window.__TAURI__?.core?.invoke) {
      try {
        const text = await window.__TAURI__.core.invoke('open_recipe_file');
        if (text) importRecipe(JSON.parse(text));
      } catch (err) {
        console.error(err);
        toast(`Receta no válida: ${err?.message || err}`);
      }
      return;
    }
    $('#recipeFile')?.click();
  }
  $('#loadRecipe')?.addEventListener('click', openRecipeDialog);
  $('#recipeFile')?.addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { importRecipe(JSON.parse(await f.text())); }
    catch (err) { console.error(err); toast(`Receta no válida: ${err.message}`); }
  });

  /* ---------- Native Tauri Desktop Menu Bar Bridge ---------- */
  window.__studioMenuAction = (cmd) => {
    switch (cmd) {
      case 'open_recipe': openRecipeDialog(); break;
      case 'save_recipe': $('#saveRecipe')?.click(); break;
      case 'export_photo': $('#savePhoto')?.click(); break;
      case 'export_glb': $('#saveModel')?.click(); break;
      case 'cam_frame': setCameraPreset('frame'); break;
      case 'shade_pbr': setShading('pbr'); break;
      case 'shade_stylized': setShading('stylized'); break;
      case 'shade_normals': setShading('normals'); break;
      case 'shade_wire': setShading('wire'); break;
      case 'toggle_theme': $('#themeToggle')?.click(); break;
      case 'regen': $('#regen')?.click(); break;
      case 'play_growth': $('#tlPlay')?.click(); break;
    }
  };

  /* ---------- Sync whenever a specimen finishes regenerating ---------- */
  window.addEventListener('flora:ready', () => {
    clearLODPreview();
    applyShadingToGroup(plant?.group);
    rebuildOutliner();
    updateHudStats();
    syncTimelineUI();
  });

  initLibraryFilters();
  if (window.__flora) {
    Object.assign(window.__flora, { setShading, setLODPreview, setCameraPreset, exportRecipe, importRecipe, rebuildOutliner });
  }
})();
