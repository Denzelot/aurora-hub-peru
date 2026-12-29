// Bosque de abetos: ramas con textura generada, 3 variantes y 3 niveles de detalle (el último, imagen horneada al arrancar).
import * as THREE from 'three';
import { patch, U } from './shared.js';
import { rng } from './noise.js';

function branchTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), r = rng(11); g.lineCap = 'round';
  const W = 768;
  const needles = (x0, y0, x1, y1, len, snow) => { const n = Math.hypot(x1 - x0, y1 - y0) / 3.4, a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (const s of [-1, 1]) { const b = a + s * (0.75 + r() * 0.45), l = len * (0.6 + r() * 0.6) * (1 - t * 0.35); if (snow) { if (r() < 0.45) continue; g.strokeStyle = `rgba(${226 + r() * 25 | 0},${234 + r() * 18 | 0},248,1)`; g.lineWidth = 3 + r() * 5; } else { const q = 0.55 + r() * 0.6; g.strokeStyle = `rgb(${30 * q | 0},${62 * q | 0},${50 * q | 0})`; g.lineWidth = 2.6 + r() * 1.6; } g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l * (snow ? 0.62 : 1), y + Math.sin(b) * l * (snow ? 0.62 : 1)); g.stroke(); } } };
  for (const snow of [false, true]) { const rr = rng(21);
    for (let i = 0; i < 26; i++) { const t = i / 26, y = 1010 - t * 960; for (const s of [-1, 1]) { const L = (1 - t * 0.86) * 345 * (0.78 + rr() * 0.3), a = -Math.PI / 2 + s * (0.88 + rr() * 0.2), x1 = W / 2 + Math.cos(a) * L, y1 = y + Math.sin(a) * L; if (!snow) { g.strokeStyle = '#2a211c'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2, y); g.lineTo(x1, y1); g.stroke(); } needles(W / 2, y, x1, y1, 34, snow); } }
    needles(W / 2, 1010, W / 2, 30, 36, snow); if (!snow) { g.strokeStyle = '#2a211c'; g.lineWidth = 9; g.beginPath(); g.moveTo(W / 2, 1024); g.lineTo(W / 2, 60); g.stroke(); } }
  // corteza, a la derecha
  const id = g.createLinearGradient(800, 0, 1024, 0); id.addColorStop(0, '#2b2320'); id.addColorStop(0.5, '#4a3d36'); id.addColorStop(1, '#241d1a'); g.fillStyle = id; g.fillRect(790, 0, 234, 1024);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.35 ? 'rgba(225,232,245,.5)' : `rgba(${20 + r() * 50 | 0},${16 + r() * 36 | 0},${14 + r() * 30 | 0},.7)`; g.fillRect(790 + r() * 234, r() * 1024, 3 + r() * 9, 14 + r() * 50); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function treeGeometry(seed, whorls, per, seg, H = 11.5) {
  const r = rng(seed), P = [], Nn = [], UV = [], C = [], I = []; const v = (x, y, z, nx, ny, nz, u, w, c) => { const l = Math.hypot(nx, ny, nz); P.push(x, y, z); Nn.push(nx / l, ny / l, nz / l); UV.push(u, w); C.push(c, c, c); return P.length / 3 - 1; };
  const sides = seg > 1 ? 7 : 4; for (let i = 0; i <= sides; i++) { const a = i / sides * 6.2832, x = Math.cos(a), z = Math.sin(a); v(x * 0.24, -0.4, z * 0.24, x, 0, z, 0.79 + 0.2 * i / sides, 0, 0.55); v(x * 0.03, H * 0.93, z * 0.03, x, 0, z, 0.79 + 0.2 * i / sides, 1, 0.8); if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
  const spread = 0.23 + r() * 0.05;
  for (let w = 0; w < whorls; w++) {
    const t = w / whorls, y = H * (0.10 + 0.86 * t ** 0.92), len = (H * spread * Math.pow(1 - t, 0.82) + 0.45) * (0.88 + r() * 0.24), n = Math.max(4, Math.round(per * (1 - t * 0.45))), a0 = r() * 6.28;
    for (let b = 0; b < n; b++) {
      const a = a0 + (b + r() * 0.5) / n * 6.2832, dx = Math.cos(a), dz = Math.sin(a), L = len * (0.82 + r() * 0.32), wd = L * (seg > 1 ? 0.52 : 0.72), roll = (r() - 0.5) * 0.7, up = 0.16 + 0.22 * t, droop = 0.58 - 0.38 * t; let p0, p1;
      for (let s = 0; s <= seg; s++) { const q = s / seg, R = L * q, yy = y + up * R - droop * R * R / L - 0.1 * q, ox = -dz, oz = dx, k = 0.34 + 0.66 * Math.pow(q, 0.7), ao = k * (0.62 + 0.38 * t);
        const nx = dx * 0.75, ny = 0.75, nz = dz * 0.75, cr = Math.cos(roll) * wd, sr = Math.sin(roll) * wd, cx = dx * (0.06 + R), cz = dz * (0.06 + R);
        const A = v(cx + ox * cr, yy + sr - wd * 0.12, cz + oz * cr, nx + ox * 0.35, ny, nz + oz * 0.35, 0.02, q, ao), M = v(cx, yy + wd * 0.10, cz, nx, ny, nz, 0.375, q, ao), B = v(cx - ox * cr, yy - sr - wd * 0.12, cz - oz * cr, nx - ox * 0.35, ny, nz - oz * 0.35, 0.73, q, ao);
        if (s) { I.push(p0, A, p1, p1, A, M, p1, M, p1 + 1, p1 + 1, M, B); } p0 = A; p1 = M; }
    }
  }
  for (let k = 0; k < 2; k++) { const a = k * 1.57, x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36, b = v(-x, H * 0.9, -z, 0, 1, 0, 0.1, 0.3, 0.95); v(x, H * 0.9, z, 0, 1, 0, 0.65, 0.3, 0.95); v(-x, H * 1.03, -z, 0, 1, 0, 0.1, 1, 1); v(x, H * 1.03, z, 0, 1, 0, 0.65, 1, 1); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const SNOWY = `{ float n=texture(tNoise,vWP.xz*.33+vWP.y*.21).r; float s=smoothstep(.40,.66,n+vColor.r*.30-.18)*step(vMapUv.x,.76); vec3 c=mix(diffuseColor.rgb,vec3(.80,.85,.93),s*.80); float ao=mix(1.,vColor.r*vColor.r,uFx[3]); diffuseColor.rgb=mix(vec3(.74),c,uFx[0])*1.; gTAO=ao; }`;

export class Forest {
  constructor(renderer, scene, W) {
    this.trees = W.trees; const tex = branchTexture(), variants = [1, 2, 3];
    const common = { map: tex, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.42 };
    const mat = patch(new THREE.MeshStandardMaterial(common), { key: 'tree', snow: true, fPars: 'float gTAO=1.;',
      vBegin: `{ vec3 ip=instanceMatrix[3].xyz; float w=sin(uTime*1.3+ip.x*.3+ip.z*.2)*.5+sin(uTime*2.9+ip.x)*.2; transformed.xz+=vec2(w,w*.6)*pow(max(position.y,0.)*.09,2.)*.16; }`,
      fColor: SNOWY.replace('diffuseColor.rgb,vec3(.80', 'diffuseColor.rgb/max(vColor.rgb,vec3(.05)),vec3(.80'), fNormal: 'normal=normalize(normal*(gl_FrontFacing?1.:-1.)); gSSS=uFx[7]*.55; gThin=.25;',
      fPre: 'reflectedLight.indirectDiffuse*=gTAO; reflectedLight.indirectSpecular*=gTAO*.4; reflectedLight.directDiffuse*=mix(1.,.45+.55*gTAO,1.);' });
    const N0 = 700, N1 = 2600, N2 = 9000;
    const mk = (g, m, n, sh) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.castShadow = sh; i.receiveShadow = true; i.count = 0; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(i); return i; };
    const g0 = variants.map((s) => treeGeometry(s * 13, 17, 9, 3));
    this.l0 = g0.map((g) => mk(g, mat, N0, true)); this.l1 = variants.map((s) => mk(treeGeometry(s * 13, 9, 6, 1), mat, N1, true));
    // nivel lejano: cada variante fotografiada una vez
    const rt = new THREE.WebGLRenderTarget(768, 512, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, samples: 4 }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-3.4, 3.4, 12.3, -0.4, 0.1, 40); cam.position.set(0, 0, 20);
    const flat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, tNoise: U.tNoise }, vertexColors: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; varying vec3 c,p; void main(){ u=uv; c=color; p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D map,tNoise; varying vec2 u; varying vec3 c,p; void main(){ vec4 t=texture(map,u); if(t.a<.35) discard; float n=texture(tNoise,p.xz*.33+p.y*.21).r; float s=smoothstep(.40,.66,n+c.r*.30-.18)*step(u.x,.76); vec3 k=mix(t.rgb,vec3(.80,.85,.93),s*.80)*c.r*c.r; gl_FragColor=vec4(sqrt(k),1.); }' });
    const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha(); renderer.setClearColor(0x3c4a4c, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear = false;
    g0.forEach((g, i) => { const m = new THREE.Mesh(g, flat); sc.add(m); rt.viewport.set(i * 256, 0, 256, 512); renderer.setRenderTarget(rt); renderer.render(sc, cam); sc.remove(m); }); renderer.autoClear = true; renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
    const imp = patch(new THREE.MeshStandardMaterial({ map: rt.texture, roughness: 1, alphaTest: 0.38 }), { key: 'imp',
      vPars: 'varying vec3 vR,vF;', fPars: 'varying vec3 vR,vF;',
      vNormal: 'objectNormal=vec3(0.,1.,0.);',
      vBegin: `{ vec3 ip=instanceMatrix[3].xyz; vec3 f=cameraPosition-ip; f.y=0.; f=normalize(f+vec3(1e-4,0.,0.)); vF=f; vR=vec3(f.z,0.,-f.x); transformed=vR*position.x+vec3(0.,position.y,0.); }`,
      fColor: 'diffuseColor.rgb=mix(vec3(.62),diffuseColor.rgb*diffuseColor.rgb,uFx[0]);', fNormal: 'normal=normalize((viewMatrix*vec4(normalize(vR*(fract(vMapUv.x*3.)-.5)*1.7+vF*.6+vec3(0.,.55,0.)),0.)).xyz);' });
    this.l2 = [0, 1, 2].map((i) => { const g = new THREE.PlaneGeometry(6.8, 12.7); g.translate(0, 5.95, 0); const u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 3); return mk(g, imp, N2, false); });
    const n = this.trees.length; this.m = new Float32Array(n * 16); this.mi = new Float32Array(n * 16); const o = new THREE.Object3D();
    this.trees.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.s * (0.92 + (i % 7) * 0.03), t.s, t.s * (0.92 + (i % 5) * 0.035)); o.updateMatrix(); this.m.set(o.matrix.elements, i * 16); o.rotation.y = 0; o.scale.set(t.s, t.s, t.s); o.updateMatrix(); this.mi.set(o.matrix.elements, i * 16); });
    this.sp = new THREE.Sphere(); this.d0 = 48; this.d1 = 150; this.shake = new Map();
  }
  update(cam, fr) {
    const p = cam.position, c0 = [0, 0, 0], c1 = [0, 0, 0], c2 = [0, 0, 0], a = this.d0 ** 2, b = this.d1 ** 2, near = 115 ** 2, S = this.sp;
    for (let i = 0; i < this.trees.length; i++) {
      const t = this.trees[i], dx = t.x - p.x, dz = t.z - p.z, d = dx * dx + dz * dz, v = t.v;
      if (d > near) { S.center.set(t.x, t.y + 6 * t.s, t.z); S.radius = 7.5 * t.s; if (!fr.intersectsSphere(S)) continue; }
      const L = d < a ? [this.l0, c0, this.m] : d < b ? [this.l1, c1, this.m] : [this.l2, c2, this.mi], mesh = L[0][v], k = L[1][v]; if (k >= mesh.instanceMatrix.count) continue;
      const e = mesh.instanceMatrix.array, s = L[2]; for (let q = 0, o = k * 16, j = i * 16; q < 16; q++) e[o + q] = s[j + q]; L[1][v]++;
    }
    [[this.l0, c0], [this.l1, c1], [this.l2, c2]].forEach(([l, c]) => l.forEach((m, i) => { m.count = c[i]; m.visible = c[i] > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c[i] * 16); m.instanceMatrix.needsUpdate = true; }));
  }
}
