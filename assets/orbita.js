/* Órbita: portafolio en anillo 3D para la portada. WebGL2 sin librerías; si no hay WebGL2 queda la lista normal de enlaces.
   Fuente: aurora-hub-negocio/portafolio/orbita.js (lo copia seccion_web.py) */
(() => {
const caja = document.getElementById('orbita'); if (!caja) return;
const cv = caja.querySelector('canvas'), gl = cv.getContext('webgl2', {antialias: false, alpha: true, depth: false, powerPreference: 'low-power'}), no = () => { caja.classList.remove('on'); caja.classList.add('no'); }; if (!gl) return no();
const items = [...caja.querySelectorAll('.orb-l a')], N = items.length, $ = s => caja.querySelector(s);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, fino = matchMedia('(pointer: fine)').matches, CICLO = 4600;
const W = 3.2, H = 2, RA = N * (W + .42) / (2 * Math.PI), PASO = 2 * Math.PI / N, F = 1 / Math.tan(17 * Math.PI / 180);
const mod = (a, n) => ((a % n) + n) % n;

const VS = `#version 300 es
in vec2 p; uniform float ang,ra,asp,ref; uniform vec4 cam; uniform vec2 pit; out vec2 v; out float cara;
void main(){ v=p; float x=(p.x-.5)*${W.toFixed(2)}, y=(p.y-.5)*${H.toFixed(2)}; if(ref>.5) y=-${(H + .06).toFixed(2)}-y;
 float t=ang+x/ra; vec3 n=vec3(sin(t),0.,cos(t)), q=n*ra+vec3(0.,y,0.)-cam.xyz; cara=dot(n,-q);
 float yv=q.y*pit.x-q.z*pit.y, zv=q.y*pit.y+q.z*pit.x; gl_Position=vec4(q.x*cam.w/asp,yv*cam.w,0.,-zv); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in float cara; uniform sampler2D mini,full; uniform vec4 rec; uniform float luz,op,act,ref,mez; out vec4 o;
void main(){ vec2 s=vec2(1.6,1.), u=cara>0.?v:vec2(1.-v.x,v.y), q=abs((v-.5)*s)-s*.5+.05; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.05, aa=fwidth(d);
 vec3 c=mix(texture(mini,rec.xy+clamp(u,.01,.99)*rec.zw).rgb,texture(full,u).rgb,mez)*luz; if(cara<0.) c*=.35;
 float b=smoothstep(-.014-aa,-.014+aa,d); c=mix(c,mix(vec3(.42,.6,.66)*max(luz,.35),vec3(.17,.96,.78),act),b*.85);
 float a=(1.-smoothstep(-aa,aa,d))*op*(ref>.5?pow(1.-v.y,2.2)*.38:1.); o=vec4(c*a,a); }`;
const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return no();
const U = {}; for (const n of ['ang', 'ra', 'asp', 'ref', 'cam', 'pit', 'mini', 'full', 'rec', 'luz', 'op', 'act', 'mez']) U[n] = gl.getUniformLocation(pr, n);
const SEG = 28, vb = []; for (let i = 0; i <= SEG; i++) vb.push(i / SEG, 0, i / SEG, 1);
gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vb), gl.STATIC_DRAW);
const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(U.mini, 0); gl.uniform1i(U.full, 1); gl.uniform1f(U.ra, RA);

const af = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
const textura = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 18, 26, 255])); return t; };
const cargar = (src, t, listo) => { const im = new Image(); im.decoding = 'async'; im.src = src; im.decode().then(() => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  if (af) gl.texParameteri(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4); listo(); pedir(); }).catch(() => {}); };
const mini = textura(), vacia = textura(), COL = +caja.dataset.col, FIL = Math.ceil(N / COL), tx = items.map(() => ({t: vacia, m: 0, ok: false, ped: false}));
const grande = i => { const x = tx[i = mod(i, N)]; if (x.ped) return; x.ped = true; const t = textura(); cargar(items[i].dataset.img, t, () => { x.t = t; x.ok = true; }); };

let pos = 0, meta = 0, vis = false, cerca = false, cua = 0, ult = 0, asp = 1, incl = 0, inclM = 0, orden = [], arr = null, pausa = quieto, encima = false, espera = 0, ficha = -1, C = null, m = false;
function medida() { const w = caja.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, w < 760 ? 2 : 1.5); if (!w || !h) return; const cw = Math.round(w * r), ch = Math.round(h * r); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); }
  asp = w / h; m = w < 760; const d = Math.max(W * F / (2 * asp * (m ? .84 : .47)), H * F / (2 * .64)), cy = m ? 1.5 : 1.55, ly = m ? -.1 : -.12, l = Math.hypot(cy - ly, d); C = {y: cy, z: RA + d, c: d / l, s: (cy - ly) / l}; pedir(); }
const angulo = i => (i - pos) * PASO + incl;
function punto(a, x, y) { const t = a + x / RA, X = Math.sin(t) * RA, Y = y - C.y, Z = Math.cos(t) * RA - C.z, w = -(Y * C.s + Z * C.c); return [(X * F / asp / w + 1) / 2 * caja.clientWidth, (1 - (Y * C.c - Z * C.s) * F / w) / 2 * cv.clientHeight]; }
function tocada(px, py) { for (const i of [...orden].reverse()) { const a = angulo(i); if (Math.cos(a) < .3) continue; const q = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(p => punto(a, p[0], p[1])); let s = 0;
    for (let k = 0; k < 4; k++) { const [x1, y1] = q[k], [x2, y2] = q[(k + 1) % 4]; s += Math.sign((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)); } if (Math.abs(s) === 4) return i; } return -1; }
function dibujar() { if (!C) return; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.asp, asp); gl.uniform4f(U.cam, 0, C.y, C.z, F); gl.uniform2f(U.pit, C.c, C.s); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mini); gl.activeTexture(gl.TEXTURE1);
  orden = items.map((_, i) => i).sort((a, b) => Math.cos(angulo(a)) - Math.cos(angulo(b)));
  for (const i of orden) { const a = angulo(i), c = Math.cos(a), k = Math.abs(mod(i - pos + N / 2, N) - N / 2), f = Math.max(0, 1 - k), x = tx[i]; gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1f(U.ang, a); gl.uniform1f(U.mez, x.m); gl.uniform4f(U.rec, (i % COL) / COL, 1 - (Math.floor(i / COL) + 1) / FIL, 1 / COL, 1 / FIL);
    gl.uniform1f(U.luz, .3 + .7 * Math.pow(Math.max(0, c), 3) * (.62 + .38 * f)); gl.uniform1f(U.op, c > 0 ? 1 : .55); for (const r of [1, 0]) { gl.uniform1f(U.ref, r); gl.uniform1f(U.act, r ? 0 : f); gl.drawArrays(gl.TRIANGLE_STRIP, 0, vb.length / 2); } } }
function cuadro(t) { cua = 0; const dt = Math.min(.05, (t - ult) / 1000 || .016); ult = t; let mas = false;
  if (!arr) { const d = meta - pos; if (Math.abs(d) > .0006) { pos = quieto ? meta : pos + d * (1 - Math.exp(-dt * 5.2)); mas = true; } else pos = meta; } else mas = arr.mov;
  if (Math.abs(inclM - incl) > .0002) { incl += (inclM - incl) * (1 - Math.exp(-dt * 6)); mas = true; }
  for (const x of tx) if (x.ok && x.m < 1) { x.m = Math.min(1, x.m + dt * 3.5); mas = true; }
  dibujar(); textos(); if (mas) pedir(); }
function pedir() { if (vis && !cua) cua = requestAnimationFrame(cuadro); }
function textos() { const i = mod(Math.round(arr ? pos : meta), N); if (i === ficha) return; ficha = i; const a = items[i], pub = 'pub' in a.dataset;
  $('.orb-k').textContent = pub ? 'Web publicada' : 'Demo'; $('.orb-k').classList.toggle('demo', !pub); $('.orb-t').textContent = a.querySelector('b').textContent; $('.orb-d').textContent = a.querySelector('small').textContent;
  const v = $('.orb-ir'); v.href = a.href; v.textContent = pub ? 'Ver la web ↗' : 'Abrir la demo ↗'; const c = $('.orb-caso'); c.hidden = !a.dataset.caso; if (a.dataset.caso) c.href = a.dataset.caso; $('.orb-n').textContent = String(i + 1).padStart(2, '0') + ' / ' + N;
  if (cerca) for (const k of [0, 1, -1]) grande(i + k); }
function ir(n, mano) { meta = Math.round(n); if (mano) { espera = performance.now() + 9000; $('.orb-f').setAttribute('aria-live', 'polite'); } pedir(); textos(); }

setInterval(() => { if (!vis || pausa || encima || arr || document.hidden || performance.now() < espera) return; $('.orb-f').setAttribute('aria-live', 'off'); ir(meta + 1); }, CICLO);
$('.orb-a').onclick = () => ir(meta - 1, true); $('.orb-s').onclick = () => ir(meta + 1, true);
const bp = $('.orb-p'), pinta = () => { bp.textContent = pausa ? '▶' : '❚❚'; bp.setAttribute('aria-label', pausa ? 'Reanudar el giro' : 'Pausar el giro'); }; bp.onclick = () => { pausa = !pausa; espera = 0; pinta(); }; pinta(); if (quieto) bp.hidden = true;
caja.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); ir(meta + (e.key === 'ArrowLeft' ? -1 : 1), true); } });
const fi = $('.orb-f'); fi.addEventListener('pointerenter', () => encima = true); fi.addEventListener('pointerleave', () => encima = false); caja.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) encima = true; }); caja.addEventListener('focusout', () => encima = false);
const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { if (e.button) return; arr = {x: e.clientX, p: pos, u: e.clientX, t: e.timeStamp, v: 0, mov: false}; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!arr) { if (fino) { const [x, y] = xy(e); cv.style.cursor = tocada(x, y) < 0 ? 'grab' : 'pointer'; if (!quieto) { inclM = (x / caja.clientWidth - .5) * -.05; pedir(); } } return; }
  const dx = e.clientX - arr.x; if (Math.abs(dx) > 6) { arr.mov = true; cv.style.cursor = 'grabbing'; } const an = caja.clientWidth * (m ? .8 : .5), dt = Math.max(1, e.timeStamp - arr.t); arr.v = .7 * arr.v + .3 * (e.clientX - arr.u) / an / dt; arr.u = e.clientX; arr.t = e.timeStamp; if (arr.mov) { pos = arr.p - dx / an; pedir(); } });
const soltar = e => { if (!arr) return; const a = arr; arr = null; cv.style.cursor = ''; if (a.mov) { const b = Math.round(a.p); let n = Math.round(pos - a.v * 160); if (n === b && Math.abs(pos - b) > .16) n = b + Math.sign(pos - b); ir(n, true); return; }
  if (e.type !== 'pointerup') return; const [x, y] = xy(e), i = tocada(x, y); if (i < 0) return; const k = mod(i - Math.round(meta) + N / 2, N) - N / 2; if (Math.abs(k) < .5) $('.orb-ir').click(); else ir(meta + k, true); };
cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar); cv.addEventListener('pointerleave', () => { if (!arr) { inclM = 0; pedir(); } });
cv.addEventListener('webglcontextlost', () => { vis = false; no(); });

caja.classList.remove('no'); caja.classList.add('on'); new ResizeObserver(medida).observe(caja); medida(); textos();
new IntersectionObserver((es, o) => { if (!es.some(e => e.isIntersecting)) return; o.disconnect(); cerca = true; cargar(caja.dataset.mini, mini, () => {}); for (const k of [0, 1, -1]) grande(ficha + k); }, {rootMargin: '80px'}).observe(caja);
new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; if (vis) { espera = Math.max(espera, performance.now() + 1200); pedir(); } }, {threshold: .05}).observe(caja);
})();
