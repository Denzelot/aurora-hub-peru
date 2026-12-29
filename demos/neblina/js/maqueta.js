// ============================================================
// Maqueta arquitectónica 3D (procedural, sin archivos externos)
// Ladera de bosque con tres claros: cabañas a dos aguas con deck
// volado, bungalows junto a una quebrada, sendero y mirador.
// Árboles como conos (helechos arbóreos / bosque de neblina).
// Aspecto de maqueta física blanca con madera. Gira con el scroll
// y se puede arrastrar. En un proyecto real se sustituye por el
// GLB del arquitecto (GLTFLoader) sin cambiar el resto.
// Expone window.MAQUETA.setProgress(p).
// ============================================================
import * as THREE from 'three';

(function () {
  const canvas = document.getElementById('maqueta-3d');
  if (!canvas) return;
  const DPR = Math.min(window.devicePixelRatio, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 6.4, 13.5); camera.lookAt(0, 0.6, 0);

  // --- luces: cielo suave + sol direccional con sombra ---
  scene.add(new THREE.HemisphereLight(0xf3efe6, 0x1a1f1a, 1.1));
  const sol = new THREE.DirectionalLight(0xfff2dc, 2.2);
  sol.position.set(5, 9, 6); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.06;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(sol);
  const relleno = new THREE.DirectionalLight(0xdcb87c, 0.45); relleno.position.set(-6, 3, -4); scene.add(relleno);

  // --- materiales "maqueta" ---
  const blanco = new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.92, metalness: 0 });
  const madera = new THREE.MeshStandardMaterial({ color: 0xdcb87c, roughness: 0.6, metalness: 0.1 });
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x2a3330, roughness: 0.25, metalness: 0.6 });
  const base = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 1 });
  const bosque = new THREE.MeshStandardMaterial({ color: 0xb9bdb0, roughness: 1 });
  const agua = new THREE.MeshStandardMaterial({ color: 0x8fc3cf, roughness: 0.15, metalness: 0.2 });

  const grupo = new THREE.Group(); scene.add(grupo);

  // --- terreno: disco negro (mesa) + ladera blanca (cúpula aplastada) ---
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.18, 96), base);
  disco.position.y = -0.09; disco.receiveShadow = true; grupo.add(disco);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.02, 8, 160), madera); aro.rotation.x = Math.PI / 2; grupo.add(aro);

  // función de altura de la ladera: sube hacia el fondo (-z) y hacia la izquierda, con una quebrada a la derecha
  const alturaBase = (x, z) => {
    let h = 0.55 - z * 0.22 - x * 0.08;
    h += 0.25 * Math.exp(-((x + 1.5) ** 2 + (z + 1.2) ** 2) / 4);      // loma
    h -= 0.35 * Math.exp(-((x - 2.2) ** 2) / 1.1);                      // quebrada (río)
    return Math.max(h, 0.05);
  };
  // altura final: la ladera baja suave hasta la mesa en el borde; todo (río, árboles, cabañas) se apoya aquí
  const altura = (x, z) => alturaBase(x, z) * (1 - THREE.MathUtils.smoothstep(Math.hypot(x, z), 4.6, 6.0)) + 0.005;
  // malla polar (anillos concéntricos): el borde queda perfectamente circular, sin escalones
  const geoLadera = new THREE.RingGeometry(0.0001, 6.0, 160, 70);
  geoLadera.rotateX(-Math.PI / 2);
  const posL = geoLadera.attributes.position;
  for (let i = 0; i < posL.count; i++) {
    const x = posL.getX(i), z = posL.getZ(i);
    posL.setY(i, altura(x, z));
  }
  geoLadera.computeVertexNormals();
  const ladera = new THREE.Mesh(geoLadera, blanco);
  ladera.receiveShadow = true; ladera.castShadow = false; grupo.add(ladera);

  // río / quebrada: cinta azul que sigue el fondo de la quebrada
  const puntosRio = [];
  for (let z = 5.0; z >= -5.0; z -= 0.25) puntosRio.push(new THREE.Vector3(2.2 + Math.sin(z * 0.9) * 0.25, altura(2.2 + Math.sin(z * 0.9) * 0.25, z) + 0.035, z));
  const rio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntosRio), 60, 0.16, 6, false), agua);
  rio.scale.y = 0.15; grupo.add(rio);

  // --- utilidades de construcción ---
  const caja = (w, h, d, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y + h / 2, z); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; grupo.add(mesh); return mesh;
  };
  // techo a dos aguas: prisma triangular (extrusión)
  const techo = (w, d, alto, m, x, y, z, ry = 0) => {
    const forma = new THREE.Shape();
    forma.moveTo(-w / 2, 0); forma.lineTo(w / 2, 0); forma.lineTo(0, alto); forma.closePath();
    const geo = new THREE.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; grupo.add(mesh); return mesh;
  };
  // cabaña: cuerpo + vidrio frontal + techo dos aguas + deck de madera volado sobre pilotes
  function cabana(x, z, ry, esc = 1) {
    const y = altura(x, z);
    const w = 0.9 * esc, d = 1.2 * esc, h = 0.42 * esc;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; grupo.add(g);
    const add = (mesh) => { grupo.remove(mesh); g.add(mesh); mesh.position.sub(new THREE.Vector3(x, y, z)); return mesh; };
    add(caja(w, h, d, blanco, x, y, z));
    add(caja(w * 0.8, h * 0.8, 0.02, vidrio, x, y + h * 0.1, z + d / 2 + 0.005));   // ventanal
    add(techo(w * 1.15, d * 1.1, 0.42 * esc, blanco, x, y + h, z));
    add(caja(w * 1.1, 0.03, 0.5 * esc, madera, x, y - 0.02, z + d / 2 + 0.25 * esc)); // deck
    for (const sx of [-1, 1]) add(caja(0.03, 0.3, 0.03, madera, x + sx * w * 0.5, y - 0.32, z + d / 2 + 0.45 * esc)); // pilotes
    // chimenea
    add(caja(0.08 * esc, 0.25 * esc, 0.08 * esc, blanco, x - w * 0.25, y + h + 0.1, z - d * 0.2));
    return g;
  }
  // bungalow: volumen bajo con techo a un agua y tina exterior
  function bungalow(x, z, ry) {
    const y = altura(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; grupo.add(g);
    const add = (mesh) => { grupo.remove(mesh); g.add(mesh); mesh.position.sub(new THREE.Vector3(x, y, z)); return mesh; };
    add(caja(0.7, 0.3, 0.7, blanco, x, y, z));
    const t = add(caja(0.8, 0.04, 0.82, blanco, x, y + 0.31, z)); t.rotation.z = 0.18;
    add(caja(0.9, 0.025, 0.45, madera, x, y - 0.01, z + 0.57));
    const tina = add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 20), madera)); tina.position.set(0.3, 0.04, 0.6);
    const aguaT = add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 20), agua)); aguaT.position.set(0.3, 0.085, 0.6);
    return g;
  }
  // árbol de bosque de neblina: tronco + dos conos (helecho arbóreo / copa)
  const geoCono = new THREE.ConeGeometry(0.16, 0.42, 7), geoTronco = new THREE.CylinderGeometry(0.02, 0.028, 0.22, 6);
  function arbol(x, z, esc = 1) {
    const y = altura(x, z);
    const tronco = new THREE.Mesh(geoTronco, madera); tronco.scale.setScalar(esc); tronco.position.set(x, y + 0.11 * esc, z); tronco.castShadow = true; grupo.add(tronco);
    const copa = new THREE.Mesh(geoCono, bosque); copa.scale.setScalar(esc); copa.position.set(x, y + 0.38 * esc, z); copa.castShadow = true; copa.receiveShadow = true; grupo.add(copa);
    const copa2 = new THREE.Mesh(geoCono, bosque); copa2.scale.setScalar(esc * 0.7); copa2.position.set(x, y + 0.6 * esc, z); copa2.castShadow = true; grupo.add(copa2);
  }

  // --- claros: posiciones de cabañas y bungalows ---
  const claros = [
    { c: [-1.3, -1.0], r: 1.9 }, // claro medio (cabañas Neblina)
    { c: [-3.0, 1.6], r: 1.5 },  // claro alto (lotes)
    { c: [1.3, 2.2], r: 1.4 },   // claro bajo (bungalows junto al río)
  ];
  const cabanas = [[-1.9, -1.6, 0.4], [-0.7, -1.4, 0.15], [-1.4, -0.3, -0.3], [-0.2, -0.2, 0.5], [-2.4, -0.6, 0.9], [-3.2, 1.0, 0.6], [-2.5, 2.2, 0.2], [-3.6, 2.4, 1.0]];
  cabanas.forEach(([x, z, ry], i) => cabana(x, z, ry, i < 5 ? 1.15 : 0.95));
  const bungalows = [[0.9, 1.6, -0.5], [1.4, 2.8, -0.7], [0.6, 3.2, -0.2], [1.1, 0.5, -0.6]];
  bungalows.forEach(([x, z, ry]) => bungalow(x, z, ry));

  // sendero: pequeñas losas de madera que suben al mirador
  const sendero = [];
  for (let t = 0; t <= 1; t += 0.035) {
    const x = 0.2 - t * 3.4 + Math.sin(t * 6) * 0.35, z = 2.6 - t * 5.6;
    sendero.push([x, z]);
    const losa = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.12), madera);
    losa.position.set(x, altura(x, z) + 0.01, z); losa.rotation.y = t * 3; losa.receiveShadow = true; grupo.add(losa);
  }
  // mirador: plataforma circular de madera al final del sendero
  const [mx, mz] = sendero[sendero.length - 1];
  const mirador = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 32), madera);
  mirador.position.set(mx, altura(mx, mz) + 0.1, mz); mirador.castShadow = true; grupo.add(mirador);
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), madera);
    poste.position.set(mx + Math.cos(a) * 0.4, altura(mx, mz) + 0.19, mz + Math.sin(a) * 0.4); grupo.add(poste);
  }

  // bosque: árboles por todo el disco, salvo dentro de los claros y lejos del río
  const semilla = (n) => { let s = n; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
  const rnd = semilla(7);
  for (let i = 0; i < 380; i++) {
    const a = rnd() * Math.PI * 2, r = 5.4 * Math.sqrt(rnd());
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (claros.some(cl => Math.hypot(x - cl.c[0], z - cl.c[1]) < cl.r)) continue;
    if (Math.abs(x - (2.2 + Math.sin(z * 0.9) * 0.25)) < 0.35) continue;
    arbol(x, z, 0.55 + rnd() * 0.6);
  }
  // árboles grandes conservados dentro de los claros (el proyecto no tala)
  [[-0.9, -0.9], [-2.0, 0.2], [-3.4, 1.8], [1.0, 2.3]].forEach(([x, z]) => arbol(x, z, 1.25));

  grupo.position.y = -1.0;

  // --- rotación: scroll + arrastre ---
  let progreso = 0, objetivo = 0, arrastre = 0, arrastreObj = 0, pointerX = null;
  window.MAQUETA = { setProgress: p => { objetivo = p; } };
  canvas.addEventListener('pointerdown', e => { pointerX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (pointerX !== null) { arrastreObj += (e.clientX - pointerX) * 0.008; pointerX = e.clientX; } });
  canvas.addEventListener('pointerup', () => { pointerX = null; });
  canvas.addEventListener('pointercancel', () => { pointerX = null; });

  function ajustar() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * DPR) || canvas.height !== Math.floor(h * DPR)) {
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
  }
  (function animar() {
    requestAnimationFrame(animar);
    const rect = canvas.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    ajustar();
    progreso += (objetivo - progreso) * 0.07;
    arrastre += (arrastreObj - arrastre) * 0.1;
    grupo.rotation.y = progreso * Math.PI * 2 + arrastre + 0.4;
    // la cámara baja y se acerca a medida que avanzas: de "vista de mesa" a "vista desde el sendero"
    camera.position.y = 6.4 - progreso * 2.4;
    camera.position.z = 13.5 - progreso * 2.0;
    camera.lookAt(0, 0.3 + progreso * 0.3, 0);
    renderer.render(scene, camera);
  })();
})();
