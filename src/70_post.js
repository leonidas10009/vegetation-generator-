'use strict';
/* HDR render, half-res horizon SSAO + bilateral blur, soft bloom, near/far DoF, ACES tone curve. */
const QUAD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);

    this.down = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, texel: { value: new THREE.Vector2() } },
      vertexShader: QUAD_VERT, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 texel;
        vec3 s(vec2 o){ return min(texture2D(t, vUv + o*texel).rgb, vec3(24.0)); }
        void main(){
          vec3 c = s(vec2(0.0))*0.25;
          c += (s(vec2(1.5,0.0)) + s(vec2(-1.5,0.0)) + s(vec2(0.0,1.5)) + s(vec2(0.0,-1.5)))*0.125;
          c += (s(vec2(1.1,1.1)) + s(vec2(-1.1,1.1)) + s(vec2(1.1,-1.1)) + s(vec2(-1.1,-1.1)))*0.0625;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });

    /* Scale-adaptive 16-tap view-space horizon SSAO for millimeter macro crevices & landscape grounding */
    this.ssao = new THREE.ShaderMaterial({
      uniforms: {
        tDepth: { value: null }, texel: { value: new THREE.Vector2() },
        near: { value: 0.08 }, far: { value: 1200 }, tanHalfFov: { value: 0.3 }, aspect: { value: 1.5 }, focus: { value: 6 },
      },
      vertexShader: QUAD_VERT, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 vUv;
        uniform sampler2D tDepth; uniform vec2 texel;
        uniform float near, far, tanHalfFov, aspect, focus;
        float linZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
        vec3 viewPos(vec2 uv, float z){
          vec2 ndc = uv * 2.0 - 1.0;
          return vec3(ndc.x * aspect * tanHalfFov * z, ndc.y * tanHalfFov * z, -z);
        }
        void main(){
          float z = linZ(vUv);
          float skyMask = step(z, far * 0.65);
          vec3 P = viewPos(vUv, z);
          float zR = linZ(vUv + vec2(texel.x, 0.0)), zL = linZ(vUv - vec2(texel.x, 0.0));
          float zU = linZ(vUv + vec2(0.0, texel.y)), zD = linZ(vUv - vec2(0.0, texel.y));
          vec3 dX = abs(zR - z) < abs(zL - z) ? viewPos(vUv + vec2(texel.x, 0.0), zR) - P : P - viewPos(vUv - vec2(texel.x, 0.0), zL);
          vec3 dY = abs(zU - z) < abs(zD - z) ? viewPos(vUv + vec2(0.0, texel.y), zU) - P : P - viewPos(vUv - vec2(0.0, texel.y), zD);
          vec3 N = normalize(cross(dX, dY));
          float worldR = clamp(focus * 0.068, 0.018, 0.56);
          float pxR = clamp(worldR / (z * tanHalfFov) / (texel.y * 2.0), 3.0, 32.0);
          float ang0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
          float occ = 0.0;
          for (int i = 0; i < 16; i++) {
            float fi = (float(i) + 0.5) / 16.0;
            float rad = mix(fi, fi * fi, 0.45);
            float a = ang0 + float(i) * 2.3999632;
            vec2 off = vec2(cos(a), sin(a)) * (rad * pxR) * texel;
            vec2 suv = clamp(vUv + off, texel, 1.0 - texel);
            float sz = linZ(suv);
            vec3 v = viewPos(suv, sz) - P;
            float d2 = dot(v, v) + 1e-7;
            float invL = inversesqrt(d2);
            float vn = dot(N, v) * invL;
            float atten = max(0.0, 1.0 - d2 / (worldR * worldR * 2.3));
            occ += max(0.0, vn - 0.11) * atten * atten;
          }
          float ao = mix(1.0, clamp(1.0 - occ * 0.34, 0.18, 1.0), skyMask);
          float zNorm = clamp(z / max(1.8, focus * 4.5), 0.0, 1.0);
          gl_FragColor = vec4(ao, zNorm, 0.0, 1.0);
        }`,
    });

    /* Edge-preserving 9-tap bilateral blur with focus-normalized depth so macro silhouettes stay razor sharp */
    this.aoBlur = new THREE.ShaderMaterial({
      uniforms: { tAO: { value: null }, texel: { value: new THREE.Vector2() } },
      vertexShader: QUAD_VERT, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 vUv; uniform sampler2D tAO; uniform vec2 texel;
        void main(){
          vec2 c = texture2D(tAO, vUv).rg;
          float sum = 0.0, wsum = 0.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
            vec2 s = texture2D(tAO, vUv + vec2(float(x), float(y)) * texel * 1.35).rg;
            float w = exp(-abs(s.g - c.g) * 65.0);
            sum += s.r * w; wsum += w;
          }
          gl_FragColor = vec4(vec3(sum / max(wsum, 0.001)), 1.0);
        }`,
    });

    this.comp = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: null }, tHalf: { value: null }, tQuarter: { value: null }, tEighth: { value: null },
        tDepth: { value: null }, tAO: { value: null },
        near: { value: 0.08 }, far: { value: 1200 }, focus: { value: 10 }, dof: { value: 1 }, aoStrength: { value: 1 }, exposure: { value: 1 }, time: { value: 0 },
      },
      vertexShader: QUAD_VERT, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 vUv;
        uniform sampler2D tColor, tHalf, tQuarter, tEighth, tDepth, tAO;
        uniform float near, far, focus, dof, aoStrength, exposure, time;
        vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
        vec3 aces(vec3 c){
          const mat3 i = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
          const mat3 o = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
          c *= exposure / 0.6;
          return clamp(o * RRTAndODTFit(i * c), 0.0, 1.0);
        }
        void main(){
          vec3 col = texture2D(tColor, vUv).rgb;
          float d = texture2D(tDepth, vUv).x;
          float z = near*far / (far - d*(far-near));
          /* Apply crisp contact SSAO (strong in shadowed crevices, natural on sunlit highlights) */
          if (aoStrength > 0.01 && z < far * 0.5) {
            float ao = texture2D(tAO, vUv).r;
            float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
            float w = clamp(aoStrength * mix(0.84, 0.34, smoothstep(0.22, 1.85, lum)), 0.0, 0.94);
            col *= mix(1.0, ao, w);
          }
          /* Adaptive DSLR depth of field: tighter creamy macro bokeh for close subjects, natural lens blur for trees */
          float isMacro = 1.0 - smoothstep(1.1, 2.8, focus);
          float farStart = mix(focus * 1.32, focus * 1.18, isMacro);
          float farEnd   = mix(focus * 3.8,  focus * 2.35, isMacro);
          float farCoc = smoothstep(farStart, farEnd, z);
          float nearCoc = (1.0 - smoothstep(focus * 0.22, focus * mix(0.58, 0.74, isMacro), z)) * mix(0.52, 0.72, isMacro);
          float coc = dof * max(farCoc, nearCoc);
          vec3 h = texture2D(tHalf, vUv).rgb, q = texture2D(tQuarter, vUv).rgb, e = texture2D(tEighth, vUv).rgb;
          col = mix(col, h, clamp(coc * 1.85, 0.0, 1.0));
          col = mix(col, q, clamp(coc * 1.85 - 0.85, 0.0, 1.0));
          col = mix(col, e, clamp(coc * 1.65 - 1.25, 0.0, 0.72) * (0.45 + 0.55 * isMacro));
          col += max(e - 1.25, 0.0)*0.17 + max(q - 1.7, 0.0)*0.085;
          col = aces(col);
          /* subtle filmic micro-contrast & organic saturation balance */
          col = mix(col, col * col * (3.0 - 2.0 * col), 0.09);
          float l = dot(col, vec3(0.2126,0.7152,0.0722));
          col = max(mix(vec3(l), col, 1.05), 0.0);
          vec2 p = vUv - 0.5;
          col *= 1.0 - dot(p, p)*0.32;
          col = mix(col*12.92, 1.055*pow(col, vec3(1.0/2.4)) - 0.055, step(0.0031308, col));
          float n = fract(sin(dot(gl_FragCoord.xy + fract(time)*91.7, vec2(12.9898,78.233)))*43758.5453);
          col += (n - 0.5)*(2.1/255.0);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
  }
  setSize(w, h, samples) {
    this.dispose();
    const gl = this.r.capabilities.isWebGL2;
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: gl ? samples : 0 });
    this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.levels = [2, 4, 8].map((k) => new THREE.WebGLRenderTarget(Math.max(1, w / k | 0), Math.max(1, h / k | 0), { type: THREE.HalfFloatType, depthBuffer: false }));
    const hw = Math.max(1, w / 2 | 0), hh = Math.max(1, h / 2 | 0);
    this.aoRT = new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, depthBuffer: false });
    this.aoBlurRT = new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, depthBuffer: false });
  }
  dispose() {
    if (this.main) {
      this.main.dispose(); this.main.depthTexture.dispose();
      this.levels.forEach((l) => l.dispose());
      this.aoRT?.dispose(); this.aoBlurRT?.dispose();
    }
  }
  render(scene, camera, o) {
    const r = this.r;
    r.setRenderTarget(this.main);
    r.render(scene, camera);

    const aoAmt = o.ao ?? 1;
    if (aoAmt > 0.01) {
      const su = this.ssao.uniforms;
      su.tDepth.value = this.main.depthTexture;
      su.texel.value.set(1 / this.aoRT.width, 1 / this.aoRT.height);
      su.near.value = camera.near; su.far.value = camera.far;
      su.tanHalfFov.value = Math.tan(camera.fov * DEG * 0.5);
      su.aspect.value = camera.aspect;
      su.focus.value = o.focus;
      this.quad.material = this.ssao;
      r.setRenderTarget(this.aoRT);
      r.render(this.scene, this.cam);

      this.aoBlur.uniforms.tAO.value = this.aoRT.texture;
      this.aoBlur.uniforms.texel.value.set(1 / this.aoRT.width, 1 / this.aoRT.height);
      this.quad.material = this.aoBlur;
      r.setRenderTarget(this.aoBlurRT);
      r.render(this.scene, this.cam);
    }

    let src = this.main;
    this.quad.material = this.down;
    for (const l of this.levels) {
      this.down.uniforms.t.value = src.texture;
      this.down.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      r.setRenderTarget(l);
      r.render(this.scene, this.cam);
      src = l;
    }
    const u = this.comp.uniforms;
    u.tColor.value = this.main.texture; u.tDepth.value = this.main.depthTexture;
    u.tAO.value = this.aoBlurRT.texture;
    u.tHalf.value = this.levels[0].texture; u.tQuarter.value = this.levels[1].texture; u.tEighth.value = this.levels[2].texture;
    u.near.value = camera.near; u.far.value = camera.far;
    u.focus.value = o.focus; u.dof.value = o.dof; u.aoStrength.value = aoAmt; u.exposure.value = o.exposure; u.time.value = o.time;
    this.quad.material = this.comp;
    r.setRenderTarget(null);
    r.render(this.scene, this.cam);
  }
}
