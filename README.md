# Aurora Hub Perú

Web de **Aurora Hub Perú**, agencia en Lima: www.aurorahubperu.com · WhatsApp +51 932 462 537.
Sitio estático (HTML, sin paso de compilación) publicado en Vercel.

## Qué hay

| Ruta | Qué es | De dónde sale |
|---|---|---|
| `/` (`index.html`) | Portada | A mano; la sección `#proyectos` la escribe `portafolio/seccion_web.py` |
| `/proyectos/` | Casos de clientes, herramientas propias y demos | `portafolio/seccion_web.py` + `casos.json` |
| `/servicios/` y 6 páginas | Servicios con precios | `servicios/generar.py` |
| `/guias/` y 10 guías | Guías de precios y de «Dinero y cobros» | `guias/generar.py` |
| `/privacidad/`, `404.html` | Política de privacidad y página de error | `guias/generar.py` |
| `/pulse/`, `/pulse/dolarhoy/` | Aurora Pulse y dólar del día | A mano + `scripts/actualizar_dolar.py` |
| `/paginas-web/`, `/diagnostico/`, `/demo/` | Páginas de venta y demo del bot | A mano |
| `/demos/` | Demostraciones (con `noindex`) | `portafolio/demos.py` |
| `llms.txt`, `sitemap.xml`, `robots.txt` | Buscadores y asistentes de IA | Generadores y a mano |

**Los generadores no están en este repositorio:** viven en `E:\CLAUDE\aurora-hub-negocio`. No edites a mano el HTML que generan, porque se pierde al volver a generar.

```
cd E:\CLAUDE\aurora-hub-negocio
$env:AURORA_SITIO = "<carpeta de este repositorio>"
python guias\generar.py
python servicios\generar.py
python portafolio\seccion_web.py
```

Al añadir o cambiar una página, actualiza también `sitemap.xml` (`lastmod`) y, si corresponde, `llms.txt`.

## Cookies y consentimiento

- Google Analytics (`G-5MK8ED3B0G`) y los dos píxeles de Meta **solo se descargan si la persona pulsa «Aceptar»**.
- Cada página deja las colas `gtag` y `fbq`; `assets/medicion.js` muestra el aviso, guarda la elección (`localStorage`: `aurora-consentimiento`) y descarga las herramientas.
- Página nueva escrita a mano: `python guias\consentimiento.py ruta\a\la\pagina.html` (en `aurora-hub-negocio`). Las generadas ya salen así.
- Para quitarlo: revertir el commit del consentimiento; los generadores detectan que falta `assets/medicion.js` y vuelven a la carga anterior.
- Las demos de `/demos/` no llevan medición ni aviso. Vercel Web Analytics y Speed Insights no usan cookies.
- `?interno=1` marca tus visitas como internas en Analytics (`?interno=0` lo quita).

## Medición de contactos

Cada botón de WhatsApp registra `generate_lead` (Analytics) y `Lead` (Meta) con un `content_name` que dice desde dónde se hizo clic (`guia-sticky`, `servicio-cabecera`, etc.). No cambies esos nombres sin ajustar los informes.

## Publicación

- Vercel, proyecto `aurora-hub-peru`: cada push a `main` se publica solo.
- `www.aurorahubperu.com` es el principal; `aurorahubperu.com` redirige a `www`. El DNS está en Vercel.
- `vercel.json`: direcciones siempre con barra final (`trailingSlash`). Los archivos con extensión no cambian.
- `.vercelignore`: `.github/`, `scripts/` y este archivo no se sirven en la web.

## Tareas automáticas (GitHub Actions)

- **IndexNow** (`.github/workflows/indexnow.yml`): tras cada publicación en producción envía las direcciones del `sitemap.xml` publicado.
- **Dólar SUNAT** (`.github/workflows/dolar-sunat.yml`): de lunes a viernes ejecuta `scripts/actualizar_dolar.py`, que guarda el dato en `pulse/datos/dolar-sunat.json`, lo escribe entre las marcas `dl:` de las dos páginas de Pulse y hace commit solo si cambió. Solo corre desde `main`.

## Probar en local

```
python -m http.server 8000
```

`/_vercel/…` no existe en local (es normal que dé 404).

## Pendiente de revisión

- `/privacidad/`: falta revisión de un abogado (y RUC y dirección cuando existan).
- Guía de tipo de cambio: falta revisión de un contador. Para quitarla: revertir su commit y el de su enlace en Pulse, y sacar `TIPO_CAMBIO` de la lista `GUIAS` en `guias/generar.py`.
- `/demos/mimitos/`: las ilustraciones `p0.jpg`–`p4.jpg` son provisionales.
- Comisiones de la guía de cobros: revisar cada tres meses (consultadas el 13/12/2026).
