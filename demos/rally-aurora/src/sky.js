// Cielo HDR procedural: atardecer -> hora azul -> noche con aurora boreal. Sirve de fondo, de luz ambiente y de color de niebla.
import * as THREE from 'three';
import { SunLight } from '../vendor/SunLight.js';
import { U, GLSL } from './shared.js';
import { lerp, clamp } from './noise.js';

// t, elevación del sol°, cenit, horizonte, resplandor junto al sol, lado opuesto, luz directa, intensidad, aurora, estrellas, exposición, niebla, faros
const K = [
  { t: 0.00, el: 15, zen: [0.16, 0.30, 0.62], hor: [0.80, 0.78, 0.82], glow: [2.4, 1.35, 0.62], opp: [0.55, 0.62, 0.85], sun: [1.0, 0.78, 0.55], I: 6.2, au: 0, st: 0, ex: 0.72, fog: 0.0011, head: 0.0 },
  { t: 0.28, el: 8, zen: [0.12, 0.20, 0.48], hor: [0.80, 0.56, 0.52], glow: [2.9, 1.15, 0.38], opp: [0.52, 0.45, 0.72], sun: [1.0, 0.58, 0.30], I: 5.4, au: 0, st: 0, ex: 0.80, fog: 0.0014, head: 0.12 },
  { t: 0.50, el: 2.6, zen: [0.055, 0.10, 0.30], hor: [0.52, 0.30, 0.40], glow: [2.3, 0.66, 0.24], opp: [0.28, 0.24, 0.50], sun: [1.0, 0.36, 0.20], I: 2.6, au: 0.12, st: 0.1, ex: 1.05, fog: 0.0017, head: 0.8 },
  { t: 0.68, el: -3, zen: [0.022, 0.05, 0.17], hor: [0.17, 0.13, 0.27], glow: [0.85, 0.26, 0.20], opp: [0.08, 0.10, 0.25], sun: [0.40, 0.55, 1.0], I: 0.32, au: 0.55, st: 0.5, ex: 1.55, fog: 0.0019, head: 1 },
  { t: 1.00, el: -12, zen: [0.009, 0.020, 0.062], hor: [0.030, 0.050, 0.110], glow: [0.08, 0.05, 0.09], opp: [0.026, 0.045, 0.10], sun: [0.50, 0.68, 1.0], I: 0.55, au: 1.0, st: 1, ex: 2.0, fog: 0.0019, head: 1 },
];
export const skyState = {};
export function evalSky(t) {
  t = clamp(t); let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], f = clamp((t - a.t) / (b.t - a.t)), o = skyState;
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], f)) : lerp(a[k], b[k], f);
  o.t = t; return o;
}
const FRAG_SKY = /* glsl */`
uniform vec3 uZen,uHor,uGlow,uOpp,uSunD; uniform float uAur;
vec3 aurora(vec3 d){
  if(d.y<.03||uAur<=.001) return vec3(0.);
  vec3 c=vec3(0.); float t=uTime*.010;
  for(int i=0;i<22;i++){
    float h=1.+float(i)*.055; vec2 p=d.xz/(d.y+.14)*h*.085;
    float w=texture(tNoise,p*.55+vec2(t*.6,-t*.3)).g-.5;
    float r=texture(tNoise,p+vec2(w*.55,w*.25)+vec2(-t,t*.4)).b;
    float ray=.55+.9*texture(tNoise,vec2(p.x*2.6+p.y*1.9+w*.7,.13)+vec2(t*1.7,0.)).r;
    float k=float(i)/21.;
    vec3 col=mix(vec3(.10,1.,.74),vec3(.24,.40,1.),smoothstep(.12,.55,k)); col=mix(col,vec3(1.,.22,.62),smoothstep(.5,1.,k));
    c+=col*pow(r,1.7)*ray*exp(-k*2.1)*(1.-exp(-float(i)*.7-.25));
  }
  float mask=smoothstep(.03,.22,d.y)*(.45+.9*smoothstep(.38,.62,texture(tNoise,d.xz/(d.y+.4)*.07+t*.3).g));
  return c*mask*.085*uAur;
}
vec3 skyRad(vec3 d){
  float y=max(d.y,0.), az=dot(normalize(d.xz+1e-5),normalize(uSunD.xz))*.5+.5;
  vec3 hz=mix(uOpp,uHor,az); vec3 c=mix(hz,uZen,1.-exp(-y*4.6));
  float sd=max(dot(d,uSunD),0.); c+=uGlow*(pow(az,5.)*exp(-y*7.5)*.62+pow(sd,24.)*.30+pow(sd,220.)*.9);
  c+=uOpp*vec3(.75,.32,.55)*(1.-az)*exp(-pow((y-.13)*9.,2.))*.55;
  float cv=d.y+.08; vec2 q=d.xz/cv; float n=texture(tNoise,q*.045+uTime*.0006).r*.62+texture(tNoise,q*vec2(.13,.05)+.3-uTime*.0009).g*.38;
  float cl=smoothstep(.52,.78,n)*smoothstep(.02,.22,d.y)*.75; vec3 cc=mix(uZen*1.6+uOpp*.35,uGlow*.55+uHor*.7,pow(az,2.)*exp(-y*1.6)+.12); c=mix(c,cc,cl);
  c+=aurora(d)*(1.-cl*.6);
  if(d.y<0.){ vec3 g=mix(uOpp,uHor,.5)*.75+uZen*.45; c=mix(c,g,smoothstep(0.,-.10,d.y)); }
  return mix(vec3(1.22,1.235,1.26),c,uFx[4]);
}`;
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Sky {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene;
    this.rt = new THREE.WebGLRenderTarget(1536, 768, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    this.rt.texture.mapping = THREE.EquirectangularReflectionMapping; this.rt.texture.wrapS = THREE.RepeatWrapping; U.tSky.value = this.rt.texture;
    const V3 = () => ({ value: new THREE.Vector3() });
    this.u = { ...U, uZen: V3(), uHor: V3(), uGlow: V3(), uOpp: V3(), uSunD: { value: new THREE.Vector3(0, 0, 1) }, uAur: { value: 0 }, uStars: { value: 0 }, uMoon: { value: new THREE.Vector3() }, uDisc: { value: 1 } };
    delete this.u.tSky; this.fsq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)),
      new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FS, fragmentShader: GLSL + FRAG_SKY + `varying vec2 vUv; void main(){ float a=(vUv.x-.5)*6.2831853, e=(vUv.y-.5)*3.14159265; gl_FragColor=vec4(skyRad(vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a))),1.); }`, depthTest: false, depthWrite: false }));
    this.fsq.frustumCulled = false; this.s2 = new THREE.Scene(); this.s2.add(this.fsq); this.cam = new THREE.Camera();
    // domo visible: panorama + sol, luna y estrellas a resolución completa
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      uniforms: { ...this.u, tSky: U.tSky }, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: GLSL + `uniform sampler2D tSky; uniform vec3 uSunD,uMoon,uGlow; uniform float uStars,uDisc; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); vec3 c=texture(tSky,dirToEq(d)).rgb;
        float s=dot(d,uSunD); c+=uFx[4]*uDisc*smoothstep(.99985,.99993,s)*vec3(60.,30.,12.)*smoothstep(-.02,.02,d.y);
        float m=dot(d,uMoon); vec3 mt=normalize(cross(uMoon,vec3(0.,1.,0.))); float cr=texture(tNoise,vec2(dot(d,mt),d.y)*9.).r; c+=uFx[4]*uStars*(smoothstep(.99988,.99993,m)*vec3(3.,3.3,3.8)*(.55+cr*.7)+pow(max(m,0.),900.)*.10*vec3(.6,.75,1.));
        if(uStars>.01&&d.y>0.){ vec3 a=abs(d); vec2 q=a.y>max(a.x,a.z)?d.xz/a.y:(a.x>a.z?vec2(d.z,d.y)/a.x+7.:vec2(d.x,d.y)/a.z+19.); q*=95.; vec2 id=floor(q),f=fract(q)-.5; float h=hash12(id);
          if(h>.90){ vec2 o=vec2(hash12(id+3.1),hash12(id+9.7))-.5; float b=pow((h-.90)*10.,5.)*3.+.25; float tw=.75+.25*sin(uTime*(2.+h*5.)+h*90.); c+=uFx[4]*uStars*b*tw*smoothstep(.11,.0,length(f-o*.7))*mix(vec3(.75,.85,1.),vec3(1.,.88,.75),hash12(id+1.))*smoothstep(.02,.25,d.y); } }
        gl_FragColor=vec4(c,1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new SunLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.camera.far = 170; sh.camera.near = 0.5; sh.mapSize.set(2048, 2048); sh.radius = 2.4; sh.bias = -0.0006; sh.normalBias = 0.05; scene.add(this.sun);
    this.pm = new THREE.PMREMGenerator(renderer); this.env = null; this.lastT = -9; this.lastFx = -1; this.n = 0;
    this.az = 2.35; // el sol se pone detrás del lago
  }
  update(t, dt, force) {
    const s = evalSky(t), el = s.el * Math.PI / 180, u = this.u;
    u.uZen.value.fromArray(s.zen); u.uHor.value.fromArray(s.hor); u.uGlow.value.fromArray(s.glow); u.uOpp.value.fromArray(s.opp); u.uAur.value = s.au; u.uStars.value = s.st;
    u.uSunD.value.set(Math.cos(el) * Math.cos(this.az), Math.sin(el), Math.cos(el) * Math.sin(this.az));
    u.uMoon.value.set(-0.62, 0.52, -0.58).normalize();
    const night = s.el < -1.2, L = this.sun.position; night ? L.copy(u.uMoon.value) : L.copy(u.uSunD.value).setY(Math.max(u.uSunD.value.y, 0.055)).normalize();
    const cross = clamp(Math.abs(s.el + 1.2) / 2.2); // el relevo sol -> luna pasa por cero
    const fx = U.uFx.value[4]; this.sun.color.setRGB(lerp(1, s.sun[0], fx), lerp(1, s.sun[1], fx), lerp(1, s.sun[2], fx)); this.sun.intensity = lerp(2.6, s.I * cross, fx); this.sun.shadow.intensity = U.uFx.value[5];
    U.uSunDir.value.copy(L); U.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);
    if ((this.n++ & 1) === 0 || force) { this.r.setRenderTarget(this.rt); this.r.render(this.s2, this.cam); this.r.setRenderTarget(null); }
    if (force || Math.abs(t - this.lastT) > 0.012 || Math.abs(fx - this.lastFx) > 0.08 || (fx !== this.lastFx && (fx === 0 || fx === 1))) { this.lastT = t; this.lastFx = fx; this.env = this.pm.fromEquirectangular(this.rt.texture, this.env || null); this.scene.environment = this.env.texture; }
    return s;
  }
}
