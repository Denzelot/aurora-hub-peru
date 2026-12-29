// Visor 3D de las páginas de tratamiento. Un solo lienzo que se mueve de página en página.
// Visor.monta(caja, modo) y Visor.valor(v). Modos: piezas, aparatos, tono, limpieza.
window.Visor = (() => {
let st, modo = '', caja = null, obra, val = 0, v = 0, gx = 0, gy = 0, toma = null, firma = '', antes = 0, visible = true, W = 1, H = 1;
const partes = {};
const { ss, mix, clamp, tono, esmalte, titanio, quieto } = window.B3 || {};

/* Implante separado en piezas; el valor elige cuál mirar (0 todo, 1 corona, 2 pilar, 3 implante) */
function piezas() {
  const g = new THREE.Group(), { fijo, pilar, corona } = B3.piezas(), y = [3.1, .1, -.8];
  g.add(corona, pilar, fijo);
  const foco = [[-.1, 22.5], [3.1, 13], [.75, 13], [-2.9, 17]], pos = [1, 1, 1];
  let mira = -.1, d = 22.5;
  return { g, giro: .35, paso(k) {
    [corona, pilar, fijo].forEach((o, i) => { pos[i] = mix(pos[i], !val || val === i + 1 ? 1 : 0, k); o.position.y = y[i]; o.visible = pos[i] > .02; o.scale.setScalar(Math.max(.02, pos[i])); });
    mira = mix(mira, foco[val][0], k); d = mix(d, foco[val][1], k);
    return { y: mira, d, inc: .22, clave: mira.toFixed(3) + d.toFixed(3) + pos.map(a => a.toFixed(3)) };
  } };
}
/* Arcada compartida por los otros tres modos */
function arco() {
  if (partes.arco) return partes.arco;
  const mat = esmalte.clone(), A = B3.arcada(mat); A.mat = mat;
  const metal = titanio.clone(); metal.roughness = .22;
  const liga = new THREE.MeshStandardMaterial({ color: tono(0xc93e1a), roughness: .5 });
  // brackets, ligas y arco
  A.pon(.5); A.eje.updateMatrixWorld(true);
  A.brackets = new THREE.Group(); A.todo.add(A.brackets);
  const puntos = [], inv = A.todo.matrixWorld.clone().invert();
  for (const D of A.dientes) {
    const z = D.d * (D.t === 'm' ? .49 : D.t === 'p' ? .47 : .39), b = new THREE.Group();
    const base = B3.malla(new THREE.BoxGeometry(.4, .36, .1), metal); b.add(base);
    for (const s of [-1, 1]) { const a = B3.malla(new THREE.BoxGeometry(.34, .1, .12), metal); a.position.set(0, s * .11, .09); b.add(a); }
    const l = B3.malla(new THREE.TorusGeometry(.17, .035, 10, 28), liga); l.position.z = .12; b.add(l);
    b.position.set(0, .06, z + .04); D.m.updateMatrixWorld(true);
    const M = inv.clone().multiply(D.m.matrixWorld); b.updateMatrix(); b.applyMatrix4(M); A.brackets.add(b);
    puntos.push(new THREE.Vector3(0, .06, z + .14).applyMatrix4(M));
  }
  A.brackets.add(B3.malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 260, .032, 10), metal));
  // sarro: capa que solo se ve junto a la encía
  A.sarro = A.dientes.map((D, i) => {
    const g = D.m.geometry.clone(), p = g.attributes.position, c = new Float32Array(p.count * 4), h = D.h / 2;
    for (let n = 0; n < p.count; n++) {
      const X = p.getX(n), Y = p.getY(n) / h, Z = p.getZ(n), ru = .1 * Math.sin(X * 9 + i * 2) + .08 * Math.sin(X * 21 + Z * 13 + i);
      c.set([.62, .4, .13, .85 * (1 - ss(Y + ru, -.45, .1)) + .16 * (1 - ss(Y, -.1, .9))], n * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .8, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.scale.setScalar(1.012); D.m.add(m); return m;
  });
  return partes.arco = A;
}
function prepara(A, o) {
  A.pon(o.q); A.brackets.visible = !!o.br; A.ferula.visible = !!o.fe; A.sarro.forEach(m => { m.visible = !!o.sa; });
  A.dientes.forEach(D => { D.m.material = A.mat; });
  A.ferula.position.set(0, 0, 0); A.plastico.opacity = .5;
}
function aparatos() {
  const A = arco();
  return { g: A.eje, giro: 0, entra() { prepara(A, { q: .5, br: 1, fe: 1 }); }, paso(k) {
    v = mix(v, val, k);                                // 0 brackets, 1 alineador
    A.brackets.visible = v < .5; A.ferula.visible = v > .02; A.ferula.position.y = (1 - v) * 4; A.plastico.opacity = .55 * v;
    return { y: -.1, d: 18.8, inc: .42, clave: v.toFixed(3) };
  } };
}
function tonos() {
  const A = arco(), nuevo = esmalte.clone(), viejo = tono(0xd8b67c), blanco = tono(0xf5f1e8);
  return { g: A.eje, giro: 0, entra() { prepara(A, { q: 0 }); A.mat.color.copy(viejo); A.dientes.forEach(D => { if (D.s > 0) D.m.material = nuevo; }); }, sale() { A.mat.color.copy(esmalte.color); }, paso(k) {
    v = mix(v, val, k); nuevo.color.copy(viejo).lerp(blanco, v);
    return { y: -.35, d: 17, inc: .2, clave: v.toFixed(3) };
  } };
}
function limpieza() {
  const A = arco();
  return { g: A.eje, giro: 0, entra() { prepara(A, { q: 0, sa: 1 }); }, paso(k) {
    v = mix(v, val, k); A.sarro.forEach((m, i) => { m.material.opacity = 1 - ss(v * 1.25 - i / 13 * .25, .0, 1); });
    return { y: -.35, d: 17, inc: .3, clave: v.toFixed(3) };
  } };
}
const crea = { piezas, aparatos, tono: tonos, limpieza };

function inicia() {
  const cuna = document.createElement('div');
  st = B3.estudio(cuna, 'Modelo dental en 3D'); if (!st) return false;
  const el = st.R.domElement;
  el.addEventListener('pointerdown', e => { toma = [e.clientX, gx]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (toma) gx = clamp(toma[1] + (e.clientX - toma[0]) * .009, -9, 9); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { toma = null; });
  requestAnimationFrame(cuadro); return true;
}
const ro = new ResizeObserver(mide), io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; });
function mide() {
  if (!caja || !caja.clientWidth || !caja.clientHeight) return;
  W = caja.clientWidth; H = caja.clientHeight; const { R, cam } = st;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); firma = '';
}
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!caja || !obra || !visible || document.hidden || !caja.isConnected) return;
  pinta(quieto ? 1 : 1 - Math.exp(-dt * 6), dt);
}
function pinta(k, dt) {
  if (obra.giro && !toma && !quieto) gx += dt * obra.giro;
  const c = obra.paso(k), f = c.clave + gx.toFixed(4) + W + H; if (f === firma) return; firma = f;
  obra.g.rotation.y = obra.giro ? gx : clamp(gx, -1, 1) * .9;
  const d = c.d * Math.max(1, (obra.giro ? .62 : 1.12) / (W / H)), { R, S, cam } = st;
  cam.position.set(0, c.y + Math.sin(c.inc) * d, Math.cos(c.inc) * d); cam.lookAt(0, c.y, 0); R.render(S, cam);
}
return {
  monta(donde, m, inicial = 0) {
    if (!window.B3 || (!st && !inicia())) return false;
    if (obra) { obra.sale?.(); st.S.remove(obra.g); }
    if (caja) { ro.unobserve(caja); io.unobserve(caja); }
    modo = m; caja = donde; gx = 0; toma = null; val = v = inicial; visible = true;
    obra = partes[m] || (partes[m] = crea[m]()); obra.entra?.(); st.S.add(obra.g);
    caja.prepend(st.R.domElement); ro.observe(caja); io.observe(caja); mide(); pinta(1, 0); return true;
  },
  valor(n) { val = n; },
  suelta() { if (!caja) return; ro.unobserve(caja); io.unobserve(caja); caja = null; }
};
})();
