// El auto visible: malla horneada + piezas (alerón, faros auxiliares, difusor, frenos) + luces.
import * as THREE from 'three';
import { patch, U } from './shared.js';
import { HUBS } from './physics.js';
import { Livery } from './livery.js';

export async function loadCarBin(url) {
  const t = atob((await (await fetch(url)).json()).join('')), u8 = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u8[i] = t.charCodeAt(i); const b = u8.buffer, L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), o = 4 + L, out = {};
  for (const [k, p] of Object.entries(h.parts)) {
    let n = p.n; const q = new Int16Array(b, o + p.pos, n * 3), m = new Int8Array(b, o + p.nor, n * 4), a = new Uint8Array(b, o + p.at, n * 2), I = p.wide ? new Uint32Array(b, o + p.idx, p.i) : new Uint16Array(b, o + p.idx, p.i), half = k.startsWith('body'), s = h.scale / 32767;
    const P = [], N = [], A = [], X = []; for (let i = 0; i < n; i++) { let x = q[i * 3] * s, nx = m[i * 4] / 127; if (half && x < 0) { x = 0; nx = 0; } P.push(x, q[i * 3 + 1] * s, q[i * 3 + 2] * s); N.push(nx, m[i * 4 + 1] / 127, m[i * 4 + 2] / 127); A.push(a[i * 2] / 255, a[i * 2 + 1] / 255); }
    for (let i = 0; i < I.length; i += 3) { const [u, v, w] = [I[i], I[i + 1], I[i + 2]]; if (half && P[u * 3] <= 0 && P[v * 3] <= 0 && P[w * 3] <= 0) continue; X.push(u, v, w); }
    if (half) { const c = X.length; for (let i = 0; i < n; i++) { P.push(-P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); N.push(-N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); A.push(A[i * 2], A[i * 2 + 1]); } for (let i = 0; i < c; i += 3) X.push(X[i] + n, X[i + 2] + n, X[i + 1] + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aAo', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(X); out[k] = g;
  }
  return out;
}
const SNOWCAR = `{ float n=texture(tNoise,vOP.zy*.55+vOP.x*.3).r*.55+texture(tNoise,vOP.zy*2.3+vOP.x).g*.45; vec3 on=normalize(vON); float dn=1.-smoothstep(.12,.72,vOP.y), bk=smoothstep(-1.5,-2.,vOP.z), up=smoothstep(.55,.95,on.y)*.25; float s=smoothstep(1.02-uSnowCar*(dn*.75+bk*.42+up),1.12-uSnowCar*(dn*.55+bk*.30+up*.8),n+.28); gSnow=clamp(s,0.,1.)*uFx[8]; }`;

export class CarView {
  constructor(scene, geo, logos) {
    this.scene = scene; this.geo = geo; this.liv = new Livery(logos); this.root = new THREE.Group(); scene.add(this.root); this.lo = []; this.hi = [];
    this.uL = { tLiv: { value: this.liv.color }, tProp: { value: this.liv.props }, uHead: { value: 1 }, uBrake: { value: 0 }, uSnowCar: U.uSnowCar, uPearl: { value: new THREE.Color(0x6a7bff) } };
    const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.15 });
    this.paint = patch(paintMat, { key: 'paint', uniforms: this.uL, vPars: 'attribute vec2 aAo; varying vec2 vAo; varying vec3 vON;', vBegin: 'vAo=aAo; vON=normal;',
      fPars: 'uniform sampler2D tLiv,tProp; uniform float uHead,uBrake,uSnowCar; uniform vec3 uPearl; varying vec2 vAo; varying vec3 vON; float gSnow=0.,gCav=0.; vec4 gP; vec3 gEm;',
      fColor: /* glsl */`{ vec3 n=normalize(vON), p=vOP; float sx=abs(n.x), sy=n.y*1.02, sf=n.z*1.12, sr=-n.z*(p.y>.9&&p.z<-1.38?1.75:1.15); if(p.y<.80&&p.z>1.62) sf*=1.10; vec2 uv; 
        if(sx>=max(sy,max(sf,sr))) uv=p.x>0.?vec2((2.15-p.z)/4.3,(1.55-p.y)/1.55):vec2((p.z+2.15)/4.3,(1.55-p.y)/1.55+1.);
        else if(sy>=max(sf,sr)) uv=vec2((p.z+2.15)/4.3,2.+(1.-p.x)*.5);
        else if(sf>=sr) uv=vec2((p.x+1.)*.25,3.+(1.55-p.y)/1.55); else uv=vec2(.5+(1.-p.x)*.25,3.+(1.55-p.y)/1.55);
        uv.y*=.25; vec2 gx=dFdx(vOP.xy+vOP.z)*.23, gy=dFdy(vOP.xy+vOP.z)*.23; vec4 c=textureGrad(tLiv,uv,gx,gy*.5); gP=textureGrad(tProp,uv,gx,gy*.5);
        gCav=smoothstep(.35,.65,vAo.y); vec3 k=c.rgb; float nv=saturate(dot(normalize(vViewPosition),normalize(vNormal))); k=mix(k,k*.55+uPearl*.30,pow(1.-nv,3.)*(1.-gP.g)*.55);
        diffuseColor.rgb=mix(k,vec3(.012),gCav); ${SNOWCAR} gSnow*=1.-gP.b*.7; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90),gSnow*.93);
        gEm=c.rgb*gP.b*(1.-gCav)*(p.z>0.?vec3(uHead*7.):vec3(.55+uBrake*7.)*vec3(1.,.55,.55)); }`,
      fRough: 'roughnessFactor=mix(mix(mix(roughnessFactor,gP.r,step(.3,abs(gP.r-.31)+gP.g)),.8,gCav),.95,gSnow); roughnessFactor=mix(1.,roughnessFactor,uFx[2]);',
      fNormal: 'totalEmissiveRadiance+=gEm*(1.-gSnow*.6);', fPre: 'reflectedLight.indirectDiffuse*=mix(1.,vAo.x,uFx[3]); reflectedLight.indirectSpecular*=mix(1.,vAo.x*vAo.x,uFx[3]);' });
    // el metal y el barniz desaparecen en vidrio, huecos y nieve
    const obc = paintMat.onBeforeCompile; paintMat.onBeforeCompile = (s) => { obc(s); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-gP.g)*(1.-gCav)*(1.-gSnow);').replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment + '\nmaterial.clearcoat*=(1.-gCav)*(1.-gSnow)*uFx[2]*mix(1.,vAo.x,.6);'); };
    const part = (o, key) => patch(new THREE.MeshPhysicalMaterial(o), { key, uniforms: { uSnowCar: U.uSnowCar }, vPars: 'varying vec3 vON;', vBegin: 'vON=normal;', fPars: 'uniform float uSnowCar; varying vec3 vON; float gSnow=0.;', fColor: key === 'carbon' ? `{ vec2 w=vOP.xz*70.+vOP.y*70.; float k=step(.5,fract((floor(w.x)+floor(w.y))*.5)); diffuseColor.rgb*=.75+.5*k; ${SNOWCAR} diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),gSnow*.85); }` : '' });
    this.carbon = part({ color: 0x14161a, roughness: 0.42, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15 }, 'carbon');
    this.accent = part({ color: 0x2cf5c8, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }, 'acc');
    this.metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.28, metalness: 1 });
    this.lens = new THREE.MeshStandardMaterial({ color: 0xdfeaf0, roughness: 0.12, metalness: 0.2, emissive: 0xfff3dc, emissiveIntensity: 0 });
    const wm = (o, key, col) => patch(new THREE.MeshStandardMaterial(o), { key, vPars: 'attribute vec2 aAo; varying vec2 vAo;', vBegin: 'vAo=aAo;', uniforms: { uSnowCar: U.uSnowCar }, fPars: 'uniform float uSnowCar; varying vec2 vAo;', fColor: col, fRough: 'roughnessFactor=mix(1.,roughnessFactor,uFx[2]);', fPre: 'reflectedLight.indirectDiffuse*=vAo.x; reflectedLight.indirectSpecular*=vAo.x; reflectedLight.directDiffuse*=.4+.6*vAo.x;' });
    this.rubber = wm({ color: 0x0d0e10, roughness: 0.93 }, 'rub', `{ float r=length(vOP.yz), n=texture(tNoise,vOP.yz*1.7+vOP.x*3.).r; float s=smoothstep(.35,.8,n+uSnowCar*.35-.1)*mix(.35,1.,1.-vAo.x)*uFx[8]; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.84),s*uSnowCar*.75); float a=atan(vOP.z,vOP.y); float ring=smoothstep(.004,.001,abs(r-.272)-.0045); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.95,.80),ring*step(.35,fract(a*.6366))*step(.09,abs(vOP.x))*.9); }`);
    this.rimM = wm({ color: 0xf2f5f8, roughness: 0.3, metalness: 0.55 }, 'rim', `{ float n=texture(tNoise,vOP.yz*2.1).g; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.8,.87),smoothstep(.5,.85,n+uSnowCar*.25)*uSnowCar*.6); }`);
    const add = (g, m, sh = true) => { const x = new THREE.Mesh(g, m); x.castShadow = sh; x.receiveShadow = true; this.root.add(x); return x; };
    this.body = add(geo.body, this.paint, false); const sh = add(geo.bodyLow, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.receiveShadow = false; sh.scale.set(0.97, 0.985, 0.985);
    // --- piezas de carbono
    const ext = (pts, depth, bev = 0.004) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: depth - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, steps: 1, curveSegments: 8 }).translate(0, 0, bev); };
    const box = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.006) => { const g = ext([[-w / 2 + r, -h / 2 + r], [w / 2 - r, -h / 2 + r], [w / 2 - r, h / 2 - r], [-w / 2 + r, h / 2 - r]], d, r).translate(0, 0, -d / 2), k = add(g, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); return k; };
    { const o = []; for (let i = -12; i <= 12; i++) { const x = i / 12 * 0.90; o.push([x, 2.035 - 0.30 * Math.pow(Math.abs(x) / 0.8, 2.6) - 0.02 + 0.045]); } o.push([0.86, 1.62], [-0.86, 1.62]); const g = ext(o, 0.02, 0.006); g.rotateX(Math.PI / 2); g.translate(0, 0.165, 0); add(g, this.carbon); }
    for (const s of [1, -1]) { box(0.10, 0.035, 1.55, this.carbon, s * 0.865, 0.178, 0, 0, 0, 0); box(0.012, 0.09, 0.22, this.carbon, s * 0.865, 0.21, 1.72, 0, s * -0.42, 0); }
    box(1.05, 0.02, 0.30, this.carbon, 0, 0.215, -1.90, 0.35); for (let i = -2; i <= 2; i++) box(0.012, 0.13, 0.28, this.carbon, i * 0.2, 0.225, -1.92, 0.1);
    // --- alerón
    const foil = (c, t, m, y, z, a, w) => { const p = []; for (let i = 0; i <= 14; i++) { const u = i / 14; p.push([c * (0.5 - u), t * 2.6 * Math.sqrt(u) * (1 - u) * 0.6 - 0.10 * c * Math.sin(Math.PI * u) * 0.8]); } for (let i = 13; i > 0; i--) { const u = i / 14; p.push([c * (0.5 - u), -t * 2.6 * Math.sqrt(u) * (1 - u) * 0.45 - 0.10 * c * Math.sin(Math.PI * u)]); } const g = ext(p, w, 0.002).translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); const k = add(g, m); k.position.set(0, y, z); k.rotation.x = a; return k; };
    this.wing = [foil(0.34, 0.035, this.carbon, 1.475, -1.70, 0.10, 1.56), foil(0.17, 0.022, this.accent, 1.545, -1.90, 0.42, 1.56)];
    for (const s of [1, -1]) { const g = ext([[-0.02, 0.16], [0.10, 0.20], [0.46, 0.20], [0.50, 0.15], [0.47, -0.10], [0.36, -0.15], [0.02, -0.05]].map(([a, b]) => [a, b]), 0.014, 0.004); g.rotateY(Math.PI / 2); const e = add(g, this.carbon); e.position.set(s * 0.785 - 0.007, 1.45, -1.52); this.wing.push(e);
      this.wing.push(box(0.022, 0.24, 0.12, this.carbon, s * 0.34, 1.37, -1.58, -0.55, 0, 0)); 
      const im = logos.iso, tx = new THREE.Texture(im); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; tx.generateMipmaps = true; const d = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24 * im.height / im.width), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })); d.position.set(s * 0.795, 1.49, -1.775); d.rotation.y = s * Math.PI / 2; this.root.add(d); this.wing.push(d); }
    // --- espejos, antena, gancho, escape, faldillas
    for (const s of [1, -1]) { box(0.17, 0.115, 0.085, this.accent, s * 0.90, 1.02, 0.60, 0, s * 0.18, 0, 0.03); box(0.16, 0.022, 0.035, this.carbon, s * 0.80, 0.965, 0.60, 0, 0, s * 0.25); const g = add(new THREE.PlaneGeometry(0.13, 0.08), this.metal, false); g.position.set(s * 0.905, 1.022, 0.553); g.rotation.y = Math.PI + s * 0.18; }
    const cyl = (r, h, m, x, y, z, rx = 0, rz = 0, r2 = r, seg = 20) => { const k = add(new THREE.CylinderGeometry(r, r2, h, seg), m); k.position.set(x, y, z); k.rotation.set(rx, 0, rz); return k; };
    cyl(0.003, 0.42, this.carbon, 0.22, 1.60, -0.95, -0.5, 0, 0.005, 6); cyl(0.048, 0.16, this.metal, -0.36, 0.30, -2.0, Math.PI / 2); cyl(0.040, 0.165, new THREE.MeshBasicMaterial({ color: 0x050505 }), -0.36, 0.30, -2.002, Math.PI / 2);
    box(0.035, 0.012, 0.13, new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.7 }), 0.42, 0.30, 2.0, 0.3); box(0.035, 0.012, 0.13, new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.7 }), 0.52, 0.33, -2.0, -0.3);
    const flap = new THREE.MeshStandardMaterial({ color: 0x2cf5c8, roughness: 0.75, side: THREE.DoubleSide }); this.flap = flap; for (const [x, z] of HUBS) box(0.26, 0.24, 0.008, flap, x + Math.sign(x) * 0.0, 0.235, z - 0.46, 0.12);
    // --- parrilla de faros auxiliares
    this.pod = new THREE.Group(); this.root.add(this.pod); const shell = new THREE.LatheGeometry([[0.0, -0.075], [0.045, -0.07], [0.075, -0.035], [0.088, 0.02], [0.092, 0.035], [0.086, 0.035], [0.080, 0.02]].map((p) => new THREE.Vector2(...p)), 28); shell.rotateX(Math.PI / 2);
    for (const [x, z] of [[0.105, 1.93], [-0.105, 1.93], [0.315, 1.885], [-0.315, 1.885]]) { const h = new THREE.Mesh(shell, this.carbon), l = new THREE.Mesh(new THREE.CircleGeometry(0.081, 28), this.lens); h.castShadow = true; h.position.set(x, 0.835, z); h.rotation.y = x * 0.5; l.position.set(0, 0, 0.022); h.add(l); this.pod.add(h); }
    { const g = ext([[-0.42, 0], [0.42, 0], [0.40, 0.03], [-0.40, 0.03]], 0.06, 0.004), k = new THREE.Mesh(g, this.carbon); k.position.set(0, 0.735, 1.86); k.castShadow = true; this.pod.add(k); }
    // --- ruedas y frenos
    this.disc = new THREE.MeshStandardMaterial({ color: 0x6b6f75, roughness: 0.35, metalness: 1, emissive: 0xff3a08, emissiveIntensity: 0 }); this.cal = new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.4 });
    this.wh = HUBS.map(([x, z]) => { const s = Math.sign(x), h = new THREE.Group(), sp = new THREE.Group(); this.root.add(h); h.add(sp); this.geo = geo; h.position.set(x, 0.325, z);
      const t = new THREE.Mesh(geo.tire, this.rubber), r = new THREE.Mesh(geo.rim, this.rimM), lo = new THREE.Mesh(geo.tireLow, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); lo.castShadow = true; t.receiveShadow = r.receiveShadow = true; const fl = new THREE.Group(); fl.rotation.y = s > 0 ? 0 : Math.PI; fl.add(t, r); (this.lodM ||= []).push([t, 'tire'], [r, 'rim']); sp.add(fl); h.add(lo);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.024, 36), this.disc); d.rotation.z = Math.PI / 2; d.position.x = -s * 0.02; sp.add(d); const c = new THREE.Mesh(ext([[0.09, -0.06], [0.165, -0.075], [0.175, 0], [0.165, 0.075], [0.09, 0.06]], 0.075, 0.008), this.cal); c.rotation.y = Math.PI / 2; c.position.set(-s * 0.02 - 0.037, 0.0, 0); c.rotation.set(0, Math.PI / 2, 0); h.add(c); return { h, sp }; });
    // --- luces
    this.spot = new THREE.SpotLight(0xfff1dc, 0, 170, 0.56, 0.55, 1.12); this.spot.position.set(0, 0.80, 1.75); this.spot.target.position.set(0, 0.10, 16); this.root.add(this.spot, this.spot.target); this.spot.castShadow = true; const ss = this.spot.shadow; ss.mapSize.set(1024, 1024); ss.camera.near = 0.6; ss.camera.far = 120; ss.bias = -0.0015; ss.normalBias = 0.03; ss.radius = 2;
    const cc = document.createElement('canvas'); cc.width = cc.height = 256; const g = cc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter'; for (const [x, y, rx, ry, a] of [[96, 132, 74, 40, 0.75], [160, 132, 74, 40, 0.75], [128, 122, 46, 34, 0.8], [128, 150, 124, 52, 0.28], [128, 128, 120, 100, 0.10]]) { g.save(); g.translate(x, y); g.scale(rx, ry); const k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(255,250,238,${a})`); k.addColorStop(0.45, `rgba(255,248,232,${a * 0.42})`); k.addColorStop(1, 'rgba(255,245,225,0)'); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore(); }
    this.spot.map = new THREE.CanvasTexture(cc); this.spot.map.colorSpace = THREE.SRGBColorSpace; this.up = new THREE.Vector3(); this.brakeHeat = 0; this.inv = new THREE.Matrix4(); this.prevM = new THREE.Matrix4();
  }
  lod(wheels, body) { for (const [m, k] of this.lodM) m.geometry = this.geo[wheels ? k + 'Mid' : k]; this.body.geometry = this.geo[body ? 'bodyMid' : 'body']; }
  setLook({ paint, rims, num, neon, pod, wing }) {
    this.liv.paint(paint, num); this.rimM.color.set(rims); const P = this.liv.P; this.accent.color.set(P.base === '#19d9b0' ? '#ff4fa3' : '#2cf5c8'); this.flap.color.copy(this.accent.color); this.uL.uPearl.value.set(paint === 'nieve' ? 0x7f9dff : 0x6a7bff);
    (this.neon ||= new THREE.Color()).set(neon || '#000000'); this.pod.visible = pod; this.podOn = pod; this.wing.forEach((w) => (w.visible = wing));
  }
  update(car, dt, head) {
    const r = this.root, u = this.up.fromArray(car.up); r.quaternion.set(car.q[0], car.q[1], car.q[2], car.q[3]); r.position.set(car.p[0], car.p[1], car.p[2]).addScaledVector(u, -0.46); r.updateMatrixWorld();
    car.wheels.forEach((k, i) => { const w = this.wh[i]; w.h.position.y += (k.y + k.soft * 0.02 - w.h.position.y) * Math.min(1, dt * 40); w.h.rotation.y = k.steer; w.sp.rotation.x = k.ang; });
    const br = car.input.brk > 0.05 || car.input.hand > 0.3 ? 1 : 0; this.uL.uBrake.value += (br - this.uL.uBrake.value) * Math.min(1, dt * 18); this.uL.uHead.value = 0.35 + head * (this.podOn ? 1 : 0.8); this.lens.emissiveIntensity = head * 9; U.uTail.value = (0.18 + this.uL.uBrake.value * 0.9) * Math.max(head, 0.25);
    this.brakeHeat += ((br ? Math.min(car.speed / 30, 1) : 0) - this.brakeHeat) * dt * (br ? 0.9 : 0.35); this.disc.emissiveIntensity = Math.pow(this.brakeHeat, 2) * 9;
    this.spot.intensity = head * (this.podOn ? 560 : 360); U.uGlow.value.copy(this.neon).multiplyScalar(0.16 + 0.5 * this.dark); U.uCarInv.value.copy(r.matrixWorld).invert();
  }
}
