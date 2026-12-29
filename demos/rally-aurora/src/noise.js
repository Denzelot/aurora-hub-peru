// Ruido procedural con semilla fija: el mismo mundo en cada partida.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const P = new Uint8Array(512), G = [];
{
  const r = rng(20261228), p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; G.push(Math.cos(a), Math.sin(a)); }
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// Perlin 2D en [-1, 1]. `per` lo hace repetible (texturas sin costura).
export function noise2(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const m = (v) => ((v % per) + per) % per & 255;
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
  const g = (a, b, dx, dy) => { const h = P[P[a] + b] * 2; return G[h] * dx + G[h + 1] * dy; };
  const u = fade(xf), v = fade(yf);
  const a = g(x0, y0, xf, yf), b = g(x1, y0, xf - 1, yf), c = g(x0, y1, xf, yf - 1), d = g(x1, y1, xf - 1, yf - 1);
  return (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v) * 1.5;
}
export function fbm(x, y, oct = 5, per = 256, gain = 0.5) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x + i * 17.3 * (per === 256 ? 1 : 0), y, per); n += a; x *= 2; y *= 2; if (per !== 256) per *= 2; a *= gain; }
  return s / n;
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
