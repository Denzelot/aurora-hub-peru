/* Aviso de cookies y consentimiento (13/12/2026).
   Cada página deja preparadas las colas de Google Analytics (gtag) y del píxel de Meta (fbq), pero no descarga nada.
   Aquí se descargan solo si la persona pulsa «Aceptar». La elección se guarda en este navegador. */
(function () {
  var CLAVE = 'aurora-consentimiento';   // 'si' | 'no'
  var GA = 'https://www.googletagmanager.com/gtag/js?id=G-5MK8ED3B0G';
  var META = 'https://connect.facebook.net/en_US/fbevents.js';
  var cargado = false, caja = null, sinAlmacen = null;

  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return sinAlmacen; } }
  function guardar(v) { sinAlmacen = v; try { localStorage.setItem(CLAVE, v); } catch (e) {} }

  function inyectar(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

  function cargar() {
    if (cargado || leer() !== 'si') return;
    cargado = true;
    if (window.gtag) inyectar(GA);
    if (window.fbq) inyectar(META);
  }

  // como antes del aviso: con la primera interacción o 3,5 s después de cargar, para no frenar la primera vista
  function cargarPronto() {
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { addEventListener(e, cargar, { once: true, passive: true }); });
    if (document.readyState === 'complete') setTimeout(cargar, 3500);
    else addEventListener('load', function () { setTimeout(cargar, 3500); });
  }

  function borrarCookies() {
    var dominio = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_fbp|_fbc)/.test(n)) return;
      ['', '; domain=' + dominio, '; domain=.' + dominio].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
    });
  }

  function hueco() {
    var alto = caja ? caja.offsetHeight : 0;
    document.documentElement.style.setProperty('--ah-ck', alto + 'px');
    document.documentElement.classList.toggle('ah-con-aviso', alto > 0);
  }

  function elegir(v) {
    var antes = leer();
    guardar(v);
    if (caja) { caja.remove(); caja = null; }
    hueco();
    if (v === 'si') cargar();
    else if (antes === 'si') { borrarCookies(); location.reload(); }
  }

  function mostrar() {
    if (caja) return;
    caja = document.createElement('div');
    caja.className = 'ah-ck';
    caja.setAttribute('role', 'region');
    caja.setAttribute('aria-label', 'Aviso de cookies');
    caja.innerHTML = '<span class="ah-ck-t">Usamos cookies de Google y Meta solo si aceptas. <a href="/privacidad/#medicion">Detalles</a></span>' +
      '<span class="ah-ck-b"><button type="button" data-v="no">Solo necesarias</button><button type="button" data-v="si">Aceptar</button></span>';
    caja.addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v) elegir(v); });
    document.body.appendChild(caja);
    hueco();
  }

  var css = document.createElement('style');
  css.textContent = '.ah-ck{position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 10px;' +
    'padding:5px 10px calc(5px + env(safe-area-inset-bottom));border-top:1px solid rgba(143,179,182,.3);background:rgba(4,14,21,.97);' +
    'color:#e6fbfa;font:400 11.5px/1.3 system-ui,-apple-system,sans-serif}' +
    '.ah-ck a{color:#2cf5c8;text-decoration:underline}.ah-ck-t{flex:0 1 auto;max-width:calc(100% - 205px);min-width:130px}.ah-ck-b{display:flex;gap:6px;flex:none}' +
    '.ah-ck button{font:600 11.5px/1 system-ui,-apple-system,sans-serif;padding:8px 10px;border-radius:999px;border:1px solid #2cf5c8;background:transparent;color:#e6fbfa;cursor:pointer}' +
    /* el aviso no tapa botones: se hace sitio debajo y se suben las barras y el botón fijos */
    '@media (max-width:359px){.ah-ck .ah-ck-t{max-width:100%;flex-basis:100%;text-align:center}}' +
    'html.ah-con-aviso body{padding-bottom:var(--ah-ck)}' +
    'html.ah-con-aviso :is(.barra,.sticky){bottom:var(--ah-ck)}' +
    'html.ah-con-aviso .wa{bottom:calc(var(--ah-ck) + 10px)}' +
    'html.ah-con-aviso #mmenu{padding-bottom:calc(var(--ah-ck) + 20px)}';
  document.head.appendChild(css);

  // botón «Cambiar mi elección» (página de privacidad)
  document.querySelectorAll('[data-consentimiento]').forEach(function (b) { b.addEventListener('click', mostrar); });
  addEventListener('resize', hueco);

  var eleccion = leer();
  if (eleccion === 'si') cargarPronto();
  else if (eleccion !== 'no') mostrar();
})();
