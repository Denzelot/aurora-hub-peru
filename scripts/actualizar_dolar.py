#!/usr/bin/env python3
"""Aurora Pulse · dato diario del dólar, sin base de datos.

1. Lee el archivo público de la SUNAT (fecha|compra|venta|).
2. Lo guarda en pulse/datos/dolar-sunat.json (el historial vive en el repositorio).
3. Escribe precio, fecha y tabla de cierres DENTRO del HTML de /pulse/ y /pulse/dolarhoy/
   (se ven sin JavaScript) y pone la fecha de hoy en el lastmod del sitemap de esas dos páginas.

Si la SUNAT no responde o manda algo raro, no se cambia ningún archivo y el programa termina con error.
Los días que no se guardaron quedan como huecos: no se rellenan.

Uso:  python scripts/actualizar_dolar.py            (lee la SUNAT y actualiza)
      python scripts/actualizar_dolar.py --sin-red  (solo vuelve a escribir las páginas desde el historial)
"""
import argparse
import json
import re
import sys
import time
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

FUENTE = "https://www.sunat.gob.pe/a/txt/tipoCambio.txt"
AGENTE = "AuroraPulse/1.0 (+https://www.aurorahubperu.com/pulse/)"
HISTORIAL = "pulse/datos/dolar-sunat.json"
SITEMAP = "sitemap.xml"
PAGINAS = {
    "dolarhoy": ("pulse/dolarhoy/index.html", "https://www.aurorahubperu.com/pulse/dolarhoy/"),
    "pulse": ("pulse/index.html", "https://www.aurorahubperu.com/pulse/"),
}
LIMA = timezone(timedelta(hours=-5))  # Perú no cambia de hora
MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "setiembre", "octubre", "noviembre", "diciembre"]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


def hoy_lima():
    return datetime.now(LIMA).date()


# ---------- fuente e historial ----------

def interpretar(texto):
    """'13/12/2026|3.466|3.471|' -> (date, compra, venta). Lanza ValueError si no es eso."""
    partes = texto.strip().split("|")
    if len(partes) < 3:
        raise ValueError(f"respuesta inesperada: {texto[:80]!r}")
    fecha = datetime.strptime(partes[0].strip(), "%d/%m/%Y").date()
    compra, venta = float(partes[1]), float(partes[2])
    if not (2 < compra < 8 and 2 < venta < 8):
        raise ValueError(f"valores fuera de rango: compra {compra}, venta {venta}")
    return fecha, compra, venta


def leer_sunat(url, intentos=3, espera=20):
    for n in range(1, intentos + 1):
        try:
            pedido = urllib.request.Request(url, headers={"User-Agent": AGENTE})
            with urllib.request.urlopen(pedido, timeout=30) as r:
                return interpretar(r.read(500).decode("utf-8", "replace"))
        except Exception as e:  # red, HTTP o formato
            print(f"Intento {n}/{intentos} sin dato: {e}")
            if n == intentos:
                raise
            time.sleep(espera)


def cargar(raiz):
    datos = json.loads((raiz / HISTORIAL).read_text(encoding="utf-8"))
    return [(date.fromisoformat(f), float(c), float(v)) for f, c, v in datos["registros"]]


def texto_historial(registros):
    filas = ",\n".join(f'    ["{f.isoformat()}", {c:.3f}, {v:.3f}]' for f, c, v in registros)
    return ('{\n  "fuente": "SUNAT",\n  "origen": "' + FUENTE + '",\n'
            '  "columnas": ["fecha", "compra", "venta"],\n  "registros": [\n' + filas + "\n  ]\n}\n")


def incorporar(registros, nuevo):
    fecha, compra, venta = nuevo
    if fecha > hoy_lima() + timedelta(days=1):
        raise ValueError(f"la fecha {fecha} está en el futuro")
    ultimo = registros[-1] if registros else None
    if ultimo and fecha < ultimo[0]:
        print(f"La SUNAT muestra {fecha}, anterior a lo guardado ({ultimo[0]}): no se cambia.")
        return registros
    base = registros[:-1] if ultimo and fecha == ultimo[0] else registros
    if base and abs(venta / base[-1][2] - 1) > 0.10:
        raise ValueError(f"salto de más de 10 % ({base[-1][2]} -> {venta}): revisar a mano")
    return base + [nuevo]


# ---------- textos de las páginas ----------

def corta(d):
    return f"{d.day:02d}.{MES[d.month - 1]}.{d.year % 100:02d}"


def larga(d):
    return f"{DIAS[d.weekday()]} {d.day} de {MESES[d.month - 1]} de {d.year}"


def es_dia_anterior(previo, actual):
    """True si entre las dos fechas no falta ningún día hábil (lunes a viernes)."""
    d = previo + timedelta(days=1)
    while d < actual:
        if d.weekday() < 5:
            return False
        d += timedelta(days=1)
    return True


def variacion(registros, i, col):
    """Variación % frente al día anterior, o None si ese día no está guardado."""
    if i == 0:
        return None
    actual, previo = registros[i], registros[i - 1]
    if not es_dia_anterior(previo[0], actual[0]):
        return None
    return round((actual[col] - previo[col]) / previo[col] * 100, 2)


def flecha(v, sufijo=""):
    if v is None:
        return ""
    if v == 0:
        return f"<i>= 0.00%{sufijo}</i>"
    return f'<i class="{"up" if v > 0 else "down"}">{"▲" if v > 0 else "▼"} {abs(v):.2f}%{sufijo}</i>'


def chispa(registros):
    """Minigráfico (SVG) de la venta en los últimos 15 registros."""
    ys = [r[2] for r in registros[-15:]]
    if len(ys) < 2:
        return ""
    bajo, rango = min(ys), (max(ys) - min(ys)) or 1
    puntos = " ".join(f"{i / (len(ys) - 1) * 100:.1f},{36 - (y - bajo) / rango * 32:.1f}" for i, y in enumerate(ys))
    return ('<defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#2cf5c8"/>'
            '<stop offset="1" stop-color="#8e9bff"/></linearGradient></defs>'
            f'<polyline points="{puntos}" fill="none" stroke="url(#sg)" stroke-width="2" vector-effect="non-scaling-stroke"/>')


def fragmentos(pagina, registros):
    fecha, compra, venta = registros[-1]
    ultimo = len(registros) - 1
    var_venta, var_compra = variacion(registros, ultimo, 2), variacion(registros, ultimo, 1)
    previo = corta(registros[-2][0]) if var_venta is not None else None

    if pagina == "dolarhoy":
        filas = []
        for i in range(ultimo, max(-1, ultimo - 10), -1):
            f, c, v = registros[i]
            filas.append(f'<tr><th scope="row">{corta(f)}</th><td>{c:.3f}</td><td><b>{v:.3f}</b></td>'
                         f'<td>{flecha(variacion(registros, i, 2)) or "—"}</td></tr>')
        datos = {"compra": compra, "venta": venta, "fecha": corta(fecha)}
        return {
            "fecha": f'<time datetime="{fecha.isoformat()}">{larga(fecha)}</time>',
            "venta": f"S/ {venta:.3f}",
            "venta-var": flecha(var_venta, f" vs. {previo}"),
            "compra": f"S/ {compra:.3f}",
            "compra-var": flecha(var_compra, f" vs. {previo}"),
            "spark": chispa(registros),
            "filas": "".join(filas),
            "tof": f"S/ {venta:.3f} · venta",
            "res": f"US$ {1000 / venta:,.2f}",
            "restxt": f"Con S/ {venta:.3f} por dólar.",
            "pie": f"Último dato SUNAT: {corta(fecha)}.",
            "datos": json.dumps(datos),
        }

    datos = {"nombre": "Dólar venta", "unidad": "S/ por US$ · SUNAT", "dec": 3, "fuente": "SUNAT",
             "fecha": corta(fecha), "valor": venta, "compra": compra, "var": var_venta, "previo": previo}
    cambio = ""
    if var_venta is not None:
        verbo = "no cambia" if var_venta == 0 else f"{'sube' if var_venta > 0 else 'baja'} {abs(var_venta):.2f}%"
        cambio = f" La venta {verbo} frente al {previo}."
    return {
        "hero": f"S/ {venta:.3f}",
        "kpi": (f'<div class="kpi"><small>Dólar venta</small><b>S/ {venta:.3f}</b>{flecha(var_venta)} '
                f'<small style="display:inline;letter-spacing:0;text-transform:none">S/ por US$ · SUNAT · {corta(fecha)}</small></div>'),
        "resumen": (f"<li><b>Dólar:</b> la SUNAT publica S/ {compra:.3f} a la compra y S/ {venta:.3f} a la venta "
                    f"({corta(fecha)}).{cambio}</li>"),
        "nota": (f"Tipo de cambio SUNAT (venta): S/ {venta:.3f} ({corta(fecha)}). "
                 "Bancos y casas de cambio aplican su propio margen."),
        "pie": f"Último dato del dólar (SUNAT): {corta(fecha)}.",
        "datos": json.dumps(datos, ensure_ascii=False),
    }


def rellenar(html, pagina, registros):
    """Cambia lo que hay entre las marcas <!--dl:x--> (o /*dl:x*/ dentro del JavaScript)."""
    for nombre, valor in fragmentos(pagina, registros).items():
        total = 0
        for abre, cierra in ((f"<!--dl:{nombre}-->", f"<!--/dl:{nombre}-->"), (f"/*dl:{nombre}*/", f"/*/dl:{nombre}*/")):
            html, n = re.subn(f"({re.escape(abre)}).*?({re.escape(cierra)})",
                              lambda m: m.group(1) + valor + m.group(2), html, flags=re.S)
            total += n
        if not total:
            raise ValueError(f"falta la marca «{nombre}» en la página {pagina}")
    return html


def actualizar_sitemap(texto, url, dia):
    nuevo, n = re.subn(rf"(<loc>{re.escape(url)}</loc>\s*<lastmod>)[^<]*(</lastmod>)",
                       lambda m: m.group(1) + dia.isoformat() + m.group(2), texto)
    if not n:
        raise ValueError(f"el sitemap no tiene {url} con lastmod")
    return nuevo


def leer(ruta):
    return ruta.read_bytes().decode("utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sin-red", action="store_true", help="no consulta la SUNAT")
    ap.add_argument("--url", default=FUENTE, help="otra fuente (para pruebas)")
    ap.add_argument("--raiz", type=Path, default=Path(__file__).resolve().parent.parent, help="carpeta del sitio")
    ap.add_argument("--espera", type=float, default=20, help="segundos entre reintentos")
    a = ap.parse_args()
    for salida in (sys.stdout, sys.stderr):
        salida.reconfigure(encoding="utf-8")

    registros = cargar(a.raiz)
    if not a.sin_red:
        try:
            registros = incorporar(registros, leer_sunat(a.url, espera=a.espera))
        except Exception as e:
            print(f"::warning::No se pudo usar el dato de la SUNAT ({e}). No se cambió ningún archivo.")
            return 1

    # primero se prepara todo y solo después se escribe: si algo falla, no queda nada a medias
    cambios = {}
    hist = a.raiz / HISTORIAL
    antes = leer(hist)
    despues = texto_historial(registros)
    if antes.replace("\r\n", "\n") != despues:
        cambios[hist] = despues.replace("\n", "\r\n") if "\r\n" in antes else despues

    mapa = a.raiz / SITEMAP
    mapa_antes = mapa_despues = leer(mapa)
    for pagina, (ruta, url) in PAGINAS.items():
        archivo = a.raiz / ruta
        html = leer(archivo)
        nuevo = rellenar(html, pagina, registros)
        if nuevo != html:
            cambios[archivo] = nuevo
            mapa_despues = actualizar_sitemap(mapa_despues, url, hoy_lima())
    if mapa_despues != mapa_antes:
        cambios[mapa] = mapa_despues

    for archivo, contenido in cambios.items():
        archivo.write_bytes(contenido.encode("utf-8"))
        print("escrito:", archivo.relative_to(a.raiz).as_posix())
    f, c, v = registros[-1]
    print(f"{'Sin cambios' if not cambios else 'Listo'}. Último dato: {f.isoformat()} compra {c:.3f} venta {v:.3f}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
