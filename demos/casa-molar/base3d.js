// Piezas compartidas por las dos escenas 3D: luz, materiales y forma de los dientes.
window.B3 = (() => {
if (!window.THREE) return null;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

/* Superficie a partir de una función f(u,v) => [x,y,z] */
function piel(U, V, f) {
  const p = [], ix = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) p.push(...f(i / U, j / V));
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1;
    ix.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix); g.computeVertexNormals();
  // une las normales de la costura
  const n = g.attributes.normal;
  for (let j = 0; j <= V; j++) {
    const a = j * (U + 1), b = a + U, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}
const malla = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const TAU = Math.PI * 2;
const tono = h => new THREE.Color(h).convertSRGBToLinear();

/* Materiales */
const titanio = new THREE.MeshStandardMaterial({ color: tono(0xc3c9cd), metalness: 1, roughness: .3, side: 2 });
const oro = new THREE.MeshStandardMaterial({ color: tono(0xdcb878), metalness: 1, roughness: .24, side: 2 });
const oscuro = new THREE.MeshStandardMaterial({ color: tono(0x20282a), metalness: .8, roughness: .6 });
const esmalte = new THREE.MeshPhysicalMaterial({ color: tono(0xf1e9da), roughness: .28, clearcoat: .7, clearcoatRoughness: .16, side: 2 });
const raizM = new THREE.MeshPhysicalMaterial({ color: tono(0xdcc79c), roughness: .55, clearcoat: .15, side: 2 });

/* Corona de molar: perfil suave + cúspides y surcos */
function coronaG(w, d, h, giro) {
  const c = new THREE.SplineCurve([[0, .8], [.35, .82], [.64, .86], [.84, .8], [.96, .5], [1, .12], [.95, -.35], [.85, -.78], [.76, -1], [.6, -1.03], [0, -1]].map(p => new THREE.Vector2(...p)));
  const V = 110, pf = c.getSpacedPoints(V);
  const cus = [[-.5, -.46, .34], [.48, -.48, .32], [-.52, .46, .28], [.5, .46, .3]];
  return piel(110, V, (u, v) => {
    const q = pf[Math.round(v * V)], a = u * TAU + giro, C = Math.cos(a), N = Math.sin(a);
    const k = 1 / Math.pow(Math.pow(Math.abs(C), 2.9) + Math.pow(Math.abs(N), 2.9), 1 / 2.9);
    const r = Math.max(0, q.x), x = r * k * C, z = r * k * N;
    let y = q.y;
    const peso = ss(q.y, .3, .8);
    let b = 0;
    for (const [cx, cz, al] of cus) b += al * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / .085);
    b -= .12 * Math.exp(-(x * x + z * z) / .09);
    b -= .1 * Math.exp(-((x + .06 * Math.sin(z * 5)) ** 2) / .006) * ss(1 - Math.abs(z), .05, .4);
    b -= .1 * Math.exp(-((z + .05 * Math.sin(x * 6)) ** 2) / .006) * ss(1 - Math.abs(x), .05, .4);
    y += b * peso;
    // surco vertical en las caras laterales
    const s = 1 - .035 * Math.exp(-(C * C) / .02) * ss(q.y, -.5, .4);
    return [x * s * w / 2, y * h / 2, z * s * d / 2];
  });
}

/* Crea lienzo, cámara y luces dentro de una caja; devuelve null si el equipo no soporta 3D */
function estudio(caja, etiqueta) {
let R;
try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
R.outputEncoding = THREE.sRGBEncoding;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.domElement.setAttribute('role', 'img'); R.domElement.setAttribute('aria-label', etiqueta);
caja.prepend(R.domElement);
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 200);
/* Luz de estudio: paneles blancos reflejados en el titanio */
{
  const e = new THREE.Scene();
  const panel = (w, h, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: 2 }));
    m.material.color.setScalar(k); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
  };
  const sala = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: 0x4a6266, side: THREE.BackSide }));
  e.add(sala);
  panel(8, 16, -14, 5, 6, 6); panel(4, 18, 14, 3, 8, 4.5); panel(16, 10, 0, 18, 0, 4); panel(10, 5, 4, -14, 8, .8); panel(3, 14, 10, 2, -14, 5);
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(e, .025).texture;
}
const sol = new THREE.DirectionalLight(0xfff2e2, 1.15);
sol.position.set(-6, 12, 10); sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
S.add(sol);

return { R, S, cam };
}
return { quieto, clamp, ss, mix, tono, piel, malla, TAU, titanio, oro, oscuro, esmalte, raizM, coronaG, estudio };
})();
