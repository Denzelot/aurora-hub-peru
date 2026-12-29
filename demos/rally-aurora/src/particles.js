// Nieve que levantan las cuatro ruedas (polvo + terrones) y nevada en el aire.
import * as THREE from 'three';
import { U, GLSL } from './shared.js';
export const PU = { uAmb: { value: new THREE.Color() }, uBeamP: { value: new THREE.Vector3() }, uBeamD: { value: new THREE.Vector3(0, 0, 1) }, uBeamI: { value: 0 }, uTailP: { value: new THREE.Vector3() }, uTailI: { value: 0 }, uNeon: U.uGlow };
const LIGHT = /* glsl */`uniform vec3 uAmb,uBeamP,uBeamD,uTailP,uNeon; uniform float uBeamI,uTailI;
vec3 airLight(vec3 p,vec3 v){ vec3 c=uAmb+uSunCol*.115*(1.+2.5*pow(max(dot(v,-uSunDir),0.),6.)); vec3 b=p-uBeamP; float d=length(b); float k=smoothstep(.90,.985,dot(b/d,uBeamD)); c+=vec3(1.,.96,.88)*k*uBeamI/(1.+d*d*.035); vec3 t=p-uTailP; c+=vec3(1.,.05,.03)*uTailI/(1.+dot(t,t)*1.6); return c; }`;
export class Particles {
  constructor(scene, n = 5200) {
    this.n = n; this.i = 0; this.lo = 1e9; const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a); return a; }; this.P = A('aP', 4); this.V = A('aV', 4); this.S = A('aS', 4); this.P.array.fill(-99); q.instanceCount = n;
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...PU }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: GLSL + `attribute vec4 aP,aV,aS; varying vec4 vC; varying vec3 vW; varying float vS;
      void main(){ float t=uTime-aP.w, a=t/aV.w; if(a<0.||a>1.){ gl_Position=vec4(0.,0.,-2.,1.); return; }
        float big=aS.z, k=mix(.35,2.6,big); vec3 p=aP.xyz+aV.xyz*(1.-exp(-k*t))/k; p.y+=mix(-4.6,-.42,big)*t*t; p.x+=big*sin(t*2.+aS.y*20.)*.12*t;
        float s=aS.x*mix(1.,1.+t*3.4,big); vec4 v=viewMatrix*vec4(p,1.); float an=aS.y*6.28+t*(aS.y-.5)*1.6; vec2 o=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy*s; v.xy+=o; gl_Position=projectionMatrix*v; vW=p; vS=aS.y; float near=smoothstep(.5,2.2,-v.z); vC=vec4(position.xy,(1.-a)*(1.-a)*smoothstep(0.,.06,a)*aS.w*near,big); }`,
      fragmentShader: GLSL + LIGHT + `varying vec4 vC; varying vec3 vW; varying float vS; void main(){ float r=length(vC.xy); if(r>1.) discard; float n=texture(tNoise,vC.xy*.16+vS*7.).r; float a=mix(smoothstep(1.,.35,r),smoothstep(1.,.0,r)*smoothstep(.22,.62,n+(1.-r)*.32),vC.w)*vC.z*uFx[8]; vec3 c=airLight(vW,normalize(vW-cameraPosition))*mix(.9,.95+.75*n,vC.w); gl_FragColor=vec4(c*a,a); }` });
    this.mesh = new THREE.Mesh(q, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.acc = [0, 0, 0, 0]; this.dirty = [];
    // nevada: trazos dentro de una caja que acompaña a la cámara
    const N = 4200, f = new THREE.InstancedBufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); f.setIndex([0, 1, 2, 0, 2, 3]); const r = new Float32Array(N * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random(); f.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); f.instanceCount = N;
    this.fu = { ...U, ...PU, uCv: { value: new THREE.Vector3() }, uAmt: { value: 0.6 } };
    const fm = new THREE.ShaderMaterial({ uniforms: this.fu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: GLSL + `attribute vec4 aR; uniform vec3 uCv; uniform float uAmt; varying float vA; varying vec3 vW; varying vec2 vQ;
      void main(){ if(aR.w>uAmt){ gl_Position=vec4(0.,0.,-2.,1.); return; } vec3 B=vec3(34.,16.,34.); vec3 sv=vec3(.9,-1.15,.5)*(.7+.6*aR.w); vec3 p=aR.xyz*B+sv*uTime+vec3(sin(uTime*1.1+aR.x*40.),0.,cos(uTime*.9+aR.z*40.))*.35; p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition;
        vec3 rel=(sv-uCv)*.020; vec4 a=viewMatrix*vec4(p,1.), b=viewMatrix*vec4(p+rel,1.); vec2 d=b.xy-a.xy; float l=length(d); vec2 n=l>1e-4?vec2(-d.y,d.x)/l:vec2(1.,0.); float w=max(.010+.010*aR.w,-a.z*.0011); vec4 v=mix(a,b,position.y); v.xy+=n*position.x*w+(l>1e-4?d/l:vec2(0.,1.))*(position.y-.5)*w*2.; gl_Position=projectionMatrix*v; float D=-a.z; vA=smoothstep(.6,2.5,D)*smoothstep(17.,9.,D)*min(1.,.05/(l+.04)); vW=p; vQ=position.xy; }`,
      fragmentShader: GLSL + LIGHT + `varying float vA; varying vec3 vW; varying vec2 vQ; void main(){ float a=max(0.,vA)*max(0.,1.-vQ.x*vQ.x)*.8*uFx[8]; vec3 c=airLight(vW,normalize(vW-cameraPosition))*1.25; gl_FragColor=vec4(c*a,a); }` });
    this.fall = new THREE.Mesh(f, fm); this.fall.frustumCulled = false; this.fall.renderOrder = 6; scene.add(this.fall);
  }
  emit(x, y, z, vx, vy, vz, life, size, big, alpha) { const i = this.i; this.P.setXYZW(i, x, y, z, U.uTime.value - Math.random() * 0.012); this.V.setXYZW(i, vx, vy, vz, life); this.S.setXYZW(i, size, Math.random(), big, alpha); this.i = (i + 1) % this.n; this.ct = (this.ct || 0) + 1; }
  update(car, dt, amount = 1) {
    this.ct = 0; const R = Math.random, start = this.i;
    car.wheels.forEach((k, w) => {
      if (!k.ground) return; const sp = car.speed, loose = 0.32 + 0.68 * k.soft - 0.22 * k.ice, rate = (Math.max(0, sp - 3) * 5.2 * loose + Math.min(k.slip, 5) * 9 * Math.min(1, (Math.abs(k.om) * 0.325 + sp) / 8) * (0.35 + loose)) * amount * (k.Fz > 200 ? 1 : 0);
      this.acc[w] += Math.min(rate, 190) * dt; const spinV = k.om * 0.325 - k.vx, f = car.fw, l = car.lf, sd = Math.sign(k.x);
      while (this.acc[w] > 1) { this.acc[w]--; const big = R() < 0.72 ? 1 : 0, back = -(0.12 + 0.35 * R()) * Math.max(spinV, 0) - sp * (0.10 + 0.12 * R()), side = sd * (0.3 + R() * 1.4) + -k.vy * 0.30, up = 0.5 + R() * (big ? 1.2 : 3.0) + Math.min(sp, 30) * (big ? 0.055 : 0.09), keep = big ? 0.68 : 0.8, bx = -f[0] * 0.28, bz = -f[2] * 0.28;
        this.emit(k.cp[0] + bx + (R() - 0.5) * 0.2, k.cp[1] + 0.08 + R() * 0.12, k.cp[2] + bz + (R() - 0.5) * 0.2, car.v[0] * keep + f[0] * back + l[0] * side + (R() - 0.5), up, car.v[2] * keep + f[2] * back + l[2] * side + (R() - 0.5), big ? 0.6 + R() * 1.2 : 0.4 + R() * 0.5, big ? 0.20 + R() * 0.42 : 0.014 + R() * 0.034, big, big ? 0.28 + 0.36 * R() * Math.min(1, 0.6 + k.soft + k.slip * 0.2) : 0.95); }
    });
    this.flush(start);
  }
  burst(x, y, z, n, pw = 1, spread = 1) { const s = this.i, R = Math.random; this.ct = 0; for (let i = 0; i < n; i++) { const big = R() < 0.7 ? 1 : 0; this.emit(x + (R() - 0.5) * spread, y + R() * spread * 0.6, z + (R() - 0.5) * spread, (R() - 0.5) * 6 * pw, R() * 3 * pw, (R() - 0.5) * 6 * pw, 0.8 + R() * 1.6, big ? 0.25 + R() * 0.45 : 0.02 + R() * 0.04, big, big ? 0.45 : 1); } this.flush(s); }
  flush(s) { if (!this.ct) return; for (const a of [this.P, this.V, this.S]) { if (s + this.ct <= this.n) a.addUpdateRange(s * 4, this.ct * 4); else { a.addUpdateRange(s * 4, (this.n - s) * 4); a.addUpdateRange(0, (s + this.ct - this.n) * 4); } a.needsUpdate = true; } }
}
