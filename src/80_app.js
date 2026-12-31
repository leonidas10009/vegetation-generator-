/* ---------- application ---------- */
const $ = (s) => document.querySelector(s);
const fmt = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const TEST = typeof window.__FLORA_TEST !== 'undefined' ? window.__FLORA_TEST : null;

const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
const state = Object.assign({
  species: 'roble', seed: 2718, season: 'verano', hour: 16.6, wind: 0.7,
  size: 1, density: 1, chaos: 1, droop: 0, mode: 'ejemplar', spin: false, dof: true, ssao: true, loopAge: false, exportAnim: true, support: 'muro', seeds: [], onlyManual: false, age: 1,
  health: 'sano', recover: 1, loopRecover: false,
  quality: coarse || Math.min(innerWidth, innerHeight) < 600 ? 'media' : 'alta',
}, TEST || {});

const MEDITERRANEAN = ['olivo', 'palmera', 'limonero', 'naranjo', 'higuera', 'lavanda', 'agave', 'cipres', 'pino', 'amapola', 'romero', 'tomillo', 'salvia'];
const BACKDROPS = (sp) => (sp === 'palmera' ? ['palmera', 'pino', 'cipres']
  : sp === 'baobab' ? ['baobab', 'olivo', 'palmera']
  : sp === 'secuoya' ? ['secuoya', 'abeto_alpino', 'pino']
  : SPECIES[sp]?.biome === 'enchanted' ? ['arbol_trenzador', 'arbol_almas', 'roble_cristal']
  : SPECIES[sp]?.biome === 'desert' ? ['saguaro', 'arbol_josue', 'olivo']
  : SPECIES[sp]?.biome === 'wetland' ? ['sauce', 'abedul', 'roble']
  : SPECIES[sp]?.group === 'Hongos' ? ['roble', 'abedul', 'pino']
  : SPECIES[sp]?.group === 'Verduras y hortalizas' ? ['manzano', 'olivo', 'cipres']
  : SPECIES[sp]?.group === 'Hierbas y medicinales' ? ['olivo', 'cipres', 'manzano']
  : MEDITERRANEAN.includes(sp) ? ['pino', 'olivo', 'cipres']
  : sp === 'bambu' || sp === 'monstera' ? ['roble', 'bambu', 'arce'] : ['roble', 'arce', 'pino']);
const COMPANIONS = {
  roble: ['helecho', 'arce', 'amapola'], arce: ['helecho', 'abedul', 'roble'], abedul: ['helecho', 'arce', 'amapola'], olivo: ['lavanda', 'cipres', 'amapola'],
  cerezo: ['manzano', 'helecho', 'amapola'], sauce: ['helecho', 'abedul', 'bambu'], limonero: ['naranjo', 'lavanda', 'olivo'], pino: ['lavanda', 'agave', 'olivo'],
  cipres: ['lavanda', 'olivo', 'amapola'], palmera: ['agave', 'olivo', 'lavanda'], bambu: ['helecho', 'arce', 'cerezo'], helecho: ['roble', 'abedul', 'arce'],
  monstera: ['bambu', 'palmera', 'helecho'], agave: ['olivo', 'palmera', 'lavanda'], lavanda: ['olivo', 'cipres', 'amapola'], girasol: ['amapola', 'maiz', 'lavanda'], amapola: ['olivo', 'lavanda', 'pino'],
  /* fruit trees */
  manzano: ['peral', 'cerezo', 'amapola'], naranjo: ['limonero', 'olivo', 'lavanda'], melocotonero: ['manzano', 'cerezo', 'lavanda'], peral: ['manzano', 'cerezo', 'amapola'], higuera: ['olivo', 'limonero', 'lavanda'],
  /* fungi woodland ecosystems */
  amanita: ['helecho', 'abedul', 'boletus'], boletus: ['helecho', 'roble', 'rebozuelo'], rebozuelo: ['helecho', 'roble', 'boletus'],
  shiitake: ['helecho', 'roble', 'ostra'], ostra: ['helecho', 'arce', 'shiitake'], colmenilla: ['helecho', 'abedul', 'arce'],
  /* vegetable kitchen garden (huerta) */
  tomatera: ['pimiento', 'berenjena', 'girasol'], pimiento: ['tomatera', 'berenjena', 'repollo'], berenjena: ['tomatera', 'pimiento', 'calabaza'],
  calabaza: ['maiz', 'girasol', 'repollo'], zanahoria: ['repollo', 'brocoli', 'tomatera'], repollo: ['brocoli', 'zanahoria', 'calabaza'],
  brocoli: ['repollo', 'zanahoria', 'pimiento'], maiz: ['calabaza', 'girasol', 'tomatera'],
  /* enchanted fantasy bioluminescent forest */
  mycena_luz: ['setas_hadas', 'helecho_estelar', 'arbol_trenzador'],
  setas_hadas: ['mycena_luz', 'loto_invernadero', 'arbol_trenzador'],
  arbol_trenzador: ['mycena_luz', 'loto_invernadero', 'arbol_almas'],
  glicinia_arcana: ['loto_invernadero', 'mycena_luz', 'arbol_trenzador'],
  loto_invernadero: ['mycena_luz', 'helecho_estelar', 'arbol_trenzador'],
  arbol_almas: ['setas_hadas', 'flor_luna', 'roble_cristal'],
  roble_cristal: ['helecho_estelar', 'mycena_luz', 'arbol_trenzador'],
  helecho_estelar: ['mycena_luz', 'loto_invernadero', 'roble_cristal'],
  flor_luna: ['setas_hadas', 'helecho_estelar', 'arbol_almas'],
  espiral_pandora: ['flor_luna', 'loto_invernadero', 'arbol_almas'],
  /* medicinal & aromatic herbs */
  romero: ['tomillo', 'salvia', 'lavanda'], menta: ['albahaca', 'manzanilla', 'calendula'], albahaca: ['tomatera', 'menta', 'romero'],
  manzanilla: ['calendula', 'equinacea', 'amapola'], tomillo: ['romero', 'salvia', 'lavanda'], salvia: ['romero', 'tomillo', 'lavanda'],
  calendula: ['manzanilla', 'equinacea', 'albahaca'], equinacea: ['manzanilla', 'calendula', 'lavanda'],
  /* desert, shrubs, wetlands & exotic trees */
  saguaro: ['nopal', 'agave', 'arbol_josue'], nopal: ['saguaro', 'aloe', 'agave'], arbol_josue: ['saguaro', 'nopal', 'aloe'], aloe: ['nopal', 'agave', 'saguaro'],
  hortensia: ['rosal_arbustivo', 'lavanda', 'helecho'], zarzamora: ['enebro', 'helecho', 'roble'], enebro: ['abeto_alpino', 'pino', 'zarzamora'], rosal_arbustivo: ['hortensia', 'lavanda', 'amapola'],
  espadana: ['papiro', 'nenufar', 'sauce'], nenufar: ['espadana', 'papiro', 'sauce'], papiro: ['espadana', 'nenufar', 'hierba_pampa'], hierba_pampa: ['espadana', 'lavanda', 'olivo'],
  abeto_alpino: ['enebro', 'pino', 'secuoya'], baobab: ['palmera', 'olivo', 'aloe'], secuoya: ['abeto_alpino', 'helecho', 'enebro'], bonsai: ['bambu', 'arce', 'helecho'],
};

const canvas = $('#gl');
let renderer, world, post, camera, controls, plant = null, grove = [], growStart = 0, lastKey = '', busy = false, pending = null;

function fail(msg) {
  $('#loading').hidden = false;
  $('#loading').classList.add('error');
  $('#loadingText').textContent = msg;
}

function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  } catch (e) {
    fail('Este navegador no puede usar WebGL, que es necesario para dibujar en 3D. Prueba con Chrome, Edge, Firefox o Safari actualizados.');
    return false;
  }
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.debug.checkShaderErrors = !!TEST;
  MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  world = new World(renderer);
  post = new Post(renderer);
  camera = new THREE.PerspectiveCamera(34, 1, 0.08, 1200);
  controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.screenSpacePanning = true;
  controls.autoRotateSpeed = 0.9;
  return true;
}

const pixelRatio = () => Math.min(window.devicePixelRatio || 1, state.quality === 'ultra' ? 2.0 : state.quality === 'alta' ? 1.5 : state.quality === 'media' ? 1.25 : 1);
function resize() {
  const st = $('#stage');
  const w = Math.max(2, st.clientWidth), h = Math.max(2, st.clientHeight), pr = TEST ? 1 : pixelRatio();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  post.setSize(Math.round(w * pr), Math.round(h * pr), state.quality === 'baja' ? 0 : state.quality === 'media' ? 2 : 4);
}

/* ---------- camera framing ---------- */
function frame() {
  const info = plant.info, b = info.box, sp = SPECIES[state.species];
  const h = Math.max(0.14, b.max.y), w = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 2;
  const macro = h < 0.65 && !sp.vine;
  const v = camera.fov * DEG / 2, hz = Math.atan(Math.tan(v) * camera.aspect);
  let d = Math.max((h * 1.18) / (2 * Math.tan(v)), (w * 1.04) / (2 * Math.tan(hz))) + w * 0.22;
  let ty = h * 0.46, el = h > 3.5 ? 4 : h > 1.4 ? 12 : 24, az = 0;
  if (sp.vine) { el = 9; az = state.support === 'muro' || state.support === 'celosia' ? 14 : 26; d *= 1.04; }
  if (sp.group === 'Hongos' || state.species === 'mycena_luz' || state.species === 'setas_hadas') { el = 13; az = 18; d *= 0.86; ty = h * 0.44; }
  if (state.species === 'helecho_estelar' || state.species === 'flor_luna' || state.species === 'espiral_pandora' || state.species === 'loto_invernadero') { el = 16; az = 18; d *= 0.90; ty = h * 0.45; }
  if (sp.group === 'Verduras y hortalizas') {
    el = macro ? 26 : 15; az = 18; d *= macro ? 0.92 : 0.96; ty = h * 0.44;
  }
  if (sp.group === 'Hierbas y medicinales') {
    el = macro ? 24 : 18; az = 18; d *= 0.88; ty = h * 0.44;
  }
  if (state.species === 'nenufar') { el = 28; az = 18; d *= 0.88; ty = h * 0.35; }
  if (state.species === 'bonsai' || state.species === 'aloe') { el = 18; az = 16; d *= 0.88; ty = h * 0.46; }
  if (state.species === 'agave') { el = 20; d *= 0.92; }
  if (state.species === 'helecho') el = 30;
  if (state.species === 'amapola') { el = 24; d *= 0.8; ty = h * 0.4; }
  if (state.species === 'lavanda') { el = 22; d *= 0.85; }
  if (state.mode === 'paisaje') {
    const small = h < 2.6;
    d = macro ? Math.max(2.2, d * 2.4) : small ? Math.max(6.5, d * 2) : d * 1.55;
    el = macro ? 19 : small ? 17 : 11; az = 18; ty = small ? h * 0.35 : h * 0.4;
  }
  const a = az * DEG, e = el * DEG;
  camera.near = clamp(d * 0.025, 0.015, 0.08);
  camera.updateProjectionMatrix();
  controls.target.set(0, ty, 0);
  camera.position.set(Math.sin(a) * Math.cos(e) * d, Math.max(macro ? 0.09 : 0.35, ty + Math.sin(e) * d), Math.cos(a) * Math.cos(e) * d);
  controls.minDistance = Math.max(macro ? 0.14 : 0.35, d * 0.14);
  controls.maxDistance = Math.max(macro ? 6 : 14, d * 2.8);
  controls.update();
}

/* ---------- landscape: a few generated variants placed many times ---------- */
function clonePlant(p) {
  const g = new THREE.Group();
  p.group.children.forEach((m) => {
    if (!m.isMesh) return;
    let c;
    if (m.isInstancedMesh) {
      c = new THREE.InstancedMesh(m.geometry, m.material, m.count);
      c.instanceMatrix = m.instanceMatrix; c.instanceColor = m.instanceColor;
    } else c = new THREE.Mesh(m.geometry, m.material);
    c.customDepthMaterial = m.customDepthMaterial;
    c.castShadow = c.receiveShadow = true;
    c.frustumCulled = true;
    g.add(c);
  });
  return g;
}

function disposeGroup(group) {
  group.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose();
    if (m.isInstancedMesh) m.dispose();
  });
}
function clearGrove() {
  grove.forEach((g) => { g.objects.forEach((o) => world.scene.remove(o)); disposeGroup(g.plant.group); });
  grove = [];
}

function buildGrove() {
  clearGrove();
  const main = plant.info;
  const rng = makeRng(state.seed * 7 + 3);
  const q = state.quality === 'ultra' ? 1.25 : state.quality === 'alta' ? 1 : state.quality === 'media' ? 0.65 : 0.4;
  const small = main.height < 2.6;
  const variant = (sp, seed, size) => growPlant(sp, { seed, season: state.season, size, density: state.density, chaos: state.chaos, droop: state.droop, detail: 'baja' });
  const isVine = !!SPECIES[state.species].vine;
  const taken = [{ x: 0, z: 0, r: Math.max(0.6, main.radius * (small ? 0.9 : 0.8)) }];
  const place = (v, n, rMin, rMax, spread, scale = [0.75, 1.1]) => {
    const g = { plant: v[0], objects: [] };
    const extra = v.slice(1).map((p) => ({ plant: p, objects: [] }));
    const all = [g, ...extra];
    let made = 0, tries = 0;
    while (made < n && tries++ < n * 14) {
      const a = rng() * TAU, r = lerp(rMin, rMax, Math.pow(rng(), 0.8));
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      const s = rng.range(scale[0], scale[1]);
      const rad = v[made % v.length].info.radius * s * spread;
      /* keep the line of sight from the opening camera to the main plant clear */
      if (z > 1 && Math.abs(x - z * 0.25) < (small ? 1.4 : main.radius * 0.9) + z * 0.12 && v[0].info.height > main.height * 0.35) continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r + rad) * 0.72)) continue;
      taken.push({ x, z, r: rad });
      const slot = all[made % v.length];
      const obj = clonePlant(slot.plant);
      obj.position.set(x, 0, z);
      obj.rotation.y = rng() * TAU;
      if (state.species === 'girasol' && slot.plant.species === 'girasol') obj.rotation.y = rng.jit(0.35);
      obj.scale.setScalar(s);
      world.scene.add(obj);
      slot.objects.push(obj);
      made++;
    }
    grove.push(...all);
  };
  const tag = (p, sp) => { p.species = sp; return p; };
  const [c1, c2, c3] = COMPANIONS[state.species] || ['olivo', 'lavanda', 'cipres'];
  const low = (sp) => SPECIES[sp].group === 'Flores' || SPECIES[sp].group === 'Hongos' || SPECIES[sp].group === 'Hierbas y medicinales' || (SPECIES[sp].group === 'Verduras y hortalizas' && sp !== 'maiz') || sp === 'helecho' || sp === 'agave' || sp === 'mycena_luz' || sp === 'setas_hadas' || sp === 'helecho_estelar' || sp === 'flor_luna' || sp === 'espiral_pandora';
  const macro = main.height < 0.65 && !isVine;
  if (isVine) {
    [c1, c2, c3].forEach((sp, k) => place([tag(variant(sp, state.seed + 31 + k, 0.9), sp)], Math.round((low(sp) ? 30 : 7) * q), low(sp) ? 3 : 7, low(sp) ? 14 : 30, 0.8));
  } else if (macro) {
    place([0, 1, 2].map((i) => tag(variant(state.species, state.seed + 11 + i, state.size), state.species)), Math.round(18 * q), Math.max(0.55, main.radius * 2.2), 6.2, 0.95);
    [c1, c2, c3].forEach((sp, k) => place([tag(variant(sp, state.seed + 31 + k, 1), sp)], Math.round((low(sp) ? 14 : 6) * q), low(sp) ? 1.4 : 6.5, low(sp) ? 9.5 : 24, 0.85));
  } else if (small) {
    place([0, 1, 2].map((i) => tag(variant(state.species, state.seed + 11 + i, state.size), state.species)), Math.round((state.species === 'monstera' ? 14 : state.species === 'girasol' ? 62 : 28) * q), 1.4, state.species === 'girasol' ? 11 : 12, state.species === 'girasol' ? 0.75 : 0.9);
    [c1, c2, c3].forEach((sp, k) => place([tag(variant(sp, state.seed + 31 + k, 1), sp)], Math.round((low(sp) ? 12 : 5) * q), low(sp) ? 3.2 : 12, low(sp) ? 15 : 28, 0.8));
  } else {
    place([0, 1].map((i) => tag(variant(state.species, state.seed + 11 + i, state.size), state.species)), Math.round(12 * q), main.radius * 1.9, main.radius * 1.9 + 30, 0.8);
    [c1, c2, c3].forEach((sp, k) => place([tag(variant(sp, state.seed + 31 + k, low(sp) ? 0.9 : 0.8), sp)], Math.round((low(sp) ? 28 : 5) * q), low(sp) ? 1.6 : main.radius * 2.2, low(sp) ? 15 : 34, low(sp) ? 0.6 : 0.8));
  }
}

/* ---------- (re)generate ---------- */
const AUTUMN_LITTER = {
  roble: ['#b9812a', '#8a561f', '#c99a3a', '#6e4a1c'], arce: ['#c8361a', '#e46a18', '#eca426', '#8e2414'], abedul: ['#e0b422', '#c99a1c', '#a8821c'],
  cerezo: ['#c85422', '#a8321e', '#d88c28'], sauce: ['#c8a624', '#a88a1e'],
  manzano: ['#c89824', '#a86e20', '#d4ae30'], melocotonero: ['#d49424', '#c26820', '#e0b434'], peral: ['#c4361c', '#d8761c', '#e0a826'], higuera: ['#c4a428', '#a68220', '#d4b834'],
};

function updateDressing() {
  const sp = state.species, info = plant.info, def = SPECIES[sp];
  const theme = def.biome || 'meadow';
  const small = info.height < 2.6 || !!def.vine;
  const clear = { monstera: 0.45 * state.size, agave: 0.55 * state.size, bonsai: 0.46 * state.size, nenufar: 0.92 * state.size, espadana: 0.82 * state.size, papiro: 0.78 * state.size, lavanda: 0.3, amapola: 0.15, girasol: 0.2, helecho: 0.15, bambu: 0.3 }[sp]
    ?? (def.vine ? 1.7 : (theme === 'forest' || theme === 'enchanted') ? Math.max(0.32, info.radius * 1.15) : theme === 'garden' ? Math.max(0.42, info.radius * 1.25) : Math.max(0.25, info.height * 0.042));
  const grassScale = sp === 'amapola' ? 0.8 : sp === 'lavanda' || sp === 'agave' || theme === 'forest' || theme === 'enchanted' ? 0.6 : sp === 'olivo' || sp === 'cipres' || sp === 'palmera' ? 0.65 : 1;
  const area = state.mode === 'paisaje' ? 24 : Math.max(small ? (info.height < 0.6 ? 5 : 9) : 14, info.radius * 3);
  const deciduous = sp in AUTUMN_LITTER;
  world.buildCover({
    season: state.season, clear, area, quality: state.quality, grassScale, seed: state.seed, theme,
    litter: state.season === 'otono' && deciduous ? AUTUMN_LITTER[sp] : null,
    petals: (sp === 'cerezo' || sp === 'manzano' || sp === 'melocotonero' || sp === 'peral') && state.season === 'primavera',
  });
  let kind = null;
  if (state.season === 'invierno') kind = 'snow';
  else if (theme === 'enchanted') kind = 'fireflies';
  else if (state.season === 'otono' && deciduous) kind = 'leaves';
  else if (state.season === 'primavera' && (sp === 'cerezo' || sp === 'melocotonero' || sp === 'manzano')) kind = 'petals';
  else if (state.season === 'verano') kind = 'pollen';
  world.buildParticles({ season: state.season, info, kind, colors: AUTUMN_LITTER[sp] || ['#c99a2a'] });
}

function buildBackdrop() {
  const prevB = SHARED.uBlight.value;
  SHARED.uBlight.value = 0;
  world.buildBackdrop({ season: state.season, species: BACKDROPS(state.species), quality: state.quality, seed: 3, inner: state.mode === 'paisaje' ? 40 : 34 });
  SHARED.uBlight.value = prevB;
}

function fitLight() {
  const i = plant.info;
  if (state.mode === 'paisaje') world.fitShadow(Math.max(i.height < 0.6 ? 7 : 17, i.radius * 3), Math.min(i.height, 9));
  else world.fitShadow(Math.max(i.radius, 0.32) * 1.2, i.height);
}

function updateLabel() {
  const s = SPECIES[state.species], i = plant.info;
  $('#latin').textContent = s.latin;
  const fruitNote = (s.group === 'Árboles frutales' || s.group === 'Verduras y hortalizas' || s.group === 'Hierbas y medicinales')
    ? (i.fruits > 0 ? ` · ${fmt(i.fruits)} ${i.fruits === 1 ? 'fruto' : 'frutos'}` : i.flowers > 0 ? ` · ${fmt(i.flowers)} flores` : '')
    : '';
  $('#common').textContent = `${s.name} · ${s.family}${fruitNote}`;
  $('#mHeight').textContent = i.height >= 1.5 ? `${fmt(i.height, 1)} m` : `${fmt(i.height * 100)} cm`;
  $('#mHeightK').textContent = s.vine ? 'Soporte' : 'Altura';
  if (i.caps > 0) {
    $('#mLeavesK').textContent = 'Sombreros';
    $('#mLeaves').textContent = fmt(i.caps);
  } else if (s.group === 'Verduras y hortalizas' && i.fruits > 0 && !i.leaves) {
    $('#mLeavesK').textContent = 'Piezas';
    $('#mLeaves').textContent = fmt(i.fruits);
  } else {
    const fl = i.leaves ? i.leaves : i.flowers;
    $('#mLeavesK').textContent = state.species === 'pino' ? 'Acículas' : i.leaves ? 'Hojas' : 'Flores';
    $('#mLeaves').textContent = fmt(fl);
  }
  $('#mTris').textContent = i.tris >= 1e6 ? `${fmt(i.tris / 1e6, 2)} M` : `${fmt(Math.max(1, Math.round(i.tris / 1000)))} mil`;
  $('#mSeed').textContent = state.seed;
  canvas.setAttribute('aria-label', `Vista 3D de ${s.name}, ejemplar ${state.seed}. Arrastra para girar y usa la rueda para acercar.`);
}

function regenerate({ reframe = false, dressing = true, animate = true } = {}) {
  if (busy) { pending = { reframe: reframe || pending?.reframe, dressing: dressing || pending?.dressing, animate }; return; }
  busy = true;
  $('#loading').classList.remove('error');
  $('#loading').hidden = false;
  $('#loadingText').textContent = `Cultivando ${SPECIES[state.species].name.toLowerCase()}…`;
  const run = () => {
    try {
      world.setSeasonSky(state.season);
      world.setShadowQuality(state.quality);
      if (plant) { world.scene.remove(plant.group); disposeGroup(plant.group); plant = null; }
      plant = growPlant(state.species, { seed: state.seed, season: state.season, size: state.size, density: state.density, chaos: state.chaos, droop: state.droop, detail: state.quality, support: state.support, seeds: state.seeds, onlyManual: state.onlyManual });
      world.scene.add(plant.group);
      fitLight();
      const key = (SPECIES[state.species].vine ? 'vine' + state.support : state.species) + state.mode;
      if ((reframe && !SPECIES[state.species].vine) || key !== lastKey) frame();
      lastKey = key;
      if (dressing) updateDressing();
      if (state.mode === 'paisaje') buildGrove(); else clearGrove();
      buildBackdrop();
      updateLabel();
      growStart = animate && !TEST && !matchMedia('(prefers-reduced-motion: reduce)').matches ? performance.now() : 0;
      SHARED.uGrow.value = growStart ? 0 : 1;
      SHARED.uPlantH.value = Math.max(0.25, plant.info.height);
      setAge(1);
      syncHealth();
      vineUI();
      $('#loading').hidden = true;
    } catch (e) {
      console.error(e);
      fail('No se ha podido generar esta planta: ' + e.message + '. Prueba con calidad «Ligera» u otro ejemplar.');
    }
    busy = false;
    window.__floraReady = true;
    window.dispatchEvent(new CustomEvent('flora:ready'));
    if (pending) { const p = pending; pending = null; regenerate(p); }
  };
  setTimeout(run, TEST ? 0 : 40);
}

/* ---------- universal botanical growth animation, vitality/corruption recovery & climbing supports ---------- */
let playing = false, loopPause = 0;
let recovering = false, recPause = 0;
const _cCorrupt = new THREE.Color(0xd81e5b), _cWither = new THREE.Color(0x9a7a4a), _cPurify = new THREE.Color(0x52f2d8);
function syncPlayBtn() {
  const b = $('#play');
  if (b) b.textContent = playing ? 'Pausar' : 'Ver crecer';
  window.__syncTimeline?.();
}
function syncRecoverBtn() {
  const b = $('#playRecover'), r = $('#resetRecover');
  if (b) b.textContent = recovering ? 'Pausar' : (state.health === 'corrompido' ? 'Purificar' : 'Revivir');
  if (r) r.textContent = state.health === 'corrompido' ? 'Corromper (0 %)' : 'Marchitar (0 %)';
  window.__syncTimeline?.();
}
function applyHealthLights() {
  if (!plant?.lights?.length) return;
  const active = state.health !== 'sano';
  const bAmt = active ? clamp(1 - state.recover) : 0;
  const wave = active ? Math.sin(clamp(state.recover) * Math.PI) : 0;
  for (const l of plant.lights) {
    const bc = l.userData.baseColor || l.color;
    const bi = l.userData.baseIntensity ?? l.intensity;
    if (!active || bAmt < 0.005) {
      l.color.copy(bc);
      l.intensity = bi;
    } else if (state.health === 'marchito') {
      l.color.copy(bc).lerp(_cWither, bAmt * 0.72).lerp(_cPurify, wave * 0.25);
      l.intensity = bi * lerp(1, 0.22, bAmt) + wave * bi * 0.25;
    } else {
      l.color.copy(bc).lerp(_cCorrupt, bAmt * 0.92).lerp(_cPurify, wave * 0.45);
      l.intensity = bi * lerp(1, 0.88, bAmt) + wave * bi * 0.45;
    }
  }
}
function syncHealth() {
  const active = state.health !== 'sano';
  SHARED.uBlight.value = active ? 1 : 0;
  SHARED.uBlightMode.value = state.health === 'corrompido' ? 1 : 0;
  SHARED.uRecover.value = active ? state.recover : 1;
  const grp = $('#health');
  if (grp) grp.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.health)));
  const box = $('#recoverControls');
  if (box) box.hidden = !active;
  const sl = $('#recover'), out = $('output[for="recover"]');
  if (sl) sl.value = state.recover;
  if (out) out.textContent = `${Math.round(state.recover * 100)} %`;
  syncRecoverBtn();
  applyHealthLights();
}
function setHealth(mode) {
  state.health = mode === 'marchito' || mode === 'corrompido' ? mode : 'sano';
  recovering = false; recPause = 0;
  state.recover = state.health === 'sano' ? 1 : 0;
  syncHealth();
}
function setRecover(v) {
  state.recover = clamp(v, 0, 1);
  if (state.health === 'sano' && state.recover < 0.999) state.health = 'corrompido';
  syncHealth();
}
function setAge(v) {
  state.age = clamp(v, 0, 1);
  SHARED.uAge.value = state.age >= 0.998 ? 1.25 : state.age * 1.12;
  if (world.particles && (world.particles.type === 'leaves' || world.particles.type === 'petals')) {
    world.particles.obj.visible = SHARED.uAge.value > 0.62;
  }
  const el = $('#age');
  if (el) { el.value = state.age; $('output[for="age"]').textContent = `${Math.round(state.age * 100)} %`; }
  window.__syncTimeline?.();
}
function vineUI() {
  const vine = !!SPECIES[state.species].vine;
  $('#vineBlock').hidden = !vine;
  $('#droopLabel').textContent = vine ? 'Tallos colgantes' : 'Caída de las ramas';
  $('#support').querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.key === state.support)));
  $('#clearSeeds').disabled = !state.seeds.length;
  syncPlayBtn();
}
function plantAt(x, y) {
  if (!plant?.support || busy) return;
  const r = canvas.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1), camera);
  const hit = ray.intersectObject(plant.support, false)[0];
  if (!hit) return;
  const n = hit.face.normal.clone();
  if (n.dot(ray.ray.direction) > 0) n.negate();
  state.seeds = state.seeds.concat([[...hit.point.toArray(), ...n.toArray()]]).slice(-12);
  regenerate({ dressing: false, animate: false });
  toast('Semilla plantada. La enredadera crece desde ese punto.');
}
function initVineUI() {
  const box = $('#support');
  const items = Object.entries(SUPPORTS).map(([k, s]) => [k, s.name]).concat([['modelo', 'Mi modelo…']]);
  const choose = (k) => { state.support = k; state.seeds = []; regenerate({ reframe: true, animate: false }); };
  for (const [k, name] of items) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.key = k; b.textContent = name;
    b.addEventListener('click', () => {
      if (k === 'modelo') $('#model').click();
      else if (k !== state.support) choose(k);
    });
    box.appendChild(b);
  }
  $('#model').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      let obj;
      if (/\.obj$/i.test(f.name)) obj = new THREE.OBJLoader().parse(await f.text());
      else if (/\.(glb|gltf)$/i.test(f.name)) {
        const buf = await f.arrayBuffer();
        obj = await new Promise((res, rej) => new THREE.GLTFLoader().parse(buf, '', (g) => res(g.scene), rej));
      } else throw new Error('usa un archivo .glb u .obj');
      setCustomSupport(obj);
      choose('modelo');
    } catch (err) {
      console.error(err);
      toast(`No se ha podido abrir el modelo: ${err.message || 'formato no compatible'}`);
    }
  });
  $('#age').addEventListener('input', (e) => { playing = false; syncPlayBtn(); setAge(+e.target.value); });
  $('#play').addEventListener('click', () => {
    if (playing) { playing = false; syncPlayBtn(); return; }
    if (state.age >= 0.99) setAge(0);
    SHARED.uGrow.value = 1; growStart = 0; loopPause = 0;
    playing = true; syncPlayBtn();
  });
  $('#resetAge').addEventListener('click', () => { playing = false; syncPlayBtn(); setAge(1); });
  $('#recover').addEventListener('input', (e) => { recovering = false; setRecover(+e.target.value); });
  $('#playRecover').addEventListener('click', () => {
    if (recovering) { recovering = false; syncRecoverBtn(); return; }
    if (state.health === 'sano') setHealth('corrompido');
    if (state.recover >= 0.99) setRecover(0);
    recPause = 0; recovering = true; syncRecoverBtn();
  });
  $('#resetRecover').addEventListener('click', () => { recovering = false; setRecover(0); });
  $('#clearSeeds').addEventListener('click', () => { state.seeds = []; state.onlyManual = false; $('#onlyManual').checked = false; regenerate({ dressing: false, animate: false }); });
  $('#onlyManual').addEventListener('change', (e) => { state.onlyManual = e.target.checked; if (state.seeds.length) regenerate({ dressing: false, animate: false }); });
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; });
  canvas.addEventListener('pointerup', (e) => {
    if (down && e.button === 0 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && performance.now() - down[2] < 400) plantAt(e.clientX, e.clientY);
    down = null;
  });
}

/* ---------- loop ---------- */
let last = performance.now(), time = 0;
function draw() {
  post.render(world.scene, camera, {
    focus: camera.position.distanceTo(controls.target),
    dof: state.dof ? (state.mode === 'paisaje' ? 0.48 : 0.88) : 0,
    ao: state.ssao ? (state.quality === 'baja' ? 0.55 : state.quality === 'media' ? 0.88 : state.quality === 'ultra' ? 1.18 : 1.04) : 0,
    exposure: world.exposure, time,
  });
}
function step(now) {
  if (document.hidden) { last = now; return; }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  SHARED.uTime.value = time;
  if (growStart) {
    const k = clamp((now - growStart) / 1500);
    SHARED.uGrow.value = 1 - Math.pow(1 - k, 3);
    if (k >= 1) growStart = 0;
  }
  if (playing) {
    const dur = SPECIES[state.species].vine ? 13 : 9;
    if (state.age < 1) {
      setAge(Math.min(1, state.age + dt / dur));
    } else if (state.loopAge) {
      loopPause += dt;
      if (loopPause > 1.3) { loopPause = 0; setAge(0); }
    } else {
      playing = false; syncPlayBtn();
    }
  }
  if (recovering) {
    if (state.recover < 1) {
      setRecover(Math.min(1, state.recover + dt / 6.5));
    } else if (state.loopRecover) {
      recPause += dt;
      if (recPause > 1.4) { recPause = 0; setRecover(0); }
    } else {
      recovering = false; syncRecoverBtn();
    }
  }
  controls.autoRotate = state.spin;
  controls.update();
  if (camera.position.y < 0.05) camera.position.y = 0.05;
  world.update(time, dt);
  if (!busy && plant) draw();
}

/* ---------- saving files ---------- */
let downloadsApi = null;
const toast = (t) => {
  const el = $('#toast');
  el.textContent = t; el.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 4200);
};
async function initDownloads() {
  if (!window.claude?.use) return;
  try { downloadsApi = await window.claude.use('downloads'); } catch (e) { downloadsApi = null; }
  if (!downloadsApi) { $('#saveBlock').hidden = true; }
}
async function saveFile(filename, blob) {
  if (window.__TAURI__?.core?.invoke) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const savedPath = await window.__TAURI__.core.invoke('save_binary_file', buf, {
        headers: { 'x-filename': encodeURIComponent(filename) },
      });
      if (!savedPath) { toast('Guardado cancelado.'); return false; }
      const shortName = String(savedPath).split(/[\\/]/).pop() || filename;
      toast(`Guardado en disco: ${shortName}`);
      return true;
    } catch (e) {
      toast(`No se ha podido guardar (${e?.message || e}).`);
      return false;
    }
  }
  if (window.claude?.use) {
    if (!downloadsApi) downloadsApi = await window.claude.use('downloads');
    if (!downloadsApi) { toast('Esta vista no permite descargar archivos.'); return; }
    try { await downloadsApi.save({ filename, data: blob }); toast(`Guardado: ${filename}`); }
    catch (e) { toast(e.code === 'declined' ? 'Descarga cancelada.' : `No se ha podido guardar (${e.code || e.message}).`); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Guardado: ${filename}`);
}
const baseName = () => `${state.species}-${state.seed}${state.health !== 'sano' ? '-' + state.health : ''}`;

function savePhoto() {
  if (!plant) return;
  draw();
  canvas.toBlob((b) => b && saveFile(`${baseName()}.png`, b), 'image/png');
}

/* Export clean standard glTF 2.0 scene with baked PBR/emissive maps and optional standard
   Growth (Morph Targets / Shape Keys), looping Wind (Quaternion TRS) and — when Withered
   or Corrupted — Recovery ("Recuperacion" bottom-to-top geometry + material restoration)
   AnimationClips for Blender 4+, Unity (glTFast) and Unreal Engine 5 (Interchange). */
function exportTree(withAnim = state.exportAnim, targetPlant = plant) {
  const root = new THREE.Group();
  root.name = `${SPECIES[state.species].latin}_${state.seed}`.replace(/[^a-z0-9_]+/gi, '_');
  const isVine = !!SPECIES[state.species].vine;
  const useSway = withAnim && !isVine;
  const swayNode = new THREE.Group();
  swayNode.name = 'planta_viento';
  if (useSway) root.add(swayNode);
  const plantParent = useSway ? swayNode : root;

  const hasBlight = state.health !== 'sano';
  const isCorrupt = state.health === 'corrompido';
  const plantH = Math.max(0.25, targetPlant.info.height);

  const blightWaveJS = (x, y, z, rec) => {
    const hN = clamp(y / plantH, 0, 1);
    const rip = 0.08 * Math.sin(x * 5.0 + z * 4.3) + 0.05 * Math.cos(x * 11.0 - z * 9.0);
    const front = rec * 1.72 - 0.26;
    return smooth(front - 0.22, front + 0.04, hN + rip);
  };
  const deformStaticBlight = (x, y, z, px, py, pz, bAmt, out) => {
    let rx = x, ry = y, rz = z;
    if (bAmt > 1e-4) {
      const hN = clamp(y / plantH, 0, 1);
      const df = Math.pow(hN, 1.15) * bAmt;
      const capH = Math.min(plantH, 6.0);
      if (isCorrupt) {
        const ang = df * 0.48 * Math.sin(hN * 4.2 + 0.6);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = ca * rx - sa * rz, nz = sa * rx + ca * rz;
        rx = nx; rz = nz;
        ry -= df * capH * 0.095;
        const k = bAmt * 0.14;
        rx += (px - rx) * k; ry += (py - ry) * k; rz += (pz - rz) * k;
      } else {
        ry -= df * capH * 0.12;
        const k = bAmt * 0.19;
        rx += (px - rx) * k; ry += (py - ry) * k; rz += (pz - rz) * k;
      }
    }
    out[0] = rx; out[1] = ry; out[2] = rz;
  };
  const deformInstBlight = (lx, ly, lz, ph, bI, out) => {
    let rx = lx, ry = ly, rz = lz;
    if (bI > 1e-4) {
      const reach = Math.min(Math.hypot(lx, ly, lz), 0.6);
      const wiltS = isCorrupt ? 1 - bI * 0.42 : 1 - bI * 0.34;
      rx *= wiltS; ry *= wiltS; rz *= wiltS;
      ry -= reach * bI * (isCorrupt ? 0.48 : 0.42);
      if (isCorrupt) {
        rx += Math.sin(ph + ly * 12) * reach * bI * 0.24;
        rz += Math.cos(ph + lx * 12) * reach * bI * 0.24;
      } else {
        rx *= 1 - bI * 0.22;
      }
    }
    out[0] = rx; out[1] = ry; out[2] = rz;
  };
  const tintBlightRGB = (r, g, b) => {
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    if (isCorrupt) {
      return [
        clamp(lum * 0.42 * 0.32 + 0.038 * 0.68, 0, 1),
        clamp(lum * 0.22 * 0.32 + 0.024 * 0.68, 0, 1),
        clamp(lum * 0.52 * 0.32 + 0.062 * 0.68, 0, 1),
      ];
    }
    return [
      clamp(lum * 0.96 * 0.52 + 0.18 * 0.48, 0, 1),
      clamp(lum * 0.78 * 0.52 + 0.13 * 0.48, 0, 1),
      clamp(lum * 0.50 * 0.52 + 0.075 * 0.48, 0, 1),
    ];
  };

  const texCache = new Map();
  const bakeBlightTexture = (tex, isEmissive) => {
    if (!tex?.image) return null;
    const key = `${tex.uuid}_${isCorrupt ? 'c' : 'w'}_${isEmissive ? 'e' : 'a'}`;
    if (texCache.has(key)) return texCache.get(key);
    const img = tex.image;
    const W = Math.min(512, img.width || 256), H = Math.min(512, img.height || 256);
    const c = makeCanvas(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    const id = ctx.getImageData(0, 0, W, H), d = id.data;
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (d[i + 3] < 4) continue;
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
        const u = x / W;
        const n = 0.5 + 0.5 * Math.sin(u * 25.13 + Math.sin(v * 18.85) * 2.1 + Math.cos((u + v) * 37.7) * 0.9);
        const vein = Math.pow(clamp(1 - Math.abs(n * 2 - 1), 0, 1), 5.0);
        if (isEmissive) {
          if (isCorrupt) {
            const emL = Math.max(r, g, b);
            const gv = clamp(vein * 0.92 + emL * 0.42, 0, 1);
            d[i] = Math.round(clamp(gv * 238, 0, 255));
            d[i + 1] = Math.round(clamp(gv * 22, 0, 255));
            d[i + 2] = Math.round(clamp(gv * 138, 0, 255));
          } else {
            d[i] = Math.round(d[i] * 0.14); d[i + 1] = Math.round(d[i + 1] * 0.12); d[i + 2] = Math.round(d[i + 2] * 0.08);
          }
        } else {
          const [tr, tg, tb] = tintBlightRGB(r, g, b);
          const vr = isCorrupt ? vein * 0.34 : 0, vb = isCorrupt ? vein * 0.24 : 0;
          d[i] = Math.round(clamp(tr + vr, 0, 1) * 255);
          d[i + 1] = Math.round(clamp(tg, 0, 1) * 255);
          d[i + 2] = Math.round(clamp(tb + vb, 0, 1) * 255);
        }
      }
    }
    ctx.putImageData(id, 0, 0);
    const out = new THREE.CanvasTexture(c);
    out.encoding = THREE.sRGBEncoding;
    out.wrapS = tex.wrapS; out.wrapT = tex.wrapT;
    out.repeat.copy(tex.repeat);
    out.needsUpdate = true;
    texCache.set(key, out);
    return out;
  };
  let corruptVeinTex = null;
  const getCorruptVeinTex = () => {
    if (corruptVeinTex) return corruptVeinTex;
    const S = 256, c = makeCanvas(S, S), ctx = c.getContext('2d', { willReadFrequently: true }), id = ctx.createImageData(S, S), d = id.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const n = pfbm(u, v, 7, 7, 3);
      const ridge = Math.pow(clamp(1 - Math.abs(n * 2 - 1), 0, 1), 5.0);
      const idx = (y * S + x) * 4;
      d[idx] = Math.round(clamp(22 + ridge * 232, 0, 255));
      d[idx + 1] = Math.round(clamp(4 + ridge * 22, 0, 255));
      d[idx + 2] = Math.round(clamp(18 + ridge * 136, 0, 255));
      d[idx + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    corruptVeinTex = new THREE.CanvasTexture(c);
    corruptVeinTex.encoding = THREE.sRGBEncoding;
    corruptVeinTex.wrapS = corruptVeinTex.wrapT = THREE.RepeatWrapping;
    return corruptVeinTex;
  };

  const plain = (m) => {
    const opts = {
      map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap,
      roughness: m.roughness, metalness: 0, vertexColors: true, side: m.side, alphaTest: m.alphaTest,
    };
    if (m.emissiveMap || (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001)) {
      const em = m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1);
      const maxC = Math.max(em.r, em.g, em.b);
      if (maxC > 1) em.multiplyScalar(1 / maxC);
      opts.emissive = em;
      opts.emissiveMap = m.emissiveMap || null;
      opts.emissiveIntensity = 1;
    }
    const p = m.isMeshPhysicalMaterial && m.clearcoat > 0
      ? new THREE.MeshPhysicalMaterial(Object.assign(opts, { clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRoughness }))
      : new THREE.MeshStandardMaterial(opts);
    if (m.normalScale) p.normalScale.copy(m.normalScale);
    p.color.copy(m.color);
    p.name = m.name || '';
    return p;
  };
  const makeBlightMat = (m, rawKey) => {
    const bMap = m.map ? bakeBlightTexture(m.map, false) : null;
    const opts = {
      map: bMap, normalMap: m.normalMap,
      roughness: isCorrupt ? 0.84 : 0.96, metalness: 0, vertexColors: true, side: m.side, alphaTest: m.alphaTest,
    };
    if (isCorrupt) {
      opts.emissive = new THREE.Color(0.95, 0.14, 0.56);
      opts.emissiveMap = m.emissiveMap ? bakeBlightTexture(m.emissiveMap, true) : getCorruptVeinTex();
      opts.emissiveIntensity = 1;
    } else if (m.emissiveMap || (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001)) {
      opts.emissive = m.emissive.clone().multiplyScalar(0.14);
      opts.emissiveMap = m.emissiveMap ? bakeBlightTexture(m.emissiveMap, true) : null;
      opts.emissiveIntensity = 1;
    }
    const p = new THREE.MeshStandardMaterial(opts);
    if (m.normalScale) p.normalScale.copy(m.normalScale);
    if (bMap) {
      p.color.copy(m.color);
    } else {
      const [tr, tg, tb] = tintBlightRGB(m.color.r, m.color.g, m.color.b);
      p.color.setRGB(tr, tg, tb);
    }
    p.name = `mat_${rawKey}_${state.health}`;
    return p;
  };

  /* Build tent-basis linear morph weights synchronized to 6.0s transition + 1.0s mature hold */
  const GROW_DUR = 6.0, HOLD_DUR = 7.0;
  const makeTrack = (nodeName, nStages, totalTargets = nStages, offset = 0) => {
    const times = [];
    for (let s = 0; s <= nStages; s++) times.push((s / nStages) * GROW_DUR);
    times.push(HOLD_DUR);
    const vals = new Float32Array(times.length * totalTargets);
    for (let s = 0; s < nStages; s++) vals[s * totalTargets + offset + s] = 1.0;
    return new THREE.NumberKeyframeTrack(`${nodeName}.morphTargetInfluences`, times, vals);
  };

  /* Choose unified morph target counts from global vertex budget (strictly <= 8 morph targets per mesh for 100% engine compatibility) */
  let totalGrowingVerts = 0;
  for (const mesh of targetPlant.group.children) {
    if (!mesh.isMesh || mesh === targetPlant.support || mesh.name === 'soporte') continue;
    const src = mesh.geometry, aBirth = src.attributes.aBirth;
    if (!aBirth) continue;
    if (mesh.isInstancedMesh) {
      totalGrowingVerts += src.attributes.position.count * mesh.count;
    } else {
      for (let i = 0; i < aBirth.count; i++) if (aBirth.getX(i) > -0.5) { totalGrowingVerts += src.attributes.position.count; break; }
    }
  }
  const nGrowGlobal = hasBlight
    ? (totalGrowingVerts <= 95000 ? 3 : 2)
    : (totalGrowingVerts <= 80000 ? 6 : totalGrowingVerts <= 200000 ? 4 : totalGrowingVerts <= 360000 ? 3 : 2);
  const nRecGlobal = hasBlight ? (totalGrowingVerts <= 95000 ? 4 : 3) : 0;
  const growthTracks = [], recoverTracks = [];
  const staticBlightBake = !withAnim && hasBlight && state.recover < 0.99;
  const tmp3 = [0, 0, 0];
  let partIdx = 0;

  for (const mesh of targetPlant.group.children) {
    if (!mesh.isMesh) continue;
    const rawKey = (mesh.name || `part_${partIdx}`).replace(/[^a-z0-9_]+/gi, '_');
    const id = partIdx++;
    const cleanName = `mesh_${id}_${rawKey}`;
    const isSupport = mesh === targetPlant.support || rawKey === 'soporte';
    const mat = staticBlightBake && !isSupport && state.recover < 0.72 ? makeBlightMat(mesh.material, rawKey) : plain(mesh.material);
    if (!staticBlightBake || isSupport || state.recover >= 0.72) mat.name = `mat_${rawKey}`;

    if (!mesh.isInstancedMesh) {
      const src = mesh.geometry;
      const geo = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv', 'color']) {
        if (!src.attributes[k]) continue;
        const cl = src.attributes[k].clone();
        if (k === 'color') {
          const arr = cl.array;
          for (let i = 0; i < arr.length; i++) arr[i] = clamp(arr[i], 0, 1);
        }
        geo.setAttribute(k, cl);
      }
      if (src.index) geo.setIndex(src.index.clone());

      const aBirth = src.attributes.aBirth;
      const aPivot = src.attributes.aPivot;
      let hasGrowing = false;
      if (!isSupport && aBirth && aPivot) {
        for (let i = 0; i < aBirth.count; i++) if (aBirth.getX(i) > -0.5) { hasGrowing = true; break; }
      }

      if (staticBlightBake && hasGrowing) {
        const pos = geo.attributes.position, vCount = pos.count;
        for (let i = 0; i < vCount; i++) {
          if (aBirth.getX(i) <= -0.5) continue;
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const bAmt = blightWaveJS(x, y, z, state.recover);
          if (bAmt > 1e-4) {
            deformStaticBlight(x, y, z, aPivot.getX(i), aPivot.getY(i), aPivot.getZ(i), bAmt, tmp3);
            pos.setXYZ(i, tmp3[0], tmp3[1], tmp3[2]);
          }
        }
        pos.needsUpdate = true;
      }

      if (withAnim && hasGrowing) {
        const pos = geo.attributes.position, vCount = pos.count;
        const morphs = [], dict = {};
        /* 1) Growth morph targets (indices 0 .. nGrowGlobal-1) */
        for (let s = 0; s < nGrowGlobal; s++) {
          const uAge = (s / nGrowGlobal) * 1.04;
          const deltas = new Float32Array(vCount * 3);
          for (let i = 0; i < vCount; i++) {
            const b = aBirth.getX(i);
            if (b <= -0.5) continue;
            const t = clamp((uAge - b) / 0.22, 0, 1);
            const inv = 1 - (1 - Math.pow(1 - t, 2.6));
            if (inv > 1e-5) {
              const o = i * 3;
              deltas[o] = (aPivot.getX(i) - pos.getX(i)) * inv;
              deltas[o + 1] = (aPivot.getY(i) - pos.getY(i)) * inv;
              deltas[o + 2] = (aPivot.getZ(i) - pos.getZ(i)) * inv;
            }
          }
          const attr = new THREE.Float32BufferAttribute(deltas, 3);
          attr.name = `crecimiento_${String(Math.round((s / nGrowGlobal) * 100)).padStart(2, '0')}`;
          dict[attr.name] = morphs.length;
          morphs.push(attr);
        }

        /* 2) Recovery morph targets on Healthy layer + receding Blight layer (when Marchito / Corrompido) */
        if (hasBlight && nRecGlobal > 0) {
          const recOff = morphs.length;
          const bBase = new Float32Array(vCount * 3);
          for (let i = 0; i < vCount; i++) {
            const o = i * 3;
            bBase[o] = aPivot.getX(i); bBase[o + 1] = aPivot.getY(i); bBase[o + 2] = aPivot.getZ(i);
          }
          const bMorphs = [], bDict = {};
          for (let s = 0; s < nRecGlobal; s++) {
            const uRec = s / nRecGlobal;
            const hDeltas = new Float32Array(vCount * 3);
            const bDeltas = new Float32Array(vCount * 3);
            for (let i = 0; i < vCount; i++) {
              if (aBirth.getX(i) <= -0.5) continue;
              const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
              const px = aPivot.getX(i), py = aPivot.getY(i), pz = aPivot.getZ(i);
              const bAmt = blightWaveJS(x, y, z, uRec);
              const o = i * 3;
              if (bAmt > 1e-4) {
                /* Healthy layer tucks cleanly into pivot above the rising purification wave */
                hDeltas[o] = (px - x) * bAmt; hDeltas[o + 1] = (py - y) * bAmt; hDeltas[o + 2] = (pz - z) * bAmt;
                /* Blight layer expands to full drooped/twisted corrupted posture above the wave, receding to 0 below */
                deformStaticBlight(x, y, z, px, py, pz, bAmt, tmp3);
                bDeltas[o] = (tmp3[0] - px) * bAmt; bDeltas[o + 1] = (tmp3[1] - py) * bAmt; bDeltas[o + 2] = (tmp3[2] - pz) * bAmt;
              }
            }
            const pct = String(Math.round(uRec * 100)).padStart(2, '0');
            const hAttr = new THREE.Float32BufferAttribute(hDeltas, 3);
            hAttr.name = `recuperacion_${pct}`;
            dict[hAttr.name] = morphs.length;
            morphs.push(hAttr);

            const bAttr = new THREE.Float32BufferAttribute(bDeltas, 3);
            bAttr.name = `${state.health}_${pct}`;
            bDict[bAttr.name] = bMorphs.length;
            bMorphs.push(bAttr);
          }

          const bGeo = new THREE.BufferGeometry();
          bGeo.setAttribute('position', new THREE.BufferAttribute(bBase, 3));
          if (geo.attributes.normal) bGeo.setAttribute('normal', geo.attributes.normal.clone());
          if (geo.attributes.uv) bGeo.setAttribute('uv', geo.attributes.uv.clone());
          if (geo.attributes.color) {
            const bCol = geo.attributes.color.clone(), bcArr = bCol.array;
            for (let i = 0; i < bcArr.length; i += 3) {
              const [tr, tg, tb] = tintBlightRGB(bcArr[i], bcArr[i + 1], bcArr[i + 2]);
              bcArr[i] = tr; bcArr[i + 1] = tg; bcArr[i + 2] = tb;
            }
            bGeo.setAttribute('color', bCol);
          }
          if (geo.index) bGeo.setIndex(geo.index.clone());
          bGeo.morphAttributes.position = bMorphs;
          bGeo.morphTargetsRelative = true;
          const bName = `${state.health}_${id}_${rawKey}`;
          const bMesh = new THREE.Mesh(bGeo, makeBlightMat(mesh.material, rawKey));
          bMesh.name = bName;
          bMesh.morphTargetInfluences = new Array(nRecGlobal).fill(0);
          bMesh.morphTargetDictionary = bDict;
          plantParent.add(bMesh);
          recoverTracks.push(makeTrack(bName, nRecGlobal, nRecGlobal, 0));
          recoverTracks.push(makeTrack(cleanName, nRecGlobal, morphs.length, recOff));
        }

        geo.morphAttributes.position = morphs;
        geo.morphTargetsRelative = true;
        const outMesh = new THREE.Mesh(geo, mat);
        outMesh.name = cleanName;
        outMesh.morphTargetInfluences = new Array(morphs.length).fill(0);
        outMesh.morphTargetDictionary = dict;
        plantParent.add(outMesh);
        growthTracks.push(makeTrack(cleanName, nGrowGlobal, morphs.length, 0));
      } else {
        const outMesh = new THREE.Mesh(geo, mat);
        outMesh.name = cleanName;
        (hasGrowing ? plantParent : root).add(outMesh);
      }
    } else {
      /* Merge InstancedMesh cleanly into one baked mesh (with vertex colors & optional Growth + Recovery morph targets) */
      const src = mesh.geometry, count = mesh.count;
      const sPos = src.attributes.position, sNrm = src.attributes.normal, sUv = src.attributes.uv, sCol = src.attributes.color;
      const sIdx = src.index, aBirth = src.attributes.aBirth;
      const vPer = sPos.count, iPer = sIdx ? sIdx.count : vPer;
      const totalV = vPer * count, totalI = iPer * count;

      let hasGrowing = !isSupport;
      if (hasGrowing && aBirth) {
        hasGrowing = false;
        for (let inst = 0; inst < count; inst++) if (aBirth.getX(inst) > -0.5) { hasGrowing = true; break; }
      }

      const posArr = new Float32Array(totalV * 3);
      const nrmArr = new Float32Array(totalV * 3);
      const uvArr = sUv ? new Float32Array(totalV * 2) : null;
      const colArr = new Float32Array(totalV * 3);
      const idxArr = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);

      const bakeMorph = withAnim && hasGrowing;
      const bakeRec = bakeMorph && hasBlight && nRecGlobal > 0;
      const growMorphs = bakeMorph ? Array.from({ length: nGrowGlobal }, () => new Float32Array(totalV * 3)) : null;
      const recHMorphs = bakeRec ? Array.from({ length: nRecGlobal }, () => new Float32Array(totalV * 3)) : null;
      const recBMorphs = bakeRec ? Array.from({ length: nRecGlobal }, () => new Float32Array(totalV * 3)) : null;
      const bPosBase = bakeRec ? new Float32Array(totalV * 3) : null;
      const bColArr = bakeRec ? new Float32Array(totalV * 3) : null;

      const M = new THREE.Matrix4(), nMat = new THREE.Matrix3(), cInst = new THREE.Color();
      const vP = new THREE.Vector3(), vB = new THREE.Vector3(), vN = new THREE.Vector3(), piv = new THREE.Vector3();

      for (let inst = 0; inst < count; inst++) {
        mesh.getMatrixAt(inst, M);
        nMat.getNormalMatrix(M);
        piv.setFromMatrixPosition(M);
        if (mesh.instanceColor) mesh.getColorAt(inst, cInst); else cInst.setRGB(1, 1, 1);
        const birth = aBirth ? aBirth.getX(inst) : 0.45;
        const vOff = inst * vPer;
        const ph = piv.x * 13.1 + piv.z * 7.7 + piv.y * 5.3;

        const invScales = bakeMorph ? new Float32Array(nGrowGlobal) : null;
        if (bakeMorph && birth > -0.5) {
          for (let s = 0; s < nGrowGlobal; s++) {
            const uAge = (s / nGrowGlobal) * 1.04;
            const t = clamp((uAge - birth) / 0.18, 0, 1);
            invScales[s] = 1 - (1 - Math.pow(1 - t, 3.0));
          }
        }
        const recAmts = bakeRec ? new Float32Array(nRecGlobal) : null;
        if (bakeRec && birth > -0.5) {
          for (let s = 0; s < nRecGlobal; s++) recAmts[s] = blightWaveJS(piv.x, piv.y, piv.z, s / nRecGlobal);
        }
        const stBAmt = staticBlightBake && birth > -0.5 ? blightWaveJS(piv.x, piv.y, piv.z, state.recover) : 0;

        for (let j = 0; j < vPer; j++) {
          const vi = (vOff + j) * 3;
          const lx = sPos.getX(j), ly = sPos.getY(j), lz = sPos.getZ(j);
          if (stBAmt > 1e-4) {
            deformInstBlight(lx, ly, lz, ph, stBAmt, tmp3);
            vP.set(tmp3[0], tmp3[1], tmp3[2]).applyMatrix4(M);
          } else {
            vP.set(lx, ly, lz).applyMatrix4(M);
          }
          posArr[vi] = vP.x; posArr[vi + 1] = vP.y; posArr[vi + 2] = vP.z;

          if (sNrm) {
            vN.fromBufferAttribute(sNrm, j).applyMatrix3(nMat).normalize();
            nrmArr[vi] = vN.x; nrmArr[vi + 1] = vN.y; nrmArr[vi + 2] = vN.z;
          } else { nrmArr[vi + 1] = 1; }

          if (uvArr) {
            const ui = (vOff + j) * 2;
            uvArr[ui] = sUv.getX(j); uvArr[ui + 1] = sUv.getY(j);
          }

          const cr = sCol ? sCol.getX(j) : 1, cg = sCol ? sCol.getY(j) : 1, cb = sCol ? sCol.getZ(j) : 1;
          const r0 = clamp(cr * cInst.r, 0, 1), g0 = clamp(cg * cInst.g, 0, 1), b0 = clamp(cb * cInst.b, 0, 1);
          colArr[vi] = r0; colArr[vi + 1] = g0; colArr[vi + 2] = b0;

          if (bakeMorph && birth > -0.5) {
            const dx = piv.x - vP.x, dy = piv.y - vP.y, dz = piv.z - vP.z;
            for (let s = 0; s < nGrowGlobal; s++) {
              const inv = invScales[s];
              if (inv > 1e-5) {
                const ma = growMorphs[s];
                ma[vi] = dx * inv; ma[vi + 1] = dy * inv; ma[vi + 2] = dz * inv;
              }
            }
          }
          if (bakeRec) {
            bPosBase[vi] = piv.x; bPosBase[vi + 1] = piv.y; bPosBase[vi + 2] = piv.z;
            const [tr, tg, tb] = tintBlightRGB(r0, g0, b0);
            bColArr[vi] = tr; bColArr[vi + 1] = tg; bColArr[vi + 2] = tb;
            if (birth > -0.5) {
              const dx = piv.x - vP.x, dy = piv.y - vP.y, dz = piv.z - vP.z;
              for (let s = 0; s < nRecGlobal; s++) {
                const bAmt = recAmts[s];
                if (bAmt > 1e-4) {
                  const hm = recHMorphs[s];
                  hm[vi] = dx * bAmt; hm[vi + 1] = dy * bAmt; hm[vi + 2] = dz * bAmt;
                  deformInstBlight(lx, ly, lz, ph, bAmt, tmp3);
                  vB.set(tmp3[0], tmp3[1], tmp3[2]).applyMatrix4(M);
                  const bm = recBMorphs[s];
                  bm[vi] = (vB.x - piv.x) * bAmt; bm[vi + 1] = (vB.y - piv.y) * bAmt; bm[vi + 2] = (vB.z - piv.z) * bAmt;
                }
              }
            }
          }
        }
        const iOff = inst * iPer;
        if (sIdx) for (let j = 0; j < iPer; j++) idxArr[iOff + j] = sIdx.getX(j) + vOff;
        else for (let j = 0; j < iPer; j++) idxArr[iOff + j] = vOff + j;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
      if (uvArr) geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      geo.setIndex(new THREE.BufferAttribute(idxArr, 1));

      const outMesh = new THREE.Mesh(geo, mat);
      outMesh.name = cleanName;
      if (bakeMorph && nGrowGlobal > 0) {
        const dict = {}, morphs = [];
        for (let s = 0; s < nGrowGlobal; s++) {
          const attr = new THREE.BufferAttribute(growMorphs[s], 3);
          attr.name = `crecimiento_${String(Math.round((s / nGrowGlobal) * 100)).padStart(2, '0')}`;
          dict[attr.name] = morphs.length;
          morphs.push(attr);
        }
        if (bakeRec) {
          const recOff = morphs.length, bDict = {}, bMorphs = [];
          for (let s = 0; s < nRecGlobal; s++) {
            const pct = String(Math.round((s / nRecGlobal) * 100)).padStart(2, '0');
            const ha = new THREE.BufferAttribute(recHMorphs[s], 3);
            ha.name = `recuperacion_${pct}`;
            dict[ha.name] = morphs.length;
            morphs.push(ha);
            const ba = new THREE.BufferAttribute(recBMorphs[s], 3);
            ba.name = `${state.health}_${pct}`;
            bDict[ba.name] = bMorphs.length;
            bMorphs.push(ba);
          }
          const bGeo = new THREE.BufferGeometry();
          bGeo.setAttribute('position', new THREE.BufferAttribute(bPosBase, 3));
          bGeo.setAttribute('normal', new THREE.BufferAttribute(nrmArr.slice(), 3));
          if (uvArr) bGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr.slice(), 2));
          bGeo.setAttribute('color', new THREE.BufferAttribute(bColArr, 3));
          bGeo.setIndex(new THREE.BufferAttribute(idxArr.slice(), 1));
          bGeo.morphAttributes.position = bMorphs;
          bGeo.morphTargetsRelative = true;
          const bName = `${state.health}_${id}_${rawKey}`;
          const bMesh = new THREE.Mesh(bGeo, makeBlightMat(mesh.material, rawKey));
          bMesh.name = bName;
          bMesh.morphTargetInfluences = new Array(nRecGlobal).fill(0);
          bMesh.morphTargetDictionary = bDict;
          plantParent.add(bMesh);
          recoverTracks.push(makeTrack(bName, nRecGlobal, nRecGlobal, 0));
          recoverTracks.push(makeTrack(cleanName, nRecGlobal, morphs.length, recOff));
        }
        geo.morphAttributes.position = morphs;
        geo.morphTargetsRelative = true;
        outMesh.morphTargetInfluences = new Array(morphs.length).fill(0);
        outMesh.morphTargetDictionary = dict;
        growthTracks.push(makeTrack(cleanName, nGrowGlobal, morphs.length, 0));
      }
      (hasGrowing ? plantParent : root).add(outMesh);
    }
  }

  const animations = [];
  if (withAnim && recoverTracks.length) {
    animations.push(new THREE.AnimationClip('Recuperacion', HOLD_DUR, recoverTracks));
  }
  if (withAnim && growthTracks.length) {
    animations.push(new THREE.AnimationClip('Crecimiento', HOLD_DUR, growthTracks));
  }
  if (useSway && swayNode.children.length) {
    /* Seamless 4.0s looping organic breeze sway (pure Quaternion rotation, 100% compatible with Blender/Unity/Unreal) */
    const amp = targetPlant.info.height < 0.65 ? 0.022 : 0.032;
    const wTimes = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0];
    const wVals = [];
    const eul = new THREE.Euler(), q = new THREE.Quaternion();
    for (const t of wTimes) {
      const ph = (t / 4.0) * TAU;
      eul.set(Math.sin(ph) * amp * 0.72 + Math.sin(ph * 2) * amp * 0.18, 0, Math.cos(ph) * amp + Math.sin(ph * 2 + 0.7) * amp * 0.22);
      q.setFromEuler(eul);
      wVals.push(q.x, q.y, q.z, q.w);
    }
    animations.push(new THREE.AnimationClip('Viento', 4.0, [new THREE.QuaternionKeyframeTrack('planta_viento.quaternion', wTimes, wVals)]));
  }
  const dispose = () => {
    disposeGroup(root);
    for (const t of texCache.values()) t.dispose();
    texCache.clear();
    if (corruptVeinTex) { corruptVeinTex.dispose(); corruptVeinTex = null; }
  };
  return { root, animations, dispose };
}
/* store-only multi-file ZIP (compatible with standard tools, Mitsuba 3 packages and viewer downloads) */
function zipMany(files) {
  const table = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const enc = new TextEncoder();
  const rec = (len, fill) => { const b = new DataView(new ArrayBuffer(len)); fill(b); return new Uint8Array(b.buffer); };
  const locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const bytes = f.bytes instanceof Uint8Array ? f.bytes : enc.encode(String(f.bytes));
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    const nm = enc.encode(f.name), size = bytes.length;
    const local = rec(30, (v) => { v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(12, 0x21, true); v.setUint32(14, crc, true); v.setUint32(18, size, true); v.setUint32(22, size, true); v.setUint16(26, nm.length, true); });
    const central = rec(46, (v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(14, 0x21, true); v.setUint32(16, crc, true); v.setUint32(20, size, true); v.setUint32(24, size, true); v.setUint16(28, nm.length, true); v.setUint32(42, offset, true); });
    locals.push(local, nm, bytes);
    centrals.push(central, nm);
    offset += 30 + nm.length + size;
  }
  const cSize = centrals.reduce((s, a) => s + a.length, 0);
  const end = rec(22, (v) => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, cSize, true); v.setUint32(16, offset, true); });
  return new Blob([...locals, ...centrals, end], { type: 'application/zip' });
}
function zip(name, bytes) { return zipMany([{ name, bytes }]); }
function buildMTLX() {
  const sp = SPECIES[state.species], prefix = baseName().replace(/[^a-z0-9_-]+/gi, '_');
  const seen = new Map();
  let idx = 0;
  plant.group.traverse((m) => {
    if (!m.isMesh || !m.material || seen.has(m.material)) return;
    const raw = (m.name || `part_${idx}`).replace(/[^a-z0-9_]+/gi, '_');
    seen.set(m.material, `${prefix}_${raw}_${idx++}`);
  });
  const f3 = (c) => `${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)}`;
  const blightAmt = state.health !== 'sano' ? clamp(1 - state.recover) : 0;
  const isCorrupt = state.health === 'corrompido';
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<!-- Generated by Herbario vivo — ${sp.latin} (${sp.name}), specimen ${state.seed}, state ${state.health} (recovery ${Math.round(state.recover * 100)}%) -->`,
    '<materialx version="1.38" colorspace="lin_rec709">',
  ];
  for (const [mat, name] of seen.entries()) {
    const mx = mat.userData.mtlx || {
      color: mat.color || new THREE.Color(1, 1, 1), roughness: mat.roughness ?? 0.75,
      diffuseRoughness: 0.65, subsurface: 0, subsurfaceColor: new THREE.Color(1, 0.8, 0.5),
      coat: mat.clearcoat || 0, coatRoughness: mat.clearcoatRoughness ?? 0.16,
      fuzz: mat.sheen || 0, fuzzColor: new THREE.Color(0.95, 0.92, 0.85),
      hasMap: !!mat.map, hasNormal: !!mat.normalMap, hasRough: !!mat.roughnessMap, normalScale: 1,
    };
    const ng = `NG_${name}`, sh = `SR_${name}`, mt = `MAT_${name}`;
    const baseCol = mx.color.clone();
    if (blightAmt > 0.01) baseCol.lerp(isCorrupt ? new THREE.Color(0.06, 0.03, 0.10) : new THREE.Color(0.26, 0.19, 0.11), blightAmt * 0.85);
    const roughV = lerp(mx.roughness, isCorrupt ? 0.86 : 0.96, blightAmt);
    const coatV = mx.coat * (1 - blightAmt * 0.85);
    const sssV = mx.subsurface * (1 - blightAmt * 0.72);
    if (mx.hasMap || mx.hasNormal || mx.hasRough) {
      lines.push(`  <nodegraph name="${ng}">`);
      if (mx.hasMap) {
        lines.push(`    <tiledimage name="img_base" type="color3"><input name="file" type="filename" value="${name}_basecolor.png" colorspace="srgb_texture" /></tiledimage>`);
        lines.push('    <output name="out_color" type="color3" nodename="img_base" />');
      }
      if (mx.hasRough) {
        lines.push(`    <tiledimage name="img_rough" type="float"><input name="file" type="filename" value="${name}_roughness.png" /></tiledimage>`);
        lines.push('    <output name="out_rough" type="float" nodename="img_rough" />');
      }
      if (mx.hasNormal) {
        lines.push(`    <tiledimage name="img_norm" type="vector3"><input name="file" type="filename" value="${name}_normal.png" /></tiledimage>`);
        lines.push(`    <normalmap name="nrm_map" type="vector3"><input name="in" type="vector3" nodename="img_norm" /><input name="scale" type="float" value="${mx.normalScale.toFixed(3)}" /></normalmap>`);
        lines.push('    <output name="out_normal" type="vector3" nodename="nrm_map" />');
      }
      if (mx.hasEmissive) {
        lines.push(`    <tiledimage name="img_emissive" type="color3"><input name="file" type="filename" value="${name}_emissive.png" colorspace="srgb_texture" /></tiledimage>`);
        lines.push('    <output name="out_emissive" type="color3" nodename="img_emissive" />');
      }
      lines.push('  </nodegraph>');
    }
    lines.push(`  <open_pbr_surface name="${sh}" type="surfaceshader">`);
    lines.push('    <input name="base_weight" type="float" value="1.0" />');
    if (mx.hasMap) lines.push(`    <input name="base_color" type="color3" nodegraph="${ng}" output="out_color" />`);
    else lines.push(`    <input name="base_color" type="color3" value="${f3(baseCol)}" />`);
    lines.push(`    <input name="base_diffuse_roughness" type="float" value="${clamp(mx.diffuseRoughness).toFixed(3)}" />`);
    lines.push('    <input name="base_metalness" type="float" value="0.0" />');
    lines.push('    <input name="specular_weight" type="float" value="1.0" />');
    lines.push('    <input name="specular_ior" type="float" value="1.48" />');
    if (mx.hasRough && blightAmt < 0.05) lines.push(`    <input name="specular_roughness" type="float" nodegraph="${ng}" output="out_rough" />`);
    else lines.push(`    <input name="specular_roughness" type="float" value="${clamp(roughV).toFixed(3)}" />`);
    if (sssV > 0.01) {
      lines.push(`    <input name="subsurface_weight" type="float" value="${clamp(sssV * 0.65).toFixed(3)}" />`);
      lines.push(`    <input name="subsurface_color" type="color3" value="${f3(mx.subsurfaceColor)}" />`);
      lines.push('    <input name="subsurface_radius_scale" type="float" value="0.015" />');
    }
    if (coatV > 0.01) {
      lines.push(`    <input name="coat_weight" type="float" value="${clamp(coatV).toFixed(3)}" />`);
      lines.push(`    <input name="coat_roughness" type="float" value="${clamp(mx.coatRoughness).toFixed(3)}" />`);
      lines.push('    <input name="coat_ior" type="float" value="1.5" />');
    }
    if (mx.fuzz > 0.01) {
      lines.push(`    <input name="fuzz_weight" type="float" value="${clamp(mx.fuzz).toFixed(3)}" />`);
      lines.push(`    <input name="fuzz_color" type="color3" value="${f3(mx.fuzzColor)}" />`);
      lines.push('    <input name="fuzz_roughness" type="float" value="0.65" />');
    }
    if (isCorrupt && blightAmt > 0.05) {
      lines.push(`    <input name="emission_luminance" type="float" value="${(blightAmt * 145).toFixed(1)}" />`);
      lines.push('    <input name="emission_color" type="color3" value="0.8800, 0.0900, 0.4200" />');
    } else if (mx.emissive && mx.emissiveIntensity > 0.01) {
      const emLum = mx.emissiveIntensity * 120 * (1 - blightAmt * 0.85);
      lines.push(`    <input name="emission_luminance" type="float" value="${emLum.toFixed(1)}" />`);
      if (mx.hasEmissive) lines.push(`    <input name="emission_color" type="color3" nodegraph="${ng}" output="out_emissive" />`);
      else lines.push(`    <input name="emission_color" type="color3" value="${f3(mx.emissive)}" />`);
    }
    if (mx.hasNormal) lines.push(`    <input name="geometry_normal" type="vector3" nodegraph="${ng}" output="out_normal" />`);
    if (mx.foliage) lines.push('    <input name="geometry_thin_walled" type="boolean" value="true" />');
    lines.push('  </open_pbr_surface>');
    lines.push(`  <surfacematerial name="${mt}" type="material">`);
    lines.push(`    <input name="surfaceshader" type="surfaceshader" nodename="${sh}" />`);
    lines.push('  </surfacematerial>');
  }
  lines.push('</materialx>\n');
  return lines.join('\n');
}
async function saveMTLX() {
  if (!plant) return;
  const xml = buildMTLX();
  await saveFile(`${baseName()}.mtlx`, new Blob([xml], { type: 'application/xml' }));
  toast('MaterialX OpenPBR (.mtlx) exportado.');
}

/* Build a complete Mitsuba 3.0.0 physically-based spectral path-tracing scene package:
   scene.xml + binary PLY meshes (positions, normals, UVs, vertex colors) + PBR/emissive PNG textures + render_mitsuba.py */
function encodePLY(geo) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv, col = geo.attributes.color;
  const idx = geo.index;
  const vCount = pos.count;
  const fCount = idx ? Math.floor(idx.count / 3) : Math.floor(vCount / 3);
  const hdr = [
    'ply',
    'format binary_little_endian 1.0',
    'comment Exported by Herbario vivo for Mitsuba 3',
    `element vertex ${vCount}`,
    'property float x', 'property float y', 'property float z',
    'property float nx', 'property float ny', 'property float nz',
    'property float u', 'property float v',
    'property uchar red', 'property uchar green', 'property uchar blue',
    `element face ${fCount}`,
    'property list uchar int vertex_indices',
    'end_header\n',
  ].join('\n');
  const hdrBytes = new TextEncoder().encode(hdr);
  const vStride = 8 * 4 + 3; // 35 bytes per vertex
  const fStride = 1 + 3 * 4; // 13 bytes per triangle
  const buf = new ArrayBuffer(hdrBytes.length + vCount * vStride + fCount * fStride);
  const u8 = new Uint8Array(buf);
  u8.set(hdrBytes, 0);
  const dv = new DataView(buf, hdrBytes.length);
  let off = 0;
  for (let i = 0; i < vCount; i++) {
    dv.setFloat32(off, pos.getX(i), true); off += 4;
    dv.setFloat32(off, pos.getY(i), true); off += 4;
    dv.setFloat32(off, pos.getZ(i), true); off += 4;
    dv.setFloat32(off, nrm ? nrm.getX(i) : 0, true); off += 4;
    dv.setFloat32(off, nrm ? nrm.getY(i) : 1, true); off += 4;
    dv.setFloat32(off, nrm ? nrm.getZ(i) : 0, true); off += 4;
    dv.setFloat32(off, uv ? uv.getX(i) : 0, true); off += 4;
    /* Mitsuba 3 bitmap V=0 is at top of PNG; Three.js canvas textures have V=0 at bottom */
    dv.setFloat32(off, uv ? 1.0 - uv.getY(i) : 0, true); off += 4;
    dv.setUint8(off++, Math.round(clamp(col ? col.getX(i) : 1, 0, 1) * 255));
    dv.setUint8(off++, Math.round(clamp(col ? col.getY(i) : 1, 0, 1) * 255));
    dv.setUint8(off++, Math.round(clamp(col ? col.getZ(i) : 1, 0, 1) * 255));
  }
  for (let f = 0; f < fCount; f++) {
    dv.setUint8(off++, 3);
    const i0 = idx ? idx.getX(f * 3) : f * 3;
    const i1 = idx ? idx.getX(f * 3 + 1) : f * 3 + 1;
    const i2 = idx ? idx.getX(f * 3 + 2) : f * 3 + 2;
    dv.setInt32(off, i0, true); off += 4;
    dv.setInt32(off, i1, true); off += 4;
    dv.setInt32(off, i2, true); off += 4;
  }
  return u8;
}
async function texToPNGBytes(tex, maxSize = 1024) {
  if (!tex?.image) return null;
  const img = tex.image;
  const W = Math.min(maxSize, img.width || 512), H = Math.min(maxSize, img.height || 512);
  const c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, W, H);
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}
async function buildMitsubaScene() {
  const exp = exportTree(false);
  const { root } = exp;
  const files = [];
  const texFiles = new Map();
  const addTex = async (tex, key) => {
    if (!tex?.image) return null;
    if (texFiles.has(tex.uuid)) return texFiles.get(tex.uuid);
    const path = `textures/${key}.png`;
    const bytes = await texToPNGBytes(tex, 1024);
    if (!bytes) return null;
    files.push({ name: path, bytes });
    texFiles.set(tex.uuid, path);
    return path;
  };

  const sp = SPECIES[state.species];
  const f3 = (v) => `${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)}`;
  const c3 = (c, mult = 1) => `${(c.r * mult).toFixed(4)}, ${(c.g * mult).toFixed(4)}, ${(c.b * mult).toFixed(4)}`;
  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<!-- Mitsuba 3.0.0 Physically Based Scene — ${sp.latin} (${sp.name}), specimen ${state.seed}, state ${state.health} -->`,
    '<scene version="3.0.0">',
    '  <default name="spp" value="128"/>',
    '  <default name="res_x" value="1600"/>',
    '  <default name="res_y" value="1080"/>',
    '  <default name="max_depth" value="12"/>',
    '',
    '  <!-- Path tracer (swap type="path" with type="volpath" for volumetric forest mist) -->',
    '  <integrator type="path">',
    '    <integer name="max_depth" value="$max_depth"/>',
    '  </integrator>',
    '',
    '  <!-- Camera matched to Herbario vivo live viewport -->',
    '  <sensor type="perspective">',
    `    <float name="fov" value="${camera.fov.toFixed(2)}"/>`,
    '    <string name="fov_axis" value="y"/>',
    '    <transform name="to_world">',
    `      <lookat origin="${f3(camera.position)}" target="${f3(controls.target)}" up="0, 1, 0"/>`,
    '    </transform>',
    '    <sampler type="independent">',
    '      <integer name="sample_count" value="$spp"/>',
    '    </sampler>',
    '    <film type="hdrfilm">',
    '      <integer name="width" value="$res_x"/>',
    '      <integer name="height" value="$res_y"/>',
    '      <rfilter type="gaussian"/>',
    '    </film>',
    '  </sensor>',
    '',
  ];

  /* Physical lighting matched to current time of day (daylight sun or twilight/moonlight + enchanted glow) */
  const sunDir = world.sun.position.clone().normalize().negate();
  const night = state.hour < 5.5 || state.hour > 19.6;
  const sunIrr = night ? 0.55 : 2.6;
  const skyRad = night ? new THREE.Color(0.025, 0.045, 0.095) : new THREE.Color(0.32, 0.42, 0.56);
  xml.push('  <!-- Directional sun / moon light -->');
  xml.push('  <emitter type="directional">');
  xml.push(`    <vector name="direction" x="${sunDir.x.toFixed(4)}" y="${sunDir.y.toFixed(4)}" z="${sunDir.z.toFixed(4)}"/>`);
  xml.push(`    <rgb name="irradiance" value="${c3(world.sun.color, sunIrr)}"/>`);
  xml.push('  </emitter>');
  xml.push('  <!-- Soft sky dome illumination -->');
  xml.push('  <emitter type="constant">');
  xml.push(`    <rgb name="radiance" value="${c3(skyRad)}"/>`);
  xml.push('  </emitter>');

  /* Bioluminescent / enchanted point lights from the live plant */
  if (plant?.lights?.length) {
    xml.push('');
    xml.push('  <!-- Botanical bioluminescent point lights -->');
    for (const l of plant.lights) {
      xml.push('  <emitter type="point">');
      xml.push(`    <point name="position" x="${l.position.x.toFixed(4)}" y="${l.position.y.toFixed(4)}" z="${l.position.z.toFixed(4)}"/>`);
      xml.push(`    <rgb name="intensity" value="${c3(l.color, l.intensity * 0.42)}"/>`);
      xml.push('  </emitter>');
    }
  }

  /* Subtle ground catcher plane for multi-bounce global illumination shadows */
  const gRad = Math.max(8, plant.info.radius * 7);
  const gCol = sp.biome === 'enchanted' ? '0.022, 0.042, 0.038' : sp.group === 'Hongos' ? '0.058, 0.068, 0.036' : '0.115, 0.135, 0.072';
  xml.push('');
  xml.push('  <!-- Ground plane for multi-bounce GI contact shadows -->');
  xml.push('  <shape type="disk" id="ground_plane">');
  xml.push('    <transform name="to_world">');
  xml.push(`      <scale value="${gRad.toFixed(2)}"/>`);
  xml.push('      <rotate x="1" angle="-90"/>');
  xml.push('      <translate y="-0.004"/>');
  xml.push('    </transform>');
  xml.push('    <bsdf type="principled">');
  xml.push(`      <rgb name="base_color" value="${gCol}"/>`);
  xml.push('      <float name="roughness" value="0.92"/>');
  xml.push('    </bsdf>');
  xml.push('  </shape>');
  xml.push('');

  /* Export every baked mesh as binary PLY + authentic Mitsuba 3 BSDFs (principled, principledthin, roughdielectric, normalmap, area emitter) */
  let mIdx = 0;
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    const clean = (m.name || `part_${mIdx}`).replace(/[^a-z0-9_]+/gi, '_');
    const plyPath = `meshes/${clean}.ply`;
    files.push({ name: plyPath, bytes: encodePLY(m.geometry) });

    const mat = m.material;
    const mapPath = await addTex(mat.map, `${clean}_albedo`);
    const nrmPath = await addTex(mat.normalMap, `${clean}_normal`);
    const rghPath = await addTex(mat.roughnessMap, `${clean}_roughness`);
    const emPath = await addTex(mat.emissiveMap, `${clean}_emissive`);

    const isCrystal = clean.includes('crystal');
    const isThin = !isCrystal && (mat.side === THREE.DoubleSide || clean.includes('leaf') || clean.includes('petal') || clean.includes('frond') || clean.includes('flower') || clean.includes('plume') || clean.includes('drape'));
    const hasEm = !!(emPath || (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.04));

    const bsdfLines = [];
    const pad = (n) => '  '.repeat(n);
    let d = 2;
    if (!isThin && !isCrystal && mat.side === THREE.DoubleSide) {
      bsdfLines.push(`${pad(d++)}<bsdf type="twosided">`);
    }
    if (nrmPath) {
      bsdfLines.push(`${pad(d++)}<bsdf type="normalmap">`);
      bsdfLines.push(`${pad(d)}<texture name="normalmap" type="bitmap">`);
      bsdfLines.push(`${pad(d + 1)}<string name="filename" value="${nrmPath}"/>`);
      bsdfLines.push(`${pad(d + 1)}<boolean name="raw" value="true"/>`);
      bsdfLines.push(`${pad(d)}</texture>`);
    }
    if (isCrystal) {
      bsdfLines.push(`${pad(d++)}<bsdf type="roughdielectric">`);
      bsdfLines.push(`${pad(d)}<float name="int_ior" value="1.54"/>`);
      bsdfLines.push(`${pad(d)}<float name="alpha" value="0.08"/>`);
      bsdfLines.push(`${pad(d)}<rgb name="specular_transmittance" value="0.55, 0.92, 1.0"/>`);
      bsdfLines.push(`${pad(--d)}</bsdf>`);
    } else if (isThin) {
      bsdfLines.push(`${pad(d++)}<bsdf type="principledthin">`);
      if (mapPath) {
        bsdfLines.push(`${pad(d)}<texture name="base_color" type="bitmap"><string name="filename" value="${mapPath}"/></texture>`);
      } else {
        bsdfLines.push(`${pad(d)}<rgb name="base_color" value="${c3(mat.color)}"/>`);
      }
      if (rghPath) {
        bsdfLines.push(`${pad(d)}<texture name="roughness" type="bitmap"><string name="filename" value="${rghPath}"/><boolean name="raw" value="true"/></texture>`);
      } else {
        bsdfLines.push(`${pad(d)}<float name="roughness" value="${clamp(mat.roughness ?? 0.65, 0.06, 0.98).toFixed(3)}"/>`);
      }
      bsdfLines.push(`${pad(d)}<float name="diff_trans" value="0.48"/>`);
      bsdfLines.push(`${pad(d)}<float name="eta" value="1.46"/>`);
      bsdfLines.push(`${pad(--d)}</bsdf>`);
    } else {
      bsdfLines.push(`${pad(d++)}<bsdf type="principled">`);
      if (mapPath) {
        bsdfLines.push(`${pad(d)}<texture name="base_color" type="bitmap"><string name="filename" value="${mapPath}"/></texture>`);
      } else {
        bsdfLines.push(`${pad(d)}<rgb name="base_color" value="${c3(mat.color)}"/>`);
      }
      if (rghPath) {
        bsdfLines.push(`${pad(d)}<texture name="roughness" type="bitmap"><string name="filename" value="${rghPath}"/><boolean name="raw" value="true"/></texture>`);
      } else {
        bsdfLines.push(`${pad(d)}<float name="roughness" value="${clamp(mat.roughness ?? 0.78, 0.06, 0.98).toFixed(3)}"/>`);
      }
      if (mat.clearcoat > 0.02) {
        bsdfLines.push(`${pad(d)}<float name="clearcoat" value="${clamp(mat.clearcoat).toFixed(3)}"/>`);
        bsdfLines.push(`${pad(d)}<float name="clearcoat_gloss" value="${clamp(1 - (mat.clearcoatRoughness ?? 0.18)).toFixed(3)}"/>`);
      }
      if (clean.includes('cap') || clean.includes('fruit') || clean.includes('stipe')) {
        bsdfLines.push(`${pad(d)}<float name="subsurface" value="0.28"/>`);
      }
      bsdfLines.push(`${pad(--d)}</bsdf>`);
    }
    if (nrmPath) bsdfLines.push(`${pad(--d)}</bsdf>`);
    if (!isThin && !isCrystal && mat.side === THREE.DoubleSide) bsdfLines.push(`${pad(--d)}</bsdf>`);

    xml.push(`  <shape type="ply" id="${clean}">`);
    xml.push(`    <string name="filename" value="${plyPath}"/>`);
    xml.push(...bsdfLines);
    if (hasEm) {
      xml.push('    <emitter type="area">');
      if (emPath) {
        xml.push(`      <texture name="radiance" type="bitmap"><string name="filename" value="${emPath}"/></texture>`);
      } else {
        xml.push(`      <rgb name="radiance" value="${c3(mat.emissive, 2.2)}"/>`);
      }
      xml.push('    </emitter>');
    }
    xml.push('  </shape>');
    mIdx++;
  }
  xml.push('</scene>\n');
  const xmlStr = xml.join('\n');
  files.push({ name: 'scene.xml', bytes: xmlStr });

  const pyScript = [
    '"""Render this Herbario vivo scene with Mitsuba 3 (https://mitsuba.readthedocs.io/).',
    'Install once:  pip install mitsuba',
    'Run:           python render_mitsuba.py"""',
    'import os',
    'import mitsuba as mi',
    '',
    'for variant in ("cuda_ad_spectral", "llvm_ad_spectral", "scalar_spectral", "scalar_rgb"):',
    '    if variant in mi.variants():',
    '        mi.set_variant(variant)',
    '        print("Using Mitsuba 3 variant:", variant)',
    '        break',
    '',
    'scene = mi.load_file("scene.xml")',
    'img = mi.render(scene, spp=128)',
    `mi.util.write_bitmap("${baseName()}_mitsuba3.png", img)`,
    `mi.util.write_bitmap("${baseName()}_mitsuba3.exr", img)`,
    `print("Saved ${baseName()}_mitsuba3.png and .exr")`,
    '',
  ].join('\n');
  files.push({ name: 'render_mitsuba.py', bytes: pyScript });
  exp.dispose();

  return { blob: zipMany(files), xml: xmlStr, fileCount: files.length };
}
async function saveMitsuba() {
  if (!plant || saveMitsuba.busy) return;
  saveMitsuba.busy = true;
  const btn = $('#saveMitsuba');
  btn.disabled = true; btn.textContent = 'Empaquetando…';
  try {
    await new Promise((r) => setTimeout(r, 30));
    const { blob, fileCount } = await buildMitsubaScene();
    await saveFile(`${baseName()}-mitsuba3.zip`, blob);
    toast(`Escena Mitsuba 3 exportada (${fileCount} archivos: scene.xml, mallas PLY, mapas PNG y render_mitsuba.py).`);
  } catch (e) {
    console.error(e);
    toast('No se ha podido exportar la escena Mitsuba 3.');
  }
  btn.disabled = false; btn.textContent = 'Mitsuba 3 (.zip)';
  saveMitsuba.busy = false;
}
function buildGLB(withAnim = state.exportAnim, targetPlant = plant) {
  return new Promise((resolve, reject) => {
    const exp = exportTree(withAnim, targetPlant);
    new THREE.GLTFExporter().parse(exp.root, (res) => { exp.dispose(); resolve(res); }, (err) => { exp.dispose(); reject(err); }, {
      binary: true, trs: true, maxTextureSize: 1024,
      animations: withAnim ? exp.animations : [],
    });
  });
}
async function saveModel() {
  if (!plant || saveModel.busy) return;
  saveModel.busy = true;
  const btn = $('#saveModel');
  btn.disabled = true; btn.textContent = state.exportAnim ? 'Horneando GLB…' : 'Preparando…';
  try {
    await new Promise((r) => setTimeout(r, 30));
    const buf = await buildGLB(state.exportAnim);
    if (window.claude?.use) await saveFile(`${baseName()}-glb.zip`, zip(`${baseName()}.glb`, new Uint8Array(buf)));
    else await saveFile(`${baseName()}.glb`, new Blob([buf], { type: 'model/gltf-binary' }));
    if (state.exportAnim) {
      toast(state.health !== 'sano'
        ? 'GLB animado exportado con clips «Recuperacion», «Crecimiento» y «Viento» (Blender, Unity y Unreal).'
        : 'GLB animado exportado con clips «Crecimiento» y «Viento» (Blender, Unity y Unreal).');
    }
  } catch (e) {
    console.error(e);
    toast('No se ha podido exportar el modelo. Prueba con calidad «Ligera» o desactiva animaciones.');
  }
  btn.disabled = false; btn.textContent = 'Modelo 3D (GLB)';
  saveModel.busy = false;
}

/* ---------- interface ---------- */
let savedDayHour = 16.6, autoNight = false;
function syncHourUI() {
  const el = $('#hour'), out = $('output[for="hour"]');
  if (el) el.value = state.hour;
  if (out) out.textContent = `${Math.floor(state.hour)}:${String(Math.round((state.hour % 1) * 60) % 60).padStart(2, '0')}`;
}
function initUI() {
  const box = $('#species');
  const order = ['Árboles', 'Árboles frutales', 'Fantasía y bosque encantado', 'Hongos', 'Verduras y hortalizas', 'Hierbas y medicinales', 'Desierto y suculentas', 'Arbustos y matorrales', 'Acuáticas y ribera', 'Plantas', 'Flores', 'Enredaderas'];
  const groups = new Map();
  for (const g of order) groups.set(g, []);
  for (const [key, s] of Object.entries(SPECIES)) {
    if (!groups.has(s.group)) groups.set(s.group, []);
    groups.get(s.group).push([key, s]);
  }
  for (const [group, items] of groups) {
    if (!items.length) continue;
    const h = document.createElement('h3'); h.textContent = group; box.appendChild(h);
    const row = document.createElement('div'); row.className = 'chips'; box.appendChild(row);
    for (const [key, s] of items) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.key = key; b.textContent = s.name; b.title = s.latin;
      b.setAttribute('aria-pressed', String(key === state.species));
      b.addEventListener('click', () => {
        if (state.species === key) return;
        const wasFant = SPECIES[state.species]?.biome === 'enchanted';
        const wasVine = !!SPECIES[state.species]?.vine;
        const isFant = SPECIES[key]?.biome === 'enchanted';
        state.species = key;
        if (key === 'glicinia_arcana' && !wasVine) state.support = 'arco';
        if (isFant && !wasFant && state.hour > 6.0 && state.hour < 20.0) {
          savedDayHour = state.hour; autoNight = true; state.hour = 22.4; syncHourUI(); world.setTime(state.hour);
        } else if (!isFant && wasFant && autoNight) {
          autoNight = false; state.hour = savedDayHour; syncHourUI(); world.setTime(state.hour);
        }
        box.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.key === key)));
        regenerate({ reframe: true });
      });
      row.appendChild(b);
    }
  }

  const segmented = (id, key, after) => {
    const el = $(id);
    const sync = () => el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state[key])));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || state[key] === b.dataset.v) return;
      state[key] = b.dataset.v; sync(); after();
    });
    sync();
  };
  segmented('#season', 'season', () => regenerate());
  segmented('#mode', 'mode', () => regenerate({ reframe: true, animate: false }));
  segmented('#quality', 'quality', () => { resize(); world.backKey = null; regenerate({ animate: false }); });
  $('#health').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || state.health === b.dataset.v) return;
    setHealth(b.dataset.v);
  });
  syncHealth();

  let timer = 0;
  const slider = (id, key, show, after, delay) => {
    const el = $('#' + id), out = $(`output[for="${id}"]`);
    el.value = state[key];
    const paint = () => (out.textContent = show(+el.value));
    paint();
    el.addEventListener('input', () => {
      state[key] = +el.value; paint();
      clearTimeout(timer);
      if (delay) timer = setTimeout(after, delay); else after();
    });
  };
  const pct = (v) => `${Math.round(v * 100)} %`;
  slider('size', 'size', pct, () => regenerate({ reframe: true, animate: false }), 260);
  slider('density', 'density', pct, () => regenerate({ dressing: false, animate: false }), 260);
  slider('chaos', 'chaos', pct, () => regenerate({ dressing: false, animate: false }), 260);
  slider('droop', 'droop', (v) => (v > 0 ? '+' : '') + Math.round(v * 100), () => regenerate({ dressing: false, animate: false }), 260);
  slider('wind', 'wind', (v) => (v < 0.05 ? 'calma' : v < 0.9 ? 'brisa' : v < 1.7 ? 'viento' : 'temporal'), () => { SHARED.uWind.value = state.wind; window.__syncTimeline?.(); });
  let envFrame = 0, envTimer = 0;
  const hourText = (v) => `${Math.floor(v)}:${String(Math.floor((v % 1) * 60)).padStart(2, '0')}`;
  slider('hour', 'hour', hourText, () => {
    autoNight = false;
    if (!envFrame) envFrame = requestAnimationFrame(() => { envFrame = 0; world.setTime(state.hour, { updateEnv: false }); });
    clearTimeout(envTimer);
    envTimer = setTimeout(() => world.updateEnv(), 140);
    clearTimeout(slider.back);
    slider.back = setTimeout(() => buildBackdrop(), 600);
  });

  const toggle = (id, key) => {
    const el = $(id);
    el.checked = state[key];
    el.addEventListener('change', () => (state[key] = el.checked));
  };
  toggle('#spin', 'spin');
  toggle('#dof', 'dof');
  toggle('#ssao', 'ssao');
  toggle('#loopAge', 'loopAge');
  toggle('#loopRecover', 'loopRecover');
  toggle('#exportAnim', 'exportAnim');

  const seed = $('#seed');
  seed.value = state.seed;
  seed.addEventListener('change', () => {
    const v = Math.abs(parseInt(seed.value, 10));
    if (Number.isFinite(v)) { state.seed = v % 1000000; regenerate(); }
    seed.value = state.seed;
  });
  $('#regen').addEventListener('click', () => {
    state.seed = 1 + Math.floor(Math.random() * 99999);
    seed.value = state.seed;
    regenerate();
  });
  $('#savePhoto').addEventListener('click', savePhoto);
  $('#saveModel').addEventListener('click', saveModel);
  $('#saveMtlx').addEventListener('click', saveMTLX);
  $('#saveMitsuba').addEventListener('click', saveMitsuba);
}

function main() {
  if (!window.THREE || !THREE.OrbitControls) {
    fail('No se ha podido cargar la librería 3D (three.js). Comprueba la conexión a internet y recarga la página.');
    return;
  }
  if (!init()) return;
  initUI();
  initVineUI();
  initDownloads();
  SHARED.uWind.value = state.wind;
  resize();
  setTimeout(() => {
    world.setTime(state.hour);
    regenerate({ reframe: true });
    if (!TEST) renderer.setAnimationLoop(step);
  }, TEST ? 0 : 60);
  let rz = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => { resize(); if (plant && !busy) draw(); });
  }).observe($('#stage'));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('El navegador ha liberado la memoria gráfica. Recarga la página y elige calidad «Ligera».'); });
  window.__flora = { setAge, setHealth, setRecover, plantAt, state, regenerate, draw, step, get plant() { return plant; }, get world() { return world; }, get camera() { return camera; }, get controls() { return controls; }, get renderer() { return renderer; }, buildGLB, buildMTLX, buildMitsubaScene, frame, time: (t) => { time = t; SHARED.uTime.value = t; } };
}
main();
