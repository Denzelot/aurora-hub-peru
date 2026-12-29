// Decoración: se pinta en metros sobre cinco vistas del auto (izquierda, derecha, techo, frente, cola).
import * as THREE from 'three';
export const PAINTS = {
  noche: { name: 'Aurora noche', base: '#0a1020', ink: '#ffffff', deco: 1, num: '#ffffff', numInk: '#0a1020' },
  nieve: { name: 'Blanco nieve', base: '#e9eef4', ink: '#0a1020', deco: 1, num: '#0a1020', numInk: '#ffffff' },
  menta: { name: 'Menta', base: '#19d9b0', ink: '#04130f', deco: 0.9, num: '#ffffff', numInk: '#04130f' },
  violeta: { name: 'Violeta', base: '#4b35d6', ink: '#ffffff', deco: 1, num: '#ffffff', numInk: '#1c1160' },
  magenta: { name: 'Magenta', base: '#e23a8c', ink: '#ffffff', deco: 1, num: '#ffffff', numInk: '#4a0a2a' },
};
const RAMP = [[0, '#66f7e8'], [0.22, '#12eef0'], [0.4, '#2a8efd'], [0.55, '#4f62fc'], [0.68, '#9b62fb'], [0.84, '#ff6fd0'], [1, '#ff8fd8']];
const W = 2048, RH = 1024;
export const loadImg = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

export class Livery {
  constructor(logos) {
    this.logos = logos; const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = RH * 4; return c; };
    this.c = mk(); this.p = mk(); const t = (c, s) => { const x = new THREE.CanvasTexture(c); x.flipY = false; x.colorSpace = s; x.anisotropy = 8; return x; };
    this.color = t(this.c, THREE.SRGBColorSpace); this.props = t(this.p, THREE.NoColorSpace);
  }
  paint(id, num = '51') {
    const P = PAINTS[id] || PAINTS.noche, g = this.c.getContext('2d'), q = this.p.getContext('2d'); this.P = P;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = P.base; g.fillRect(0, 0, W, RH * 4); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = 'rgb(80,0,0)'; q.fillRect(0, 0, W, RH * 4); // R rugosidad, G vidrio, B emisión
    for (const side of [0, 1]) this.side(g, q, side, P, num); this.top(g, q, P, num); this.front(g, q, P); this.rear(g, q, P, num); this.color.needsUpdate = this.props.needsUpdate = true;
  }
  view(row, x0, w, fx, fy) { // lienzo en metros: devuelve ayudas de dibujo
    const self = this; return (g) => ({
      g, clip() { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(x0, row * RH, w, RH); g.clip(); }, end() { g.restore(); },
      X: fx, Y: fy,
      path(pts, close = true) { g.beginPath(); pts.forEach((p, i) => (p.length === 6 ? g.bezierCurveTo(fx(p[0]), fy(p[1]), fx(p[2]), fy(p[3]), fx(p[4]), fy(p[5])) : i ? g.lineTo(fx(p[0]), fy(p[1])) : g.moveTo(fx(p[0]), fy(p[1])))); if (close) g.closePath(); },
      at(a, b, fn, rot = 0) { const kx = Math.abs(fx(1) - fx(0)), ky = Math.abs(fy(1) - fy(0)); g.save(); g.translate(fx(a), fy(b)); g.scale(kx, ky); g.rotate(rot); fn(g); g.restore(); },
      text(s, a, b, h, col, al = 'center', wgt = 700, font = 'Space Grotesk', rot = 0, sp = 0) { this.at(a, b, () => { g.scale(0.01, 0.01); g.font = `${wgt} ${h * 100}px "${font}", sans-serif`; g.letterSpacing = `${sp * 100}px`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); }, rot); },
      img(im, a, b, h) { const w = h * im.width / im.height; this.at(a, b, () => g.drawImage(im, -w / 2, -h / 2, w, h)); },
      line(pts, col, lw = 0.006) { const kx = Math.abs(fx(1) - fx(0)); this.path(pts, false); g.lineJoin = 'round'; g.lineWidth = lw * kx; g.strokeStyle = col; g.stroke(); }, self,
    });
  }
  ribbon(v, pts, alpha, g0, g1) { const { g, X } = v, k = g.createLinearGradient(X(g0), 0, X(g1), 0); RAMP.forEach(([o, c]) => k.addColorStop(o, c)); g.globalAlpha = alpha; g.fillStyle = k; v.path(pts); g.fill(); g.globalAlpha = 1; }
  side(g, q, s, P, num) {
    const fx = s ? (z) => (z + 2.15) / 4.3 * W : (z) => (2.15 - z) / 4.3 * W, fy = (y) => s * RH + (1.55 - y) / 1.55 * RH, V = this.view(s, 0, W, fx, fy), v = V(g), p = V(q), dir = s ? 1 : -1; v.clip(); p.clip();
    // cintas de aurora: nacen en la rueda delantera y suben hacia el alerón
    this.ribbon(v, [[2.1, 0.62], [1.3, 0.88, 0.8, 0.30, 0.1, 0.36], [-0.7, 0.42, -1.2, 0.80, -2.15, 1.10], [-2.15, 0.78], [-1.3, 0.55, -0.8, 0.16, 0.1, 0.16], [0.9, 0.16, 1.4, 0.60, 2.1, 0.40]], P.deco, 2.0, -2.1);
    this.ribbon(v, [[2.1, 0.70], [1.4, 0.96, 0.9, 0.46, 0.1, 0.50], [-0.8, 0.55, -1.2, 0.98, -2.15, 1.30], [-2.15, 1.20], [-1.2, 0.90, -0.8, 0.47, 0.1, 0.44], [0.9, 0.40, 1.4, 0.88, 2.1, 0.66]], P.deco * 0.55, 2.0, -2.1);
    g.save(); g.globalAlpha = 0.5; g.shadowColor = '#fff'; g.shadowBlur = 14; v.line([[2.1, 0.64], [1.3, 0.90, 0.8, 0.32, 0.1, 0.38], [-0.7, 0.44, -1.2, 0.82, -2.15, 1.12]], '#fff', 0.007); g.restore();
    // vidrios
    const glass = (pts) => { for (const h of [v, p]) { h.path(pts); h.g.fillStyle = h === v ? '#070b12' : 'rgb(8,255,0)'; h.g.fill(); } }, trim = (pts) => { v.path(pts); g.fillStyle = '#05070b'; g.fill(); p.path(pts); q.fillStyle = 'rgb(120,120,0)'; q.fill(); };
    trim([[0.83, 0.945], [0.60, 1.10], [0.24, 1.292], [-0.10, 1.345], [-0.55, 1.36], [-1.0, 1.35], [-1.30, 1.30], [-1.52, 1.0], [-1.45, 0.955]]);
    glass([[0.74, 0.965], [0.56, 1.09], [0.22, 1.272], [-0.10, 1.322], [-0.30, 1.334], [-0.30, 0.965]]); glass([[-0.36, 0.965], [-0.36, 1.336], [-0.80, 1.336], [-1.0, 1.328], [-1.24, 1.282], [-1.36, 1.10], [-1.40, 0.970]]);
    v.text('AURORA HUB', -0.82, 1.02, 0.055, '#ffffff', 'center', 700, 'Space Grotesk', 0, 0.006); v.text('LIMA · PERÚ', 0.16, 1.01, 0.036, '#9fe', 'center', 500, 'JetBrains Mono', 0, 0.004);
    // juntas de paneles
    const L = (pts) => { v.line(pts, 'rgba(0,0,0,.85)', 0.0075); const o = pts.map((a) => a.map((n, i) => (i % 2 ? n - 0.007 : n))); v.line(o, 'rgba(255,255,255,.13)', 0.003); p.line(pts, 'rgb(220,0,0)', 0.007); };
    L([[0.80, 0.93], [0.76, 0.60, 0.74, 0.34, 0.66, 0.27], [-0.20, 0.255], [-0.34, 0.30, -0.36, 0.60, -0.33, 0.945]]); L([[-0.33, 0.945], [0.80, 0.93]]); L([[1.62, 0.82], [1.72, 0.60], [1.78, 0.36]]); L([[-1.72, 0.96], [-1.68, 0.70], [-1.76, 0.34]]);
    const hd = (z, y, w = 0.15) => { v.at(z, y, () => { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(-w / 2, -0.018, w, 0.036, 0.018); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-w / 2 + 0.01, 0.006, w - 0.02, 0.005); }); }; hd(-0.20, 0.82);
    v.at(-1.05, 0.90, () => { g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 0.006; g.beginPath(); g.arc(0, 0, 0.065, 0, 7); g.stroke(); });
    // placa de rally y marcas
    v.at(0.26, 0.655, () => { g.fillStyle = P.num; g.beginPath(); g.roundRect(-0.27, -0.165, 0.54, 0.33, 0.03); g.fill(); g.fillStyle = P.numInk; g.beginPath(); g.roundRect(-0.27, 0.098, 0.54, 0.067, [0, 0, 0.03, 0.03]); g.fill(); });
    v.text(num, 0.26, 0.685, 0.25, P.numInk, 'center', 700, 'Space Grotesk', 0, -0.008); v.text('RALLY AURORA', 0.26, 0.523, 0.036, P.num, 'center', 500, 'JetBrains Mono', 0, 0.005);
    v.img(this.logos.iso, 1.29, 0.945 - 0.0, 0.0001); v.text('aurorahubperu.com', -0.02, 0.295, 0.082, '#fff', 'center', 700); v.text('WEB · SEO · ADS · IA', -1.0 + 0.04, 0.72, 0.050, P.ink, 'center', 700, 'Space Grotesk', 0, 0.004);
    // faros y calaveras que doblan la esquina
    const em = (pts, col, e, r = 20) => { v.path(pts); g.fillStyle = col; g.fill(); p.path(pts); q.fillStyle = `rgb(${r},255,${e})`; q.fill(); };
    em([[1.99, 0.60], [1.60, 0.70], [1.56, 0.745], [1.84, 0.70], [1.99, 0.67]], '#10151c', 0); em([[1.99, 0.655], [1.62, 0.730], [1.60, 0.745], [1.99, 0.676]], '#d8fff6', 255); em([[-1.97, 0.70], [-1.60, 0.80], [-1.62, 0.835], [-1.97, 0.80]], '#d40f1c', 220);
    void dir; v.end(); p.end();
  }
  top(g, q, P, num) {
    const fx = (z) => (z + 2.15) / 4.3 * W, fy = (x) => 2 * RH + (1 - x) / 2 * RH, V = this.view(2, 0, W, fx, fy), v = V(g), p = V(q); v.clip(); p.clip();
    for (const s of [1, -1]) { this.ribbon(v, [[2.1, 0.62 * s], [1.5, 0.80 * s, 1.0, 0.18 * s, 0.4, 0.30 * s], [-0.4, 0.46 * s, -1.0, 0.18 * s, -2.1, 0.42 * s], [-2.1, 0.86 * s], [-1.0, 0.48 * s, -0.4, 0.80 * s, 0.4, 0.62 * s], [1.0, 0.46 * s, 1.5, 1.0 * s, 2.1, 0.92 * s]], P.deco, 2.0, -2.1); g.globalAlpha = 0.45; v.line([[2.1, 0.62 * s], [1.5, 0.80 * s, 1.0, 0.18 * s, 0.4, 0.30 * s], [-0.4, 0.46 * s, -1.0, 0.18 * s, -2.1, 0.42 * s]], '#fff', 0.007); g.globalAlpha = 1; }
    // parabrisas y luneta
    const poly = (h, pts, c) => { h.path(pts); h.g.fillStyle = c; h.g.fill(); };
    const ws = [[1.03, 0.66], [1.10, 0.35], [1.115, 0], [1.10, -0.35], [1.03, -0.66], [0.24, -0.545], [0.30, -0.3], [0.315, 0], [0.30, 0.3], [0.24, 0.545]]; poly(v, ws, '#05070b'); poly(p, ws, 'rgb(120,120,0)');
    const wi = [[0.98, 0.62], [1.045, 0.33], [1.06, 0], [1.045, -0.33], [0.98, -0.62], [0.27, -0.50], [0.33, -0.28], [0.345, 0], [0.33, 0.28], [0.27, 0.50]]; poly(v, wi, '#0a1018'); poly(p, wi, 'rgb(8,255,0)');
    const band = [[0.42, 0.52], [0.27, 0.50], [0.345, 0], [0.27, -0.50], [0.42, -0.52], [0.475, 0]]; const k = g.createLinearGradient(0, fy(0.5), 0, fy(-0.5)); RAMP.forEach(([o, c]) => k.addColorStop(o, c)); poly(v, band, k); poly(p, band, 'rgb(60,0,0)');
    v.at(0.385, 0, () => { g.rotate(Math.PI / 2); g.scale(0.01, 0.01); g.font = '700 7.6px "Space Grotesk", sans-serif'; g.letterSpacing = '0.9px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#04101a'; g.fillText('AURORA HUB', 0, 0); });
    const rw = [[-1.44, 0.50], [-1.44, -0.50], [-1.85, -0.60], [-1.85, 0.60]]; poly(v, rw, '#070b12'); poly(p, rw, 'rgb(8,255,0)');
    const L = (pts) => { v.line(pts, 'rgba(0,0,0,.8)', 0.008); p.line(pts, 'rgb(220,0,0)', 0.007); };
    L([[1.12, 0.70], [1.30, 0.735], [1.70, 0.70], [1.86, 0.58], [1.90, 0], [1.86, -0.58], [1.70, -0.70], [1.30, -0.735], [1.12, -0.70]]); L([[-1.37, 0.55], [-1.40, 0], [-1.37, -0.55]]); L([[-0.18, 0.26], [-0.18, -0.26], [-0.72, -0.26], [-0.72, 0.26], [-0.18, 0.26]]);
    for (const s of [1, -1]) { v.at(1.72, 0.52 * s, () => { g.fillStyle = '#cfd6de'; g.beginPath(); g.arc(0, 0, 0.016, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(-0.03, -0.004, 0.06, 0.008); }); }
    // isotipo grande sobre el capó y número en el techo (se leen desde la cámara de persecución)
    v.at(1.50, 0, () => { g.rotate(-Math.PI / 2 + Math.PI); const im = this.logos.iso, h = 0.33, w = h * im.width / im.height; g.drawImage(im, -w / 2, -h / 2, w, h); });
    v.at(-0.45, 0, () => { g.rotate(Math.PI / 2); g.scale(0.01, 0.01); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = P.ink; g.font = '700 44px "Space Grotesk", sans-serif'; g.fillText(num, 0, 0); }); v.at(-1.10, 0, () => { g.rotate(Math.PI / 2); const im = this.logos.hor[P.ink === '#ffffff' ? 0 : 1], w = 0.86, h = w * im.height / im.width; g.drawImage(im, -w / 2, -h / 2, w, h); });
    v.end(); p.end();
  }
  front(g, q, P) {
    const fx = (x) => (x + 1) / 2 * W / 2, fy = (y) => 3 * RH + (1.55 - y) / 1.55 * RH, V = this.view(3, 0, W / 2, fx, fy), v = V(g), p = V(q); v.clip(); p.clip(); const f = (h, pts, c) => { h.path(pts); h.g.fillStyle = c; h.g.fill(); };
    const k = g.createLinearGradient(fx(-0.9), 0, fx(0.9), 0); RAMP.forEach(([o, c]) => k.addColorStop(o, c)); g.fillStyle = k; g.globalAlpha = P.deco; v.path([[-1, 0.18], [-1, 0.30], [-0.5, 0.235], [0, 0.262], [0.5, 0.235], [1, 0.30], [1, 0.18]]); g.fill(); g.globalAlpha = 1;
    f(v, [[-0.42, 0.63], [0.42, 0.63], [0.39, 0.575], [-0.39, 0.575]], '#07090d'); f(p, [[-0.42, 0.63], [0.42, 0.63], [0.39, 0.575], [-0.39, 0.575]], 'rgb(160,120,0)');
    for (const s of [1, -1]) { const a = (pts) => pts.map(([x, y]) => [x * s, y]);
      const h = a([[0.43, 0.575], [0.46, 0.655], [0.62, 0.705], [0.90, 0.755], [0.90, 0.64], [0.70, 0.59]]); f(v, h, '#0c1118'); f(p, h, 'rgb(16,255,0)');
      for (const [x, y, r] of [[0.545, 0.638, 0.031], [0.655, 0.662, 0.034]]) for (const c of [v, p]) c.at(x * s, y, () => { c.g.fillStyle = c === v ? '#eafcff' : 'rgb(16,255,255)'; c.g.beginPath(); c.g.arc(0, 0, r, 0, 7); c.g.fill(); });
      const d = a([[0.445, 0.583], [0.47, 0.650], [0.63, 0.697], [0.86, 0.737], [0.86, 0.722], [0.635, 0.682], [0.483, 0.638], [0.462, 0.583]]); f(v, d, '#c8fff2'); f(p, d, 'rgb(16,255,255)'); }
    v.img(this.logos.iso, 0, 0.515, 0.075); v.text('AURORA', 0, 0.70, 0.050, P.ink, 'center', 700, 'Space Grotesk', 0, 0.012); v.end(); p.end();
  }
  rear(g, q, P, num) {
    const fx = (x) => W / 2 + (1 - x) / 2 * W / 2, fy = (y) => 3 * RH + (1.55 - y) / 1.55 * RH, V = this.view(3, W / 2, W / 2, fx, fy), v = V(g), p = V(q); v.clip(); p.clip(); const f = (h, pts, c) => { h.path(pts); h.g.fillStyle = c; h.g.fill(); };
    const k = g.createLinearGradient(fx(0.9), 0, fx(-0.9), 0); RAMP.forEach(([o, c]) => k.addColorStop(o, c)); g.fillStyle = k; g.globalAlpha = P.deco; v.path([[-1, 0.60], [-0.4, 0.545], [0.4, 0.545], [1, 0.60], [1, 0.50], [0.4, 0.46], [-0.4, 0.46], [-1, 0.50]]); g.fill(); g.globalAlpha = 1;
    const w = [[-0.50, 1.27], [0.50, 1.27], [0.60, 0.985], [-0.60, 0.985]]; f(v, w, '#070b12'); f(p, w, 'rgb(8,255,0)');
    f(v, [[-0.62, 0.30], [0.62, 0.30], [0.55, 0.10], [-0.55, 0.10]], '#07090d'); f(p, [[-0.62, 0.30], [0.62, 0.30], [0.55, 0.10], [-0.55, 0.10]], 'rgb(150,100,0)');
    for (const s of [1, -1]) { const a = (pts) => pts.map(([x, y]) => [x * s, y]), h = a([[0.40, 0.80], [0.90, 0.86], [0.90, 0.70], [0.62, 0.685], [0.44, 0.74]]); f(v, h, '#3a060a'); f(p, h, 'rgb(16,255,30)'); const l = a([[0.43, 0.790], [0.88, 0.845], [0.88, 0.815], [0.45, 0.768]]); f(v, l, '#ff1a28'); f(p, l, 'rgb(16,255,255)'); const m = a([[0.60, 0.755], [0.88, 0.78], [0.88, 0.735], [0.64, 0.722]]); f(v, m, '#ff2430'); f(p, m, 'rgb(16,255,190)'); }
    v.line([[-0.40, 0.785], [0.40, 0.785]], '#ff1a28', 0.012); p.line([[-0.40, 0.785], [0.40, 0.785]], 'rgb(16,255,200)', 0.012);
    v.at(0, 0.655, () => { g.fillStyle = '#eef3f8'; g.beginPath(); g.roundRect(-0.21, -0.05, 0.42, 0.10, 0.012); g.fill(); }); v.text('AUR-' + num, 0, 0.652, 0.082, '#0a1020', 'center', 700, 'JetBrains Mono'); v.text('AURORA HUB', 0, 0.865, 0.066, P.ink, 'center', 700, 'Space Grotesk', 0, 0.014); v.text('aurorahubperu.com', 0, 0.405, 0.062, P.ink, 'center', 700);
    v.line([[-0.70, 0.93], [-0.66, 0.56], [0.66, 0.56], [0.70, 0.93]], 'rgba(0,0,0,.75)', 0.008); v.end(); p.end();
  }
}
