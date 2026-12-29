// Nieve: malla por teselas con niveles de detalle, relieve fino, hielo, huellas y luz bajo la superficie.
import * as THREE from 'three';
import { N, CELL, HALF, ROAD_HW } from './world.js';
import { U, patch } from './shared.js';
import { clamp } from './noise.js';
const TILE = 64, T = 16, SIZE = TILE * CELL;

export const CAR_GROUND = /* glsl */`
uniform mat4 uCarInv; uniform vec3 uGlow; uniform float uTail,uCarOn;
// sombra de contacto (AO), neón inferior y luz de freno, calculados en el espacio del auto
float carAO(vec3 wp){ vec3 c=(uCarInv*vec4(wp,1.)).xyz; vec2 q=abs(c.xz)-vec2(.72,1.80); float d=length(max(q,0.))+min(max(q.x,q.y),0.); float h=clamp(-c.y,0.,2.); return 1.-uCarOn*(1.-smoothstep(-.30,.42+h,d))*.86/(1.+h*2.5); }
vec3 carGlow(vec3 wp,vec3 n){ vec3 c=(uCarInv*vec4(wp,1.)).xyz; vec2 q=abs(c.xz)-vec2(.80,1.75); float d=length(max(q,0.)); vec3 g=uGlow*exp(-d*d*2.6)*exp(-abs(c.y)*1.4)*.9;
  float bz=-c.z-2.; g+=vec3(1.,.035,.02)*uTail*smoothstep(-.2,.5,bz)*exp(-max(bz,0.)*.75)*exp(-c.x*c.x*.55)*.55; return g*uCarOn; }
`;
export const TRACKS = /* glsl */`
uniform sampler2D tTrack; uniform vec4 uTrack;
float trackFade(vec2 p){ vec2 q=abs(p-uTrack.xy); return 1.-smoothstep(uTrack.z*.38,uTrack.z*.47,max(q.x,q.y)); }
vec3 trackAt(vec2 p){ return texture(tTrack,p/uTrack.z).rgb; }
`;
export class Terrain {
  constructor(scene, W) {
    this.W = W; const { H, RD, ice, lake } = W;
    const hT = new THREE.DataTexture(new Float32Array(H), N, N, THREE.RedFormat, THREE.FloatType); hT.needsUpdate = true; U.tHeight.value = hT;
    const geo = new Float32Array(N * N * 4), sp = new Uint8Array(N * N * 4), ao = this.treeAO();
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = z * N + x, a = H[z * N + Math.max(x - 1, 0)], b = H[z * N + Math.min(x + 1, N - 1)], c = H[Math.max(z - 1, 0) * N + x], d = H[Math.min(z + 1, N - 1) * N + x];
      let nx = (a - b) / (2 * CELL), nz = (c - d) / (2 * CELL); const l = Math.hypot(nx, 1, nz);
      geo[i * 4] = nx / l; geo[i * 4 + 1] = nz / l; geo[i * 4 + 2] = RD[i]; geo[i * 4 + 3] = H[i];
      sp[i * 4] = ice[i] * 255; sp[i * 4 + 1] = clamp(128 + lake[i] * 4, 0, 255); sp[i * 4 + 2] = ao[i] * 255; sp[i * 4 + 3] = 255;
    }
    const half = new Uint16Array(geo.length); for (let i = 0; i < geo.length; i++) half[i] = THREE.DataUtils.toHalfFloat(geo[i]);
    const gT = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType), sT = new THREE.DataTexture(sp, N, N);
    for (const t of [gT, sT]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; } U.tGeo.value = gT; U.tSplat.value = sT;

    this.mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), {
      key: 'terrain', snow: true,
      vPars: `attribute vec2 aOff; uniform highp sampler2D tHeight;`,
      vNormal: `objectNormal=vec3(0.,1.,0.);`,
      vBegin: `{ vec2 w=aOff+position.xz*${SIZE.toFixed(4)}; ivec2 t=ivec2(clamp((w+${HALF.toFixed(1)})/${CELL}+.5,0.,${(N - 1).toFixed(1)})); transformed=vec3(w.x,texelFetch(tHeight,t,0).r-position.y*3.,w.y); vOP=transformed; }`,
      fPars: `uniform sampler2D tGeo,tSplat;` + TRACKS + CAR_GROUND + `float gAO=1.,gIce=0.,gRoad=0.,gRock=0.,gPress=0.; vec3 gN;`,
      fColor: /* glsl */`
        vec2 guv=(vWP.xz+${HALF.toFixed(1)}+${(CELL / 2).toFixed(4)})/${(N * CELL).toFixed(4)}; vec4 geo=texture(tGeo,guv), spl=texture(tSplat,guv);
        gN=normalize(vec3(geo.x,sqrt(max(0.,1.-geo.x*geo.x-geo.y*geo.y)),geo.y));
        float dist=length(vWP-cameraPosition), nA=texture(tNoise,vWP.xz*.031).r, nB=texture(tNoise,vWP.xz*.17+.37).g, nC=texture(tNoise,vWP.xz*.9).r;
        gRoad=1.-smoothstep(${(ROAD_HW - 0.7).toFixed(2)},${(ROAD_HW + 0.55).toFixed(2)},geo.z+(nB-.5)*2.2);
        gIce=smoothstep(.35,.62,spl.r+(nB-.5)*.5)*gRoad;
        gRock=smoothstep(.80,.68,gN.y+(nA-.5)*.25+(nC-.5)*.12)*(1.-gRoad);
        vec3 fresh=vec3(.865,.895,.945)*(.94+.10*nA), packed=mix(vec3(.50,.57,.68),vec3(.70,.76,.85),nB*.7+nC*.3);
        float rut=exp(-pow((geo.z-1.0)*1.5,2.))+.7*exp(-pow((geo.z-2.7)*1.3,2.)); packed=mix(packed,vec3(.47,.46,.47),smoothstep(.30,.72,nA*.5+nC*.5)*rut*.80);
        vec3 col=mix(fresh,packed,gRoad); col=mix(col,vec3(.115,.205,.265)+.07*nC,gIce*.88); col=mix(col,vec3(.115,.108,.115)*(.5+nC*1.1),gRock);
        float tf=trackFade(vWP.xz); vec3 trk=trackAt(vWP.xz)*tf; gPress=trk.r;
        col*=mix(vec3(1.),vec3(.72,.79,.90),trk.r*.8*(1.-gIce)); col=mix(col,vec3(.78,.84,.90),gIce*trk.r*.5);
        col=mix(vec3(.80),col,uFx[0]); diffuseColor.rgb*=col;
        gAO=mix(1.,mix(1.,.30,spl.b)*(1.-.35*trk.r),uFx[3]); float cao=mix(1.,carAO(vWP),uFx[3]);`,
      fRough: /* glsl */`{ float rg=mix(.92,.62,gRoad); rg=mix(rg,.09+.16*nC,gIce); rg=mix(rg,.85,gRock); rg=mix(rg,rg*.72,trk.b*.8*(1.-gIce)); rg=mix(rg,.55,gIce*trk.r*.8); roughnessFactor=mix(1.,rg,uFx[2]); }`,
      fNormal: /* glsl */`{
        vec3 wn=mix(gN,gN,1.); float nf=uFx[1]*(1.-smoothstep(30.,190.,dist)*.8);
        vec2 d1=texture(tSnow,vWP.xz*.42).xy*2.-1., d2=texture(tSnow,vWP.zx*.063+.2).xy*2.-1., d3=texture(tSnow,vWP.xz*1.9).xy*2.-1.;
        float amt=mix(1.,.55,gRoad)*(1.-gIce*.86)+gRock*1.4;
        vec2 dn=(d1*.26+d2*.34+d3*.20*(1.-smoothstep(6.,26.,dist)))*amt*nf*step(.5,uFx[0]);
        // huella: el relieve sale de la textura de presión
        float e=.045, dep=mix(.085,.034,gRoad)*(1.-gIce*.8); vec3 tx=trackAt(vWP.xz+vec2(e,0.)),tX=trackAt(vWP.xz-vec2(e,0.)),tz=trackAt(vWP.xz+vec2(0.,e)),tZ=trackAt(vWP.xz-vec2(0.,e));
        vec2 th=vec2((tx.r-tX.r)-(tx.g-tX.g)*.7,(tz.r-tZ.r)-(tz.g-tZ.g)*.7)*dep/(2.*e);
        dn+=th*tf*uFx[1]*1.35;
        // roderas viejas y cordón de nieve a los lados de la ruta
        { float o=2./${(N * CELL).toFixed(1)}; vec2 gr=vec2(texture(tGeo,guv+vec2(o,0.)).z-texture(tGeo,guv-vec2(o,0.)).z,texture(tGeo,guv+vec2(0.,o)).z-texture(tGeo,guv-vec2(0.,o)).z)/4.; float z=geo.z+(nB-.5)*1.1; float u1=(z-1.)*1.9,u2=(z-2.75)*1.7,u3=(z-5.)*1.15;
          float dh=.11*2.*1.9*u1*exp(-u1*u1)+.09*2.*1.7*u2*exp(-u2*u2)-.22*2.*1.15*u3*exp(-u3*u3); dn-=gr*dh*uFx[0]*uFx[1]*(1.-gIce)*(1.-smoothstep(40.,160.,dist)*.6); }
        wn=normalize(wn+vec3(dn.x,0.,dn.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
        gSSS=uFx[7]*(1.-gRock)*(1.-gIce*.9); gThin=.10*(1.-gRoad)+.45*trk.g*(1.-gRoad*.5)+smoothstep(.05,.5,1.-gN.y)*.10;
        vec2 gp=vWP.xz*85.; vec2 gi=floor(gp); float hh=hash12(gi); gGlint=uFx[2]*step(.80,hh)*smoothstep(.45,.10,length(fract(gp)-.5))*(1.-smoothstep(4.,16.,dist))*(1.-gIce)*1.5;
        gGlintN=normalize((viewMatrix*vec4(normalize(vec3(hash12(gi+7.)-.5,.75,hash12(gi+13.)-.5)),0.)).xyz);
      }`,
      fPre: `reflectedLight.indirectDiffuse*=gAO*cao; reflectedLight.indirectSpecular*=gAO*cao; reflectedLight.directDiffuse*=mix(1.,cao,.55)*mix(1.,gAO,.25); reflectedLight.directDiffuse+=carGlow(vWP,gN)*diffuseColor.rgb;`,
    });
    this.lods = [1, 2, 4, 8].map((st) => {
      const g = new THREE.InstancedBufferGeometry(), n = TILE / st, P = [], I = [];
      for (let z = -1; z <= n + 1; z++) for (let x = -1; x <= n + 1; x++) { const sk = x < 0 || z < 0 || x > n || z > n ? 1 : 0; P.push(clamp(x, 0, n) / n, sk, clamp(z, 0, n) / n); }
      const w = n + 3; for (let z = 0; z < w - 1; z++) for (let x = 0; x < w - 1; x++) { const a = z * w + x; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
      const off = new THREE.InstancedBufferAttribute(new Float32Array(T * T * 2), 2); off.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aOff', off); g.instanceCount = 0;
      const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m;
    });
    this.box = new THREE.Box3(); this.tiles = [];
    for (let z = 0; z < T; z++) for (let x = 0; x < T; x++) { let lo = 1e9, hi = -1e9; for (let b = 0; b <= TILE; b += 2) for (let a = 0; a <= TILE; a += 2) { const h = H[(z * TILE + b) * N + x * TILE + a]; lo = Math.min(lo, h); hi = Math.max(hi, h); } this.tiles.push({ x: x * SIZE - HALF, z: z * SIZE - HALF, lo: lo - 3, hi: hi + 1 }); }
  }
  treeAO() { // sombra ambiente bajo cada árbol, pintada en el mapa del terreno
    const ao = new Float32Array(N * N);
    for (const t of this.W.trees) { const R = 3.4 * t.s + 0.6, c = Math.ceil(R / CELL), cx = Math.round((t.x + HALF) / CELL), cz = Math.round((t.z + HALF) / CELL); for (let z = Math.max(0, cz - c); z <= Math.min(N - 1, cz + c); z++) for (let x = Math.max(0, cx - c); x <= Math.min(N - 1, cx + c); x++) { const d = Math.hypot(x * CELL - HALF - t.x, z * CELL - HALF - t.z) / R; if (d < 1) { const i = z * N + x; ao[i] = 1 - (1 - ao[i]) * (1 - 0.85 * (1 - d) ** 1.1); } } }
    return ao;
  }
  update(cam, frustum) {
    const c = [0, 0, 0, 0], p = cam.position;
    for (const t of this.tiles) {
      this.box.min.set(t.x, t.lo, t.z); this.box.max.set(t.x + SIZE, t.hi, t.z + SIZE); if (!frustum.intersectsBox(this.box)) continue;
      const d = Math.hypot(Math.max(t.x - p.x, 0, p.x - t.x - SIZE), Math.max(t.z - p.z, 0, p.z - t.z - SIZE)), l = d < 90 ? 0 : d < 220 ? 1 : d < 460 ? 2 : 3;
      const a = this.lods[l].geometry.attributes.aOff; a.array[c[l] * 2] = t.x; a.array[c[l] * 2 + 1] = t.z; c[l]++;
    }
    this.lods.forEach((m, i) => { m.geometry.instanceCount = c[i]; m.visible = c[i] > 0; m.geometry.attributes.aOff.needsUpdate = true; });
  }
}
// Montañas lejanas que cierran el valle
export function makeMountains(scene, fbm) {
  const A = 220, R = 26, P = [], I = [], C = [];
  for (let r = 0; r <= R; r++) for (let a = 0; a <= A; a++) {
    const th = a / A * Math.PI * 2, k = r / R, rad = 600 + k * k * 2600, x = Math.cos(th) * rad, z = Math.sin(th) * rad, rg = 1 - Math.abs(fbm(x * 0.0016 + 5, z * 0.0016, 5));
    const h = 30 + (Math.pow(rg, 2.4) * 520 + 60) * Math.min(1, k * 1.5) * (0.55 + 0.6 * k) - (k > 0.96 ? 300 : 0); P.push(x, r === 0 ? -20 : h, z); C.push(h);
    if (r < R && a < A) { const q = r * (A + 1) + a; I.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), { key: 'mtn', fPars: 'varying vec3 vGN;', vPars: 'varying vec3 vGN;', vBegin: 'vGN=normal;',
    fColor: `{ float n=texture(tNoise,vWP.xz*.0035).r, n2=texture(tNoise,vWP.xz*.021+vWP.y*.01).g; vec3 gn=normalize(vGN); float rk=smoothstep(.86,.62,abs(gn.y)+(n-.5)*.5+(n2-.5)*.4); float fo=smoothstep(150.,60.,vWP.y+(n-.5)*120.); vec3 c=mix(vec3(.80,.85,.93),vec3(.13,.13,.16),rk); c=mix(c,vec3(.05,.075,.08)+.12*n2,fo*.85); diffuseColor.rgb*=mix(vec3(.8),c,uFx[0]); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; scene.add(me); return me;
}
