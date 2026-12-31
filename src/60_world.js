/* ---------- sky ---------- */
const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = `
varying vec3 vDir;
uniform vec3 uTop, uHor, uGround, uSunDir, uSunCol, uCloudCol, uMoonDir;
uniform float uCloud, uTime, uDisk, uCanopyEnv, uNight;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.52; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.5));
  if (y < 0.0) col = mix(uHor, uGround, smoothstep(0.0, 0.18, -y));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(s, 1800.0)*18.0*uDisk + pow(s, 90.0)*0.3 + pow(s, 7.0)*0.16) * (1.0 - uNight * 0.92);
  /* Crisp moon, silver lunar halo, subtle aurora veil & twinkling starfield for enchanted twilight & night */
  if (uNight > 0.01 && y > -0.02) {
    float md = max(dot(d, uMoonDir), 0.0);
    vec3 moonCol = vec3(0.76, 0.88, 1.15);
    col += moonCol * (smoothstep(0.9991, 0.9996, md) * 3.8 * uDisk + pow(md, 90.0) * 0.28 + pow(md, 8.0) * 0.10) * uNight;
    vec2 sp = d.xz / (max(y, 0.04) + 0.18) * 108.0;
    vec2 sc = floor(sp);
    float rnd = h21(sc);
    float star = smoothstep(0.9955, 0.9997, rnd) * smoothstep(0.05, 0.3, y) * (0.65 + 0.35 * sin(uTime * 2.4 + rnd * 60.0));
    col += mix(vec3(0.76, 0.88, 1.15), vec3(1.08, 0.94, 0.80), fract(rnd * 19.3)) * star * 1.15 * uNight * uDisk;
    /* faint ethereal enchanted twilight aurora ribbon high in the night sky */
    float aur = smoothstep(0.54, 0.82, fbm(vec2(d.x * 2.2 + uTime * 0.008, d.z * 2.2) + fbm(d.xz * 3.4) * 0.5)) * smoothstep(0.08, 0.42, y) * (1.0 - smoothstep(0.45, 0.85, y));
    col += vec3(0.05, 0.22, 0.24) * aur * 0.48 * uNight;
  }
  if (y > 0.0 && uCloud > 0.0) {
    vec2 p = d.xz / (y + 0.16) * 1.15 + vec2(uTime*0.0045, uTime*0.0017);
    float n = fbm(p + fbm(p*1.7)*0.6);
    float c = smoothstep(0.46, 0.82, n) * smoothstep(0.0, 0.16, y) * uCloud;
    float lit = smoothstep(0.55, 0.95, fbm(p + uSunDir.xz*0.12 + 0.3));
    vec3 cc = mix(uCloudCol*1.08, uCloudCol*0.66, lit) + uSunCol*pow(s, 6.0)*0.35*(1.0 - uNight);
    col = mix(col, cc, c * mix(0.92, 0.55, uNight));
  }
  /* Organic dappled tree-line & foliage silhouettes in PMREM probe so glossy caps/fruits catch natural reflections */
  if (uCanopyEnv > 0.01) {
    float az = atan(d.z, d.x);
    float treeBand = (1.0 - smoothstep(-0.02, 0.38, y)) * smoothstep(-0.22, 0.02, y);
    float dapple = smoothstep(0.34, 0.72, fbm(vec2(az * 4.5, y * 10.0) + 2.3));
    col = mix(col, mix(uGround * 0.42, vec3(0.08, 0.16, 0.045), 0.65), treeBand * dapple * uCanopyEnv);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const SEASONS = {
  primavera: { grass: ['#86b032', '#74a02c', '#9abc3e'], ground: '#ffffff', snow: 0, blades: 1 },
  verano: { grass: ['#6c8c2e', '#83983a', '#a59e4c', '#5c7c28'], ground: '#fff8ea', snow: 0, blades: 1 },
  otono: { grass: ['#96842e', '#b09038', '#74782c', '#a87a30'], ground: '#ffe0b4', snow: 0, blades: 0.85 },
  invierno: { grass: ['#8c8456', '#a09668', '#74704a'], ground: '#d8dae0', snow: 1, blades: 0.35 },
};

class World {
  constructor(renderer) {
    this.renderer = renderer;
    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.FogExp2(0xb8c8d8, 0.0085);

    const U = (this.skyU = {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uSunDir: { value: V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uCloudCol: { value: new THREE.Color() },
      uMoonDir: { value: V3(-0.35, 0.52, -0.78).normalize() },
      uCloud: { value: 0.8 }, uTime: SHARED.uTime, uDisk: { value: 1 }, uCanopyEnv: { value: 0 }, uNight: { value: 0 },
    });
    const skyMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat);
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    this.envScene = new THREE.Scene();
    const envMat = skyMat.clone();
    /* dappled woodland canopy + soft solar glint in PMREM so waxy leaves, glossy fruits and damp caps catch realistic broken reflections */
    envMat.uniforms = Object.assign({}, U, { uDisk: { value: 0.18 }, uCanopyEnv: { value: 0.72 } });
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), envMat));
    this.pmrem = new THREE.PMREMGenerator(renderer);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.022;
    this.sun.shadow.radius = 2.2;
    scene.add(this.sun, this.sun.target);
    this.fill = new THREE.DirectionalLight(0xb8d4f4, 0.3);
    this.fill.position.set(-10, 8, -10);
    scene.add(this.fill);
    this.hemi = new THREE.HemisphereLight(0xbfd4ff, 0x56462e, 0.42);
    scene.add(this.hemi);

    this.groundTheme = 'meadow';
    this.buildGround();
    this.cover = new THREE.Group();
    scene.add(this.cover);
    this.backdrop = new THREE.Group();
    scene.add(this.backdrop);
    this.particles = null;
    this.exposure = 1;
  }

  buildGround() {
    const g = new THREE.PlaneGeometry(420, 420, 110, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      const far = smooth(34, 120, r);
      const y = far * (noise3(x * 0.022, z * 0.022, 3) * 13 - 2.6 + noise3(x * 0.07, z * 0.07, 9) * 2.6)
        + (noise3(x * 0.35, z * 0.35, 1) - 0.5) * 0.09 * smooth(1.5, 7, r) - 0.012;
      p.setY(i, y);
      const k = 0.7 + noise3(x * 0.13, z * 0.13, 5) * 0.55, w = noise3(x * 0.05, z * 0.05, 8);
      col[i * 3] = k * (0.92 + w * 0.2); col[i * 3 + 1] = k; col[i * 3 + 2] = k * (0.95 - w * 0.2);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const t = groundTexture('meadow');
    const map = t.map, normal = t.normal, rough = t.rough;
    map.repeat.set(95, 95); normal.repeat.set(95, 95); rough.repeat.set(95, 95);
    const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, roughnessMap: rough, roughness: 1.0, vertexColors: true, envMapIntensity: 0.6 });
    m.normalScale.set(1.25, 1.25);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSnow = SHARED.uSnow;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSnow;')
        .replace('#include <map_fragment>', `
          vec4 texB = texture2D(map, vUv * 0.137 + 0.31);
          vec4 texC = texture2D(map, mat2(0.80, -0.60, 0.60, 0.80) * vUv * 0.043);
          vec4 texA = mix(texture2D(map, vUv), texture2D(map, mat2(0.36, 0.93, -0.93, 0.36) * vUv * 0.71 + 0.5), smoothstep(0.08, 0.22, texC.g));
          vec4 texel = texA * clamp(0.38 + texB.g * 3.8, 0.58, 1.42);
          diffuseColor *= vec4(texel.rgb, 1.0);
          float snowMask = uSnow * smoothstep(0.02, 0.09, texB.g*0.6 + texA.g*0.55 - 0.02);
        `)
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.88), snowMask * 0.95);');
    };
    this.ground = new THREE.Mesh(g, m);
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  setGroundTheme(theme) {
    if (this.groundTheme === theme) return;
    this.groundTheme = theme;
    const t = groundTexture(theme);
    const rep = theme === 'meadow' ? 95 : 135;
    t.map.repeat.set(rep, rep); t.normal.repeat.set(rep, rep); t.rough.repeat.set(rep, rep);
    const m = this.ground.material;
    m.map = t.map; m.normalMap = t.normal; m.roughnessMap = t.rough;
    m.needsUpdate = true;
    this.hemi.groundColor.copy(lin(theme === 'enchanted' ? '#14262e' : theme === 'forest' ? '#3d4a26' : theme === 'garden' ? '#4a3826' : '#56462e'));
    this.scene.fog.density = theme === 'enchanted' ? 0.0155 : 0.0085;
  }

  setShadowQuality(q) {
    const s = q === 'ultra' ? 4096 : q === 'alta' ? 2048 : 1024;
    this.sun.shadow.radius = q === 'ultra' ? 2.6 : 2.2;
    if (this.sun.shadow.mapSize.x !== s) {
      this.sun.shadow.mapSize.set(s, s);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }
  fitShadow(radius, height) {
    const r = Math.max(0.42, Math.hypot(radius, height * 0.5) * 1.18);
    this.shadowR = r;
    const c = this.sun.shadow.camera;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r;
    c.near = Math.max(0.1, r * 0.25); c.far = r * 7.5;
    c.updateProjectionMatrix();
    this.sun.target.position.set(0, height * 0.45, 0);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.skyU.uSunDir.value, r * 3.2);
    this.sun.shadow.normalBias = clamp(r * 0.0022, 0.0025, 0.038);
    this.sun.shadow.bias = r < 1.2 ? -0.00018 : -0.00032;
  }

  setTime(hour, { updateEnv = true } = {}) {
    /* Full 24h cycle: crisp sunlit day (6:30..19:40), warm dusk/dawn, and starry enchanted moonlit night (<5:40 or >20:20) */
    const nightAmt = clamp(Math.max(1 - smooth(4.8, 6.6, hour), smooth(19.6, 21.4, hour)), 0, 1);
    this.skyU.uNight.value = nightAmt;
    const day = clamp((hour - 6) / 14.6);
    const el = Math.max(2.5, Math.sin(Math.PI * day) * 62) * DEG;
    const az = lerp(-108, 112, day) * DEG;
    const sunDir = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    const moonDir = this.skyU.uMoonDir.value.set(-0.32, 0.44, -0.84).normalize();
    const activeDir = this.skyU.uSunDir.value.copy(sunDir);
    const keyDir = nightAmt > 0.5 ? moonDir : sunDir;
    const t = smooth(5 * DEG, 40 * DEG, el), low = 1 - smooth(2 * DEG, 14 * DEG, el);
    const mixc = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).convertSRGBToLinear();
    const daySunC = mixc('#ffb066', '#fff3e2', t).lerp(lin('#ff7a3c'), low * 0.7);
    const moonLightC = lin('#6ea0e8');
    this.sun.color.copy(daySunC).lerp(moonLightC, nightAmt);
    const dayInt = lerp(2.9, 3.05, t) * (1 - low * 0.35);
    this.sun.intensity = lerp(dayInt, 0.78, nightAmt);
    this.skyU.uTop.value.copy(mixc('#4a679f', '#3f7fc4', t)).lerp(lin('#2c3a66'), low).lerp(lin('#070d20'), nightAmt);
    this.skyU.uHor.value.copy(mixc('#f0c193', '#bcd4e6', t)).lerp(lin('#d98a6a'), low * 0.8).lerp(lin('#162444'), nightAmt);
    this.skyU.uGround.value.copy(lin('#6a6446')).lerp(lin('#0d1a24'), nightAmt);
    this.skyU.uSunCol.value.copy(daySunC);
    this.skyU.uCloudCol.value.copy(mixc('#ffd9b8', '#f4f6fa', t)).lerp(lin('#d8957e'), low * 0.6).lerp(lin('#1b2a4a'), nightAmt);
    this.scene.fog.color.copy(this.skyU.uHor.value).lerp(this.skyU.uTop.value, lerp(0.12, 0.25, nightAmt));
    this.hemi.color.copy(this.skyU.uTop.value).lerp(new THREE.Color(1, 1, 1), lerp(0.45, 0.14, nightAmt));
    this.hemi.intensity = lerp(0.4, 0.24, nightAmt);
    this.fill.color.copy(this.skyU.uTop.value).lerp(lin(nightAmt > 0.5 ? '#265c78' : '#ffffff'), 0.55);
    this.fill.intensity = lerp(lerp(0.24, 0.34, t), 0.26, nightAmt);
    this.fill.position.set(-keyDir.x * 12, Math.max(4, keyDir.y * 8 + 4), -keyDir.z * 12);
    this.exposure = lerp(lerp(1.0, 0.92, t) + low * 0.12, 1.06, nightAmt);
    this.sun.position.copy(this.sun.target.position).addScaledVector(keyDir, (this.shadowR || 12) * 3.2);
    if (nightAmt > 0.5) activeDir.copy(sunDir);
    if (updateEnv) this.updateEnv();
  }
  setSeasonSky(season) {
    const winter = season === 'invierno';
    this.skyU.uCloud.value = winter ? 1.0 : season === 'otono' ? 0.9 : 0.72;
    SHARED.uSnow.value = SEASONS[season].snow;
    this.ground.material.color.copy(lin(SEASONS[season].ground));
  }
  updateEnv() {
    const rt = this.pmrem.fromScene(this.envScene, 0.02);
    if (this.envRT) this.envRT.dispose();
    this.envRT = rt;
    this.scene.environment = rt.texture;
  }

  /* ---------- ground cover: biome-aware grass, moss cushions, soil clods, pebbles, litter and daisies ---------- */
  buildCover(o) {
    const { season, clear, area, quality, grassScale, litter, petals, seed, theme = 'meadow' } = o;
    this.setGroundTheme(theme);
    this.cover.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } });
    this.cover.clear();
    const rng = makeRng(seed ^ 0x5a5a), S = SEASONS[season];
    const R = area;
    const spot = (pow = 0.6, inner = clear) => {
      const a = rng() * TAU, r = inner + Math.pow(rng(), pow) * Math.max(0.2, R - inner);
      return V3(Math.cos(a) * r, 0, Math.sin(a) * r);
    };
    const instanced = (geos, mat, count, place, shadows = false) => {
      if (count <= 0) return;
      const pTmp = V3();
      geos.forEach((geo) => {
        const n = Math.ceil(count / geos.length);
        const mesh = new THREE.InstancedMesh(geo, mat.mat, n);
        const iBox = new THREE.Box3();
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const baseR = geo.boundingSphere ? geo.boundingSphere.radius : 0.3;
        for (let i = 0; i < n; i++) {
          const [m, c] = place();
          mesh.setMatrixAt(i, m); mesh.setColorAt(i, c);
          pTmp.setFromMatrixPosition(m);
          iBox.expandByPoint(pTmp);
        }
        const sp = new THREE.Sphere();
        iBox.getBoundingSphere(sp);
        sp.radius += baseR * 1.6 + 0.5;
        geo.boundingSphere = sp;
        mesh.customDepthMaterial = mat.depth;
        mesh.receiveShadow = true; mesh.castShadow = shadows; mesh.frustumCulled = true;
        this.cover.add(mesh);
      });
    };
    const q = Math.min(1.45, DETAIL[quality] || 1);

    const tuft = () => {
      const B = new Builder(), n = quality === 'baja' ? 5 : quality === 'media' ? 7 : quality === 'ultra' ? 11 : 9;
      for (let i = 0; i < n; i++) {
        const a = rng() * TAU, r = rng() * 0.065;
        const lean = rng.range(0.08, 0.78);
        const d = V3(Math.cos(a) * lean, 1, Math.sin(a) * lean);
        const c = rng.range(0.72, 1.18);
        blade(B, orient(V3(Math.cos(a) * r, -0.01, Math.sin(a) * r), d, V3(-Math.cos(a), 0.6, -Math.sin(a)), rng.jit(0.8)), { len: rng.range(0.09, 0.27), wid: rng.range(0.007, 0.013), seg: 3, prof: PROFILE.strap, fold: 0.5, curl: rng.range(0.15, 1.55), color: [c * 0.78, c * 0.82, c * 0.68], tipColor: [c * 1.4, c * 1.34, c * 0.96] });
      }
      return B.build();
    };
    const grassMat = makeMaterial({ rough: 0.72, treeH: 3, foliage: true, trans: 0.7, flutter: 0.2, env: 0.55, snowAmt: 0.85, canopy: 0 });
    const grassFactor = theme === 'desert' ? 0.14 : theme === 'garden' ? 0.34 : (theme === 'forest' || theme === 'enchanted' || theme === 'wetland') ? 1.35 : 1.0;
    const grassInner = theme === 'wetland' ? Math.max(clear * 1.15, 0.85) : theme === 'desert' ? Math.max(clear * 1.6, 0.9) : theme === 'garden' ? Math.max(clear * 2.0, 0.95) : (theme === 'forest' || theme === 'enchanted') ? Math.max(clear * 0.52, 0.22) : clear * 0.55;
    const forestGrass = season === 'invierno' ? ['#58623a', '#6c6844', '#46522e'] : ['#32581a', '#446b22', '#264615', '#58782c', '#7a723a'];
    const enchantedGrass = ['#1a4c44', '#226256', '#163a42', '#2a7054', '#1d4454'];
    const desertGrass = ['#9c8a56', '#8a7a4a', '#b29e68', '#74724a'];
    const wetlandGrass = ['#286426', '#367830', '#1e5224', '#4a8836', '#5c7c2e'];
    const grassPal = theme === 'enchanted' ? enchantedGrass : theme === 'desert' ? desertGrass : theme === 'wetland' ? wetlandGrass : theme === 'forest' ? forestGrass : S.grass;
    const gAreaF = (theme === 'forest' || theme === 'enchanted') ? Math.max(0.65, (R / 10) ** 2) : Math.min(1.5, Math.max(0.35, (R / 14) ** 2));
    const grassCount = Math.min(5500, Math.round(lerp(1200, 4200, clamp(q / 1.45, 0, 1)) * S.blades * grassFactor * gAreaF));
    instanced([tuft(), tuft(), tuft()], grassMat, grassCount, () => {
      const p = spot((theme === 'forest' || theme === 'enchanted') ? 0.56 : 0.66, grassInner);
      const patch = noise3(p.x * 0.45, p.z * 0.45, 2);
      const near = smooth(grassInner, grassInner * 2.0, Math.hypot(p.x, p.z));
      const sc = lerp(0.38, 1.32, smooth(0.28, 0.72, patch)) * grassScale * lerp((theme === 'forest' || theme === 'enchanted') ? 0.62 : 0.45, 1, near) * rng.range(0.75, 1.25);
      const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(sc, sc, sc));
      const col = lin(grassPal[Math.floor(clamp(noise3(p.x * 0.32, p.z * 0.32, 7) * 1.7 - 0.35 + rng.jit(0.24), 0, 0.999) * grassPal.length)]);
      return [m, col.multiplyScalar(theme === 'forest' ? 1.08 : 1.15)];
    });

    const pebble = () => {
      const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, off = rng() * 30;
      const v = V3(), cols = [];
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const k = 1 + (noise3(v.x * 1.8 + off, v.y * 1.8, v.z * 1.8) - 0.5) * 0.8 + (noise3(v.x * 6, v.y * 6 + off, v.z * 6) - 0.5) * 0.16;
        v.multiplyScalar(k); v.y *= 0.58;
        p.setXYZ(i, v.x, v.y, v.z);
        const c = 0.75 + noise3(v.x * 4, v.y * 4, v.z * 4 + off) * 0.55;
        cols.push(c, c, c * 0.96);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    };
    const stoneTex = barkTexture('smooth');
    const stoneMat = makeMaterial({ rough: 0.92, roughMap: stoneTex.rough, treeH: 100, map: stoneTex.map, normal: stoneTex.normal, side: THREE.FrontSide, env: 0.6, groundAO: 0.45, groundAOH: 0.12 });
    const stoneCount = theme === 'desert' ? Math.round(240 * (0.4 + q * 0.6)) : theme === 'garden' ? Math.round(280 * (0.4 + q * 0.6)) : theme === 'forest' ? Math.round(45 * (0.4 + q * 0.6)) : Math.round(90 * Math.min(2, R / 14));
    instanced([pebble(), pebble()], stoneMat, stoneCount, () => {
      let p = spot(theme === 'garden' ? 0.55 : 0.8, theme === 'garden' ? clear * 0.35 : theme === 'forest' ? Math.max(clear * 2.2, 0.95) : clear * 1.1);
      if (theme === 'forest' && p.z > 0.25 && Math.abs(p.x) < 0.75) p.z = -Math.abs(p.z);
      const s = theme === 'garden' ? Math.pow(rng(), 2.2) * 0.048 + 0.008 : theme === 'desert' ? Math.pow(rng(), 2.4) * 0.28 + 0.025 : theme === 'forest' ? Math.pow(rng(), 2.6) * 0.065 + 0.014 : Math.pow(rng(), 3.5) * 0.24 + 0.018;
      p.y = s * 0.12;
      const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(s, s, s * rng.range(0.7, 1.4)));
      const pal = theme === 'desert' ? ['#b88a5e', '#9c6e46', '#c8a274', '#866044'] : theme === 'garden' ? ['#5a422e', '#6d5139', '#4a3524', '#866f58'] : ['#8a8274', '#746c64', '#9c9284'];
      return [m, lin(rng.pick(pal))];
    }, true);

    /* lush fine woodland ivy & fern understory shrubs in the background bokeh for fungi & enchanted forest scenes */
    if (theme === 'forest' || theme === 'enchanted') {
      const mt = theme === 'enchanted' ? fantasyTexture('enchanted_moss') : fungusTexture('moss');
      const mossMat = makeMaterial({ map: mt.map, normal: mt.normal, roughMap: mt.rough, emissiveMap: mt.emissive || null, emissive: mt.emissive ? 0xffffff : undefined, emissiveIntensity: mt.emissive ? 1.6 : 0, rough: 1.0, normalScale: 1.5, treeH: 100, side: THREE.FrontSide, groundAO: 0.48, groundAOH: 0.06 });
      instanced([pebble(), pebble()], mossMat, Math.round(52 * (0.4 + q * 0.6)), () => {
        const a = rng() * TAU, r = Math.max(clear * 1.6, 0.75) + Math.pow(rng(), 0.72) * Math.min(R, 3.8);
        const s = rng.range(0.04, 0.11);
        const p = V3(Math.cos(a) * r, s * 0.02, Math.sin(a) * r);
        const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(s * 1.35, s * 0.22, s * rng.range(1.0, 1.45)));
        const mPal = theme === 'enchanted' ? ['#205c4e', '#1a4a52', '#2a6b58', '#184240'] : ['#587a28', '#466420', '#64862e', '#3c581a'];
        return [m, lin(rng.pick(mPal))];
      }, true);
      const bush = () => {
        const B = new Builder(), n = quality === 'baja' ? 10 : 24;
        for (let i = 0; i < n; i++) {
          const a = i * GOLDEN + rng.jit(0.4), el = rng.range(0.18, 0.95);
          const offR = rng.range(0.02, 0.24), offY = rng.range(0.04, 0.42);
          blade(B, orient(V3(Math.cos(a) * offR, offY, Math.sin(a) * offR), V3(Math.cos(a), el, Math.sin(a)), UP, rng.jit(0.7)), {
            len: rng.range(0.11, 0.22), wid: rng.range(0.065, 0.125), seg: 4, prof: i % 2 ? PROFILE.heart : PROFILE.oak, fold: 0.28, curl: rng.range(0.35, 1.1),
          });
        }
        return B.build();
      };
      const bushMat = leafMaterial('pinnate', 4, { trans: 0.44, flutter: 0.03, rough: 0.78, canopy: 0 });
      instanced([bush(), bush()], bushMat, Math.round(135 * (0.45 + q * 0.65)), () => {
        const a = rng() * TAU, r = lerp(Math.max(1.85, clear * 4.5), Math.max(5.5, R * 0.95), Math.pow(rng(), 0.72));
        const s = rng.range(0.85, 1.55);
        const p = V3(Math.cos(a) * r, -0.02, Math.sin(a) * r);
        const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(s, s * rng.range(0.85, 1.4), s));
        const bPal = theme === 'enchanted' ? ['#113638', '#142a40', '#1a423e', '#1c2b4a', '#163d34'] : ['#1d3a15', '#173011', '#26461a', '#213f18', '#2e4e1e'];
        return [m, lin(rng.pick(bPal))];
      }, false);
      /* tiny scattered bioluminescent forest fairy mushrooms dotting the enchanted forest floor in bokeh */
      if (theme === 'enchanted') {
        const miniMush = () => {
          const B = new Builder();
          tube(B, [V3(0, 0, 0), V3(0.004, 0.042, 0)], [0.0032, 0.002], 5, { color: () => rgb('#6aa89e') });
          sculptLathe(B, new THREE.Matrix4().makeTranslation(0.004, 0.042, 0), [[0.018, -0.002], [0.022, 0.005], [0.014, 0.013], [0.001, 0.016]], 9, { col: WHITE });
          return B.build();
        };
        const glowMat = makeMaterial({ rough: 0.4, emissive: 0xffffff, emissiveIntensity: 2.2, pulse: 0.45, pulseSpeed: 1.6, treeH: 5, side: THREE.DoubleSide });
        instanced([miniMush()], glowMat, Math.round(85 * (0.4 + q * 0.6)), () => {
          const a = rng() * TAU, r = Math.max(clear * 1.6, 0.72) + Math.pow(rng(), 0.75) * Math.min(R, 9.5);
          const s = rng.range(0.75, 2.1);
          const p = V3(Math.cos(a) * r, 0, Math.sin(a) * r);
          const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(s, s, s));
          return [m, lin(rng.pick(['#3affb8', '#44dcff', '#c27cff', '#52ff9a']))];
        }, false);
      }
    }

    const litterPal = litter || (theme === 'forest' ? ['#6b4222', '#4c2d16', '#7e542a', '#3d2412', '#644a24', '#866234'] : ['#8a6a38', '#6e5228', '#a0843e']);
    const fallen = () => {
      const B = new Builder();
      const prof = rng() < 0.55 ? PROFILE.oak : PROFILE.serrate;
      blade(B, new THREE.Matrix4(), { len: rng.range(0.085, 0.135), wid: rng.range(0.048, 0.078), seg: quality === 'baja' ? 3 : 5, cross: 1, prof, fold: rng.range(0.16, 0.55), curl: rng.jit(1.8), wave: 0.24, phase: rng() * 6 });
      return B.build();
    };
    const litterMat = leafMaterial('pinnate', 100, { trans: 0.18, flutter: 0, rough: 0.86, normalScale: 1.35, snowAmt: 1, foliage: false });
    const nl = Math.round((theme === 'desert' ? 40 : theme === 'forest' ? 1800 : theme === 'garden' ? 120 : season === 'otono' ? 2600 : season === 'invierno' ? 260 : 420) * (0.35 + q * 0.65));
    instanced([fallen(), fallen(), fallen()], litterMat, nl, () => {
      const a = rng() * TAU, r = Math.pow(rng(), 0.78) * Math.max(clear * 6, Math.min(R, theme === 'forest' ? 4.5 : 7));
      const p = V3(Math.cos(a) * r, rng.range(0.005, 0.028), Math.sin(a) * r);
      const d = V3(rng.jit(1), rng.jit(0.16), rng.jit(1));
      return [orient(p, d, UP, rng.jit(0.45), rng.range(0.55, 1.18)), lin(rng.pick(litterPal)).multiplyScalar(1.05 * rng.range(0.72, 1.12))];
    });

    if (petals) {
      const pg = () => { const B = new Builder(); blade(B, new THREE.Matrix4(), { len: 0.032, wid: 0.028, seg: 3, prof: PROFILE.obovate, cup: 0.3, curl: rng.jit(1) }); return B.build(); };
      const pm = makeMaterial({ map: petalTexture('sakura', [[0, '#d9567f'], [0.3, '#f5b8cb'], [0.75, '#ffe3ea'], [1, '#fff3f5']]).map, treeH: 100, rough: 0.7, trans: 0.2 });
      instanced([pg(), pg()], pm, Math.round(2400 * (0.3 + q * 0.7)), () => {
        const a = rng() * TAU, r = Math.pow(rng(), 0.7) * Math.min(R, 6);
        const p = V3(Math.cos(a) * r, rng.range(0.012, 0.07) * grassScale, Math.sin(a) * r);
        return [orient(p, V3(rng.jit(1), rng.jit(0.2), rng.jit(1)), UP, rng.jit(0.4), rng.range(0.7, 1.2)), new THREE.Color(1, 1, 1)];
      });
    }

    if (theme === 'meadow' && (season === 'primavera' || season === 'verano')) {
      const daisy = () => {
        const B = new Builder(), h = rng.range(0.07, 0.16);
        tube(B, [V3(), V3(rng.jit(0.01), h, rng.jit(0.01))], [0.0022, 0.0016], 3, { color: () => [0.16, 0.3, 0.04] });
        for (let i = 0; i < 16; i++) {
          const a = i / 16 * TAU;
          blade(B, orient(V3(0, h, 0), V3(Math.cos(a), 0.22 + rng.jit(0.12), Math.sin(a)), UP), { len: 0.022, wid: 0.0065, seg: 2, prof: PROFILE.obovate, color: [1, 0.99, 0.94] });
        }
        lathe(B, new THREE.Matrix4().makeTranslation(0, h, 0), [[0.0075, 0], [0.006, 0.0045], [0.0004, 0.0065]], 8, [0.95, 0.55, 0.01], 1);
        return B.build();
      };
      const dm = makeMaterial({ rough: 0.7, treeH: 2, trans: 0.3, flutter: 0.1 });
      instanced([daisy(), daisy()], dm, Math.round((season === 'primavera' ? 520 : 150) * (0.3 + q * 0.7)), () => {
        let p = spot(0.75, clear * 1.3);
        for (let i = 0; i < 5 && noise3(p.x * 0.6, p.z * 0.6, 12) < 0.55; i++) p = spot(0.75, clear * 1.3);
        const s = rng.range(0.7, 1.2) * Math.min(1, grassScale);
        return [new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, rng() * TAU), V3(s, s, s)), new THREE.Color(1, 1, 1)];
      });
    }
  }

  /* ---------- distant treeline: real generated trees baked to impostor cards ---------- */
  buildBackdrop(o) {
    const { season, species, quality, seed, inner } = o;
    const key = species.join() + season + quality + this.skyU.uSunDir.value.toArray().map((v) => v.toFixed(1)).join();
    if (key === this.backKey && inner === this.backInner) return;
    this.backKey = key; this.backInner = inner;
    this.backdrop.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
    this.backdrop.clear();
    (this.impRTs || []).forEach((t) => t.dispose());
    this.impRTs = [];
    const r = this.renderer;
    const bake = new THREE.Scene();
    bake.environment = this.scene.environment;
    const sun = new THREE.DirectionalLight(this.sun.color, this.sun.intensity);
    sun.position.copy(this.skyU.uSunDir.value).multiplyScalar(10);
    bake.add(sun, new THREE.HemisphereLight(this.hemi.color, 0x4a3c24, 0.45));
    const oldWind = SHARED.uWind.value, oldGrow = SHARED.uGrow.value, oldClear = r.getClearAlpha(), oldTarget = r.getRenderTarget();
    SHARED.uWind.value = 0; SHARED.uGrow.value = 1;
    const rng = makeRng(seed ^ 0x77);
    const size = quality === 'baja' ? 256 : 512;
    const imps = species.map((sp, k) => {
      const plant = growPlant(sp, { seed: 100 + k * 17, season, size: 1, density: 1.15, chaos: 1, droop: 0, detail: 'baja' });
      bake.add(plant.group);
      const b = plant.info.box;
      const h = b.max.y * 1.02, w = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 2 * 1.02;
      const half = Math.max(h, w) / 2;
      const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 200);
      cam.position.set(0, half, 60);
      cam.lookAt(0, half, 0);
      const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      r.setRenderTarget(rt);
      r.setClearColor(0x304018, 0);
      r.clear();
      r.render(bake, cam);
      this.impRTs.push(rt);
      bake.remove(plant.group);
      plant.group.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial.dispose(); } });
      return { rt, size: half * 2 };
    });
    r.setRenderTarget(oldTarget);
    r.setClearColor(0x000000, oldClear);
    SHARED.uWind.value = oldWind; SHARED.uGrow.value = oldGrow;
    imps.forEach((imp) => {
      const S = imp.size;
      const a = new THREE.PlaneGeometry(S, S); a.translate(0, S / 2 - 0.1, 0);
      const mat = new THREE.MeshBasicMaterial({ map: imp.rt.texture, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
      mat.alphaToCoverage = true;
      const n = 90;
      const mesh = new THREE.InstancedMesh(a, mat, n);
      for (let i = 0; i < n; i++) {
        /* denser, farther band behind; leave some gaps so the sky shows through */
        let x, z, tries = 0;
        do {
          const ang = rng() * TAU, rad = inner + Math.pow(rng(), 0.7) * 105;
          x = Math.sin(ang) * rad; z = Math.cos(ang) * rad;
        } while (noise3(x * 0.035, z * 0.035, 21) < 0.45 && tries++ < 8);
        const far = smooth(34, 120, Math.hypot(x, z));
        const y = far * (noise3(x * 0.022, z * 0.022, 3) * 13 - 2.6 + noise3(x * 0.07, z * 0.07, 9) * 2.6) - 0.1;
        const s = rng.range(0.62, 1.12) * Math.min(1.4, 8.5 / S);
        const q = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-x, -z) + rng.jit(0.25));
        mesh.setMatrixAt(i, new THREE.Matrix4().compose(V3(x, y, z), q, V3(s * (rng() < 0.5 ? -1 : 1), s, s)));
        const c = rng.range(0.8, 1.05);
        mesh.setColorAt(i, new THREE.Color(c, c, c));
      }
      mesh.frustumCulled = false;
      this.backdrop.add(mesh);
    });
  }

  /* ---------- drifting leaves, petals, snow and pollen ---------- */
  buildParticles(o) {
    const { season, info, colors, kind } = o;
    if (this.particles) {
      this.scene.remove(this.particles.obj);
      this.particles.obj.geometry.dispose(); this.particles.obj.material.dispose();
      this.particles = null;
    }
    const rng = makeRng(5 + season.length);
    const H = Math.max(2.5, info.height), R = Math.max(2.5, info.radius * 1.4);
    if (kind === 'leaves' || kind === 'petals') {
      const petal = kind === 'petals';
      const B = new Builder();
      blade(B, new THREE.Matrix4().makeTranslation(0, petal ? -0.014 : -0.05, 0), petal ? { len: 0.028, wid: 0.025, seg: 3, prof: PROFILE.obovate, cup: 0.3 } : { len: 0.1, wid: 0.06, seg: 5, prof: PROFILE.elliptic, fold: 0.3, curl: 0.8 });
      const n = petal ? 260 : 130;
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 });
      if (!petal) mat.map = leafTexture('pinnate').map;
      const mesh = new THREE.InstancedMesh(B.build(), mat, n);
      mesh.frustumCulled = false;
      const data = [];
      for (let i = 0; i < n; i++) {
        data.push({ x: rng.jit(R), z: rng.jit(R), y: rng() * H, v: rng.range(0.25, 0.65) * (petal ? 0.6 : 1), p: rng() * TAU, f: rng.range(1, 3) });
        mesh.setColorAt(i, petal ? lin(rng.pick(['#ffd6e2', '#ffeaf0', '#f7bccd'])) : lin(rng.pick(colors)).multiplyScalar(1.3));
      }
      this.particles = { obj: mesh, data, H, type: kind };
    } else if (kind === 'snow' || kind === 'pollen' || kind === 'fireflies') {
      const snow = kind === 'snow', ff = kind === 'fireflies';
      const n = snow ? 2600 : ff ? 220 : 320;
      const pos = new Float32Array(n * 3), col = ff ? new Float32Array(n * 3) : null, data = [];
      const span = snow ? Math.max(R * 2.2, 11) : ff ? Math.max(R * 1.65, 1.4) : R * 1.3;
      const top = snow ? Math.max(H * 1.4, 7) : ff ? Math.max(H * 1.35, 1.1) : H;
      const ffPal = [[2.8, 3.6, 1.2], [0.8, 3.4, 2.8], [1.2, 2.8, 3.8], [3.2, 1.6, 3.8], [3.6, 2.8, 1.0]];
      for (let i = 0; i < n; i++) {
        data.push({ x: rng.jit(span), z: rng.jit(span), y: rng.range(0.05, top), v: snow ? rng.range(0.3, 0.7) : ff ? rng.range(-0.08, -0.02) : rng.jit(0.05), p: rng() * TAU, f: rng.range(0.6, 2.1) });
        if (col) { const c = rng.pick(ffPal); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        map: dotTexture(), size: snow ? 0.045 : ff ? (info.height < 0.8 ? 0.024 : 0.075) : 0.016,
        transparent: true, depthWrite: false, opacity: snow ? 0.85 : ff ? 0.92 : 0.55,
        vertexColors: ff,
        color: snow ? 0xffffff : ff ? 0xffffff : new THREE.Color(2.2, 1.7, 0.9),
        blending: snow ? THREE.NormalBlending : THREE.AdditiveBlending,
      });
      const pts = new THREE.Points(g, mat);
      pts.frustumCulled = false;
      this.particles = { obj: pts, data, H: top, type: kind };
    }
    if (this.particles) { this.scene.add(this.particles.obj); this.update(0, 0); }
  }

  update(t, dt) {
    const P = this.particles;
    if (!P) return;
    const wind = SHARED.uWind.value;
    if (P.type === 'leaves' || P.type === 'petals') {
      P.obj.visible = SHARED.uAge.value > 0.62;
      if (!P.obj.visible) return;
      const o = (this._o = this._o || new THREE.Object3D());
      P.data.forEach((d, i) => {
        d.y -= d.v * dt;
        d.x += wind * 0.35 * dt;
        if (d.y < 0.03) { d.y = P.H * (0.45 + 0.5 * ((i * 0.618) % 1)); d.x -= wind * 1.6; }
        o.position.set(d.x + Math.sin(t * d.f + d.p) * 0.25, d.y, d.z + Math.cos(t * d.f * 0.8 + d.p) * 0.25);
        o.rotation.set(t * d.f + d.p, t * 0.7 * d.f, Math.sin(t * 2 + d.p));
        o.updateMatrix();
        P.obj.setMatrixAt(i, o.matrix);
      });
      P.obj.instanceMatrix.needsUpdate = true;
    } else {
      const a = P.obj.geometry.attributes.position;
      P.data.forEach((d, i) => {
        d.y -= (P.type === 'snow' ? d.v : d.v * 0.4) * dt;
        d.x += wind * (P.type === 'snow' ? 0.25 : 0.08) * dt;
        if (d.y < 0) d.y += P.H;
        if (d.y > P.H) d.y -= P.H;
        if (d.x > 14) d.x -= 28;
        a.setXYZ(i, d.x + Math.sin(t * d.f + d.p) * 0.18, d.y, d.z + Math.cos(t * d.f * 0.7 + d.p) * 0.18);
      });
      a.needsUpdate = true;
    }
  }
}
