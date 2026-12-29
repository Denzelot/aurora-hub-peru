// El mundo sin gráficos: trazado, alturas, superficies y árboles. Lo comparten la física y el render.
import { noise2, fbm, rng, clamp, lerp, smooth } from './noise.js';

export const HALF = 640, CELL = 1.25, N = 1025, ROAD_HW = 4.3, ICE_Y = 0;

const CP = [[-120, -330], [0, -348], [120, -322], [232, -346], [335, -300], [385, -205], [335, -128], [262, -92], [262, -18],
  [345, 30], [432, 95], [418, 190], [335, 205], [262, 262], [205, 345], [95, 372], [12, 322], [-28, 236], [-92, 138], [-140, 20],
  [-196, -92], [-286, -138], [-352, -72], [-440, -112], [-462, -215], [-392, -292], [-300, -262], [-215, -306]];

export function lakeSD(x, z) { // distancia con signo a la orilla: negativo = dentro del lago
  const a = Math.atan2(z, x), r = Math.hypot(x, z);
  return r - (182 + 20 * Math.sin(a * 2 + 0.6) + 13 * Math.sin(a * 3 - 1.1) + 7 * Math.sin(a * 7) + 9 * noise2(x * 0.02, z * 0.02));
}

function buildSpline() {
  const n = CP.length, raw = [];
  const at = (i) => CP[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let k = 0; k < 160; k++) {
      const t = lerp(t1, t2, k / 160), q = [0, 0];
      for (let c = 0; c < 2; c++) {
        const A1 = ((t1 - t) * p0[c] + (t - t0) * p1[c]) / (t1 - t0), A2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1), A3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
        const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        q[c] = ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
      }
      raw.push(q);
    }
  }
  // remuestreo a paso constante (~1 m)
  let len = 0; const cum = [0];
  for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(len); }
  const M = Math.round(len), S = { n: M, len, step: len / M, x: new Float32Array(M), z: new Float32Array(M), tx: new Float32Array(M), tz: new Float32Array(M), k: new Float32Array(M), y: new Float32Array(M) };
  let j = 0;
  for (let i = 0; i < M; i++) {
    const s = i * S.step; while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length];
    S.x[i] = lerp(a[0], b[0], f); S.z[i] = lerp(a[1], b[1], f);
  }
  for (let pass = 0; pass < 22; pass++) { // suaviza la curvatura
    const x = S.x.slice(), z = S.z.slice();
    for (let i = 0; i < M; i++) { const a = (i + M - 1) % M, b = (i + 1) % M; S.x[i] = (x[a] + 2 * x[i] + x[b]) / 4; S.z[i] = (z[a] + 2 * z[i] + z[b]) / 4; }
  }
  for (let i = 0; i < M; i++) {
    const a = (i + M - 3) % M, b = (i + 3) % M, dx = S.x[b] - S.x[a], dz = S.z[b] - S.z[a], l = Math.hypot(dx, dz);
    S.tx[i] = dx / l; S.tz[i] = dz / l;
  }
  for (let i = 0; i < M; i++) { // curvatura con signo: + gira a la izquierda (eje X = izquierda del auto)
    const a = (i + M - 5) % M, b = (i + 5) % M;
    S.k[i] = Math.asin(clamp(S.tz[a] * S.tx[b] - S.tx[a] * S.tz[b], -1, 1)) / (10 * S.step);
  }
  return S;
}

const baseHeight = (x, z) => {
  const sd = lakeSD(x, z);
  if (sd < 0) return Math.max(-5, sd * 0.22);
  const far = Math.max(Math.abs(x), Math.abs(z));
  const hills = fbm(x * 0.0042 + 3.1, z * 0.0042 - 7.7, 5) * 34 * smooth(0, 190, sd);
  const m = smooth(450, 660, far + noise2(x * 0.01, z * 0.01) * 40);
  const h = Math.min(sd * 0.055, 11) + hills + 0.5 * noise2(x * 0.05, z * 0.05) * smooth(0, 30, sd);
  const lo = Math.min(sd * 0.05, 1.2); // nunca por debajo del hielo fuera del lago
  return (h > lo + 1 ? h : lo + Math.exp(h - lo - 1)) + m * (70 + 55 * Math.abs(fbm(x * 0.006, z * 0.006, 4)));
};

export function buildWorld() {
  const S = buildSpline(), M = S.n;
  // --- perfil de altura de la ruta
  const raw = new Float32Array(M), tmp = new Float32Array(M);
  for (let i = 0; i < M; i++) raw[i] = Math.max(0, baseHeight(S.x[i], S.z[i]));
  const W = 45, w = Array.from({ length: 2 * W + 1 }, (_, i) => Math.exp(-(((i - W) / 20) ** 2) / 2)), ws = w.reduce((a, b) => a + b);
  for (let i = 0; i < M; i++) { let s = 0; for (let k = -W; k <= W; k++) s += raw[(i + k + M) % M] * w[k + W]; tmp[i] = s / ws; }
  // los saltos van en las zonas más rectas (y nunca sobre el lago)
  const straight = Array.from({ length: M }, (_, i) => { let s = 0; for (let k = -50; k <= 85; k += 3) { const j = (i + k + M) % M; s = Math.max(s, Math.abs(S.k[j])); if (lakeSD(S.x[j], S.z[j]) < 25) s = 1; } return s; });
  const crests = [];
  for (const i of straight.map((v, i) => i).filter((i) => i > 130 && i < M - 60).sort((a, b) => straight[a] - straight[b])) { if (crests.length < 3 && crests.every((c) => Math.abs(c - i) > 420)) crests.push(i); }
  for (let i = 0; i < M; i++) {
    let h = tmp[i] * smooth(0, 34, lakeSD(S.x[i], S.z[i]));
    for (const c of crests) { let d = Math.abs(i - c); d = Math.min(d, M - d) * S.step; h += 1.5 * Math.exp(-((d / 11) ** 2)); }
    S.y[i] = h;
  }
  // --- campo de distancia a la ruta
  const H = new Float32Array(N * N), RD = new Float32Array(N * N).fill(60), RI = new Uint16Array(N * N), side = new Float32Array(N * N);
  const R = 30, rc = Math.ceil(R / CELL);
  for (let i = 0; i < M; i++) {
    const cx = Math.round((S.x[i] + HALF) / CELL), cz = Math.round((S.z[i] + HALF) / CELL);
    for (let gz = Math.max(0, cz - rc); gz <= Math.min(N - 1, cz + rc); gz++) for (let gx = Math.max(0, cx - rc); gx <= Math.min(N - 1, cx + rc); gx++) {
      const dx = gx * CELL - HALF - S.x[i], dz = gz * CELL - HALF - S.z[i], d = Math.hypot(dx, dz), id = gz * N + gx;
      if (d < RD[id]) { RD[id] = d; RI[id] = i; side[id] = dx * S.tz[i] - dz * S.tx[i]; }
    }
  }
  const ice = new Float32Array(N * N), lake = new Float32Array(N * N);
  for (let gz = 0; gz < N; gz++) for (let gx = 0; gx < N; gx++) {
    const id = gz * N + gx, x = gx * CELL - HALF, z = gz * CELL - HALF, sd = lakeSD(x, z), d = RD[id];
    let h = baseHeight(x, z); lake[id] = sd;
    if (d < R && sd > -1) {
      const i = RI[id], bank = clamp(S.k[i] * 1.1, -0.045, 0.045);
      const road = S.y[i] - clamp(side[id], -6, 6) * bank;
      const t = smooth(ROAD_HW + 1.6, 19, d);
      const berm = 0.5 * smooth(ROAD_HW - 0.3, ROAD_HW + 1.4, d) * (1 - smooth(ROAD_HW + 2.2, ROAD_HW + 5.5, d)) * smooth(-1, 10, sd) * (0.75 + 0.5 * noise2(x * 0.12, z * 0.12));
      h = lerp(road, h, t) + berm;
      h = Math.max(h, sd > 0 ? 0.02 : h);
    }
    H[id] = h;
    ice[id] = smooth(0.30, 0.46, noise2(x * 0.055 + 40, z * 0.055) + 0.3 * noise2(x * 0.2, z * 0.2)) * (1 - smooth(ROAD_HW - 0.6, ROAD_HW + 0.4, d));
  }

  const sampler = (A) => (x, z) => {
    const fx = clamp((x + HALF) / CELL, 0, N - 1.001), fz = clamp((z + HALF) / CELL, 0, N - 1.001), ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, i = iz * N + ix;
    return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + N] * (1 - u) + A[i + N + 1] * u) * v;
  };
  const terrainY = sampler(H), roadD = sampler(RD), iceAt = sampler(ice), lakeAt = sampler(lake);
  const height = (x, z) => Math.max(terrainY(x, z), ICE_Y);
  const nearest = (x, z) => {
    const ix = clamp(Math.round((x + HALF) / CELL), 0, N - 1), iz = clamp(Math.round((z + HALF) / CELL), 0, N - 1), id = iz * N + ix;
    if (RD[id] < 40) return RI[id];
    let b = 0, bd = 1e9; for (let i = 0; i < M; i += 6) { const d = (S.x[i] - x) ** 2 + (S.z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b;
  };
  // tipo de suelo bajo una rueda
  const surf = { mu: 0, drag: 0, ice: 0, soft: 0, lake: false };
  const surface = (x, z) => {
    const d = roadD(x, z), onLake = terrainY(x, z) < ICE_Y - 0.004;
    const ic = onLake ? 1 : iceAt(x, z), soft = onLake ? 0 : smooth(ROAD_HW - 0.5, ROAD_HW + 1.2, d);
    surf.mu = lerp(lerp(0.80, 0.50, soft), onLake ? 0.42 : 0.40, ic); surf.drag = 0.016 + 0.13 * soft; surf.ice = ic; surf.soft = soft; surf.lake = onLake;
    return surf;
  };

  // --- bosque
  const rnd = rng(77), trees = [], SP = 7.2, hash = new Map(), HC = 12;
  for (let gz = -HALF + 12; gz < HALF - 12; gz += SP) for (let gx = -HALF + 12; gx < HALF - 12; gx += SP) {
    const x = gx + (rnd() - 0.5) * SP * 0.95, z = gz + (rnd() - 0.5) * SP * 0.95, r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
    const sd = lakeAt(x, z), d = roadD(x, z);
    if (sd < 4 || d < ROAD_HW + 3.4 + r1 * 1.8) continue;
    const dens = 0.52 + 0.75 * fbm(x * 0.011 + 9, z * 0.011, 3) + 0.22 * (1 - smooth(8, 30, d));
    if (r2 > dens) continue;
    const y = terrainY(x, z), slope = Math.hypot(terrainY(x + 2, z) - y, terrainY(x, z + 2) - y) / 2;
    if (slope > 0.95) continue;
    const s = lerp(0.55, 1.35, r3 ** 1.4);
    const t = { x, y: y - 0.15, z, s, r: 0.17 + 0.17 * s, rot: r4 * 6.283, v: Math.floor(r1 * 997) % 3 };
    const k = Math.floor(x / HC) * 4096 + Math.floor(z / HC); (hash.get(k) || hash.set(k, []).get(k)).push(t); trees.push(t);
  }
  const statics = []; // obstáculos rígidos extra (patas del arco, cabañas)
  const near = (x, z, out) => {
    out.length = 0; const cx = Math.floor(x / HC), cz = Math.floor(z / HC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = hash.get((cx + a) * 4096 + cz + b); if (l) out.push(...l); }
    for (const s of statics) if (Math.abs(s.x - x) < 12 && Math.abs(s.z - z) < 12) out.push(s);
    return out;
  };
  // --- notas del copiloto
  const notes = []; let i = 0;
  while (i < M) {
    if (Math.abs(S.k[i]) > 0.0085) {
      const sg = Math.sign(S.k[i]), a = i; let mx = 0, ang = 0;
      while (i < M && Math.sign(S.k[i]) === sg && Math.abs(S.k[i]) > 0.006) { mx = Math.max(mx, Math.abs(S.k[i])); ang += Math.abs(S.k[i]) * S.step; i++; }
      if (ang > 0.22) { const r = 1 / mx; notes.push({ at: a, end: i, dir: sg > 0 ? 'izq' : 'der', grade: r < 18 ? 1 : r < 28 ? 2 : r < 42 ? 3 : r < 62 ? 4 : r < 88 ? 5 : 6, r, long: ang > 1.35 }); }
    } else i++;
  }
  for (const c of crests) notes.push({ at: c - 14, end: c + 8, dir: 'salto', grade: 0 });
  for (let k = 1; k < M; k++) { const a = lakeSD(S.x[k - 1], S.z[k - 1]) < -1, b = lakeSD(S.x[k], S.z[k]) < -1; if (b && !a) notes.push({ at: k, end: k + 40, dir: 'hielo', grade: 0 }); }
  notes.sort((a, b) => a.at - b.at);
  return { S, H, RD, ice, lake, height, terrainY, roadD, iceAt, lakeAt, nearest, surface, trees, near, statics, notes, crests };
}
