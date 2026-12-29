// ============================================================
// Maqueta arquitectónica 3D (procedural, sin archivos externos)
// Tres volúmenes escalonados con losas, balcones y vidrio, sobre
// un podio y una base circular, con sombras suaves: aspecto de
// maqueta física blanca. Gira con el scroll y se puede arrastrar.
// En un proyecto real se sustituye por el GLB del arquitecto
// (GLTFLoader) sin cambiar el resto.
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
  camera.position.set(0, 4.2, 12.5); camera.lookAt(0, 1.6, 0);

  // --- luces: cielo suave + sol direccional con sombra ---
  scene.add(new THREE.HemisphereLight(0xf3efe6, 0x1a1a1f, 1.1));
  const sol = new THREE.DirectionalLight(0xfff2dc, 2.2);
  sol.position.set(5, 9, 6); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 6;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(sol);
  const relleno = new THREE.DirectionalLight(0xd6c29a, 0.5); relleno.position.set(-6, 3, -4); scene.add(relleno);

  // --- materiales "maqueta" ---
  const blanco = new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.92, metalness: 0 });
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.25, metalness: 0.6 });
  const base = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 1 });
  const champan = new THREE.MeshStandardMaterial({ color: 0xd6c29a, roughness: 0.5, metalness: 0.3 });

  const grupo = new THREE.Group(); scene.add(grupo);
  const caja = (w, h, d, m, x, y, z, sombra = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y + h / 2, z); mesh.castShadow = sombra; mesh.receiveShadow = true; grupo.add(mesh); return mesh;
  };

  // base circular (la "mesa" de la maqueta) y podio
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.18, 96), base);
  disco.position.y = -0.09; disco.receiveShadow = true; grupo.add(disco);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.02, 8, 160), champan); aro.rotation.x = Math.PI / 2; aro.position.y = 0.0; grupo.add(aro);
  caja(5.2, 0.42, 3.0, blanco, 0, 0, 0);
  // plaza y jardines sobre el podio
  for (let i = 0; i < 18; i++) {
    const arbol = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 1 }));
    arbol.position.set(-2.3 + Math.random() * 4.6, 0.55, (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.25));
    arbol.castShadow = true; grupo.add(arbol);
  }

  // torre escalonada: cada piso = losa blanca + vidrio retranqueado + balcón
  function torre(cx, cz, w, d, pisos, altoPiso = 0.3, retroceso = 0.035) {
    let y = 0.42;
    for (let i = 0; i < pisos; i++) {
      const f = 1 - i * retroceso;          // cada piso retrocede un poco (terrazas)
      const wi = w * f, di = d * f;
      caja(wi, 0.06, di, blanco, cx, y, cz);                                   // losa
      caja(wi - 0.18, altoPiso - 0.06, di - 0.18, vidrio, cx, y + 0.06, cz);   // vidrio
      // balcón frontal
      caja(wi * 0.55, 0.03, 0.22, blanco, cx, y + 0.06, cz + di / 2 + 0.11);
      y += altoPiso;
    }
    caja(w * (1 - pisos * retroceso) * 0.6, 0.18, d * 0.6, blanco, cx, y, cz); // cuarto de máquinas / coronación
    return y;
  }
  const topA = torre(0.0, 0.0, 1.6, 1.6, 15);
  torre(-1.75, 0.35, 1.25, 1.25, 10);
  torre(1.7, -0.25, 1.15, 1.3, 7);
  // "piscina" en el rooftop de la torre principal
  const agua = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.9), new THREE.MeshStandardMaterial({ color: 0x7fb6c9, roughness: 0.1, metalness: 0.2 }));
  agua.position.set(-0.3, topA + 0.19, 0.1); grupo.add(agua);

  grupo.position.y = -1.2;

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
    grupo.rotation.y = progreso * Math.PI * 2 + arrastre - 0.5;
    // la cámara baja y se acerca a medida que avanzas: de "vista de mesa" a "vista de calle"
    camera.position.y = 4.2 - progreso * 1.6;
    camera.position.z = 12.5 - progreso * 1.8;
    camera.lookAt(0, 1.4 + progreso * 0.6, 0);
    renderer.render(scene, camera);
  })();
})();
