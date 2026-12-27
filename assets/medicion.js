/* Origen de la visita y conversión de Google Ads (26/12/2026).
   - Añade al mensaje de WhatsApp un código corto que dice de dónde vino la visita: (G-WEB), (SEO), (IA), (RED).
     No guarda nada en el navegador: el código viaja en la dirección al pasar de una página a otra y se borra de la barra.
   - Anuncios de Google: poner en «Sufijo de URL final» utm_source=google&utm_medium=cpc&utm_campaign=web&utm_content=WEB
     (utm_content = grupo: WEB, TIENDA o BOT).
   - Conversión: vacía hasta tener la cuenta. Con ADS y ADS_CLIC llenos se envía junto a cada generate_lead,
     y solo a quien aceptó las cookies (el resto se cuenta por el código del mensaje).
   - Registro propio: cada clic en WhatsApp avisa a n8n (flujo «Aurora Hub · Clics de WhatsApp en la web») con página, botón,
     código de origen y tipo de dispositivo. Sin cookies ni datos de la persona. Si n8n está apagado no pasa nada: la web sigue igual. */
(function () {
  var ADS = '';        // 'AW-XXXXXXXXXX'
  var ADS_CLIC = '';   // etiqueta de la conversión «Clic en WhatsApp»
  var REGISTRO = 'https://n8n.aurorahubperu.com/webhook/aurora-clic-87f7cab1019e';   // '' = no registrar
  var CLICS = ['gclid', 'gbraid', 'wbraid'];

  var q = new URLSearchParams(location.search);
  var clics = CLICS.filter(function (k) { return q.get(k); });
  var corto = function (t) { return (t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); };

  function origen() {
    var fuente = (q.get('utm_source') || '').toLowerCase(), previo = q.get('o') || '', ref = '';
    if (clics.length || (fuente === 'google' && /^(cpc|ppc|paid)/i.test(q.get('utm_medium') || ''))) {
      // al cambiar de página se conserva el grupo del anuncio, que ya viene en «o»
      if (/^G(-[A-Z0-9]{1,6})?$/.test(previo)) return previo;
      var grupo = corto(q.get('utm_content'));
      return grupo ? 'G-' + grupo : 'G';
    }
    if (/^(G(-[A-Z0-9]{1,6})?|SEO|IA|RED)$/.test(previo)) return previo;
    try { ref = new URL(document.referrer).hostname.toLowerCase(); } catch (e) {}
    if (ref === location.hostname) ref = '';
    var de = fuente || ref;
    if (/chatgpt|openai|perplexity|gemini|copilot|claude/.test(de)) return 'IA';
    if (/facebook|instagram|tiktok|linkedin|youtube|^(fb|ig)$/.test(de)) return 'RED';
    if (/(^|\.)(google|bing|duckduckgo|yahoo|brave|ecosia)(\.|$)/.test(de)) return 'SEO';
    return '';
  }
  var O = origen();

  if (q.has('o')) {
    q.delete('o');
    var resto = q.toString();
    try { history.replaceState(history.state, '', location.pathname + (resto ? '?' + resto : '') + location.hash); } catch (e) {}
  }

  // la usa también wa() de la portada (formulario, cuestionario y asistente)
  window.ahMarcar = function (texto) {
    if (!O || !texto || texto.slice(-O.length - 2) === '(' + O + ')') return texto;
    return texto.replace(/\s+$/, '') + ' (' + O + ')';
  };

  function preparar(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !O) return;
    var u; try { u = new URL(a.href); } catch (x) { return; }
    if (/(^|\.)wa\.me$/.test(u.hostname)) {
      var texto = u.searchParams.get('text');
      if (texto) a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(window.ahMarcar(texto));
      return;
    }
    if (u.origin !== location.origin || a.hasAttribute('download')) return;
    if (u.pathname === location.pathname && u.hash) return;   // ancla de la misma página
    u.searchParams.set('o', O);
    clics.forEach(function (k) { u.searchParams.set(k, q.get(k)); });
    a.href = u.href;
  }
  ['pointerdown', 'click'].forEach(function (t) { document.addEventListener(t, preparar, true); });

  // solo en la web publicada, sin las visitas del equipo (?interno=1) ni las pruebas automáticas
  function registrable() {
    if (!REGISTRO || !navigator.sendBeacon || navigator.webdriver || location.hostname !== 'www.aurorahubperu.com') return false;
    try { return localStorage.getItem('ah_interno') !== '1'; } catch (e) { return true; }
  }
  var ultimo = 0;
  function registrar(boton) {
    if (!registrable() || Date.now() - ultimo < 2000) return;   // un doble toque cuenta una vez
    ultimo = Date.now();
    try {
      navigator.sendBeacon(REGISTRO, new URLSearchParams({ o: O, p: location.pathname.toLowerCase().slice(0, 120),
        c: (boton || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60), d: matchMedia('(pointer:coarse)').matches ? 'c' : 'p' }));
    } catch (e) {}
  }

  // todos los botones de WhatsApp de la web pasan por generate_lead
  if (window.gtag) {
    var original = window.gtag;
    if (ADS) original('config', ADS);
    window.gtag = function (tipo, nombre, datos) {
      original.apply(window, arguments);
      if (tipo !== 'event' || nombre !== 'generate_lead') return;
      if (ADS && ADS_CLIC) original('event', 'conversion', { send_to: ADS + '/' + ADS_CLIC });
      registrar((datos || {}).content_name);
    };
  }
  // quien llega de un anuncio y ya había aceptado: medir desde el primer momento, sin esperar 3,5 s
  window.ahPagado = O.charAt(0) === 'G' && O !== '';
})();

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
    if (window.ahPagado) { cargar(); return; }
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
