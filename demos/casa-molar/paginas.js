// Páginas interiores: se dibujan según el # de la dirección, sin recargar.
{
const C = window.CONTENIDO, CM = window.CM, casa = document.getElementById('v-inicio'), otra = document.getElementById('v-otra');
const $ = i => document.getElementById(i), soles = n => 'S/ ' + n.toLocaleString('en-US');
const boton = (cita, txt = 'Reservar cita') => `<a class="btn si" href="#reservar" data-cita="${cita}">${txt}</a>`;
const dudas = l => l.map((d, i) => `<details${i ? '' : ' open'}><summary>${d[0]}</summary><p>${d[1]}</p></details>`).join('');
const cierre = (t, cita) => `<section class="band cierre oscuro"><div class="in"><h2>${t}</h2>${boton(cita, 'Elegir día y hora')}</div></section>`;

/* ---------- Tratamiento ---------- */
function tratamiento(k) {
  const t = C[k], c = t.control;
  return `<section class="porta ${t.tono}"><div class="in">
    <div class="txt"><p class="ruta-mini"><a href="#tratamientos">Tratamientos</a></p><h1>${t.titulo}</h1><p class="lead">${t.intro}</p>
      <dl class="datos">${t.datos.map(d => `<div><dt>${d[0]}</dt><dd>${d[1]}</dd></div>`).join('')}</dl>
      <div class="fila">${boton(t.cita)}<a class="btn no" href="#precios">Ver precios</a></div></div>
    ${t.visor ? `<div class="visor"><div class="lienzo" id="lienzo"><img src="img/${k}.jpg" alt=""></div>
      <div class="mando" id="mando"><p class="mt" id="mando-t">${c.titulo}</p>${c.tipo === 'botones'
        ? `<div class="ops" role="group" aria-labelledby="mando-t">${c.ops.map((o, i) => `<button type="button" aria-pressed="${!i}">${o[0]}</button>`).join('')}</div><p id="mando-x" aria-live="polite">${c.ops[0][1]}</p>`
        : `<input type="range" id="mando-r" min="0" max="100" value="0" aria-labelledby="mando-t"><div class="ext"><span>${c.de}</span><span>${c.a}</span></div><p>${c.texto}</p>`}</div></div>`
      : `<img class="foto" src="img/${t.foto}.jpg" alt="Foto referencial: ${t.nombre.toLowerCase()}">`}
  </div></section>
  ${t.guia ? `<section class="band" id="guia"><div class="in"><h2>¿Qué pasó?</h2><div class="ops grandes" role="group" aria-label="Tipo de urgencia" id="guia-b">${t.guia.map((g, i) => `<button type="button" aria-pressed="${!i}">${g[0]}</button>`).join('')}</div>
    <div class="dos arriba"><div id="guia-x" aria-live="polite"></div><div class="alerta"><h3>Cuándo ir a emergencias</h3><p>${t.alerta}</p></div></div></div></section>` : ''}
  <section class="band blanco"><div class="in"><h2>${t.opciones.titulo}</h2>
    <table class="tabla"><thead><tr><td></td>${t.opciones.cols.map(o => `<th scope="col">${o[0]}<b>desde ${soles(o[1])}</b></th>`).join('')}</tr></thead>
    <tbody>${t.opciones.filas.map((f, i) => `<tr><th scope="row">${f}</th>${t.opciones.cols.map(o => `<td>${o[2][i]}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="fichas">${t.opciones.cols.map(o => `<div><h3>${o[0]}</h3><b>desde ${soles(o[1])}</b><dl>${t.opciones.filas.map((f, i) => `<dt>${f}</dt><dd>${o[2][i]}</dd>`).join('')}</dl></div>`).join('')}</div>
    <p class="nota">Precios de ejemplo. Tu opción se define en la evaluación.</p></div></section>
  ${t.pasos ? `<section class="band"><div class="in"><h2>Paso a paso</h2><ol class="etapas">${t.pasos.map(p => `<li><h3>${p[0]}</h3><p>${p[1]}</p></li>`).join('')}</ol></div></section>` : ''}
  <section class="band ${t.pasos ? 'blanco' : ''}"><div class="in dos arriba"><div><h2>Preguntas frecuentes</h2><div class="acord">${dudas(t.dudas)}</div></div>
    <div><h3>También te puede servir</h3><ul class="otros">${t.otros.map(o => `<li><a href="#tratamiento-${o}"><img src="img/${o}.jpg" alt=""><span>${C[o].nombre}<small>${C[o].datos[0][0].toLowerCase()} ${C[o].datos[0][1]}</small></span></a></li>`).join('')}</ul></div></div></section>
  ${cierre('Cuéntanos tu caso y lo vemos contigo', t.cita)}`;
}
function tras(k) {
  const t = C[k];
  if (t.visor) {
    const l = $('lienzo'); if (window.B3 && Visor.monta(l, t.visor)) l.classList.add('vivo');
    if (t.control.tipo === 'botones') $('mando').onclick = e => {
      const b = [...$('mando').querySelectorAll('button')], i = b.indexOf(e.target.closest('button')); if (i < 0) return;
      b.forEach((x, n) => x.setAttribute('aria-pressed', n === i)); $('mando-x').textContent = t.control.ops[i][1]; Visor.valor(i);
    };
    else $('mando-r').oninput = e => Visor.valor(e.target.value / 100);
  }
  if (t.guia) {
    const ver = i => { const g = t.guia[i]; [...$('guia-b').children].forEach((x, n) => x.setAttribute('aria-pressed', n === i));
      $('guia-x').innerHTML = `<p class="clave">${g[1]}</p><ol class="hacer">${g[2].map(x => `<li>${x}</li>`).join('')}</ol>${boton('Urgencia', 'Pedir cita de urgencia')}`; };
    $('guia-b').onclick = e => { const i = [...$('guia-b').children].indexOf(e.target.closest('button')); if (i >= 0) ver(i); }; ver(0);
  }
}

/* ---------- Precios ---------- */
const lista = Object.entries(C).flatMap(([k, t]) => t.opciones.cols.map(o => ({ k, n: o[0], p: o[1] })));
const precios = () => `<section class="porta crema corta"><div class="in"><div class="txt"><h1>Precios claros antes de sentarte en el sillón</h1><p class="lead">Marca lo que te interesa y suma una referencia. El precio final sale por escrito después de evaluarte.</p></div></div></section>
  <section class="band sin-arriba"><div class="in presu"><div>${Object.entries(C).map(([k, t]) => `<fieldset><legend><a href="#tratamiento-${k}">${t.nombre}</a></legend>${lista.map((x, i) => x.k === k ? `<label for="pr-${i}"><input type="checkbox" id="pr-${i}" data-i="${i}"${CM.r.pr.includes(i) ? ' checked' : ''}><span>${x.n}</span><b>${soles(x.p)}</b></label>` : '').join('')}</fieldset>`).join('')}</div>
  <aside class="suma oscuro"><h2>Tu referencia</h2><ul id="su-l"></ul><p class="total"><span>Total desde</span><b id="su-t" aria-live="polite"></b></p><a class="btn si" id="su-b" href="#reservar">Reservar evaluación</a><button class="btn no" id="su-x" type="button">Limpiar</button><p class="nota">Precios de ejemplo de una clínica ficticia. No es un presupuesto.</p></aside></div></section>`;
function trasPrecios() {
  const suma = () => { const s = CM.r.pr.map(i => lista[i]);
    $('su-l').innerHTML = s.length ? s.map(x => `<li><span>${x.n}</span><span>${soles(x.p)}</span></li>`).join('') : '<li><span>Aún no marcas nada.</span></li>';
    $('su-t').textContent = soles(s.reduce((a, x) => a + x.p, 0)); $('su-x').hidden = !s.length; if (s[0]) $('su-b').dataset.cita = C[s[0].k].cita; else delete $('su-b').dataset.cita; };
  otra.querySelector('.presu').onchange = e => { const i = +e.target.dataset.i; CM.r.pr = CM.r.pr.filter(x => x !== i); if (e.target.checked) CM.r.pr.push(i); CM.r.pr.sort((a, b) => a - b); suma(); };
  $('su-x').onclick = () => { CM.r.pr = []; otra.querySelectorAll('.presu input').forEach(x => { x.checked = false; }); suma(); }; suma();
}

/* ---------- Especialistas ---------- */
const gente = [['Implantología', 'Implantes', ['Implantes y coronas', 'Reemplazo de varias piezas', 'Evaluación de hueso y encías'], 'implantes'], ['Ortodoncia', 'Ortodoncia', ['Brackets y alineadores', 'Problemas de mordida', 'Retenedores'], 'ortodoncia'], ['Odontopediatría', 'Consulta para niños', ['Primera visita', 'Prevención y flúor', 'Curaciones en dientes de leche'], 'ninos']];
const especialistas = () => `<section class="porta menta corta"><div class="in"><div class="txt"><h1>Las personas que cuidan tu sonrisa</h1><p class="lead">Cada especialista explica su plan contigo antes de empezar.</p></div></div></section>
  <section class="band"><div class="in">${gente.map((g, i) => `<article class="doc">${CM.retrato(i)}<div><h2>Nombre del especialista</h2><p class="cop">${g[0]} · COP por completar</p><h3>Qué atiende</h3><ul>${g[2].map(x => `<li>${x}</li>`).join('')}</ul><div class="fila">${boton(g[1], 'Reservar')}<a class="btn no" href="#tratamiento-${g[3]}">Ver tratamiento</a></div></div><div class="vacio"><h3>Video de presentación</h3><p>Un saludo de 20 segundos grabado en la clínica. Pendiente de grabar.</p></div></article>`).join('')}</div></section>
  <section class="band blanco"><div class="in dos"><div><h2>Comprueba la colegiatura</h2><p class="lead">Todo odontólogo en el Perú debe estar inscrito en el Colegio Odontológico del Perú. Con su número puedes pedir confirmación antes de tu cita.</p></div><img class="foto" src="img/limpieza.jpg" alt="Foto referencial de dos especialistas atendiendo"></div></section>${cierre('¿No sabes con quién ir?', 'Limpieza')}`;

/* ---------- Sede ---------- */
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
function sede() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.find(x => x.type === 'weekday').value), h = +p.find(x => x.type === 'hour').value;
  const ab = d > 0 && h >= 9 && h < 19, txt = ab ? 'Abierto ahora, hasta las 7 p. m.' : d > 0 && h < 9 ? 'Cerrado. Abre hoy a las 9 a. m.' : d === 6 || d === 0 ? 'Cerrado. Abre el lunes a las 9 a. m.' : 'Cerrado. Abre mañana a las 9 a. m.';
  return `<section class="porta arena"><div class="in"><div class="txt"><h1>Nuestra casa en Miraflores</h1><p class="lead">Av. de Ejemplo 123, Miraflores, Lima</p><p class="estado${ab ? ' si' : ''}">${txt}</p><div class="fila">${boton('Limpieza')}</div></div><img class="foto" src="img/consultorio.jpg" alt="Consultorio dental luminoso con sillón y equipos"></div></section>
  <section class="band"><div class="in dos arriba"><div><h2>Horario</h2><dl class="horario">${[1, 2, 3, 4, 5, 6, 0].map(i => `<div${i === d ? ' class="hoy"' : ''}><dt>${DIAS[i]}${i === d ? ', hoy' : ''}</dt><dd>${i ? '9 a. m. a 7 p. m.' : 'Cerrado'}</dd></div>`).join('')}</dl></div>
  <div><h2>Para llegar tranquilo</h2><div class="acord">${dudas([['¿Qué llevo a la primera cita?', 'Tu documento, la lista de medicamentos que tomas y las radiografías que tengas.'], ['¿Con cuánto tiempo llego?', 'Diez minutos antes bastan para llenar tu ficha.'], ['¿Hay estacionamiento o ingreso sin escalones?', 'Por completar con los datos de la clínica real.']])}</div><div class="vacio"><h3>Mapa</h3><p>Aquí irá el mapa con la ubicación real y el botón para abrir la ruta.</p></div></div></div></section>${cierre('Te esperamos', 'Limpieza')}`;
}

/* ---------- Reserva ---------- */
const DOC = ['El primer espacio disponible', 'Implantología', 'Ortodoncia', 'Odontopediatría'];
const grupo = (id, t, l, s) => `<fieldset><legend>${t}</legend><div class="ops" data-g="${id}">${l.map((x, i) => `<button type="button" aria-pressed="${i === s}">${x}</button>`).join('')}</div></fieldset>`;
function reservar() {
  const r = CM.r, s = CM.sel;
  return `<section class="porta crema corta"><div class="in"><div class="txt"><h1>Reserva tu cita</h1><div class="ops grandes" id="modo" role="group" aria-label="Tipo de gestión"><button type="button" aria-pressed="${!r.m}">Nueva cita</button><button type="button" aria-pressed="${!!r.m}">Cambiar o cancelar</button></div></div></div></section>
  <section class="band sin-arriba"><div class="in presu"><form id="fr" class="cita" novalidate>
  ${r.m ? grupo('a', '¿Qué quieres hacer?', ['Cambiar mi cita', 'Cancelar mi cita'], r.a) : grupo('t', '¿Qué necesitas?', CM.op.t, s.t) + grupo('e', '¿Con quién?', DOC, r.e)}
  ${r.m && r.a ? '' : grupo('d', r.m ? '¿Qué día te acomoda ahora?' : '¿Qué día?', CM.op.d, s.d) + grupo('h', '¿A qué hora?', CM.op.h, s.h)}
  <div class="campos"><div><label for="r-nom">Nombre y apellido</label><input id="r-nom" autocomplete="name" aria-describedby="e-nom"><p class="error" id="e-nom"></p></div>
  <div><label for="r-tel">Celular con WhatsApp</label><input id="r-tel" type="tel" inputmode="numeric" autocomplete="tel-national" aria-describedby="e-tel"><p class="error" id="e-tel"></p></div></div></form>
  <aside class="suma oscuro"><h2>${r.m ? 'Tu solicitud' : 'Tu cita'}</h2><ul id="rs"></ul><button class="btn si" type="submit" form="fr">${r.m ? 'Enviar solicitud' : 'Confirmar por WhatsApp'}</button><p id="rok" role="status"></p><p class="nota">Muestra con horarios de ejemplo. No guarda ni envía tus datos.</p></aside></div></section>`;
}
function trasReserva() {
  const r = CM.r, s = CM.sel, red = f => { dibuja('reservar'); $(f)?.focus(); };
  $('r-nom').value = r.nom; $('r-tel').value = r.tel;
  const res = () => { const f = r.m ? [['Gestión', r.a ? 'Cancelar cita' : 'Cambiar cita']] : [['Motivo', CM.op.t[s.t]], ['Con', DOC[r.e]]];
    if (!(r.m && r.a)) f.push(['Día', CM.op.d[s.d]], ['Hora', CM.op.h[s.h]]); $('rs').innerHTML = f.map(x => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join(''); };
  $('modo').onclick = e => { const i = [...$('modo').children].indexOf(e.target.closest('button')); if (i >= 0 && i !== +r.m) { r.m = i; dibuja('reservar'); $('modo').children[i].focus(); } };
  $('fr').onclick = e => { const b = e.target.closest('[data-g] button'); if (!b) return; const g = b.parentNode, k = g.dataset.g, i = [...g.children].indexOf(b);
    if (k === 'a' || k === 'e') r[k] = i; else { s[k] = i; CM.pinta(); }
    if (k === 'a') { dibuja('reservar'); otra.querySelector('[data-g=a]').children[i].focus(); return; }
    [...g.children].forEach((x, n) => x.setAttribute('aria-pressed', n === i)); $('rok').textContent = ''; res(); };
  $('r-nom').oninput = e => { r.nom = e.target.value; $('e-nom').textContent = ''; }; $('r-tel').oninput = e => { r.tel = e.target.value; $('e-tel').textContent = ''; };
  $('fr').onsubmit = e => { e.preventDefault(); const n = r.nom.trim().length > 2, t = /^9\d{8}$/.test(r.tel.replace(/^\+?51(?=9\d{8}$)/, '').replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, ''));
    $('e-nom').textContent = n ? '' : 'Escribe tu nombre.'; $('e-tel').textContent = t ? '' : 'Escribe un celular de 9 dígitos que empiece con 9.';
    $('r-nom').setAttribute('aria-invalid', !n); $('r-tel').setAttribute('aria-invalid', !t);
    if (!n) return $('r-nom').focus(); if (!t) return $('r-tel').focus();
    $('rok').textContent = `Listo, ${r.nom.trim().split(/\s+/)[0]}. En la web real, aquí se abriría WhatsApp para confirmar.`; };
  res();
}

/* ---------- Navegación ---------- */
const vistas = { precios: [precios, trasPrecios, 'Precios'], especialistas: [especialistas, null, 'Especialistas'], 'como-llegar': [sede, null, 'Sede'], reservar: [reservar, trasReserva, 'Reservar'] };
for (const k in C) vistas['tratamiento-' + k] = [() => tratamiento(k), () => tras(k), C[k].nombre];
const titulo = document.title; let actual = '', yCasa = 0;
function dibuja(v) { otra.innerHTML = vistas[v][0](); vistas[v][1]?.(); }
function navega(ini) {
  const v = decodeURIComponent(location.hash.slice(1)), antes = actual;
  if (vistas[v]) {
    if (!antes && !ini) yCasa = CM.y || 0;
    if (!ini && v === 'reservar') CM.r.m = 0;              // un enlace de reserva siempre abre cita nueva
    window.Visor?.suelta(); casa.hidden = true; otra.hidden = false; actual = v; dibuja(v); document.title = vistas[v][2] + ' | ' + titulo;
    scrollTo({ top: 0, behavior: 'instant' }); if (!ini) { const h = otra.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
  } else {
    actual = ''; document.title = titulo; otra.hidden = true; casa.hidden = false; window.Visor?.suelta(); otra.innerHTML = '';
    if (antes) { const e = v && $(v); if (e) e.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: yCasa, behavior: 'instant' }); }
  }
  document.querySelectorAll('#nav a').forEach(a => { const s = a.hash.slice(1) === v || (a.hash === '#tratamientos' && v.startsWith('tratamiento-') && v !== 'tratamiento-urgencias'); s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
}
addEventListener('scroll', () => { if (!actual && !casa.hidden) CM.y = scrollY; }, { passive: true });
addEventListener('hashchange', () => navega()); navega(true); CM.navega = () => navega(true);
}
