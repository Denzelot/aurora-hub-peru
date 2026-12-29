// Arcada con encía y alineador; "pon(q)" la ordena: 1 = desordenada, 0 = alineada.
if (window.B3) B3.arcada = mat => {
const { clamp, ss, mix, tono, piel, malla, TAU, coronaG } = B3;
/* Curva de la arcada, recorrida por longitud */
const A = 4.0, B = 6.4, curva = [];
{ let l = 0, px = 0, pz = 0;
  for (let i = 0; i <= 900; i++) { const t = i / 900 * 1.5, x = A * Math.sin(t), z = B * (Math.cos(t) - 1); l += Math.hypot(x - px, z - pz); px = x; pz = z; curva.push([l, t]); } }
const en = s => {                                   // posición y dirección hacia afuera en la longitud s
  const g = Math.sign(s) || 1, q = Math.abs(s); let i = curva.findIndex(c => c[0] >= q); if (i < 0) i = curva.length - 1;
  const t = curva[i][1] * g, x = A * Math.sin(t), z = B * (Math.cos(t) - 1);
  return { x, z, a: Math.atan2(B * Math.sin(t), A * Math.cos(t)) };
};

/* Dientes: ancho, fondo, alto y tipo, del centro hacia atrás */
const TIPOS = [[1.02, .86, 1.75, 'i'], [.94, .84, 1.62, 'i'], [1.02, 1, 1.78, 'c'], [1.02, 1.16, 1.5, 'p'], [1.04, 1.2, 1.42, 'p'], [1.5, 1.42, 1.3, 'm'], [1.42, 1.4, 1.22, 'm']];
function dienteG(w, d, h, tipo) {
  if (tipo === 'm') return coronaG(w, d, h, 0);
  const V = 60, U = 56;
  return piel(U, V, (u, v) => {
    const a = u * TAU, C = Math.cos(a), N = Math.sin(a), y = 1 - 2 * ss(v, 0, 1) ;
    const k = 1 / Math.pow(Math.pow(Math.abs(C), 2.7) + Math.pow(Math.abs(N), 2.7), 1 / 2.7);
    const cap = Math.pow(1 - Math.pow(Math.abs(y), 7), .5);           // extremos redondeados
    const an = mix(.8, 1, ss(y, -1, .35)), fo = tipo === 'p' ? mix(.86, .95, ss(y, -1, 0)) : mix(1, .36, ss(y, -.5, 1));
    const x = C * k * cap * an, z = N * k * cap * fo;
    let Y = y;
    if (tipo === 'c') Y += .13 * ss(y, .2, 1) * Math.exp(-x * x / .22);
    if (tipo === 'p') Y += ss(y, .4, 1) * (.3 * Math.exp(-((z - .5) ** 2 + x * x * .7) / .12) + .2 * Math.exp(-((z + .5) ** 2 + x * x * .7) / .12) - .1);
    return [x * w / 2, Y * h / 2, z * d / 2 + (tipo === 'p' ? 0 : .1 * d * (1 - y) * -.4)];
  });
}
/* Desorden inicial: [afuera, arriba, giro, inclinación, a lo largo] */
const DES = { '1': [.3, .1, .36, .1, -.06], '-1': [-.14, -.14, -.3, -.08, .05], '2': [-.32, -.2, -.42, -.12, -.03], '-2': [.3, .08, .4, .12, .04],
  '3': [.34, .22, .22, -.1, 0], '-3': [.2, .3, -.34, .14, 0], '4': [-.16, -.08, -.2, .06, 0], '-4': [-.2, 0, .26, -.08, 0], '5': [.08, 0, .1, 0, 0], '-5': [.12, .05, -.1, 0, 0] };
const dientes = [], todo = new THREE.Group(), eje = new THREE.Group(); todo.position.z = 2.9; eje.add(todo);
for (const g of [-1, 1]) {
  let s = 0;
  TIPOS.forEach(([w, d, h, t], i) => {
    s += w / 2; const m = malla(dienteG(w, d, h, t), mat); todo.add(m);
    dientes.push({ s: s * g, w, d, h, m, t, des: DES[(i + 1) * g] || [0, 0, 0, 0, 0] }); s += w / 2 + .012;
  });
}
dientes.sort((a, b) => a.s - b.s);
const FIN = dientes[dientes.length - 1].s + .72;

/* Interpola datos del diente más cercano y su separación con el vecino */
function local(s, q) {
  let i = 0; while (i < dientes.length - 1 && s > dientes[i].s + dientes[i].w / 2) i++;
  const D = dientes[i], r = clamp((s - D.s) / (D.w / 2), -1, 1), V = dientes[clamp(i + Math.sign(r), 0, dientes.length - 1)], f = ss(Math.abs(r), .45, 1) * .5;
  return { d: mix(D.d, V.d, f), h: mix(D.h, V.h, f), af: mix(D.des[0], V.des[0], f) * q, ar: mix(D.des[1], V.des[1], f) * q, r };
}

let q = 1;                                           // 1 = desordenados, 0 = alineados
/* Encía */
const encia = new THREE.MeshPhysicalMaterial({ color: tono(0xd9786f), roughness: .38, clearcoat: .6, clearcoatRoughness: .25, side: 2 });
const GU = 36, GV = 220;
const formaE = (u, v) => {
  const s = mix(-FIN - .15, FIN + .15, v), l = local(s, q), P = en(s), a = u * TAU, C = Math.cos(a), N = Math.sin(a);
  const tapa = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 26)), .5);
  const ex = Math.sign(C) * Math.pow(Math.abs(C), .62) * (l.d / 2 + .34) * tapa + l.af * .8 * ss(N, -.75, .35);
  const y = N > 0 ? (Math.pow(N, .6) * (.62 + .26 * Math.pow(Math.abs(l.r), 2.4)) + l.ar * .6) * tapa : -Math.pow(-N, .45) * 1.2 * tapa;
  return [P.x + Math.sin(P.a) * ex, y - .72, P.z + Math.cos(P.a) * ex];
};
const gE = piel(GU, GV, formaE); todo.add(malla(gE, encia));

/* Alineador: una lámina que copia la forma actual de los dientes */
const NU = 30, NV = 300, plastico = new THREE.MeshPhysicalMaterial({ color: tono(0xa9e6ec), roughness: .04, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .36, side: 2, depthWrite: false });
const forma = (u, v) => {
  const s = mix(-FIN + .06, FIN - .06, v), l = local(s, q), P = en(s), bul = 1 - .2 * Math.pow(Math.abs(l.r), 4);
  const a = Math.PI * u, C = Math.cos(a), N = Math.sin(a), fr = Math.abs(s) < 3.1;      // adelante es más angosto arriba
  const alto = l.h + .06 - .1 * Math.pow(Math.abs(l.r), 4), sub = Math.pow(N, .42);
  const an = (l.d / 2 + .13) * bul * (fr ? mix(1, .62, sub * sub) : 1), ex = Math.sign(C) * Math.pow(Math.abs(C), .5) * an + l.af;
  return [P.x + Math.sin(P.a) * ex, l.ar - .2 + (alto - .02) * sub, P.z + Math.cos(P.a) * ex];
};
const gA = piel(NU, NV, forma), ferula = new THREE.Mesh(gA, plastico); ferula.renderOrder = 2; todo.add(ferula);
function copia(g, U, V, f) {
  const p = g.attributes.position; let n = 0;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) p.setXYZ(n++, ...f(i / U, j / V));
  p.needsUpdate = true; g.computeVertexNormals();
}
const moldea = () => { copia(gA, NU, NV, forma); copia(gE, GU, GV, formaE); };

let qv = -1;
function pon(n) {
  q = n;
  for (const D of dientes) {
    const P = en(D.s + D.des[4] * q), e = D.des[0] * q;
    D.m.position.set(P.x + Math.sin(P.a) * e, D.h / 2 - .32 + D.des[1] * q, P.z + Math.cos(P.a) * e);
    D.m.rotation.set(0, P.a + D.des[2] * q, 0); D.m.rotateZ(D.des[3] * q);
  }
  if (q !== qv) { moldea(); qv = q; }
}
return { eje, todo, dientes, ferula, plastico, en, pon };
};
