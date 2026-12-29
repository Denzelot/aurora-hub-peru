// ============================================================
// Partículas con Three.js
//  a) hero:  polvo de luz flotante con paralaje de ratón
//  b) morph: nube de 24 000 puntos que se transforma en el
//            edificio con el scroll (uniform uProgress 0→1)
//  c) cta:   campo suave de puntos en el cierre
// Expone window.MORPH.setProgress(p) para que app.js lo controle.
// ============================================================
import * as THREE from 'three';

const DPR = Math.min(window.devicePixelRatio, 1.8);

// ---------- utilidades ----------
function crearRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR);
  r.setClearColor(0x000000, 0);
  return r;
}
function ajustar(renderer, camera, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * DPR) || canvas.height !== Math.floor(h * DPR)) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}
// textura circular suave para los puntos (evita cuadrados)
function texturaPunto() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.7)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = texturaPunto();

// ============================================================
// a) POLVO DE LUZ (hero y cta)
// ============================================================
function polvo(canvasId, { cantidad = 900, color = 0xd6c29a, tam = 0.06, caja = [14, 8, 6] } = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const renderer = crearRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100); camera.position.z = 8;

  const pos = new Float32Array(cantidad * 3), fase = new Float32Array(cantidad), esc = new Float32Array(cantidad);
  for (let i = 0; i < cantidad; i++) {
    pos[i * 3] = (Math.random() - 0.5) * caja[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * caja[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * caja[2];
    fase[i] = Math.random() * Math.PI * 2; esc[i] = 0.4 + Math.random() * 1.2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
  geo.setAttribute('aEsc', new THREE.BufferAttribute(esc, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uTex: { value: TEX }, uTam: { value: tam * DPR * 120 } },
    vertexShader: `
      attribute float aFase; attribute float aEsc; uniform float uTime; uniform float uTam; varying float vAlpha;
      void main(){
        vec3 p = position;
        p.y += sin(uTime*0.35 + aFase) * 0.25;           // flotación lenta
        p.x += cos(uTime*0.22 + aFase*1.7) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = uTam * aEsc / -mv.z;
        vAlpha = 0.35 + 0.65 * (0.5 + 0.5*sin(uTime*0.8 + aFase*3.0)); // parpadeo suave
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform sampler2D uTex; varying float vAlpha;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * vAlpha * 0.9); }`,
  });
  const puntos = new THREE.Points(geo, mat); scene.add(puntos);

  let mx = 0, my = 0;
  window.addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); });
  const reloj = new THREE.Clock();
  (function animar() {
    requestAnimationFrame(animar);
    const rect = canvas.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return; // no renderizar fuera de pantalla
    ajustar(renderer, camera, canvas);
    mat.uniforms.uTime.value = reloj.getElapsedTime();
    puntos.rotation.y += (mx * 0.25 - puntos.rotation.y) * 0.04; // paralaje con el ratón
    puntos.rotation.x += (my * 0.15 - puntos.rotation.x) * 0.04;
    renderer.render(scene, camera);
  })();
}
polvo('particulas-hero', { cantidad: 1100, tam: 0.055 });
polvo('particulas-cta', { cantidad: 500, tam: 0.05, color: 0xffffff, caja: [18, 8, 6] });

// ============================================================
// b) MORPH: nube → edificio
// ============================================================
(function morph() {
  const canvas = document.getElementById('particulas-morph');
  if (!canvas) return;
  const N = 24000;
  const renderer = crearRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 3.2, 12.5); camera.lookAt(0, 1.9, 0);

  // --- posiciones de origen: galaxia difusa ---
  const desde = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 3.2 * Math.cbrt(Math.random()), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    desde[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.6;
    desde[i * 3 + 1] = r * Math.cos(ph) * 0.9 + 1.4;
    desde[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }

  // --- posiciones destino: superficie de un conjunto de volúmenes (la "maqueta") ---
  // Cada caja: [cx, cy(base), cz, ancho, alto, fondo, cuota de puntos]
  const cajas = [
    [0.0, 0, 0.0, 1.5, 4.6, 1.5, 0.34],     // torre principal
    [-1.55, 0, 0.35, 1.2, 3.2, 1.2, 0.22],  // torre media
    [1.5, 0, -0.2, 1.1, 2.1, 1.3, 0.16],    // torre baja
    [0.0, 0, 0.0, 4.6, 0.35, 2.6, 0.14],    // podio
    [0.0, 4.6, 0.0, 0.9, 0.25, 0.9, 0.04],  // coronación
  ];
  const hasta = new Float32Array(N * 3);
  let idx = 0;
  const puntoEnCaja = (c) => {
    const [cx, cy, cz, w, h, d] = c;
    const cara = Math.floor(Math.random() * 6);
    let x = (Math.random() - 0.5) * w, y = Math.random() * h, z = (Math.random() - 0.5) * d;
    if (cara === 0) x = -w / 2; else if (cara === 1) x = w / 2; else if (cara === 2) z = -d / 2; else if (cara === 3) z = d / 2; else if (cara === 4) y = h; else y = 0;
    // "pisos": agrupar y en bandas para sugerir plantas
    if (cara < 4) y = Math.round(y / 0.28) * 0.28;
    return [cx + x, cy + y, cz + z];
  };
  for (const c of cajas) {
    const n = Math.floor(N * c[6]);
    for (let i = 0; i < n && idx < N; i++, idx++) { const [x, y, z] = puntoEnCaja(c); hasta[idx * 3] = x * 0.82; hasta[idx * 3 + 1] = y * 0.82; hasta[idx * 3 + 2] = z * 0.82; }
  }
  for (; idx < N; idx++) { // resto: suelo con retícula (plano urbano)
    hasta[idx * 3] = (Math.random() - 0.5) * 9; hasta[idx * 3 + 1] = -0.02; hasta[idx * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  const retardo = new Float32Array(N); for (let i = 0; i < N; i++) retardo[i] = Math.random();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(desde, 3));
  geo.setAttribute('aHasta', new THREE.BufferAttribute(hasta, 3));
  geo.setAttribute('aRetardo', new THREE.BufferAttribute(retardo, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 }, uTime: { value: 0 }, uTex: { value: TEX },
      uColorA: { value: new THREE.Color(0x9aa6b8) }, uColorB: { value: new THREE.Color(0xe9dcc0) }, uTam: { value: 2.4 * DPR },
    },
    vertexShader: `
      attribute vec3 aHasta; attribute float aRetardo;
      uniform float uProgress; uniform float uTime; uniform float uTam;
      varying float vMix;
      void main(){
        // cada partícula arranca con un retardo distinto: la transformación "barre" la nube
        float t = clamp((uProgress - aRetardo*0.45) / 0.55, 0.0, 1.0);
        t = t*t*(3.0-2.0*t);
        vec3 p = mix(position, aHasta, t);
        // ruido de respiración que se apaga al llegar al edificio
        float ruido = (1.0 - t) * 0.12;
        p.x += sin(uTime*0.6 + position.y*2.0) * ruido;
        p.y += cos(uTime*0.5 + position.x*2.0) * ruido;
        p.z += sin(uTime*0.4 + position.z*2.0) * ruido;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = uTam * (26.0 / -mv.z) * (0.7 + 0.5*t);
        vMix = t;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColorA; uniform vec3 uColorB; uniform sampler2D uTex; varying float vMix;
      void main(){ vec4 tx = texture2D(uTex, gl_PointCoord); vec3 c = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(c, tx.a * (0.5 + 0.4*vMix)); }`,
  });
  const nube = new THREE.Points(geo, mat); scene.add(nube);

  let progreso = 0, objetivo = 0;
  window.MORPH = { setProgress: p => { objetivo = p; } };
  const reloj = new THREE.Clock();
  (function animar() {
    requestAnimationFrame(animar);
    const rect = canvas.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    ajustar(renderer, camera, canvas);
    progreso += (objetivo - progreso) * 0.08;             // suavizado del scroll
    mat.uniforms.uProgress.value = progreso;
    mat.uniforms.uTime.value = reloj.getElapsedTime();
    nube.rotation.y = -0.6 + progreso * 1.1 + reloj.getElapsedTime() * 0.03; // giro lento
    nube.position.x = 1.9 * (1 - progreso * 0.15);         // deja sitio al texto de la izquierda
    nube.position.y = -0.3;
    renderer.render(scene, camera);
  })();
})();
