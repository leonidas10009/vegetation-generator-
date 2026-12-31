'use strict';
/* PBR physical materials extended with wind, universal hierarchical growth animation,
   bark root-collar moss patina, leaf translucency, ground contact AO and snow. */
const SHARED = {
  uTime: { value: 0 },
  uWind: { value: 0.6 },
  uSnow: { value: 0 },
  uGrow: { value: 1 },
  uAge: { value: 1.2 },
  uBlight: { value: 0 },
  uBlightMode: { value: 0 },
  uRecover: { value: 1 },
  uPlantH: { value: 2.0 },
  uStylized: { value: 0 },
};

const WIND_GLSL = `
uniform float uTime, uWind, uTreeH, uHang, uHangTop, uGrow, uFlutter, uAge, uUseAge;
uniform float uBlight, uBlightMode, uRecover, uPlantH;
attribute float aBirth;
#ifndef USE_INSTANCING
  attribute vec3 aPivot;
#endif
varying float vBirth;
float blightWaveAt(vec3 p) {
  if (uBlight < 0.001) return 0.0;
  float hN = clamp(p.y / max(uPlantH, 0.25), 0.0, 1.0);
  float rip = 0.08 * sin(p.x * 5.0 + p.z * 4.3) + 0.05 * cos(p.x * 11.0 - p.z * 9.0);
  float front = uRecover * 1.72 - 0.26;
  return uBlight * smoothstep(front - 0.22, front + 0.04, hN + rip);
}
vec3 windOffset(vec3 wp){
  float h = clamp(wp.y / uTreeH, 0.0, 1.3);
  float gust = 0.55 + 0.45 * sin(uTime*0.47 - wp.x*0.09 - wp.z*0.05);
  float amp = uWind * gust * pow(h, 1.8) * min(uTreeH, 9.0) * 0.016;
  float a = sin(uTime*1.35 + wp.x*0.21 + wp.z*0.17) + 0.3*sin(uTime*3.1 + wp.y*0.9 + wp.z*0.7);
  float b = sin(uTime*1.7 + wp.x*0.33 - wp.z*0.12);
  float hang = uHang * uWind * gust * max(0.0, uHangTop - wp.y) * 0.04;
  return vec3(amp*(0.8 + a*0.75) + hang*sin(uTime*1.9 + wp.x*0.9 + wp.z*0.7), 0.0,
              amp*b*0.55 + hang*0.7*sin(uTime*1.55 + wp.z*1.1));
}
`;

const PROJECT_GLSL = `
vec4 wpos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wpos = instanceMatrix * wpos;
#endif
wpos = modelMatrix * wpos;
wpos.xyz += windOffset(wpos.xyz);
vec4 mvPosition = viewMatrix * wpos;
gl_Position = projectionMatrix * mvPosition;
`;

const FLUTTER_GLSL = `
#include <begin_vertex>
vBirth = uUseAge > 0.5 ? aBirth : -1.0;
#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x*13.1 + instanceMatrix[3].z*7.7 + instanceMatrix[3].y*5.3;
  float flt = sin(uTime*(3.2 + uWind*2.6) + ph + position.x*17.0 + position.z*13.0);
  float reach = min(length(position), 0.6);
  transformed += normal * flt * uWind * uFlutter * reach;
  float gPop = clamp(uGrow*2.2 - fract(ph*0.137)*1.2, 0.0, 1.0);
  float gAge = 1.0;
  if (uUseAge > 0.5 && aBirth > -0.5) {
    float t = clamp((uAge - aBirth) / 0.18, 0.0, 1.0);
    gAge = 1.0 - pow(1.0 - t, 3.0);
  }
  if (uUseAge > 0.5 && uBlight > 0.001 && aBirth > -0.5) {
    float bI = blightWaveAt(instanceMatrix[3].xyz);
    if (bI > 0.001) {
      float wiltS = mix(1.0 - bI * 0.34, 1.0 - bI * 0.42, uBlightMode);
      transformed *= wiltS;
      transformed.y -= reach * bI * mix(0.42, 0.48, uBlightMode);
      if (uBlightMode > 0.5) {
        transformed.x += sin(ph + position.y * 12.0) * reach * bI * 0.24;
        transformed.z += cos(ph + position.x * 12.0) * reach * bI * 0.24;
      } else {
        transformed.x *= 1.0 - bI * 0.22;
      }
    }
  }
  transformed *= gPop * gAge;
  vBirth = -1.0;
#else
  if (uUseAge > 0.5 && aBirth > -0.5 && uAge < 1.18) {
    float t = clamp((uAge - aBirth) / 0.22, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - t, 2.6);
    transformed = mix(aPivot, transformed, ease);
  }
  if (uUseAge > 0.5 && uBlight > 0.001 && aBirth > -0.5) {
    float bV = blightWaveAt(transformed);
    if (bV > 0.001) {
      float hN = clamp(transformed.y / max(uPlantH, 0.25), 0.0, 1.0);
      float df = pow(hN, 1.15) * bV;
      if (uBlightMode > 0.5) {
        float ang = df * 0.48 * sin(hN * 4.2 + 0.6);
        float ca = cos(ang), sa = sin(ang);
        transformed.xz = mat2(ca, -sa, sa, ca) * transformed.xz;
        transformed.y -= df * min(uPlantH, 6.0) * 0.095;
        transformed = mix(transformed, aPivot, bV * 0.14);
      } else {
        transformed.y -= df * min(uPlantH, 6.0) * 0.12;
        transformed = mix(transformed, aPivot, bV * 0.19);
      }
    }
  }
#endif
`;

function makeUniforms(o) {
  return {
    uTreeH: { value: o.treeH || 6 },
    uHang: { value: o.hang || 0 },
    uHangTop: { value: o.hangTop || 0 },
    uFlutter: { value: o.flutter || 0 },
    uCrown: { value: o.crown ? o.crown.clone() : V3() },
    uCanopy: { value: o.canopy || 0 },
    uTrans: { value: o.trans || 0 },
    uTransTint: { value: o.transTint || new THREE.Color(1.15, 1.28, 0.52) },
    uSnowAmt: { value: o.snowAmt ?? 1 },
    uBack: { value: new THREE.Vector3(...(o.back || (o.foliage ? [1.1, 1.14, 1.06] : [1, 1, 1]))) },
    uGroundAO: { value: o.groundAO ?? (o.foliage || o.vine ? 0 : 0.34) },
    uGroundAOH: { value: o.groundAOH ?? 0.24 },
    uBarkMoss: { value: o.barkMoss || 0 },
    uUseAge: { value: o.useAge ? 1 : 0 },
    uDiffRough: { value: o.diffRough ?? (o.foliage ? 0.38 : clamp((o.rough ?? 0.75) * 0.86, 0.14, 0.92)) },
    uFuzz: { value: o.fuzz || 0 },
    uFuzzCol: { value: new THREE.Color(o.fuzzColor ?? 0xf4eee0) },
    uMicroBump: { value: o.microBump ?? (o.foliage ? 0 : 0.24) },
    uMicroFreq: { value: o.microFreq ?? ((o.treeH || 6) < 2.0 ? 210.0 : 32.0) },
    uPulse: { value: o.pulse || 0 },
    uPulseSpeed: { value: o.pulseSpeed ?? 1.8 },
  };
}

/* returns { mat, depth } sharing the same vertex animation & hierarchical growth */
function makeMaterial(o) {
  const phys = (o.clearcoat > 0) || (o.sheen > 0);
  const opts = {
    map: o.map || null,
    normalMap: o.normal || null,
    roughnessMap: o.roughMap || null,
    color: o.color || 0xffffff,
    roughness: o.roughMap ? (o.rough ?? 1.0) : (o.rough ?? 0.75),
    metalness: 0,
    vertexColors: true,
    side: o.side ?? THREE.DoubleSide,
    envMapIntensity: o.env ?? 0.85,
    alphaTest: o.alphaTest || 0,
  };
  if (phys) {
    opts.clearcoat = o.clearcoat || 0;
    opts.clearcoatRoughness = o.clearcoatRough ?? 0.16;
    opts.sheen = o.sheen || 0;
    opts.sheenRoughness = o.sheenRough ?? 0.72;
    opts.sheenColor = new THREE.Color(o.sheenColor ?? 0xffffff);
  }
  if (o.emissive !== undefined || o.emissiveMap) {
    opts.emissive = new THREE.Color(o.emissive ?? 0xffffff);
    opts.emissiveMap = o.emissiveMap || null;
    opts.emissiveIntensity = o.emissiveIntensity ?? 1.0;
  }
  const mat = phys ? new THREE.MeshPhysicalMaterial(opts) : new THREE.MeshStandardMaterial(opts);
  mat.extensions = { derivatives: true };
  if (o.alphaTest) mat.alphaToCoverage = true;
  if (o.normalScale) mat.normalScale.set(o.normalScale, o.normalScale);
  const U = makeUniforms(o);
  const foliage = !!o.foliage;
  mat.userData.U = U;
  mat.userData.vine = !!o.vine;
  mat.userData.mtlx = {
    color: new THREE.Color(o.color || 0xffffff),
    roughness: o.rough ?? 0.75,
    diffuseRoughness: U.uDiffRough.value,
    subsurface: o.trans || 0,
    subsurfaceColor: U.uTransTint.value.clone(),
    coat: o.clearcoat || 0,
    coatRoughness: o.clearcoatRough ?? 0.16,
    fuzz: o.fuzz || o.sheen || 0,
    fuzzColor: U.uFuzzCol.value.clone(),
    emissive: (o.emissive !== undefined || o.emissiveMap) ? new THREE.Color(o.emissive ?? 0xffffff) : null,
    emissiveIntensity: o.emissiveIntensity ?? 0,
    hasEmissive: !!o.emissiveMap,
    hasMap: !!o.map, hasNormal: !!o.normal, hasRough: !!o.roughMap,
    normalScale: o.normalScale ?? 1.0,
    foliage,
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, {
      uTime: SHARED.uTime, uWind: SHARED.uWind, uSnow: SHARED.uSnow, uGrow: SHARED.uGrow, uAge: SHARED.uAge,
      uBlight: SHARED.uBlight, uBlightMode: SHARED.uBlightMode, uRecover: SHARED.uRecover, uPlantH: SHARED.uPlantH, uStylized: SHARED.uStylized,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + WIND_GLSL + '\nuniform vec3 uCrown; uniform float uCanopy; varying vec3 vWPos; varying float vIsPlant;')
      .replace('#include <begin_vertex>', FLUTTER_GLSL + '\nvIsPlant = aBirth > -0.5 ? 1.0 : 0.0;')
      .replace('#include <project_vertex>', PROJECT_GLSL + '\nvWPos = wpos.xyz;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = wpos;')
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
        #ifdef USE_INSTANCING
          if (uCanopy > 0.0) {
            vec3 outw = instanceMatrix[3].xyz - uCrown;
            outw.y = outw.y * 0.8 + 0.35 * length(outw.xz) + 0.2;
            transformedNormal = normalize(mix(normalize(transformedNormal), normalize(normalMatrix * outw), uCanopy));
          }
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTrans, uSnow, uSnowAmt, uGroundAO, uGroundAOH, uBarkMoss, uAge, uDiffRough, uFuzz, uMicroBump, uMicroFreq, uTime, uPulse, uPulseSpeed;
uniform float uBlight, uBlightMode, uRecover, uPlantH, uUseAge, uStylized;
uniform vec3 uTransTint, uBack, uFuzzCol;
varying vec3 vWPos;
varying float vBirth;
varying float vIsPlant;
float mtlxHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float mtlxNoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(mtlxHash(i), mtlxHash(i + vec3(1.0,0.0,0.0)), f.x), mix(mtlxHash(i + vec3(0.0,1.0,0.0)), mtlxHash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
    mix(mix(mtlxHash(i + vec3(0.0,0.0,1.0)), mtlxHash(i + vec3(1.0,0.0,1.0)), f.x), mix(mtlxHash(i + vec3(0.0,1.0,1.0)), mtlxHash(i + vec3(1.0,1.0,1.0)), f.x), f.y),
    f.z
  );
}`)
      .replace('void main() {', 'void main() {\n if (vBirth > -0.5 && vBirth > uAge) discard;\n float _bAmt = 0.0, _pBand = 0.0, _cVein = 0.0;\n if (uBlight > 0.001 && uUseAge > 0.5) {\n   float _hN = clamp(vWPos.y / max(uPlantH, 0.25), 0.0, 1.0);\n   float _rip = 0.08 * sin(vWPos.x * 5.0 + vWPos.z * 4.3) + 0.05 * cos(vWPos.x * 11.0 - vWPos.z * 9.0);\n   float _front = uRecover * 1.72 - 0.26;\n   float _subK = mix(0.45, 1.0, vIsPlant);\n   _bAmt = uBlight * smoothstep(_front - 0.22, _front + 0.04, _hN + _rip) * _subK;\n   float _wAct = smoothstep(0.0, 0.06, uRecover) * (1.0 - smoothstep(0.92, 1.0, uRecover));\n   _pBand = exp(-pow((_hN + _rip - (_front - 0.08)) / 0.095, 2.0)) * uBlight * _wAct * vIsPlant;\n }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= uBack;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (foliage ? 'normal = normalize(vNormal);\n' : ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        /* MaterialX / OpenPBR mip-antialiased isotropic 3D micro-grain normal perturbation (physically scaled in metres) */
        if (uMicroBump > 0.001) {
          vec3 mp = vWPos * uMicroFreq;
          float fw = length(fwidth(mp));
          float mFade = 1.0 / (1.0 + fw * 1.5);
          float mh = (mtlxNoise(mp) * 0.65 + mtlxNoise(mp * 2.13 + 7.1) * 0.35 - 0.5) * (uMicroBump * 0.22 / max(uMicroFreq, 1.0)) * mFade;
          vec3 dPosX = dFdx(-vViewPosition);
          vec3 dPosY = dFdy(-vViewPosition);
          vec3 r1 = cross(dPosY, normal);
          vec3 r2 = cross(normal, dPosX);
          float det = dot(dPosX, r1);
          float sgn = det < 0.0 ? -1.0 : 1.0;
          vec3 sGrad = sgn * (dFdx(mh) * r1 + dFdy(mh) * r2);
          normal = normalize(abs(det) * normal - sGrad);
        }
        if (uBarkMoss > 0.0) {
          vec3 wnM = inverseTransformDirection(normal, viewMatrix);
          float lowH = 1.0 - smoothstep(0.06, 0.95, vWPos.y);
          float upFace = smoothstep(0.28, 0.85, wnM.y) * (1.0 - smoothstep(0.4, 2.2, vWPos.y));
          float damp = (1.0 - smoothstep(0.0, 0.42, vWPos.y)) * 0.34;
          float nPatch = 0.5 + 0.5 * sin(vWPos.x * 7.3 + sin(vWPos.z * 6.1) * 1.8 + vWPos.y * 4.2);
          float mAmt = clamp((lowH * 0.52 + upFace * 0.32) * nPatch * uBarkMoss, 0.0, 0.42);
          diffuseColor.rgb *= (1.0 - damp);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.082, 0.032), mAmt);
          roughnessFactor = mix(roughnessFactor, 0.96, mAmt);
        }
        if (_bAmt > 0.001) {
          float bLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float bFreq = uPlantH < 1.2 ? 18.0 : 3.6;
          float bN = mtlxNoise(vWPos * bFreq + vec3(0.0, uBlightMode * uTime * 0.14, 0.0));
          float bN2 = mtlxNoise(vWPos * (bFreq * 2.7) + 4.3);
          if (uBlightMode < 0.5) {
            /* Marchito: parched sepia/ochre desiccation & brittle dry matte crust */
            vec3 dryCol = mix(vec3(bLuma) * vec3(0.96, 0.78, 0.50), vec3(0.18, 0.13, 0.075), 0.48 + (bN2 - 0.5) * 0.25);
            diffuseColor.rgb = mix(diffuseColor.rgb, dryCol, _bAmt * 0.92);
            roughnessFactor = mix(roughnessFactor, 0.96, _bAmt * 0.88);
          } else {
            /* Corrompido: charred obsidian-plum necrosis threaded with crisp pulsing crimson-violet corruption fissures */
            float ridge = 1.0 - abs(bN * 2.0 - 1.0);
            _cVein = pow(clamp(ridge, 0.0, 1.0), 8.0) * smoothstep(0.32, 0.85, bN2);
            vec3 darkCol = mix(vec3(bLuma) * vec3(0.38, 0.20, 0.48), vec3(0.032, 0.020, 0.052), 0.72);
            darkCol += vec3(0.18, 0.02, 0.16) * _cVein * vIsPlant;
            diffuseColor.rgb = mix(diffuseColor.rgb, darkCol, _bAmt * 0.94);
            roughnessFactor = mix(roughnessFactor, mix(0.88, 0.28, _cVein), _bAmt * 0.85);
          }
        }
        if (uSnow > 0.0) {
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          float sn = smoothstep(${foliage ? '0.45, 0.95' : '0.3, 0.8'}, wn.y) * uSnow * uSnowAmt;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.93), sn);
          roughnessFactor = mix(roughnessFactor, 0.55, sn);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uPulse > 0.001) {
          float bioWave = 1.0 - uPulse * 0.32 + uPulse * 0.32 * sin(uTime * uPulseSpeed + vWPos.y * 2.6 + vWPos.x * 1.9 + vWPos.z * 1.5);
          totalEmissiveRadiance *= bioWave;
        }
        if (_bAmt > 0.001) {
          if (uBlightMode < 0.5) {
            totalEmissiveRadiance *= mix(1.0, 0.12, _bAmt);
          } else {
            float cPulse = 0.74 + 0.26 * sin(uTime * 2.6 + vWPos.y * 4.5 + vWPos.x * 2.1);
            vec3 cGlow = mix(vec3(0.58, 0.04, 0.48), vec3(1.12, 0.09, 0.24), 0.5 + 0.5 * sin(vWPos.y * 6.0 - uTime * 1.8));
            float emLum = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));
            float plantMask = mix(0.16, 1.0, vIsPlant);
            totalEmissiveRadiance = mix(totalEmissiveRadiance, cGlow * (0.04 + _cVein * 1.95 + emLum * 0.36) * cPulse * plantMask, _bAmt);
          }
        }
        if (_pBand > 0.001) {
          vec3 pCol = uBlightMode < 0.5 ? vec3(0.38, 1.32, 0.62) : vec3(0.26, 1.18, 1.48);
          vec3 pCore = vec3(1.15, 0.92, 0.36);
          totalEmissiveRadiance += (pCol * _pBand * 0.95 + pCore * _pBand * _pBand * 0.68);
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (uGroundAO > 0.0) {
          float gao = mix(1.0 - uGroundAO, 1.0, smoothstep(-0.01, uGroundAOH, vWPos.y));
          reflectedLight.indirectDiffuse *= gao;
          reflectedLight.indirectSpecular *= mix(0.65, 1.0, gao);
        }
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 Ld = directionalLights[0].direction;
          float shd = 1.0;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            DirectionalLightShadow dls = directionalLightShadows[0];
            shd = getShadow(directionalShadowMap[0], dls.shadowMapSize, dls.shadowBias, dls.shadowRadius, vDirectionalShadowCoord[0]);
          #endif
          /* OpenPBR Energy-Preserving Oren-Nayar rough diffuse */
          if (uDiffRough > 0.01) {
            float NdotL = max(dot(geometry.normal, Ld), 0.0);
            float NdotV = max(dot(geometry.normal, geometry.viewDir), 0.0);
            float s2 = uDiffRough * uDiffRough;
            float A = 1.0 - 0.5 * s2 / (s2 + 0.33);
            float B = 0.45 * s2 / (s2 + 0.09);
            float sOn = dot(Ld, geometry.viewDir) - NdotL * NdotV;
            float tOn = sOn > 0.0 ? (max(NdotL, NdotV) + 0.001) : 1.0;
            float onRatio = clamp(A + B * (sOn / tOn), 0.62, 1.28);
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * (NdotL * (onRatio - 1.0) * 0.31830989) * shd;
          }
          /* OpenPBR Directional Micro-Fuzz (velvety grazing fibers without washing shadows) */
          if (uFuzz > 0.01) {
            float fRim = pow(1.0 - max(dot(geometry.normal, geometry.viewDir), 0.0), 3.0);
            float fLit = (0.18 + 0.82 * saturate(dot(geometry.normal, Ld) * 0.6 + 0.4)) * mix(0.32, 1.0, shd);
            reflectedLight.directDiffuse += directionalLights[0].color * uFuzzCol * uFuzz * fRim * fLit * 0.38;
            reflectedLight.indirectDiffuse += uFuzzCol * uFuzz * fRim * 0.12;
          }
          /* OpenPBR Subsurface Scattering (back-scatter + chromatic shadow-terminator wrap) */
          if (uTrans > 0.0) {
            float ndlRaw = dot(geometry.normal, Ld);
            float back = pow(saturate(dot(geometry.viewDir, -Ld)), 3.6);
            float wrap = saturate((ndlRaw + 0.55) / 1.55);
            float thru = saturate(-ndlRaw * 0.65 + 0.35);
            float termSSS = exp(-pow(ndlRaw + 0.06, 2.0) * 6.0);
            float sss = (back * 0.58 + thru * 0.22 + wrap * 0.07 + termSSS * 0.22) * mix(0.28, 1.0, shd) * (1.0 - _bAmt * 0.72);
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * uTransTint * uTrans * sss;
            reflectedLight.indirectDiffuse += diffuseColor.rgb * uTransTint * uTrans * (1.0 - _bAmt * 0.72) * 0.065;
          }
          /* Studio Stylized / Painterly RPG Shading Mode (quantized warm/cool tonal ramp + rim accent) */
          if (uStylized > 0.5) {
            float ndlS = dot(geometry.normal, Ld) * mix(0.25, 1.0, shd);
            float b1 = smoothstep(-0.18, 0.04, ndlS);
            float b2 = smoothstep(0.32, 0.52, ndlS);
            float ramp = 0.30 + b1 * 0.42 + b2 * 0.44;
            float rimS = pow(1.0 - max(dot(geometry.normal, geometry.viewDir), 0.0), 2.8) * smoothstep(-0.2, 0.5, ndlS);
            vec3 styShadow = mix(vec3(0.46, 0.48, 0.68), vec3(1.08, 1.03, 0.94), b1);
            vec3 styLit = diffuseColor.rgb * styShadow * ramp * (0.65 + 0.55 * directionalLights[0].color);
            reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, styLit * 0.85, 0.84);
            reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * vec3(0.32, 0.36, 0.52) * 0.55, 0.72);
            reflectedLight.directSpecular = mix(reflectedLight.directSpecular, reflectedLight.directSpecular * 0.35 + directionalLights[0].color * rimS * 0.24, 0.82);
          }
        }
        #endif`);
  };
  mat.customProgramCacheKey = () => (phys ? 'phys-' : 'std-') + (foliage ? 'mtlx-leaf-v2' : 'mtlx-wood-v2');

  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  if (o.alphaTest) { depth.map = o.map; depth.alphaTest = o.alphaTest; }
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, {
      uTime: SHARED.uTime, uWind: SHARED.uWind, uGrow: SHARED.uGrow, uAge: SHARED.uAge,
      uBlight: SHARED.uBlight, uBlightMode: SHARED.uBlightMode, uRecover: SHARED.uRecover, uPlantH: SHARED.uPlantH,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + WIND_GLSL)
      .replace('#include <begin_vertex>', FLUTTER_GLSL.replace('normal * flt', 'vec3(0.0, 0.0, 1.0) * flt'))
      .replace('#include <project_vertex>', PROJECT_GLSL);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uAge; varying float vBirth;')
      .replace('void main() {', 'void main() {\n if (vBirth > -0.5 && vBirth > uAge) discard;');
  };
  depth.customProgramCacheKey = () => 'veg-depth-grow-v2';
  return { mat, depth };
}

/* ---------- Plant: collects static geometry and instances, then builds meshes with universal growth ---------- */
class Plant {
  constructor() {
    this.group = new THREE.Group();
    this.statics = new Map();
    this.inst = new Map();
    this.info = { height: 1, radius: 1, leaves: 0, tris: 0, flowers: 0, fruits: 0, caps: 0 };
    this.lights = [];
  }
  addLight(pos, color, intensity, distance) {
    const l = new THREE.PointLight(color, intensity, distance, 1.8);
    l.position.copy(pos);
    l.userData.baseColor = l.color.clone();
    l.userData.baseIntensity = intensity;
    this.lights.push(l);
    this.group.add(l);
    return l;
  }
  wood(key, matPair) {
    if (!this.statics.has(key)) this.statics.set(key, { B: new Builder(), m: matPair });
    return this.statics.get(key).B;
  }
  /* variants: array of geometries sharing one material */
  pool(key, variants, matPair) {
    this.inst.set(key, { variants, m: matPair, lists: variants.map(() => []) });
  }
  add(key, variant, matrix, color, birth = null) {
    const p = this.inst.get(key);
    p.lists[variant % p.variants.length].push({ matrix, color, birth });
  }
  count(key) { const p = this.inst.get(key); return p ? p.lists.reduce((s, l) => s + l.length, 0) : 0; }
  finish() {
    const box = new THREE.Box3();
    const builtStatics = [];
    for (const [key, { B, m }] of this.statics.entries()) {
      if (!B.i.length) continue;
      const geo = B.build();
      box.union(geo.boundingBox);
      this.info.tris += geo.index.count / 3;
      builtStatics.push({ key, B, m, geo });
    }
    const v = V3();
    for (const p of this.inst.values()) {
      p.variants.forEach((geo, k) => {
        const list = p.lists[k];
        if (!list.length) return;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const r = geo.boundingSphere.radius;
        list.forEach((it) => {
          v.setFromMatrixPosition(it.matrix);
          box.expandByPoint(_a.copy(v).addScalar(r * 0.5));
          box.expandByPoint(_a.copy(v).addScalar(-r * 0.5));
        });
      });
    }
    if (box.isEmpty()) box.set(V3(-1, 0, -1), V3(1, 1, 1));
    const maxY = Math.max(0.15, box.max.y);
    const maxR = Math.max(0.15, box.max.x, -box.min.x, box.max.z, -box.min.z);

    const addMesh = (mesh, m) => {
      if (m.mat.userData.U) m.mat.userData.U.uUseAge.value = 1;
      mesh.customDepthMaterial = m.depth;
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.frustumCulled = true;
      this.group.add(mesh);
    };
    const windPad = 0.35 + maxY * 0.08;

    /* assign universal birth & pivot attributes to all static meshes (auto vertical/radial growth if not explicitly tagged) */
    for (const { key, B, m, geo } of builtStatics) {
      if (!B.hasGrowth) {
        const isStaticSub = key === 'pot' || key === 'soil' || key === 'moss' || key === 'log' || key === 'stake' || key === 'litter' || key === 'stone';
        const isFruit = key === 'pumpkin' || key === 'head' || key === 'cob' || key === 'silk';
        for (let i = 0; i < B.birth.length; i++) {
          const o = i * 3;
          const x = B.p[o], y = B.p[o + 1], z = B.p[o + 2];
          if (isStaticSub) {
            B.birth[i] = -1.0;
          } else if (isFruit) {
            B.birth[i] = 0.62 + clamp(y / maxY) * 0.22;
            B.pivot[o] = x * 0.85; B.pivot[o + 1] = Math.max(0.02, y * 0.72); B.pivot[o + 2] = z * 0.85;
          } else {
            const hNorm = clamp(y / maxY);
            const rNorm = clamp(Math.hypot(x, z) / maxR);
            B.birth[i] = clamp(hNorm * 0.44 + rNorm * 0.22, 0.01, 0.72);
            /* keep centerline pivot if tube already wrote a distinct pivot, else base anchor */
            const dx = B.pivot[o] - x, dy = B.pivot[o + 1] - y, dz = B.pivot[o + 2] - z;
            if (dx * dx + dy * dy + dz * dz < 1e-10) {
              B.pivot[o] = x * 0.25; B.pivot[o + 1] = Math.max(0, y * 0.35); B.pivot[o + 2] = z * 0.25;
            }
          }
        }
      }
      geo.setAttribute('aBirth', new THREE.Float32BufferAttribute(B.birth, 1));
      geo.setAttribute('aPivot', new THREE.Float32BufferAttribute(B.pivot, 3));
      if (geo.boundingSphere) geo.boundingSphere.radius += windPad;
      const mesh = new THREE.Mesh(geo, m.mat);
      mesh.name = key;
      addMesh(mesh, m);
    }

    /* assign per-instance hierarchical birth timing (leaves -> blossoms -> fruits) */
    for (const [key, p] of this.inst.entries()) {
      const isFlower = key === 'flower' || key === 'petals' || key === 'core' || key === 'disk';
      const isFruit = key === 'fruit' || key === 'pod' || key === 'calyx' || key.startsWith('pepper');
      const isBoot = key === 'boot';
      p.variants.forEach((geo, k) => {
        const list = p.lists[k];
        if (!list.length) { geo.dispose(); return; }
        const mesh = new THREE.InstancedMesh(geo, p.m.mat, list.length);
        const births = new Float32Array(list.length);
        const iBox = new THREE.Box3();
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const baseR = geo.boundingSphere ? geo.boundingSphere.radius : 0.25;
        list.forEach((it, i) => {
          mesh.setMatrixAt(i, it.matrix);
          mesh.setColorAt(i, it.color || new THREE.Color(1, 1, 1));
          v.setFromMatrixPosition(it.matrix);
          iBox.expandByPoint(v);
          if (it.birth !== null && it.birth !== undefined) {
            births[i] = it.birth;
          } else {
            const hNorm = clamp(v.y / maxY);
            const rNorm = clamp(Math.hypot(v.x, v.z) / maxR);
            const jitter = ((i * 0.6180339) % 1) * 0.08;
            if (isBoot) births[i] = clamp(hNorm * 0.42 + 0.02, 0.02, 0.55);
            else if (isFruit) births[i] = clamp(0.68 + hNorm * 0.14 + jitter, 0.65, 0.86);
            else if (isFlower) births[i] = clamp(0.62 + hNorm * 0.16 + jitter, 0.58, 0.84);
            else births[i] = clamp(0.38 + hNorm * 0.24 + rNorm * 0.16 + jitter, 0.34, 0.84);
          }
        });
        const instSphere = new THREE.Sphere();
        iBox.getBoundingSphere(instSphere);
        instSphere.radius += baseR * 1.5 + windPad;
        geo.boundingSphere = instSphere;
        geo.setAttribute('aBirth', new THREE.InstancedBufferAttribute(births, 1));
        this.info.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length;
        this.info.leaves += (geo.userData.leaves || 0) * list.length;
        this.info.flowers += (geo.userData.flowers || 0) * list.length;
        this.info.fruits += (geo.userData.fruits || 0) * list.length;
        this.info.caps += (geo.userData.caps || 0) * list.length;
        mesh.name = `${key}_${k}`;
        addMesh(mesh, p.m);
      });
    }

    this.info.box = box;
    this.info.height = Math.max(0.2, box.max.y);
    this.info.radius = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z);
    this.group.userData.info = this.info;
    return this;
  }
}
