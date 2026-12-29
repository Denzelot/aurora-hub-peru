// Escena del alineador: el scroll coloca la férula, alinea los dientes y la retira.
(() => {
const seccion = document.getElementById('ortodoncia'), caja = document.getElementById('arco');
if (!window.B3 || !caja) return;
const { quieto, clamp, ss, mix, esmalte, estudio } = B3;
const st = estudio(caja, 'Arcada dental en 3D con un alineador transparente');
if (!st) { caja.classList.add('sin3d'); return; }
const { R, S, cam } = st;

const { eje, ferula, plastico, pon } = B3.arcada(esmalte); S.add(eje);

let p = 0, meta = 0, ancho = 1, alto = 1, visible = false, antes = 0, firma = '';
const pasos = [...seccion.querySelectorAll('[data-fase]')], barra = document.getElementById('avance');
function coloca() {
  pon(1 - ss(p, .34, .78));
  const sube = 1 - ss(p, .06, .3) + ss(p, .82, .98);
  ferula.position.y = sube * 3; ferula.position.z = sube * .5; plastico.opacity = .5 * (1 - ss(p, .9, 1) * .5);
  eje.rotation.y = mix(-.42, .3, ss(p, 0, 1));
  const asp = ancho / alto, d = 21.6 * Math.max(1, 1.08 / asp), inc = .52;
  cam.position.set(0, .9 + Math.sin(inc) * d, Math.cos(inc) * d); cam.lookAt(0, .9, 0);
  const f = p < .34 ? 0 : p < .8 ? 1 : 2; pasos.forEach((e, i) => e.toggleAttribute('data-activo', i === f));
  if (barra) barra.style.width = p * 100 + '%';
}
function lee() { const r = seccion.getBoundingClientRect(); meta = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
function mide() {
  if (!caja.clientWidth || !caja.clientHeight) return;
  ancho = caja.clientWidth; alto = caja.clientHeight;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, ancho < 760 ? 1.75 : 2)); R.setSize(ancho, alto, false);
  cam.aspect = ancho / alto; cam.updateProjectionMatrix(); firma = ''; lee();
}
addEventListener('scroll', lee, { passive: true });
new ResizeObserver(mide).observe(caja);
new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { rootMargin: '200px' }).observe(caja);
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!visible || document.hidden) return;
  p = quieto ? [0, .5, 1][Math.round(meta * 2)] : Math.abs(meta - p) < .0004 ? meta : mix(p, meta, 1 - Math.exp(-dt * 7));
  const s = [p, ancho, alto].map(v => v.toFixed(4)).join(); if (s === firma) return; firma = s;
  coloca(); R.render(S, cam);
}
mide(); coloca(); R.render(S, cam);
requestAnimationFrame(cuadro);
})();
