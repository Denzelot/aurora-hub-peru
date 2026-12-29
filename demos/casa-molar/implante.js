// Escena del implante: el scroll arma las piezas.
(() => {
const caja = document.getElementById('fijo'), aviso = document.getElementById('aviso');
const sin = () => { aviso.textContent = 'Este equipo no puede mostrar el 3D; el texto lo explica igual.'; };
if (!window.B3) return sin();
const { quieto, clamp, ss, mix, tono, piel, malla, TAU, titanio, oro, oscuro, esmalte, raizM, coronaG, estudio } = B3;
const st = estudio(caja, 'Implante dental en 3D: tornillo de titanio, pilar y corona');
if (!st) return sin();
const { R, S, cam } = st;

const { L, radioFijo, fijo, pilar, corona } = B3.piezas();

/* Diente natural con dos raíces */
function diente(w) {
  const g = new THREE.Group(), c = malla(coronaG(w, 2.2, 1.95, 0), esmalte);
  g.add(c);
  for (const s of [-1, 1]) {
    const r = malla(piel(40, 60, (u, t) => {
      const a = u * TAU, rr = (.62 - .16 * ss(t, 0, .4)) * Math.sqrt(Math.max(0, 1 - t ** 2.6));
      return [s * (.42 + .34 * Math.sin(t * 2.2)) + rr * Math.cos(a), -.8 - 3.9 * t, rr * 1.15 * Math.sin(a)];
    }), raizM);
    g.add(r);
  }
  return g;
}

/* Mandíbula en corte: hueso, cortical y encía */
const boca = new THREE.Group();
{
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 512;
  const x = lienzo.getContext('2d'); x.fillStyle = '#ecd6ae'; x.fillRect(0, 0, 512, 512);
  let semilla = 7; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const r = 3 + az() * 13, px = az() * 512, py = az() * 512, gi = az() * 3, e = .5 + az() * .5;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      x.fillStyle = `rgba(${150 + az() * 30 | 0},98,62,${.16 + .3 * (r / 16)})`;
      x.beginPath(); x.ellipse(px + ox, py + oy, r, r * e, gi, 0, TAU); x.fill();
    }
  }
  const tx = new THREE.CanvasTexture(lienzo); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(.22, .22);
  tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8;
  const W = 4.15;
  const borde = (alto, amp) => { const p = []; for (let i = 0; i <= 80; i++) { const X = -W + 2 * W * i / 80; p.push([X, alto + amp * Math.cos(X / 2.42 * TAU + Math.PI)]); } return p; };
  const bloque = (arriba, abajo, prof, mat, z, red) => {
    const s = new THREE.Shape();
    arriba.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b));
    if (abajo) abajo.slice().reverse().forEach(([a, b]) => s.lineTo(a, b));
    else { s.lineTo(W, -6 + red); s.quadraticCurveTo(W, -6, W - red, -6); s.lineTo(-W + red, -6); s.quadraticCurveTo(-W, -6, -W, -6 + red); }
    const m = malla(new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }), mat);
    m.position.z = z - prof; boca.add(m);
  };
  const hueso = new THREE.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: .05, roughness: .8 });
  const cortical = new THREE.MeshStandardMaterial({ color: tono(0xf3e4c4), roughness: .6 });
  const encia = new THREE.MeshPhysicalMaterial({ color: tono(0xd9786f), roughness: .36, clearcoat: .6, clearcoatRoughness: .25 });
  bloque(borde(-.86, .05), null, 2.6, hueso, 0, .9);
  bloque(borde(-.62, .06), borde(-.86, .05), 2.65, cortical, .02, 0);
  bloque(borde(.12, .14), borde(-.62, .06), 2.75, encia, .06, 0);
  const a = diente(2.36), b = diente(2.36);
  a.position.set(-2.46, 1.05, 0); b.position.set(2.46, 1.05, 0); b.rotation.y = Math.PI;
  boca.add(a, b);
}

/* Partículas de hueso que se adhieren a la rosca */
const NP = 1100, desde = new Float32Array(NP * 3), hasta = new Float32Array(NP * 3);
for (let i = 0; i < NP; i++) {
  const u = Math.random(), t = .12 + Math.random() * .84, r = radioFijo(u, t) + .035, a = u * TAU, k = r + .5 + Math.random() * 1.3;
  hasta.set([r * Math.cos(a), -L * t, r * Math.sin(a)], i * 3);
  desde.set([k * Math.cos(a), -L * t + (Math.random() - .5) * .8, k * Math.sin(a)], i * 3);
}
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
const pm = new THREE.PointsMaterial({ color: 0x8ff0e2, size: .1, transparent: true, depthWrite: false });
const polvo = new THREE.Points(pg, pm); polvo.frustumCulled = false;

const todo = new THREE.Group(); todo.add(fijo, pilar, corona, boca, polvo); S.add(todo);

/* Claves por paso: [mirarY, distancia, giro, inclinación] */
const K = [[-.1, 27, -.45, .2], [-1.6, 25, -.3, .24], [-1.5, 24, -.16, .16], [-1.9, 23.5, .14, .07], [-1.2, 22, -.2, .24], [-1.1, 25.5, -.34, .3]];
const BASE = -.62;                    // altura de la plataforma del implante
let p = 0, meta = 0, gx = 0, gy = 0, ancho = 1, alto = 1, visible = true, reloj = 0;

function coloca() {
  const i = Math.min(4, Math.floor(p)), f = ss(p - i, 0, 1), k = K[i].map((a, n) => mix(a, K[i + 1][n], f));
  const e = ss(p, .15, .9);           // de portada a boca
  boca.position.y = mix(-15, 0, e); boca.visible = e > .01;

  const baja = ss(p, 1.1, 1.95);
  fijo.position.y = p < 1 ? mix(-.75, 9, e) : mix(9, BASE, baja);
  fijo.rotation.y = -baja * TAU * 6;
  const pb = ss(p, 3.1, 3.92);
  pilar.position.y = p < 1 ? mix(.15, 11, e) : mix(9, BASE, pb);
  pilar.rotation.y = -pb * TAU * 2;
  const cb = ss(p, 4.1, 4.92);
  corona.position.y = p < 1 ? mix(3.25, 13, e) : mix(9, 1.05, cb);

  const u = ss(p, 2.05, 2.95), po = pg.attributes.position.array;
  polvo.visible = p > 1.95 && p < 3.9; polvo.position.y = BASE; pm.opacity = ss(p, 2, 2.2) * (1 - ss(p, 3.2, 3.8));
  if (polvo.visible) { for (let n = 0; n < NP * 3; n++) po[n] = mix(desde[n], hasta[n], u); pg.attributes.position.needsUpdate = true; }

  const movil = ancho < 760, d = (movil && p < 1 ? mix(33, k[1], e) : k[1]) * (movil ? Math.max(mix(1.6, 1.5, e), .754 / (ancho / alto)) : Math.max(1, 1.35 / (ancho / alto)));
  todo.rotation.y = k[2] + gx + (1 - e) * reloj * .35;
  const inc = clamp(k[3] + gy, -.3, 1.1);
  cam.position.set(0, k[0] + Math.sin(inc) * d, Math.cos(inc) * d); cam.lookAt(0, k[0], 0);
  aviso.style.opacity = 1 - ss(p, .1, .5);
  caja.style.setProperty('--claro', 1 - ss(p, .1, .7));
  // deja libre la zona del texto
  if (movil) cam.setViewOffset(ancho, alto, 0, alto * mix(.22, .16, e), ancho, alto);
  else cam.setViewOffset(ancho, alto, -ancho * .235, -alto * .045, ancho, alto);
}
function mide() {
  if (!caja.clientWidth || !caja.clientHeight) return;            // portada oculta
  ancho = caja.clientWidth; alto = caja.clientHeight;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, ancho < 760 ? 1.75 : 2));
  R.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.updateProjectionMatrix(); lee();
}
const pasos = document.getElementById('pasos');
function lee() { if (!caja.clientHeight) return; meta = clamp(-pasos.getBoundingClientRect().top / alto, 0, 5); }
addEventListener('scroll', lee, { passive: true });
new ResizeObserver(mide).observe(caja);
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(caja);

/* Arrastrar para girar */
let toma = null;
const el = R.domElement;
el.addEventListener('pointerdown', e => { toma = [e.clientX, e.clientY, gx, gy]; el.setPointerCapture(e.pointerId); });
el.addEventListener('pointermove', e => { if (toma) { gx = toma[2] + (e.clientX - toma[0]) * .008; if (e.pointerType === 'mouse') gy = clamp(toma[3] + (e.clientY - toma[1]) * .005, -.5, .8); } });
for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { toma = null; });

let antes = 0, firma = '';
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!visible || document.hidden) return;
  p = quieto ? Math.round(meta) : Math.abs(meta - p) < .0005 ? meta : mix(p, meta, 1 - Math.exp(-dt * 7));
  if (!quieto && p < .9 && !toma) reloj += dt;
  if (!toma && p > .1) { gx *= Math.exp(-dt * .5); gy *= Math.exp(-dt * .5); }
  const s = [p, reloj, gx, gy, ancho, alto].map(v => v.toFixed(4)).join();
  if (s === firma) return; firma = s;
  coloca(); R.render(S, cam);
}
mide(); p = meta; coloca(); R.render(S, cam);
aviso.textContent = 'Arrastra el modelo para girarlo';
requestAnimationFrame(cuadro);
})();
