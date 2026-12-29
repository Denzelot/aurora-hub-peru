// ============================================================
// Partículas con Three.js
//  a) hero:  luciérnagas / polvo de neblina con paralaje de ratón
//  b) morph: nube de 24 000 puntos (neblina) que se transforma en
//            la ladera con cabañas, bungalows y árboles (uProgress 0→1)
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
// a) LUCIÉRNAGAS (hero y cta)
// ============================================================
function polvo(canvasId, { cantidad = 900, color = 0xdcb87c, tam = 0.06, caja = [14, 8, 6] } = {}) {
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
        p.y += sin(uTime*0.35 + aFase) * 0.25;
        p.x += cos(uTime*0.22 + aFase*1.7) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = uTam * aEsc / -mv.z;
        // luciérnaga: parpadeo lento con picos de brillo
        float latido = pow(0.5 + 0.5*sin(uTime*0.9 + aFase*3.0), 3.0);
        vAlpha = 0.15 + 0.85 * latido;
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
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    ajustar(renderer, camera, canvas);
    mat.uniforms.uTime.value = reloj.getElapsedTime();
    puntos.rotation.y += (mx * 0.25 - puntos.rotation.y) * 0.04;
    puntos.rotation.x += (my * 0.15 - puntos.rotation.x) * 0.04;
    renderer.render(scene, camera);
  })();
}
polvo('particulas-hero', { cantidad: 1100, tam: 0.055 });
polvo('particulas-cta', { cantidad: 500, tam: 0.05, color: 0xffffff, caja: [18, 8, 6] });

// ============================================================
// b) MORPH: neblina → ladera con cabañas
// ============================================================
(function morph() {
  const canvas = document.getElementById('particulas-morph');
  if (!canvas) return;
  const N = 24000;
  const renderer = crearRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 4.6, 12.5); camera.lookAt(0, 0.6, 0);

  // --- origen: banco de neblina (elipsoide ancho y bajo, más denso abajo) ---
  const desde = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 3.4 * Math.cbrt(Math.random()), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    desde[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.8;
    desde[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.55 + 0.4;
    desde[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) * 0.9;
  }

  // --- destino: ladera + cabañas (cuerpo + techo a dos aguas) + bungalows + árboles (conos) ---
  const altura = (x, z) => Math.max(0.55 - z * 0.22 - x * 0.08 + 0.25 * Math.exp(-((x + 1.5) ** 2 + (z + 1.2) ** 2) / 4) - 0.35 * Math.exp(-((x - 2.2) ** 2) / 1.1), 0.05);
  const hasta = new Float32Array(N * 3);
  const tipo = new Float32Array(N); // 0 suelo, 1 cabaña, 2 árbol  (colorea distinto)
  let idx = 0;
  const poner = (x, y, z, t) => { if (idx >= N) return; hasta[idx * 3] = x; hasta[idx * 3 + 1] = y; hasta[idx * 3 + 2] = z; tipo[idx] = t; idx++; };

  // cabaña: muestreo de superficie de muros + dos faldones del techo + deck
  function cabana(cx, cz, ry, esc, n) {
    const y0 = altura(cx, cz), w = 0.9 * esc, d = 1.2 * esc, h = 0.42 * esc, alto = 0.42 * esc;
    const cos = Math.cos(ry), sin = Math.sin(ry);
    for (let i = 0; i < n; i++) {
      let x, y, z; const u = Math.random();
      if (u < 0.45) { // muros
        const cara = Math.floor(Math.random() * 4);
        x = (Math.random() - 0.5) * w; y = Math.random() * h; z = (Math.random() - 0.5) * d;
        if (cara === 0) x = -w / 2; else if (cara === 1) x = w / 2; else if (cara === 2) z = -d / 2; else z = d / 2;
      } else if (u < 0.85) { // techo: dos planos inclinados
        const lado = Math.random() < 0.5 ? -1 : 1, s = Math.random();
        x = lado * (w * 1.15 / 2) * (1 - s); y = h + alto * s; z = (Math.random() - 0.5) * d * 1.1;
      } else { // deck
        x = (Math.random() - 0.5) * w * 1.1; y = 0; z = d / 2 + Math.random() * 0.5 * esc;
      }
      poner(cx + x * cos - z * sin, y0 + y, cz + x * sin + z * cos, 1);
    }
  }
  function arbol(cx, cz, esc, n) {
    const y0 = altura(cx, cz);
    for (let i = 0; i < n; i++) {
      const s = Math.random(), a = Math.random() * Math.PI * 2, r = 0.22 * esc * (1 - s);
      const doble = Math.random() < 0.35;
      const yb = doble ? 0.55 * esc : 0.22 * esc, hc = doble ? 0.4 * esc : 0.55 * esc, rr = doble ? r * 0.7 : r;
      poner(cx + Math.cos(a) * rr, y0 + yb + hc * s, cz + Math.sin(a) * rr, 2);
    }
  }
  const cabanas = [[-1.9, -1.6, 0.4, 1], [-0.7, -1.4, 0.15, 1], [-1.4, -0.3, -0.3, 1], [-0.2, -0.2, 0.5, 1], [-2.4, -0.6, 0.9, 1], [-3.2, 1.0, 0.6, 0.85], [-2.5, 2.2, 0.2, 0.85], [-3.6, 2.4, 1.0, 0.85]];
  cabanas.forEach(([x, z, ry, esc]) => cabana(x, z, ry, esc, 1250));
  [[0.9, 1.6, -0.5], [1.4, 2.8, -0.7], [0.6, 3.2, -0.2], [1.1, 0.5, -0.6]].forEach(([x, z, ry]) => cabana(x, z, ry, 0.62, 600));
  // árboles alrededor de los claros
  const claros = [[-1.3, -1.0, 1.9], [-3.0, 1.6, 1.5], [1.3, 2.2, 1.4]];
  let intentos = 0;
  while (idx < N * 0.72 && intentos < 20000) {
    intentos++;
    const a = Math.random() * Math.PI * 2, r = 5.2 * Math.sqrt(Math.random());
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (claros.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
    if (Math.abs(x - 2.2) < 0.35) continue;
    arbol(x, z, 0.5 + Math.random() * 0.6, 22);
  }
  // resto: suelo de la ladera (puntos finos) y el río
  while (idx < N) {
    const a = Math.random() * Math.PI * 2, r = 5.6 * Math.sqrt(Math.random());
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    poner(x, altura(x, z) - 0.01, z, 0);
  }
  const retardo = new Float32Array(N); for (let i = 0; i < N; i++) retardo[i] = Math.random();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(desde, 3));
  geo.setAttribute('aHasta', new THREE.BufferAttribute(hasta, 3));
  geo.setAttribute('aRetardo', new THREE.BufferAttribute(retardo, 1));
  geo.setAttribute('aTipo', new THREE.BufferAttribute(tipo, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 }, uTime: { value: 0 }, uTex: { value: TEX },
      uNiebla: { value: new THREE.Color(0x9aa6b0) }, uMadera: { value: new THREE.Color(0xf0dcb0) }, uBosque: { value: new THREE.Color(0x8fc48a) }, uSuelo: { value: new THREE.Color(0x6c7a72) },
      uTam: { value: 2.3 * DPR },
    },
    vertexShader: `
      attribute vec3 aHasta; attribute float aRetardo; attribute float aTipo;
      uniform float uProgress; uniform float uTime; uniform float uTam;
      varying float vMix; varying float vTipo;
      void main(){
        float t = clamp((uProgress - aRetardo*0.45) / 0.55, 0.0, 1.0);
        t = t*t*(3.0-2.0*t);
        vec3 p = mix(position, aHasta, t);
        float ruido = (1.0 - t) * 0.14;                   // la neblina respira hasta posarse
        p.x += sin(uTime*0.5 + position.y*2.0) * ruido;
        p.y += cos(uTime*0.4 + position.x*2.0) * ruido * 0.6;
        p.z += sin(uTime*0.3 + position.z*2.0) * ruido;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        float base = aTipo < 0.5 ? 0.55 : 1.0;             // el suelo con puntos más finos
        gl_PointSize = uTam * (26.0 / -mv.z) * (0.7 + 0.5*t) * base;
        vMix = t; vTipo = aTipo;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uNiebla; uniform vec3 uMadera; uniform vec3 uBosque; uniform vec3 uSuelo; uniform sampler2D uTex;
      varying float vMix; varying float vTipo;
      void main(){
        vec4 tx = texture2D(uTex, gl_PointCoord);
        vec3 destino = vTipo > 1.5 ? uBosque : (vTipo > 0.5 ? uMadera : uSuelo);
        vec3 c = mix(uNiebla, destino, vMix);
        float a = vTipo < 0.5 ? 0.35 : 0.5 + 0.4*vMix;
        gl_FragColor = vec4(c, tx.a * a); }`,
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
    progreso += (objetivo - progreso) * 0.08;
    mat.uniforms.uProgress.value = progreso;
    mat.uniforms.uTime.value = reloj.getElapsedTime();
    nube.rotation.y = -0.4 + progreso * 0.9 + reloj.getElapsedTime() * 0.03;
    nube.position.x = 1.9 * (1 - progreso * 0.15);
    nube.position.y = -0.9;
    renderer.render(scene, camera);
  })();
})();
