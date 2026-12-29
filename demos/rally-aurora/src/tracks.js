// Mapa de presión de 100 × 100 m que sigue al auto. Cada rueda imprime su dibujo; R = hundido, G = borde levantado, B = compactado.
import * as THREE from 'three';
import { U } from './shared.js';
export class Tracks {
  constructor(renderer, res) {
    this.r = renderer; this.N = res; this.size = 102.4; this.cx = this.cz = null;
    this.rt = new THREE.WebGLRenderTarget(res, res, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 });
    U.tTrack.value = this.rt.texture; U.uTrack.value.set(0, 0, this.size, res);
    this.max = 4 * 9 * 4; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.max * 6 * 3); this.uv = new Float32Array(this.max * 6 * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aUv', new THREE.BufferAttribute(this.uv, 4).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'attribute vec4 aUv; varying vec4 v; void main(){ v=aUv; gl_Position=vec4(position.xy*2.-1.,0.,1.); }',
      fragmentShader: `varying vec4 v; void main(){ float x=v.x*.30, s=v.y, sl=v.z, k=v.w; float a=abs(x);
        float w=.112+.03*sl, in_=1.-smoothstep(w-.012,w+.012,a);
        float ch=fract(s*17.6+a*9.*sign(1.)); float gr=max(smoothstep(.36,.44,abs(ch-.5)),max(1.-smoothstep(.004,.010,abs(a-.032)),1.-smoothstep(.004,.009,abs(a-.074))));
        float press=in_*(1.-.62*gr*(1.-sl)); float berm=smoothstep(w,w+.03,a)*(1.-smoothstep(w+.05,.29,a))*(.55+.45*sl);
        gl_FragColor=vec4(vec3(press,berm,in_)*k,1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.mesh); this.cam = new THREE.Camera(); this.prev = [null, null, null, null]; this.dist = [0, 0, 0, 0]; this.clear();
  }
  clear() { const r = this.r, c = new THREE.Color(); r.getClearColor(c); const a = r.getClearAlpha(); r.setClearColor(0, 1); r.setRenderTarget(this.rt); r.clear(true, false, false); r.setRenderTarget(null); r.setClearColor(c, a); this.prev = [null, null, null, null]; }
  scroll(x, z) { // borra las franjas que entran a la ventana (direccionamiento circular)
    const N = this.N, px = this.size / N, gx = Math.round(x / px), gz = Math.round(z / px), r = this.r; if (this.cx === null) { this.cx = gx; this.cz = gz; }
    const dx = gx - this.cx, dz = gz - this.cz; if (Math.abs(dx) < 32 && Math.abs(dz) < 32) return;
    U.uTrack.value.x = gx * px; U.uTrack.value.y = gz * px;
    if (Math.abs(dx) >= N || Math.abs(dz) >= N) { this.clear(); this.cx = gx; this.cz = gz; return; }
    const old = new THREE.Color(); r.getClearColor(old); const al = r.getClearAlpha(); r.setClearColor(0, 1); r.setRenderTarget(this.rt); this.rt.scissorTest = true;
    const band = (from, len, vert) => { let s = ((from % N) + N) % N; while (len > 0) { const l = Math.min(len, N - s); vert ? this.rt.scissor.set(s, 0, l, N) : this.rt.scissor.set(0, s, N, l); r.setRenderTarget(this.rt); r.clear(true, false, false); len -= l; s = 0; } };
    if (dx) band(dx > 0 ? this.cx + N / 2 : gx - N / 2, Math.abs(dx), true); if (dz) band(dz > 0 ? this.cz + N / 2 : gz - N / 2, Math.abs(dz), false);
    this.rt.scissorTest = false; this.rt.scissor.set(0, 0, N, N); r.setRenderTarget(null); r.setClearColor(old, al); this.cx = gx; this.cz = gz;
  }
  update(car) {
    this.scroll(car.p[0], car.p[2]); let n = 0; const S = this.size;
    car.wheels.forEach((k, i) => {
      const c = k.cp, p = this.prev[i]; if (!k.ground || k.Fz < 300) { this.prev[i] = null; return; }
      const dx0 = p ? c[0] - p[0] : 0, dz0 = p ? c[2] - p[1] : 0, l = Math.hypot(dx0, dz0); if (!p || l > 4) { this.prev[i] = [c[0], c[2], null, null]; return; } if (l < 0.05) return;
      const dx = dx0 / l, dz = dz0 / l; let ox = -dz, oz = dx; const slip = Math.min(1, Math.max(0, k.slip - 0.7) * 0.6), W = 0.30, w2 = W * (1 + Math.min(k.sy, 0.8) * 0.6), str = Math.min(1, 0.55 + k.Fz / 9000);
      const pl = p[2] ?? [p[0] + ox * w2, p[1] + oz * w2], pr = p[3] ?? [p[0] - ox * w2, p[1] - oz * w2], cl = [c[0] + ox * w2, c[2] + oz * w2], cr = [c[0] - ox * w2, c[2] - oz * w2], s0 = this.dist[i], s1 = s0 + l; this.dist[i] = s1 % 1000;
      const bx = Math.floor(c[0] / S), bz = Math.floor(c[2] / S);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const X = (q) => q[0] / S - bx + a, Z = (q) => q[1] / S - bz + b, xs = [X(pl), X(pr), X(cl), X(cr)], zs = [Z(pl), Z(pr), Z(cl), Z(cr)];
        if (Math.max(...xs) < 0 || Math.min(...xs) > 1 || Math.max(...zs) < 0 || Math.min(...zs) > 1 || n >= this.max) continue;
        const V = [[0, 1, s0], [1, -1, s0], [2, 1, s1], [2, 1, s1], [1, -1, s0], [3, -1, s1]];
        V.forEach(([q, u, s], j) => { const o = n * 6 + j; this.pos[o * 3] = xs[q]; this.pos[o * 3 + 1] = zs[q]; this.uv.set([u, s, slip, str], o * 4); }); n++;
      }
      this.prev[i] = [c[0], c[2], cl, cr];
    });
    if (!n) return; this.g.setDrawRange(0, n * 6); this.g.attributes.position.needsUpdate = this.g.attributes.aUv.needsUpdate = true;
    this.rt.texture.generateMipmaps = ((this.k = (this.k || 0) + 1) & 3) === 0; const ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.rt); this.r.render(this.s, this.cam); this.r.setRenderTarget(null); this.r.autoClear = ac;
  }
}
