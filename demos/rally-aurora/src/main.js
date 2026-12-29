import * as THREE from 'three';
import { buildWorld, ROAD_HW } from './world.js';
import { Car, autopilot, DEFAULT_TUNE } from './physics.js';
import { U, FX, makeNoiseTextures } from './shared.js';
import { fbm, lerp, clamp, smooth } from './noise.js';
import { Sky } from './sky.js';
import { Terrain, makeMountains } from './terrain.js';
import { Tracks } from './tracks.js';
import { Forest } from './forest.js';
import { Lake } from './lake.js';
import { Particles, PU } from './particles.js';
import { CarView, loadCarBin } from './car.js';
import { loadImg } from './livery.js';
import { Props } from './props.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { UI, save, load } from './ui.js';

const $ = (id) => document.getElementById(id), tick = () => new Promise((r) => setTimeout(r, 0));
const step = async (m, p) => { $('loadMsg').textContent = m; $('loadBar').style.width = p + '%'; await tick(); await tick(); };
const Q = { baja: { px: 0.7e6, aa: 0, sh: 1024, tr: 2048 }, media: { px: 1.1e6, aa: 2, sh: 1536, tr: 2048 }, alta: { px: 1.5e6, aa: 2, sh: 2048, tr: 4096 }, ultra: { px: 2.8e6, aa: 4, sh: 3072, tr: 4096 } };

export const LAYERS = [['Ruido procedural', 'El papel blanco se vuelve nieve.'], ['Mapas de normales', 'Las huellas quedan marcadas.'], ['Mapa de rugosidad', 'El hielo brilla. El caucho, no.'], ['Oclusión ambiental', 'Sombra bajo los árboles.'], ['Cielo HDRI', 'Cae la tarde.'], ['Sombras suaves', 'El bosque se posa en la ruta.'], ['Reflexión planar', 'El lago es un espejo.'], ['Luz bajo la superficie', 'La nieve brilla por dentro.'], ['Partículas', 'Nieve en cada rueda.'], ['Luz volumétrica', 'Los faros tienen haz.'], ['Desenfoque de movimiento', 'Ahora sí se siente rápido.'], ['Etalonaje', 'Un juego se vuelve película.']];

const EK = [[1640, 0.10], [1660, 0.16], [1890, 0.36], [2180, 0.43], [2300, 0.74], [2485, 0.90]];
export const EVE = (i) => { for (let k = 0; k < EK.length - 1; k++) if (i < EK[k + 1][0]) return lerp(EK[k][1], EK[k + 1][1], clamp((i - EK[k][0]) / (EK[k + 1][0] - EK[k][0]))); return 0.9; };
class Game {
  async init() {
    this.opt = { q: 'alta', auto: true, assist: true, vol: 0.7, voice: true, film: false, ...load('opt') }; this.look = { paint: 'noche', rims: '#f2f5f8', num: '51', neon: '#2cf5c8', pod: true, wing: true, ...load('look') }; this.tune = { ...DEFAULT_TUNE, ...load('tune') };
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, 0.2, 4000); this.fr = new THREE.Frustum(); this.m4 = new THREE.Matrix4();
    await step('Generando ruido y nieve…', 10); makeNoiseTextures();
    await step('Trazando la ruta y el relieve…', 25); this.W = buildWorld();
    await step('Modelando el auto…', 38); const [geo, iso, h0, h1] = await Promise.all([loadCarBin('assets/car.json'), ...['aurora-isotipo', 'aurora-hub-horizontal-fondo-oscuro', 'aurora-hub-horizontal-fondo-claro'].map((n) => loadImg(`assets/${n}.svg`))]); try { await Promise.race([Promise.all(['700 40px "Space Grotesk"', '500 40px "JetBrains Mono"'].map((f) => document.fonts.load(f))), new Promise((k) => setTimeout(k, 2500))]); } catch { /* fuentes del sistema */ }
    const logos = { iso, hor: [h0, h1] };
    await step('Decorando con Aurora Hub…', 52); this.cv = new CarView(this.scene, geo, logos); this.cv.setLook(this.look); this.props = new Props(this.scene, this.W, logos);
    await step('Extendiendo la nieve…', 64); this.sky = new Sky(r, this.scene); this.terrain = new Terrain(this.scene, this.W); makeMountains(this.scene, fbm);
    await step('Plantando el bosque…', 78); this.forest = new Forest(r, this.scene, this.W); this.lake = new Lake(this.scene); this.parts = new Particles(this.scene); this.lake.hidden = [this.parts.mesh, this.parts.fall];
    this.tracks = new Tracks(r, Math.min(Q[this.opt.q].tr, r.capabilities.maxTextureSize)); this.post = new Post(r); this.car = new Car(this.W); this.snd = new Sound(); this.applyOpt();
    this.keys = {}; this.menuA = 5.2; this.t = 0.86; this.evening = 0.86; this.camMode = 0; this.cPos = new THREE.Vector3(); this.cLook = new THREE.Vector3(); this.shake = 0; this.cut = true; this.fade = 0; this.lapT = 0; this.paused = false; this.scale = 1; this.ft = []; this.best = load('best');
    this.ui = new UI(this); this.bind(); this.resize(); window.addEventListener('resize', () => this.resize());
    await step('Encendiendo la aurora…', 92); this.setState('menu'); this.last = performance.now(); this.frame(1 / 60); await tick(); this.frame(1 / 60); $('loadBar').style.width = '100%';
    const loop = (n) => { requestAnimationFrame(loop); const dt = Math.min((n - this.last) / 1000, 0.1); this.last = n; if (dt > 0 && !this.manual) this.frame(dt, true); }; requestAnimationFrame(loop);
  }
  applyOpt() { const q = Q[this.opt.q]; this.car.auto = this.opt.auto; this.car.assist = this.opt.assist; for (const [l, n] of [[this.sky.sun, q.sh], [this.cv.spot, q.sh > 1024 ? 1024 : 512]]) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; } this.snd.set('vol', this.opt.vol); this.snd.set('voice', this.opt.voice); document.body.classList.toggle('film', this.opt.film); this.scale = 1; if (this.ui) this.resize(); }
  resize() { const w = innerWidth, h = innerHeight, q = Q[this.opt.q], dpr = Math.min(devicePixelRatio || 1, 2), W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.cam.aspect = w / h; const s = Math.min(1, Math.sqrt(q.px / (W * H))) * this.scale; this.post.size(W, H, s, q.aa); this.lake.rt.setSize(Math.max(2, this.post.W >> 1), Math.max(2, this.post.H >> 1)); this.cut = true; }
  // ---------- estados
  setState(s) {
    this.state = s; document.body.dataset.state = s; document.body.classList.remove('paper'); this.ui?.onState(s); this.cut = true; const S = this.W.S; if (s !== 'making') U.uFx.value.fill(1); this.manualFx = false;
    if (s === 'menu' || s === 'garage') { if (!this.parked) { this.lakeI = S.x.findIndex((_, i) => this.W.lakeAt(S.x[i], S.z[i]) < -24); this.car.tune = { ...this.tune }; this.car.place(this.lakeI + 46, 0); this.car.q = [0, Math.sin(1.05), 0, Math.cos(1.05)]; this.car.basis(); this.parked = true; this.tracks.clear(); U.uSnowCar.value = 0.25; } this.evening = this.t = s === 'garage' ? 0.42 : 0.87; this.lapT = 0; } else this.parked = false;
    $('gl').focus({ preventScroll: true });
  }
  trans(fn) { $('fade').classList.add('on'); setTimeout(() => { fn(); $('fade').classList.remove('on'); }, 360); }
  race() { this.snd.start(); this.trans(() => { this.car.tune = { ...this.tune }; this.car.place(2); this.car.auto = this.opt.auto; this.props.reset(); this.tracks.clear(); this.lapT = 0; this.pen = 0; this.prog = 0; this.lastI = 2; this.sp = []; this.noteI = 0; this.cd = 3.6; this.cdN = 4; this.wrong = 0; this.setPaused(false); this.t = this.evening = 0.05; U.uSnowCar.value = 0; this.camInit = true; this.setState('count'); }); }
  making() { this.snd.start(); this.trans(() => { this.setState('making'); this.mk = { s: -2 }; U.uFx.value.fill(0); this.car.tune = { ...DEFAULT_TUNE, tyres: 1.1 }; this.car.auto = true; this.car.place(1110); this.props.reset(); this.tracks.clear(); this.camInit = true; this.t = this.evening = 0.10; U.uSnowCar.value = 0; this.mkStart = 1110; }); }
  setPaused(p) { this.paused = p; $('pause').hidden = !p; if (p) $('pGo').focus(); else $('gl').focus({ preventScroll: true }); }
  finish() {
    const T = this.lapT + this.pen, prev = this.best, rec = !prev || T < prev.t; if (rec) { this.best = { t: T, sp: this.sp.slice() }; save('best', this.best); } this.setState('finish'); this.ui.finish(T, this.sp, this.pen, prev, rec); this.snd.beep(rec ? 1046 : 784, 0.4); this.snd.say(rec ? 'Meta. Nuevo récord.' : 'Meta.');
  }
  recover(pen = true) { const c = this.car, i = this.W.nearest(c.p[0], c.p[2]); c.place(i); if (pen && this.state === 'race') { this.pen += 5; this.ui.msg('+5 s por volver a la ruta'); } this.camInit = true; this.cut = true; }
  // ---------- mandos
  bind() {
    const map = { KeyW: 'thr', ArrowUp: 'thr', KeyS: 'brk', ArrowDown: 'brk', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand' };
    addEventListener('keydown', (e) => { if (/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const race = this.state === 'race' || this.state === 'count'; if (map[e.code] && race) { this.keys[map[e.code]] = 1; e.preventDefault(); } if (e.repeat) return;
      if (e.code === 'Escape') { if (race) this.setPaused(!this.paused); else if (this.state === 'making') this.trans(() => this.setState('menu')); } if (e.code === 'KeyC' && race) { this.camMode = (this.camMode + 1) % 4; this.camInit = true; this.cut = true; this.ui.msg(['Persecución', 'Capó', 'Lejana', 'Televisión'][this.camMode]); } if (e.code === 'KeyR' && this.state === 'race' && !this.paused) this.recover(); if (e.code === 'KeyE') this.car.shift(1); if (e.code === 'KeyQ') this.car.shift(-1); if (e.code === 'KeyH') document.body.classList.toggle('nohud'); if (e.code === 'KeyL') this.ui.toggleLayers(); });
    addEventListener('keyup', (e) => { if (map[e.code]) this.keys[map[e.code]] = 0; }); addEventListener('blur', () => { this.keys = {}; if (this.state === 'race' && !this.paused) this.setPaused(true); });
    document.querySelectorAll('#touch button[data-k]').forEach((b) => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.keys[k] = 1; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => (this.keys[k] = 0)); }); if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
  }
  readInput(dt) {
    const k = this.keys, i = this.car.input; let st = (k.left ? 1 : 0) - (k.right ? 1 : 0), th = k.thr ? 1 : 0, br = k.brk ? 1 : 0, hd = k.hand ? 1 : 0, an = false; const gp = navigator.getGamepads?.()?.[0];
    if (gp) { const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.09) { st = -Math.sign(ax) * Math.pow((Math.abs(ax) - 0.09) / 0.91, 1.5); an = true; } th = Math.max(th, gp.buttons[7]?.value || 0); br = Math.max(br, gp.buttons[6]?.value || 0); hd = Math.max(hd, gp.buttons[0]?.value || 0); const p = (n) => gp.buttons[n]?.pressed; this.gpP ||= {}; for (const [n, f] of [[5, () => this.car.shift(1)], [4, () => this.car.shift(-1)], [3, () => this.recover()], [9, () => this.setPaused(!this.paused)]]) { if (p(n) && !this.gpP[n]) f(); this.gpP[n] = p(n); } }
    const rt = an ? 14 : st === 0 ? 6.5 : Math.sign(st) !== Math.sign(i.steer) ? 9 : 3.6; i.steer += clamp(st - i.steer, -rt * dt, rt * dt); i.thr += clamp(th - i.thr, -9 * dt, 5 * dt); i.brk += clamp(br - i.brk, -10 * dt, 6 * dt); i.hand = hd;
  }
  // ---------- un cuadro
  frame(dt, measure) {
    const c = this.car, st = this.state, S = this.W.S, live = !this.paused; const sdt = live ? dt : 0; U.uTime.value = (U.uTime.value + sdt) % 3600; this.r.info.reset();
    if (st === 'race' && live) { this.readInput(dt); this.lapT += dt; } else if (st === 'count' && live) { this.readInput(dt); this.cd -= dt; const n = Math.ceil(this.cd - 0.6); if (n !== this.cdN) { this.cdN = n; $('count').textContent = n > 0 && n < 4 ? n : ''; if (n > 0) this.snd.beep(520, 0.12); } const th = c.input.thr; this.hold = true; c.input.thr = c.input.brk = 0; c.rpm += (900 + th * 4300 - c.rpm) * dt * 5; if (this.cd <= 0.6) { this.setState('race'); this.snd.beep(1040, 0.5); $('count').textContent = '¡Ya!'; setTimeout(() => { $('count').textContent = ''; }, 700); this.hold = false; c.input.thr = th; } }
    else if (st === 'making') this.makingStep(dt); else if (st === 'finish') { c.input.thr = 0; const i = autopilot(c, 0.5); void i; c.input.thr = Math.min(c.input.thr, 0.3); } else if (live) { c.input.thr = c.input.steer = c.input.brk = 0; this.hold = true; }
    if (st === 'making' || st === 'finish' || st === 'race') this.hold = false;
    if (live) { const hx = c.p[0], hz = c.p[2], rp = c.rpm; if (this.hold) c.input.hand = 1; c.update(sdt); if (this.hold) { c.p[0] = hx; c.p[2] = hz; c.v[0] = c.v[2] = 0; c.om[1] = 0; c.speed = 0; c.vf = 0; c.rpm = st === 'count' ? rp : 900; for (const k of c.wheels) { k.om = 0; k.slip = 0; } } if (st === 'race') this.progress(dt); }
    if (c.up[1] < 0.15 && c.speed < 1.5) { this.upT = (this.upT || 0) + dt; if (this.upT > 1.6) { this.upT = 0; this.recover(); } } else this.upT = 0;
    // hora del día
    const want = st === 'race' || st === 'count' ? 0.05 + 0.90 * smooth(0, 1, clamp(this.prog / S.n)) : this.evening; this.t += clamp(want - this.t, -dt * 0.2, dt * 0.02 + (st === 'making' ? dt * 0.05 : 0)); if (this.opt.hour >= 0 && st === 'race') this.t = this.opt.hour;
    const sky = this.sky.update(this.t, dt, this.cut), night = smooth(0.35, 0.75, this.t), headF = st === 'making' ? U.uFx.value[9] : 1, head = sky.head * headF * (st === 'garage' ? 0.35 : 1);
    this.cv.dark = night; this.cv.update(c, Math.max(dt, 1e-3), head); this.props.update(c, dt, night, (p, v) => { this.parts.burst(p.x, p.y + 0.3, p.z, 10, 0.6, 0.4); this.snd.hit(3 + v * 0.1, false); this.shake = Math.max(this.shake, 0.2); });
    for (const h of c.hits) { const v = h.v; if (v > 1) { this.parts.burst(h.x, h.y + (h.tree ? 0.8 : 0), h.z, Math.min(60, v * 6), 0.4 + v * 0.06, 1.2); this.snd.hit(v, h.tree); this.shake = Math.max(this.shake, Math.min(1, v / 9)); if (h.tree && v > 3) this.parts.burst(h.tree.x || h.x, (h.tree.y || h.y) + 4, h.tree.z || h.z, 60, 0.25, 3.5); } } c.hits.length = 0;
    if (live && st !== 'menu' && st !== 'garage') { this.parts.update(c, sdt, 1); U.uSnowCar.value = Math.min(0.46, U.uSnowCar.value + c.speed * sdt * 0.00020); }
    if (live) this.tracks.update(c); this.camera(dt); const cam = this.cam; cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.parts.fu.uCv.value.copy(this.camV || (this.camV = new THREE.Vector3())); this.parts.fu.uAmt.value = 0.55;
    const am = sky.zen.map((v, i) => (v * 0.55 + sky.hor[i] * 0.45) * 0.62); PU.uAmb.value.setRGB(...am); const p = this.cv.spot.getWorldPosition(PU.uBeamP.value); void p; PU.uBeamD.value.fromArray(c.fw).addScaledVector(new THREE.Vector3(...c.up), -0.05).normalize(); PU.uBeamI.value = head * 2.6; PU.uTailP.value.set(c.p[0] - c.fw[0] * 2.3, c.p[1] + 0.35, c.p[2] - c.fw[2] * 2.3); PU.uTailI.value = U.uTail.value * 0.32;
    // --- dibujo
    this.terrain.update(cam, this.fr); this.forest.update(cam, this.fr); const sh = this.cv.spot.shadow; sh.autoUpdate = head > 0.02 || !sh.map; this.cv.lod(true, true); this.lake.render(this.r, this.scene, cam, this.fr); const near = st === 'menu' || st === 'garage' || st === 'making'; this.cv.lod(!near, false);
    this.r.shadowMap.needsUpdate = true; this.r.setRenderTarget(this.post.scene); this.r.clear(); this.r.render(this.scene, cam);
    this.post.run(cam, this.cv, c, this.sky, Math.max(dt, 1e-3), { ex: sky.ex, fog: sky.fog, speed: clamp((c.speed - 12) / 32), fade: 0, cut: this.cut }); this.cut = false;
    this.snd.update(c, live && (st === 'race' || st === 'count' || st === 'making')); this.ui.hud(c, dt);
    if (measure && live && document.visibilityState === 'visible') this.adapt(dt);
  }
  adapt(dt) { if (dt > 0.095) return; this.ft.push(dt); if (this.ft.length < 90) return; const a = this.ft.slice().sort((x, y) => x - y)[45]; this.ft.length = 0; this.fps = 1 / a; if (a > 0.0215 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.09); this.resize(); } }
  progress(dt) {
    const c = this.car, S = this.W.S, i = this.W.nearest(c.p[0], c.p[2]); let d = i - this.lastI; if (d < -S.n / 2) d += S.n; if (d > S.n / 2) d -= S.n; if (Math.abs(d) < 60) this.prog += d; this.lastI = i; const spl = this.props.splits;
    for (let k = this.sp.length; k < 2; k++) if (this.prog + 2 >= spl[k]) { this.sp.push(this.lapT + this.pen); const b = this.best?.sp?.[k]; this.ui.delta(b != null ? this.lapT + this.pen - b : null); this.snd.beep(880, 0.1); }
    if (this.prog >= S.n + this.props.start - 2) { this.finish(); return; }
    const N = this.W.notes; while (this.noteI < N.length && N[this.noteI].end < this.prog + 2) this.noteI++; const n = N[this.noteI], look = 45 + c.speed * 2.6; if (n && n.at - this.prog - 2 < look) { if (this.saidN !== this.noteI || this.lapT < 1) { this.saidN = this.noteI; this.snd.say(this.ui.noteText(n, true)); } this.ui.note(n, Math.max(0, n.at - this.prog - 2)); } else this.ui.note(null);
    if (d < 0 && c.speed > 4) this.wrong += 1; else this.wrong = 0; if (this.wrong > 60) this.ui.msg('Vas en sentido contrario'); if (this.W.roadD(c.p[0], c.p[2]) > 55) this.recover();
    this.stuck = c.speed < 1.2 && this.lapT > 4 ? (this.stuck || 0) + dt : 0; if (this.stuck > 1.5) { if (document.body.classList.contains('touch')) { if (this.stuck > 3) { this.stuck = 0; this.recover(); } } else this.ui.msg('Pulsa R para volver a la ruta'); }
  }
  makingStep(dt) {
    const c = this.car, S = this.W.S, i = autopilot(c, 0.92), f = U.uFx.value, M = this.mk, at = [1110, 1195, 1310, 1425, 1535, 1640, 1745, 1890, 2075, 2180, 2290, 2395, 2485, 2620, 2880];
    let s = 0; while (s < 14 && i >= at[s + 1]) s++; if (i < 1000) s = 14; if (c.speed < 1.5) { this.stk = (this.stk || 0) + dt; if (this.stk > 4) { this.stk = 0; this.recover(false); } } else this.stk = 0;
    // 0 papel · 1–10 capas 0–9 · 11 «queda un auto» · 12–13 capas 10–11
    if (s !== M.s) { M.s = s; if (s >= 14) { this.trans(() => this.setState('menu')); M.s = 99; return; } const L = s === 0 ? ['Papel en blanco', 'Un terreno, un auto y nada más.'] : s <= 10 ? LAYERS[s - 1] : s === 11 ? ['Queda un auto', 'Pero no se siente rápido.'] : LAYERS[s - 2]; const n = s === 0 ? 0 : s <= 10 ? s : s === 11 ? 10 : s - 1; this.ui.caption(n, ...L); }
    if (M.s === 99) return; const on = (k) => s >= (k <= 9 ? k + 1 : k + 2); if (!this.manualFx) for (let k = 0; k < 12; k++) f[k] = clamp(f[k] + (on(k) ? 1 : -1) * dt / 1.1); document.body.classList.toggle('paper', s <= 4 && f[4] < 0.5); this.evening = EVE(i); this.prog = i;
  }
  // ---------- cámaras
  camera(dt) {
    const c = this.car, cam = this.cam, st = this.state, p = new THREE.Vector3(...c.p), T = U.uTime.value, W = this.W; let pos, look, fov = 58; const old = cam.position.clone(); this.shake *= Math.exp(-dt * 5);
    if (st === 'menu') { const a = this.menuA + Math.sin(T * 0.07) * 0.22, w = innerWidth / innerHeight > 1.2; pos = p.clone().add(new THREE.Vector3(Math.cos(a) * 6.1, 0.42 + 0.12 * Math.sin(T * 0.1), Math.sin(a) * 6.1)); look = p.clone().add(new THREE.Vector3(0, w ? 0.95 : 0.7, 0)); const rt = new THREE.Vector3().subVectors(look, pos).cross(new THREE.Vector3(0, 1, 0)).normalize(); if (w) look.addScaledVector(rt, -1.05 - 0.5 * Math.min(1, innerWidth / innerHeight - 1)); fov = 46; }
    else if (st === 'garage') { const a = this.ui.orbit; pos = p.clone().add(new THREE.Vector3(Math.cos(a) * 5.6, 0.75 + this.ui.tilt, Math.sin(a) * 5.6)); look = p.clone().add(new THREE.Vector3(0, 0.22, 0)); if (innerWidth > 900) { const rt = new THREE.Vector3().subVectors(look, pos).cross(new THREE.Vector3(0, 1, 0)).normalize(); look.addScaledVector(rt, 1.05); } fov = 42; }
    else {
      let mode = this.camMode; if (st === 'making' || st === 'finish') mode = 5; const f = new THREE.Vector3(...c.fw), u = new THREE.Vector3(...c.up), v = new THREE.Vector3(...c.v), sp = c.speed;
      if (mode === 1) { pos = p.clone().addScaledVector(u, 0.90).addScaledVector(f, 0.50); look = pos.clone().addScaledVector(f, 10).addScaledVector(u, -0.75); fov = 62 + sp * 0.28; cam.up.lerp(u, 0.6).normalize(); }
      else if (mode === 3) { const S = W.S, i = W.nearest(c.p[0], c.p[2]), k = Math.floor(i / 70) * 70 + 42; if (this.tvK !== k) { this.tvK = k; this.cut = true; } const s = (k / 70) % 2 ? 1 : -1, j = k % S.n, x = S.x[j] + S.tz[j] * s * (ROAD_HW + 2.4), z = S.z[j] - S.tx[j] * s * (ROAD_HW + 2.4); pos = new THREE.Vector3(x, W.height(x, z) + 1.3 + ((k * 7) % 5) * 0.5, z); look = p.clone().addScaledVector(v, 0.05); fov = clamp(62 - pos.distanceTo(p) * 0.85, 17, 62); cam.up.set(0, 1, 0); }
      else {
        const far = mode === 2, h = new THREE.Vector3(f.x, 0, f.z).normalize(); if (sp > 3 && c.vf > 0) h.lerp(new THREE.Vector3(v.x, 0, v.z).normalize(), 0.48).normalize(); if (this.camInit) { this.dir = h.clone(); this.camY = p.y; } this.dir.lerp(h, 1 - Math.exp(-dt * 5.2)).normalize(); this.camY = lerp(this.camY, p.y, 1 - Math.exp(-dt * 9)); let D = (far ? 8.6 : 5.7) + sp * 0.022, H = far ? 2.7 : 1.62, side = 0; let dir = this.dir;
        if (mode === 5) { const k = st === 'making' ? this.mk.s : 14; const shots = { 0: [0.9, 5.4, 0.75], 1: [2.5, 5.6, 0.85], 2: [0.35, 4.9, 1.25], 3: [2.65, 4.6, 0.62], 4: [0.15, 6.2, 1.7], 5: [2.8, 7.0, 0.7], 6: [0.25, 7.2, 2.0], 7: [2.05, 6.8, 0.7], 8: [2.45, 5.2, 0.6], 9: [2.62, 6.6, 0.95], 10: [2.55, 7.4, 1.0], 11: [0, 5.7, 1.62], 12: [1.12, 5.5, 0.72], 13: [2.35, 5.6, 0.65], 14: [2.5, 8.2, 1.5] }, a = shots[k] || [1.2, 6, 1.2]; if (this.shotK !== k) { this.shotK = k; this.shotA = a.slice(); this.shot0 = T; this.cut = true; } const w = a[0] + (T - this.shot0) * 0.035; dir = this.dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), w); if (st === 'making' && k === 8) dir = U.uSunDir.value.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35); D = a[1]; H = a[2]; }
        pos = p.clone().setY(this.camY).addScaledVector(dir, -D); pos.y += H - 0.3; look = p.clone().setY(lerp(p.y, this.camY, 0.5)).addScaledVector(mode === 5 ? f : this.dir, mode === 5 ? 0.2 : 3.2); look.y += mode === 5 ? 0.35 : 0.62; fov = mode === 5 ? 50 : 57 + sp * 0.46; void side; const g = W.height(pos.x, pos.z) + 0.45; if (pos.y < g) pos.y = g; cam.up.set(0, 1, 0); this.camInit = false;
      }
      const bump = (c.grounded ? 1 : 0.2) * Math.min(sp / 45, 1) ** 1.5 * 0.018 + this.shake * 0.16; pos.x += Math.sin(T * 47) * bump; pos.y += Math.sin(T * 59 + 1) * bump; look.y += Math.sin(T * 41) * bump * 2.2;
    }
    if (st === 'menu' || st === 'garage') cam.up.set(0, 1, 0); cam.position.copy(pos); cam.lookAt(look); if (Math.abs(cam.fov - fov) > 0.01 || this.cut) { cam.fov = this.cut ? fov : lerp(cam.fov, fov, 1 - Math.exp(-dt * 6)); } cam.updateProjectionMatrix(); this.camV ||= new THREE.Vector3(); if (!this.cut) this.camV.subVectors(pos, old).divideScalar(Math.max(dt, 1e-3)); else this.camV.set(0, 0, 0);
  }
}
const g = new Game(); window.__rally = g; window.__U = U; window.__THREE = THREE;
g.init().catch((e) => { console.error(e); $('loadMsg').textContent = /WebGL/i.test(String(e)) ? 'Este navegador no pudo iniciar WebGL 2. Activa la aceleración por hardware y recarga.' : 'No se pudo cargar el juego: ' + e.message; });
