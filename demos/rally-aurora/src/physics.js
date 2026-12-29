// Dinámica del auto a 400 Hz: cuerpo rígido, suspensión por rueda, neumáticos con
// deslizamiento combinado (Pacejka), motor turbo, caja de 6 y tracción total con diferenciales.
import { clamp, lerp, smooth } from './noise.js';

const DT = 1 / 400, G = 9.81;
export const WHEEL_R = 0.325;
export const HUBS = [[0.79, 1.29], [-0.79, 1.29], [0.79, -1.31], [-0.79, -1.31]]; // [x izquierda, z adelante]
const COM_Y = 0.46;

export const DEFAULT_TUNE = { engine: 1, tyres: 1, diff: 0.55, ride: 0, stiff: 1, brake: 0.62, final: 1, aero: 1, steer: 1 };
const GEARS = [3.15, 2.25, 1.68, 1.32, 1.07, 0.89], FINAL = 4.3;
const TORQUE = [[800, 120], [1500, 190], [2500, 340], [3500, 440], [4500, 455], [5500, 425], [6500, 370], [7400, 290], [8000, 0]];
const torqueAt = (rpm) => { for (let i = 1; i < TORQUE.length; i++) if (rpm < TORQUE[i][0]) { const a = TORQUE[i - 1], b = TORQUE[i]; return lerp(a[1], b[1], clamp((rpm - a[0]) / (b[0] - a[0]))); } return 0; };
const C = 1.45, B = Math.tan(Math.PI / (2 * C));
const magic = (r) => Math.sin(C * Math.atan(B * r));

const rot = (q, x, y, z, o) => { // o = q * v
  const ix = q[3] * x + q[1] * z - q[2] * y, iy = q[3] * y + q[2] * x - q[0] * z, iz = q[3] * z + q[0] * y - q[1] * x, iw = -q[0] * x - q[1] * y - q[2] * z;
  o[0] = ix * q[3] - iw * q[0] - iy * q[2] + iz * q[1]; o[1] = iy * q[3] - iw * q[1] - iz * q[0] + ix * q[2]; o[2] = iz * q[3] - iw * q[2] - ix * q[1] + iy * q[0]; return o;
};
const HULL = [[0.8, 0.2, 1.95], [-0.8, 0.2, 1.95], [0.8, 0.2, -1.85], [-0.8, 0.2, -1.85], [0.55, 1.36, 0.1], [-0.55, 1.36, 0.1], [0.55, 1.34, -1.3], [-0.55, 1.34, -1.3], [0.84, 0.75, 1.5], [-0.84, 0.75, 1.5], [0.84, 0.75, -1.6], [-0.84, 0.75, -1.6], [0, 0.17, 0.6], [0, 0.17, -0.7]];

export class Car {
  constructor(world) {
    this.w = world; this.tune = { ...DEFAULT_TUNE }; this.auto = true; this.assist = true;
    this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.om = [0, 0, 0];
    this.wheels = HUBS.map(([x, z], i) => ({ x, z, front: i < 2, om: 0, ang: 0, c: 0.08, cPrev: 0.08, Fz: 0, sx: 0, sy: 0, slip: 0, ground: false, cp: [0, 0, 0], n: [0, 1, 0], ice: 0, soft: 0, vx: 0, vy: 0, steer: 0, y: 0 }));
    this.input = { thr: 0, brk: 0, steer: 0, hand: 0 };
    this.steer = 0; this.rpm = 1100; this.gear = 1; this.shiftT = 0; this.shiftCool = 0; this.boost = 0; this.clutch = 0;
    this.F = [0, 0, 0]; this.T = [0, 0, 0]; this.up = [0, 1, 0]; this.fw = [0, 0, 1]; this.lf = [1, 0, 0];
    this.acc = 0; this.hits = []; this.near = []; this.nt = 0; this.speed = 0; this.vf = 0; this.vl = 0; this.air = 0; this.events = [];
    this._a = [0, 0, 0]; this._b = [0, 0, 0]; this.g = [0, 0, 0];
  }
  place(i, lateral = 0) {
    const S = this.w.S, n = S.n; i = ((i % n) + n) % n;
    const x = S.x[i] + S.tz[i] * lateral, z = S.z[i] - S.tx[i] * lateral, yaw = Math.atan2(S.tx[i], S.tz[i]);
    const slope = Math.atan2(S.y[(i + 3) % n] - S.y[(i + n - 3) % n], 6 * S.step);
    this.p = [x, this.w.height(x, z) + COM_Y + 0.03, z];
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(-slope / 2), sp = Math.sin(-slope / 2);
    this.q = [cy * sp, sy * cp, -sy * sp, cy * cp]; this.v = [0, 0, 0]; this.om = [0, 0, 0];
    for (const w of this.wheels) { w.om = 0; w.c = w.cPrev = 0.08; } this.gear = 1; this.rpm = 1100; this.boost = 0; this.steer = 0; this.basis();
  }
  basis() { rot(this.q, 1, 0, 0, this.lf); rot(this.q, 0, 1, 0, this.up); rot(this.q, 0, 0, 1, this.fw); }
  force(fx, fy, fz, x, y, z) { // en coordenadas del mundo, aplicada en el punto (x,y,z)
    const rx = x - this.p[0], ry = y - this.p[1], rz = z - this.p[2], F = this.F, T = this.T;
    F[0] += fx; F[1] += fy; F[2] += fz; T[0] += ry * fz - rz * fy; T[1] += rz * fx - rx * fz; T[2] += rx * fy - ry * fx;
  }
  velAt(x, y, z, o) {
    const rx = x - this.p[0], ry = y - this.p[1], rz = z - this.p[2], w = this.om, v = this.v;
    o[0] = v[0] + w[1] * rz - w[2] * ry; o[1] = v[1] + w[2] * rx - w[0] * rz; o[2] = v[2] + w[0] * ry - w[1] * rx; return o;
  }
  shift(d) { const g = clamp(this.gear + d, -1, 6); if (g !== this.gear && this.shiftCool <= 0) { this.gear = g === 0 ? (d > 0 ? 1 : -1) : g; this.shiftT = 0.11; this.shiftCool = 0.28; this.events.push(d > 0 ? 'up' : 'down'); } }
  update(dt) {
    this.acc = Math.min(this.acc + dt, 0.08); const v0 = this.v.slice(); let n = 0;
    while (this.acc >= DT) { this.step(DT); this.acc -= DT; n++; }
    if (n) for (let i = 0; i < 3; i++) this.g[i] = lerp(this.g[i], (this.v[i] - v0[i]) / (n * DT), 0.2);
  }
  step(dt) {
    const { w: W, tune: tn, up, fw, lf, F, T, v, p, input } = this, M = 1230;
    this.basis(); F[0] = F[2] = 0; F[1] = -M * G; T[0] = T[1] = T[2] = 0;
    const vf = v[0] * fw[0] + v[1] * fw[1] + v[2] * fw[2], vl = v[0] * lf[0] + v[1] * lf[1] + v[2] * lf[2], sp = Math.hypot(v[0], v[1], v[2]);
    this.speed = sp; this.vf = vf; this.vl = vl;

    // --- mandos: en automático, freno parado = marcha atrás
    let thr = input.thr, brk = input.brk;
    if (this.auto) {
      if (this.gear > 0 && brk > 0.1 && thr < 0.1 && vf < 0.8) this.gear = -1;
      else if (this.gear < 0 && thr > 0.1 && vf > -1.5) this.gear = 1;
      if (this.gear < 0) [thr, brk] = [brk, thr];
    }
    // --- dirección, con ayuda de contravolante
    const vFront = Math.atan2(vl + this.om[1] * 1.29 * up[1], Math.max(Math.abs(vf), 3)) * smooth(3, 9, vf);
    const lim = (this.assist ? lerp(0.58, 0.13, smooth(3, 36, sp)) : lerp(0.60, 0.15, smooth(4, 48, sp))) * tn.steer;
    const target = clamp(input.steer * lim + (this.assist ? 0.72 : 0.35) * vFront, -0.66, 0.66);
    this.steer += clamp(target - this.steer, -4.2 * dt, 4.2 * dt);

    // --- motor y caja
    this.shiftT -= dt; this.shiftCool -= dt;
    const drive = (this.wheels[0].om + this.wheels[1].om) * 0.25 + (this.wheels[2].om + this.wheels[3].om) * 0.25;
    const ratio = (this.gear > 0 ? GEARS[this.gear - 1] : this.gear < 0 ? -3.0 : 0) * FINAL * tn.final;
    const wantRpm = Math.abs(drive * ratio) * 9.549;
    if (this.auto && this.gear > 0 && this.shiftCool <= 0) {
      const roadRpm = Math.max(wantRpm, Math.abs(vf) / WHEEL_R * ratio * 9.549);
      if (wantRpm > 6900 && this.gear < 6 && vf > 4) this.shift(1);
      else if (this.gear > 1 && roadRpm * GEARS[this.gear - 2] / GEARS[this.gear - 1] < (thr > 0.6 ? 5700 : 4300)) this.shift(-1);
    }
    let we = this.rpm / 9.549;
    this.boost += (thr * smooth(2000, 4200, this.rpm) - this.boost) * dt * (thr > this.boost ? 3.2 : 7);
    const cut = this.shiftT > 0 || this.rpm > 7600, Te0 = torqueAt(this.rpm) * (0.62 + 0.38 * this.boost) * tn.engine;
    // control de tracción suave en modo asistido
    let tc = 1; if (this.assist) { const ms = Math.max(...this.wheels.map((k) => k.sx)); tc = 1 - 0.55 * smooth(0.35, 0.95, ms) * smooth(2, 8, sp); }
    const Te = (cut ? 0 : Te0 * thr * tc) - (12 + this.rpm * 0.0085) * (1 - thr) + (this.rpm < 1050 ? 60 * (1 - thr) : 0);
    const wg = drive * ratio, engage = this.shiftT > 0 || ratio === 0 || input.hand > 0.3 ? 0 : 1;
    const cap = engage * (Math.abs(wantRpm) < 3300 ? lerp(60, 480, thr) * smooth(900, 2600, this.rpm + thr * 700) : 720);
    const Tc = clamp((we - wg) * 26, -cap, cap); this.clutch = Tc;
    we = Math.max(we + dt * (Te - Tc) / 0.16, 85); this.rpm = Math.min(we * 9.549, 7950);
    const Tdrive = Tc * ratio * 0.92;
    const wF = (this.wheels[0].om + this.wheels[1].om) / 2, wR = (this.wheels[2].om + this.wheels[3].om) / 2;
    const lk = tn.diff * 260, cen = clamp((wF - wR) * lk * 0.8, -900, 900) * (input.hand > 0.3 ? 0 : 1);
    const dF = clamp((this.wheels[0].om - this.wheels[1].om) * lk * 0.35, -420, 420), dR = clamp((this.wheels[2].om - this.wheels[3].om) * lk * 0.6, -620, 620);
    const Tw = [Tdrive * 0.225 - cen / 2 - dF, Tdrive * 0.225 - cen / 2 + dF, Tdrive * 0.275 + cen / 2 - dR, Tdrive * 0.275 + cen / 2 + dR];

    // --- ruedas
    const kF = 41000 * tn.stiff, kR = 38000 * tn.stiff, a = this._a, b = this._b, droop = WHEEL_R - 0.08 + tn.ride * -1; let grounded = 0;
    for (const k of this.wheels) {
      rot(this.q, k.x, droop - COM_Y, k.z, a);
      const ax = p[0] + a[0], ay = p[1] + a[1], az = p[2] + a[2], e = 0.35;
      const gy = W.height(ax, az), nx0 = W.height(ax - e, az) - W.height(ax + e, az), nz0 = W.height(ax, az - e) - W.height(ax, az + e), nl = Math.hypot(nx0, 2 * e, nz0), n = k.n;
      n[0] = nx0 / nl; n[1] = 2 * e / nl; n[2] = nz0 / nl;
      const sf = W.surface(ax, az), nu = n[0] * up[0] + n[1] * up[1] + n[2] * up[2];
      k.ice = sf.ice; k.soft = sf.soft; k.lake = sf.lake;
      const mu = sf.mu * (this.assist ? 1.10 : 1) * lerp(1, tn.tyres, 1) * lerp(1, 1.12, sf.ice * (tn.tyres > 1.05 ? 1 : 0)), dragS = sf.drag;
      const bump = 0.012 * (Math.sin(ax * 3.1 + az * 1.7) * Math.sin(az * 2.3 - ax * 1.1)) * (1 - sf.ice), sink = sf.soft * 0.05;
      const s = nu > 0.25 ? (WHEEL_R + bump - sink - ((ay - gy) * n[1])) / nu : 0;
      k.c = clamp(s, 0, 0.235); const rate = clamp((k.c - k.cPrev) / dt, -4, 4); k.cPrev = k.c;
      k.y = droop + k.c;
      const st = k.front ? this.steer * (1 + (k.x * this.steer > 0 ? 0.1 : -0.06)) : 0; k.steer = st;
      k.ground = s > 0;
      let Fx = 0, Fy = 0, R = WHEEL_R;
      if (k.ground) {
        grounded++;
        const mate = this.wheels[this.wheels.indexOf(k) ^ 1], arb = (k.front ? 11000 : 15000) * (k.c - mate.c);
        let Fz = (k.front ? kF : kR) * k.c + (rate > 0 ? 3000 : 4300) * Math.sqrt(tn.stiff) * rate + arb + 260000 * Math.max(0, k.c - 0.18);
        Fz = clamp(Fz, 0, 26000); k.Fz = Fz;
        const cx = ax + up[0] * k.c - n[0] * R, cy = ay + up[1] * k.c - n[1] * R, cz = az + up[2] * k.c - n[2] * R;
        k.cp[0] = cx; k.cp[1] = gy; k.cp[2] = cz;
        // ejes de la huella de contacto
        const cs = Math.cos(st), sn = Math.sin(st);
        let fx = fw[0] * cs + lf[0] * sn, fy = fw[1] * cs + lf[1] * sn, fz = fw[2] * cs + lf[2] * sn;
        const d = fx * n[0] + fy * n[1] + fz * n[2]; fx -= d * n[0]; fy -= d * n[1]; fz -= d * n[2]; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
        const sx_ = n[1] * fz - n[2] * fy, sy_ = n[2] * fx - n[0] * fz, sz_ = n[0] * fy - n[1] * fx;
        this.velAt(cx, cy, cz, b);
        const vx = b[0] * fx + b[1] * fy + b[2] * fz, vy = b[0] * sx_ + b[1] * sy_ + b[2] * sz_; k.vx = vx; k.vy = vy;
        const den = Math.max(Math.abs(vx), 2.6), load = 1 - 0.07 * (Fz / 3000 - 1), D = mu * Fz * clamp(load, 0.7, 1.15);
        const px = 0.13, py = 0.19; // pico de agarre: ancho, como en nieve
        const sx = (k.om * R - vx) / den, sy = -vy / den, rx = sx / px, ry = sy / py, rho = Math.hypot(rx, ry) + 1e-6, mf = D * magic(rho) / rho;
        Fx = mf * rx; Fy = mf * ry * (k.front ? 1 : 1.05);
        k.sx = Math.abs(sx); k.sy = Math.abs(sy); k.slip = rho;
        const K = mf / px * R / den; // rigidez secante: integra el giro de la rueda de forma implícita
        const bk = this.assist && vx > 3 ? brk * (1 - 0.85 * smooth(0.10, 0.26, -sx)) * (1 - 0.25 * smooth(0.04, 0.16, Math.abs(vFront))) : brk; // ABS
        this.spin(k, Tw[this.wheels.indexOf(k)], bk, input.hand, tn.brake, Fx * R, K * R, dt);
        const sx2 = (k.om * R - vx) / den; Fx = clamp(mf * sx2 / px, -D, D);
        Fx -= Math.sign(vx) * Math.min(Math.abs(vx) * 2, 1) * dragS * Fz * (1 + Math.abs(vx) * 0.018 * k.soft);
        this.force(fx * Fx + sx_ * Fy + n[0] * Fz, fy * Fx + sy_ * Fy + n[1] * Fz, fz * Fx + sz_ * Fy + n[2] * Fz, cx, cy + 0.04, cz);
      } else { k.Fz = 0; k.sx = k.sy = k.slip = 0; this.spin(k, Tw[this.wheels.indexOf(k)], brk, input.hand, tn.brake, 0, 0, dt); }
      k.ang = (k.ang + k.om * dt) % (Math.PI * 200);
    }
    this.air = grounded ? 0 : this.air + dt; this.grounded = grounded;

    // --- ayuda de estabilidad: frena el giro que sobra respecto del que pide el volante (el freno de mano la suelta)
    if (this.assist && grounded > 1 && input.hand < 0.3 && vf > 4) {
      const yaw = this.om[0] * up[0] + this.om[1] * up[1] + this.om[2] * up[2], cap = 0.62 * G / vf, want = clamp(vf * (this.steer - 0.35 * vFront) / 2.6, -cap, cap), er = yaw - want, tq = clamp(-er * 4300 * smooth(4, 12, vf), -4300, 4300);
      for (let i = 0; i < 3; i++) T[i] += up[i] * tq;
    }
    // --- aerodinámica
    const q = 0.5 * 1.25 * sp, cd = 0.95 + 0.25 * tn.aero;
    F[0] -= v[0] * q * cd; F[1] -= v[1] * q * cd; F[2] -= v[2] * q * cd;
    const dn = 0.5 * 1.25 * vf * vf * 1.25 * tn.aero; this.force(-up[0] * dn, -up[1] * dn, -up[2] * dn, p[0] - fw[0] * 0.12, p[1], p[2] - fw[2] * 0.12);
    if (!grounded) { T[0] -= this.om[0] * 900; T[2] -= this.om[2] * 900; }

    // --- carrocería contra el terreno
    for (const h of HULL) {
      rot(this.q, h[0], h[1] - COM_Y, h[2], a); const x = p[0] + a[0], y = p[1] + a[1], z = p[2] + a[2], pen = W.height(x, z) - y;
      if (pen > 0) {
        this.velAt(x, y, z, b); const Fn = clamp(75000 * pen - 5200 * b[1], 0, 60000), l = Math.hypot(b[0], b[2]) + 0.2;
        this.force(-b[0] / l * Fn * 0.35, Fn, -b[2] / l * Fn * 0.35, x, y, z);
        if (Fn > 9000 && b[1] < -1.2) this.hits.push({ v: Math.min(-b[1], 8) * 0.5, x, y, z, soft: true });
      }
    }
    // --- integración
    for (let i = 0; i < 3; i++) v[i] += F[i] / M * dt;
    const Ix = 1750, Iy = 1900, Iz = 560;
    const l = T[0] * lf[0] + T[1] * lf[1] + T[2] * lf[2], u = T[0] * up[0] + T[1] * up[1] + T[2] * up[2], f = T[0] * fw[0] + T[1] * fw[1] + T[2] * fw[2];
    for (let i = 0; i < 3; i++) this.om[i] = (this.om[i] + (lf[i] * l / Ix + up[i] * u / Iy + fw[i] * f / Iz) * dt) * (1 - 0.35 * dt);
    this.trees(dt);
    for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
    const o = this.om, Q = this.q, h = dt / 2, [x, y, z, w] = Q;
    Q[0] += h * (o[0] * w + o[1] * z - o[2] * y); Q[1] += h * (o[1] * w + o[2] * x - o[0] * z); Q[2] += h * (o[2] * w + o[0] * y - o[1] * x); Q[3] += h * (-o[0] * x - o[1] * y - o[2] * z);
    const ql = Math.hypot(...Q); for (let i = 0; i < 4; i++) Q[i] /= ql;
    if (sp < 0.25 && thr < 0.05 && grounded > 2) for (let i = 0; i < 3; i++) { v[i] *= 1 - 8 * dt; this.om[i] *= 1 - 8 * dt; }
  }
  spin(k, Td, brk, hand, bias, Trd, K, dt) {
    const I = 1.25, Tb = brk * 3600 * (k.front ? bias : 1 - bias) + (k.front ? 0 : hand * 3200);
    let om = (k.om + dt * (Td - Trd + K * k.om) / I) / (1 + dt * K / I); // implícito
    const db = dt * Tb / I / (1 + dt * K / I); k.om = Math.abs(om) <= db ? 0 : om - Math.sign(om) * db;
  }
  trees(dt) { // caja del auto contra troncos y obstáculos (cilindros)
    if ((this.nt -= dt) <= 0) { this.w.near(this.p[0], this.p[2], this.near); this.nt = 0.04; }
    const { p, lf, fw, v, om } = this;
    for (const t of this.near) {
      const dx = t.x - p[0], dz = t.z - p[2]; if (dx * dx + dz * dz > 9) continue;
      const lx = dx * lf[0] + dz * lf[2], lz = dx * fw[0] + dz * fw[2], hx = 0.88, z0 = -1.95, z1 = 2.05, cx = clamp(lx, -hx, hx), cz = clamp(lz, z0, z1);
      let nx = cx - lx, nz = cz - lz, d = Math.hypot(nx, nz), pen;
      if (d > t.r) continue;
      if (d < 1e-4) { const a = [hx - lx, lx + hx, z1 - lz, lz - z0], m = a.indexOf(Math.min(...a)); nx = m === 0 ? -1 : m === 1 ? 1 : 0; nz = m === 2 ? -1 : m === 3 ? 1 : 0; pen = t.r + a[m]; } else { nx /= d; nz /= d; pen = t.r - d; }
      const wx = nx * lf[0] + nz * fw[0], wz = nx * lf[2] + nz * fw[2], rx = cx * lf[0] + cz * fw[0], rz = cx * lf[2] + cz * fw[2];
      const px = v[0] + om[1] * rz, pz = v[2] - om[1] * rx, vn = px * wx + pz * wz; p[0] += wx * pen * 0.5; p[2] += wz * pen * 0.5;
      if (vn >= 0) continue;
      const rn = rz * wx - rx * wz, inv = 1 / 1230 + rn * rn / 1900, j = -1.18 * vn / inv;
      let tx = px - vn * wx, tz = pz - vn * wz; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; const jt = -Math.min(0.32 * j, tl / inv * 0.6);
      v[0] += (wx * j + tx * jt) / 1230; v[2] += (wz * j + tz * jt) / 1230; om[1] += (rn * j + (rz * tx - rx * tz) * jt) / 1900;
      this.hits.push({ v: -vn, x: p[0] + rx, y: p[1], z: p[2] + rz, tree: t });
    }
  }
}

// Piloto automático: sigue la línea y frena según la curvatura que viene.
export function autopilot(car, skill = 1) {
  const S = car.w.S, n = S.n, i = car.w.nearest(car.p[0], car.p[2]), sp = Math.max(car.vf, 0), look = Math.round(6 + sp * 0.52), j = (i + look) % n;
  let kk = 0; for (let a = 4; a < 40; a += 4) kk += S.k[(j + a) % n]; kk /= 9;
  const off = clamp(kk * 60, -1.7, 1.7), tx = S.x[j] + S.tz[j] * off - car.p[0], tz = S.z[j] - S.tx[j] * off - car.p[2];
  const lx = tx * car.lf[0] + tz * car.lf[2], lz = tx * car.fw[0] + tz * car.fw[2], ang = Math.atan2(lx, Math.max(lz, 0.1));
  let vmax = 47 * skill;
  for (let d = 0; d < 120; d += 3) { const q = (i + d) % n, x = S.x[q], z = S.z[q], mu = 0.50 * (car.w.terrainY(x, z) < 0 ? 0.52 : 1) * car.tune.tyres; vmax = Math.min(vmax, Math.sqrt(mu * 9.8 * skill / Math.max(Math.abs(S.k[q]), 1e-4) + 2 * mu * 6.5 * d)); if (car.w.crests.some((c) => Math.abs(c - i) < 45)) vmax = Math.min(vmax, 27 * skill); }
  const e = vmax - sp, inp = car.input; inp.steer = clamp(ang * 2.4, -1, 1); inp.thr = clamp(e * 0.45 + 0.12, 0, 1) * (1 - 0.45 * Math.abs(inp.steer) * smooth(8, 18, sp)); inp.brk = e < -1 ? clamp(-e * 0.22, 0, 0.9) : 0; inp.hand = 0;
  return i;
}
