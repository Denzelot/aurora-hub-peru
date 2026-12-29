/* Rellena la página con js/datos.js. No hace falta tocar este archivo. */
(function () {
  'use strict';

  var preparando = /[?&]preparar\b/.test(location.search);

  if (typeof DATOS === 'undefined') {
    if (preparando) ponerBarra('js/datos.js tiene un error: revisa que no falte una coma o una comilla.', false);
    return;
  }

  var d = DATOS;
  var demo = d.demostracion === true;

  function todos(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function crear(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  /* Lo que solo existe en la demostración */
  if (!demo) todos('[data-demo]').forEach(function (e) { e.remove(); });

  /* Textos sueltos */
  todos('[data-txt]').forEach(function (e) {
    e.textContent = d[e.getAttribute('data-txt')] || '';
  });

  /* Colores */
  Object.keys(d.colores).forEach(function (nombre) {
    document.documentElement.style.setProperty('--' + nombre, d.colores[nombre]);
  });

  /* Botones de WhatsApp */
  var enlace = 'https://wa.me/' + String(d.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(d.mensaje);
  todos('a[data-wa]').forEach(function (a) { a.href = enlace; });

  /* Imágenes */
  todos('[data-img="logo"]').forEach(function (i) { i.setAttribute('src', d.logo); });
  todos('[data-img="portada"]').forEach(function (i) {
    i.setAttribute('src', d.portada);
    i.alt = d.portadaDescripcion;
  });
  todos('[data-img="fondo"]').forEach(function (i) {
    i.hidden = !d.fondo;
    if (d.fondo) i.setAttribute('src', d.fondo); else i.removeAttribute('src');
  });
  document.querySelector('link[rel="icon"]').setAttribute('href', d.logo);

  /* Servicios y pasos: se vacían y se escriben de nuevo, así nunca se duplican */
  var tablero = document.querySelector('[data-lista="servicios"]');
  tablero.textContent = '';
  d.servicios.forEach(function (s) {
    var fila = crear('li', 'fila');
    if (s.imagen) {
      var imagen = crear('img', 'fila__imagen');
      imagen.alt = '';
      imagen.width = 96;
      imagen.height = 96;
      imagen.setAttribute('src', s.imagen);
      fila.appendChild(imagen);
    }
    var nombre = crear('span', 'fila__nombre', s.nombre);
    if (s.detalle) {
      nombre.appendChild(document.createTextNode(' '));
      nombre.appendChild(crear('small', '', s.detalle));
    }
    fila.appendChild(nombre);
    fila.appendChild(document.createTextNode(' '));
    fila.appendChild(crear('span', 'fila__precio', s.precio));
    tablero.appendChild(fila);
  });

  var ruta = document.querySelector('[data-lista="pasos"]');
  ruta.textContent = '';
  d.pasos.forEach(function (p, n) {
    var paso = crear('li', 'paso');
    var numero = crear('span', 'paso__numero', String(n + 1));
    numero.setAttribute('aria-hidden', 'true');
    paso.appendChild(numero);
    paso.appendChild(crear('h3', '', p.titulo));
    paso.appendChild(crear('p', '', p.texto));
    ruta.appendChild(paso);
  });

  /* Google y tarjeta de WhatsApp */
  function etiqueta(tipo, atributo, valor, destino, contenido) {
    var e = document.head.querySelector(tipo + '[' + atributo + '="' + valor + '"]');
    if (!contenido) { if (e) e.remove(); return; }
    if (!e) {
      e = document.createElement(tipo);
      e.setAttribute(atributo, valor);
      document.head.appendChild(e);
    }
    e.setAttribute(destino, contenido);
  }

  var titulo = d.titulo + (demo ? ' (demostración)' : '');
  var descripcion = (demo ? 'Página de demostración. ' : '') + d.descripcion;
  var direccion = d.direccionPublica ? d.direccionPublica.replace(/\/*$/, '/') : '';

  document.title = titulo;
  etiqueta('meta', 'name', 'description', 'content', descripcion);
  etiqueta('meta', 'name', 'theme-color', 'content', d.colores.principal);
  etiqueta('meta', 'property', 'og:title', 'content', titulo);
  etiqueta('meta', 'property', 'og:description', 'content', descripcion);
  etiqueta('meta', 'property', 'og:site_name', 'content', d.nombre);
  etiqueta('meta', 'property', 'og:url', 'content', direccion);
  etiqueta('link', 'rel', 'canonical', 'href', direccion);
  etiqueta('meta', 'property', 'og:image', 'content', direccion && d.imagenCompartir ? direccion + d.imagenCompartir : '');

  /* El botón flotante se esconde mientras ya se ve otro botón de WhatsApp */
  var flotante = document.querySelector('.flotante');
  if (flotante && 'IntersectionObserver' in window) {
    var visibles = [];
    var vigia = new IntersectionObserver(function (cambios) {
      cambios.forEach(function (c) {
        visibles = visibles.filter(function (e) { return e !== c.target; });
        if (c.isIntersecting) visibles.push(c.target);
      });
      flotante.classList.toggle('flotante--oculto', visibles.length > 0);
    });
    todos('a[data-wa]:not(.flotante)').forEach(function (a) { vigia.observe(a); });
  }

  if (preparando) {
    ponerBarra('Página rellena con js/datos.js. Descárgala y reemplaza el index.html de la carpeta.', true);
  }

  /* Barra de index.html?preparar */
  function ponerBarra(texto, conBoton) {
    var barra = document.createElement('div');
    barra.className = 'preparar';
    var aviso = document.createElement('p');
    aviso.textContent = texto;
    barra.appendChild(aviso);
    if (conBoton) {
      var boton = document.createElement('button');
      boton.type = 'button';
      boton.textContent = 'Descargar index.html';
      boton.addEventListener('click', descargar);
      barra.appendChild(boton);
    }
    document.body.insertBefore(barra, document.body.firstChild);
  }

  function descargar() {
    var copia = document.documentElement.cloneNode(true);
    copia.querySelector('.preparar').remove();
    var f = copia.querySelector('.flotante');
    if (f) f.className = 'flotante';

    var archivo = new Blob(['<!doctype html>\n' + copia.outerHTML + '\n'], { type: 'text/html;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(archivo);
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
})();
