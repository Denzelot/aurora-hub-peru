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

  /* Lo que solo existe en la muestra */
  if (!demo) todos('[data-demo]').forEach(function (e) { e.remove(); });

  /* Textos sueltos */
  todos('[data-txt]').forEach(function (e) {
    e.textContent = d[e.getAttribute('data-txt')] || '';
  });

  /* Dirección: la exacta si ya existe; si no, el aviso (solo en la muestra) */
  var direccionExacta = document.querySelector('[data-direccion]');
  if (direccionExacta) {
    direccionExacta.textContent = d.direccion || (demo ? d.notaDireccion : '');
    direccionExacta.hidden = !direccionExacta.textContent;
  }

  /* Colores */
  Object.keys(d.colores).forEach(function (nombre) {
    document.documentElement.style.setProperty('--' + nombre, d.colores[nombre]);
  });

  /* Botones de WhatsApp */
  function enlace(mensaje) {
    return 'https://wa.me/' + String(d.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(mensaje);
  }
  todos('a[data-wa]').forEach(function (a) { a.href = enlace(d.mensaje); });

  /* Imágenes: solo se tocan si cambiaron, para no pedirlas dos veces */
  function poner(img, ruta, descripcion) {
    if (img.getAttribute('src') !== ruta) img.setAttribute('src', ruta);
    img.alt = descripcion;
  }
  todos('[data-img]').forEach(function (i) {
    var cual = i.getAttribute('data-img');
    poner(i, d[cual], d[cual + 'Descripcion'] || '');
    if (d[cual + 'Foco']) i.style.objectPosition = d[cual + 'Foco'];
  });
  document.querySelector('link[rel="icon"]').setAttribute('href', d.logo);

  /* Tratamientos y pasos: se vacían y se escriben de nuevo, así nunca se duplican */
  function icono() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#ico-wa');
    svg.appendChild(use);
    return svg;
  }

  /* Arcada dental vista desde arriba, en línea fina. 7 dientes por lado, del centro hacia atrás:
     [ancho, fondo, cuánto se estrecha por dentro]. Se colocan uno tras otro sobre media elipse. */
  var DIENTES = [[8.5, 7, .76], [6.5, 6, .76], [7.5, 8, .66], [7, 9, .84], [7, 9, .88], [10, 11, .94], [9.5, 11, .92]];
  var A = 29, B = 41;

  function pieza(etiqueta, clase, atributos) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
    if (clase) e.setAttribute('class', clase);
    Object.keys(atributos).forEach(function (n) { e.setAttribute(n, atributos[n]); });
    return e;
  }

  function contorno(ancho, fondo, dentro) {
    var x = ancho * .46, y = fondo / 2, i = x * dentro;
    var esquinas = [[-i, -y], [i, -y], [x, y], [-x, y]];
    function hacia(p, q) {
      return (p[0] + (q[0] - p[0]) * .4).toFixed(2) + ' ' + (p[1] + (q[1] - p[1]) * .4).toFixed(2);
    }
    return esquinas.map(function (p, n) {
      return (n ? 'L' : 'M') + hacia(p, esquinas[(n + 3) % 4]) +
        'Q' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ' ' + hacia(p, esquinas[(n + 1) % 4]);
    }).join('') + 'Z';
  }

  /* cuales: "todos", "arco" (con alineador), "frente", "uno" (implante)
     o "sonrisa" (la del pie: solo los 8 de adelante) */
  function arcada(cuales) {
    var sonrisa = cuales === 'sonrisa';
    var svg = pieza('svg', 'arcada', { viewBox: sonrisa ? '-28 22 56 24' : '-37 -1 74 49', 'aria-hidden': 'true', focusable: 'false' });
    var arco = { '-1': [], '1': [] };
    var t = 0, recorrido = 0, borde = 0;

    DIENTES.forEach(function (m, n) {
      if (sonrisa && n > 3) return;
      var centro = borde + m[0] / 2;
      borde += m[0];
      while (recorrido < centro && t < Math.PI / 2) {
        recorrido += Math.sqrt(Math.pow(A * Math.cos(t), 2) + Math.pow(B * Math.sin(t), 2)) * .002;
        t += .002;
      }
      var x = A * Math.sin(t), y = B * Math.cos(t);
      var giro = Math.atan2(-B * Math.sin(t), A * Math.cos(t));

      [-1, 1].forEach(function (lado) {
        var activo = cuales === 'todos' || cuales === 'arco' ||
          (cuales === 'frente' && n < 4) || (cuales === 'uno' && n === 5 && lado === 1);
        var g = pieza('g', activo ? 'diente diente--activo' : 'diente', {
          transform: 'translate(' + (x * lado).toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + (giro * lado * 180 / Math.PI).toFixed(1) + ')'
        });
        g.appendChild(pieza('path', '', { d: contorno(m[0], m[1], m[2]) }));
        if (cuales === 'uno' && activo) g.appendChild(pieza('circle', '', { r: 2.3 }));
        svg.appendChild(g);

        /* Alineador: puntos por fuera de cada diente; el último llega hasta el final de la muela */
        if (cuales === 'arco') {
          var afuera = 4.9 + n * .35;
          [0, 4.4].slice(0, n === 6 ? 2 : 1).forEach(function (atras) {
            arco[lado].push([
              lado * (x + Math.cos(giro) * atras - Math.sin(giro) * afuera),
              y + Math.sin(giro) * atras + Math.cos(giro) * afuera
            ]);
          });
        }
      });
    });

    if (cuales === 'arco') {
      svg.appendChild(pieza('path', 'alineador', { d: curva(arco['-1'].reverse().concat(arco['1'])) }));
    }
    return svg;
  }

  /* Una sola línea suave que pasa junto a todos los puntos */
  function curva(puntos) {
    function par(p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
    var fin = puntos.length - 1;
    var trazo = 'M' + par(puntos[0]);
    for (var i = 1; i < fin; i++) {
      var sigue = puntos[i + 1];
      trazo += 'Q' + par(puntos[i]) + ' ' +
        par(i === fin - 1 ? sigue : [(puntos[i][0] + sigue[0]) / 2, (puntos[i][1] + sigue[1]) / 2]);
    }
    return trazo;
  }

  todos('[data-arcada]').forEach(function (e) {
    e.textContent = '';
    e.appendChild(arcada(e.getAttribute('data-arcada')));
  });

  var lista = document.querySelector('[data-lista="tratamientos"]');
  lista.textContent = '';
  d.tratamientos.forEach(function (t) {
    var item = crear('li', 'tratamiento');
    var marco = crear('div', 'tratamiento__foto');

    var foto = crear('img', 'foto');
    foto.setAttribute('loading', 'lazy');
    foto.setAttribute('width', '1000');
    foto.setAttribute('height', '640');
    foto.style.objectPosition = t.foco || '50% 50%';
    poner(foto, t.foto, t.descripcion);

    var a = crear('a', 'enlace');
    a.setAttribute('data-wa-propio', '');
    a.target = '_blank';
    a.rel = 'noopener';
    a.href = enlace(t.mensaje);
    a.appendChild(icono());
    var texto = crear('span', '', d.botonTratamiento);
    texto.appendChild(crear('span', 'solo-lector', ': ' + t.nombre));
    a.appendChild(texto);

    if (t.zoom > 1) {
      var recorte = crear('div', 'recorte');
      foto.style.transformOrigin = foto.style.objectPosition;
      foto.style.transform = 'scale(' + t.zoom + ')';
      recorte.appendChild(foto);
      marco.appendChild(recorte);
    } else {
      marco.appendChild(foto);
    }
    if (t.dientes) {
      var muesca = crear('div', 'muesca');
      muesca.appendChild(arcada(t.dientes));
      marco.appendChild(muesca);
    }

    item.appendChild(marco);
    item.appendChild(crear('h3', '', t.nombre));
    item.appendChild(crear('p', '', t.texto));
    item.appendChild(a);
    lista.appendChild(item);
  });

  var pasos = document.querySelector('[data-lista="pasos"]');
  pasos.textContent = '';
  d.pasos.forEach(function (p, n) {
    var paso = crear('li', 'paso');
    var numero = crear('span', 'paso__numero', String(n + 1));
    numero.setAttribute('aria-hidden', 'true');
    paso.appendChild(numero);
    paso.appendChild(crear('h3', '', p.titulo));
    paso.appendChild(crear('p', '', p.texto));
    pasos.appendChild(paso);
  });

  /* Semana: los días que atiende van llenos. El horario en texto dice lo mismo. */
  var semana = document.querySelector('[data-lista="dias"]');
  semana.textContent = '';
  (d.diasAtencion || []).forEach(function (abre, n) {
    semana.appendChild(crear('li', abre ? 'dia dia--abierto' : 'dia', d.diasLetras.charAt(n)));
  });
  semana.hidden = !semana.children.length;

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

  var direccion = d.direccionPublica ? d.direccionPublica.replace(/\/*$/, '/') : '';
  var compartir = d.imagenCompartir || '';
  if (compartir && !/^https?:/.test(compartir)) compartir = direccion ? direccion + compartir : '';

  document.title = d.titulo;
  etiqueta('meta', 'name', 'robots', 'content', demo ? 'noindex' : '');
  etiqueta('meta', 'name', 'description', 'content', d.descripcion);
  etiqueta('meta', 'name', 'theme-color', 'content', d.colores.fondo);
  etiqueta('meta', 'property', 'og:title', 'content', d.titulo);
  etiqueta('meta', 'property', 'og:description', 'content', d.descripcion);
  etiqueta('meta', 'property', 'og:site_name', 'content', d.nombre);
  etiqueta('meta', 'property', 'og:url', 'content', direccion);
  etiqueta('link', 'rel', 'canonical', 'href', direccion);
  etiqueta('meta', 'property', 'og:image', 'content', compartir);

  /* El botón flotante se esconde mientras se ve entero otro botón del contenido.
     La cabecera fija no cuenta: su altura se descuenta por arriba. */
  var flotante = document.querySelector('.flotante');
  if (flotante && 'IntersectionObserver' in window) {
    var visibles = [];
    var vigia = new IntersectionObserver(function (cambios) {
      cambios.forEach(function (c) {
        visibles = visibles.filter(function (e) { return e !== c.target; });
        if (c.intersectionRatio >= 0.95) visibles.push(c.target);
      });
      flotante.classList.toggle('flotante--oculto', visibles.length > 0);
    }, { rootMargin: '-68px 0px 0px 0px', threshold: [0, 0.95] });
    todos('main a[data-wa], main a[data-wa-propio]').forEach(function (a) { vigia.observe(a); });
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
