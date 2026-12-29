// Uniformes comunes, texturas de ruido y utilidades de shader.
import * as THREE from 'three';
import { fbm, noise2, rng } from './noise.js';

// Capas del render, en el orden en que se cuentan en «Cómo se hizo»
export const FX = ['ruido', 'normales', 'rugosidad', 'oclusion', 'cielo', 'sombras', 'reflejo', 'sss', 'particulas', 'volumen', 'desenfoque', 'color'];
export const U = {
  uFx: { value: new Float32Array(12).fill(1) }, uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
  tNoise: { value: null }, tSnow: { value: null },
  tSky: { value: null }, tHeight: { value: null }, tGeo: { value: null }, tSplat: { value: null },
  tTrack: { value: null }, uTrack: { value: new THREE.Vector4(0, 0, 102.4, 4096) },
  tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() },
  uCarInv: { value: new THREE.Matrix4() }, uGlow: { value: new THREE.Color(0, 0, 0) }, uTail: { value: 0 }, uCarOn: { value: 1 },
  uSnowCar: { value: 0 },
};

export function makeNoiseTextures() {
  const n = 512, a = new Uint8Array(n * n * 4), h = new Float32Array(n * n), r = rng(5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = y * n + x;
    const f1 = fbm(u * 8, v * 8, 6, 8), f2 = fbm(u * 6 + 0.5, v * 6 + 0.5, 5, 6), rd = 1 - Math.abs(noise2(u * 7, v * 7, 7) * 0.7 + noise2(u * 14, v * 14, 14) * 0.3);
    a[i * 4] = 128 + 127 * f1; a[i * 4 + 1] = 128 + 127 * f2; a[i * 4 + 2] = 255 * rd ** 6; a[i * 4 + 3] = r() * 255;
    // relieve de nieve: ondas del viento + grano

    h[i] = 0.5 * fbm(u * 10, v * 10, 5, 10) + 0.22 * noise2(u * 64, v * 64, 64) + 0.12 * noise2(u * 128, v * 128, 128) + (r() - 0.5) * 0.10;
  }
  const b = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1);
    b[i] = Math.max(0, Math.min(255, 128 - dx * 300)); b[i + 1] = Math.max(0, Math.min(255, 128 - dy * 300)); b[i + 2] = 128 + 127 * Math.max(-1, Math.min(1, at(x, y))); b[i + 3] = r() * 255;
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  U.tNoise.value = mk(a); U.tSnow.value = mk(b);
}

export const GLSL = /* glsl */`
uniform float uFx[12]; uniform float uTime; uniform vec3 uSunDir, uSunCol; uniform sampler2D tNoise, tSnow;
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 dirToEq(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, asin(clamp(d.y,-1.,1.))*.31830989+.5); }
`;
// Luz difusa dentro de la nieve (SSS) y destellos, añadidos a la ecuación de luz directa de three.js
export const SNOW_LIGHT = /* glsl */`
float gSSS=0., gThin=0., gGlint=0.; vec3 gGlintN=vec3(0.);
`;
export const SNOW_DIRECT = /* glsl */`
  if(gSSS>0.){
    float nl=dot(geometryNormal,directLight.direction), wr=saturate((nl+.55)/1.55); wr*=wr;
    vec3 body=max(vec3(0.), vec3(wr)-vec3(saturate(nl)))*vec3(.50,.78,1.15)+wr*vec3(.02,.05,.10);
    float bk=pow(saturate(dot(geometryViewDir,-directLight.direction)),4.)*(.10+gThin);
    reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*gSSS*(body*.75+bk*vec3(1.,.72,.62))*material.diffuseContribution;
  }
  if(gGlint>0.){ vec3 H=normalize(directLight.direction+geometryViewDir); float g=smoothstep(.93,.985,dot(H,gGlintN)); reflectedLight.directSpecular+=directLight.color*g*gGlint*saturate(dot(geometryNormal,directLight.direction)*4.); }
`;
export function patch(mat, { vPars = '', vNormal = '', vBegin = '', vEnd = '', fPars = '', fColor = '', fRough = '', fNormal = '', fPre = '', fPost = '', snow = false, uniforms = {}, key = '' }) {
  mat.onBeforeCompile = (s) => {
    for (const k in U) s.uniforms[k] = U[k]; for (const k in uniforms) s.uniforms[k] = uniforms[k];
    let v = s.vertexShader, f = s.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vOP;\n' + GLSL + vPars)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + vNormal)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=transformed;\n' + vBegin)
      .replace('#include <worldpos_vertex>', `vec4 worldPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
worldPosition=instanceMatrix*worldPosition;
#endif
worldPosition=modelMatrix*worldPosition; vWP=worldPosition.xyz;\n` + vEnd);
    const light = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );\n' + (snow ? SNOW_DIRECT : ''));
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vOP;\n' + GLSL + SNOW_LIGHT + fPars)
      .replace('#include <lights_physical_pars_fragment>', light)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + fColor)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + fRough)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fNormal)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + fPre)
      .replace('#include <opaque_fragment>', fPost + '\noutgoingLight=clamp(outgoingLight,vec3(0.),vec3(400.));\n#include <opaque_fragment>');
    s.vertexShader = v; s.fragmentShader = f; mat.userData.shader = s;
  };
  mat.customProgramCacheKey = () => key + (snow ? 's' : ''); return mat;
}
