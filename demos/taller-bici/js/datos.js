/* ============================================================
   DATOS DEL NEGOCIO: este es el ÚNICO archivo que se edita.
   - Cambia solo lo que está entre comillas "así".
   - No borres las comas ni las comillas.
   - Al terminar, abre index.html?preparar (lo explica LEEME.txt).
   ============================================================ */
var DATOS = {

  /* true  = demostración: se ven la franja, el bloque de Aurora y las notas «de ejemplo».
     false = web de un cliente: todo eso desaparece. */
  demostracion: true,

  /* --- Negocio --- */
  nombre: "Taller Ejemplo",
  frase: "Tu bici, lista para volver a la pista",
  apoyo: "Mantenimiento y reparación de bicicletas en tu barrio",

  /* --- WhatsApp: con 51 delante, solo números --- */
  whatsapp: "51932462537",
  mensaje: "Hola, vi la demo de la landing de S/ 299 y quiero una para mi negocio",
  boton: "Escríbenos por WhatsApp",

  /* --- Servicios: de 4 a 6. «detalle» e «imagen» son opcionales.
         imagen: cuadrada, foto o dibujo. Ponla en todos o en ninguno. --- */
  tituloServicios: "Qué hacemos",
  servicios: [
    { nombre: "Parchado de cámara", precio: "S/ 10", imagen: "img/servicio-camara.svg" },
    { nombre: "Regulación de frenos", precio: "S/ 25", imagen: "img/servicio-frenos.svg" },
    { nombre: "Centrado de rueda", precio: "S/ 30", imagen: "img/servicio-rueda.svg" },
    { nombre: "Cambio de cadena", detalle: "(mano de obra)", precio: "S/ 35", imagen: "img/servicio-cadena.svg" },
    { nombre: "Mantenimiento general", precio: "S/ 60", imagen: "img/servicio-general.svg" }
  ],
  botonServicios: "Consulta por tu bici",

  /* --- Cómo funciona: 3 pasos --- */
  tituloPasos: "Cómo funciona",
  pasos: [
    { titulo: "Escríbenos", texto: "Cuéntanos qué le pasa a tu bici." },
    { titulo: "Tráela", texto: "La revisamos y te decimos el precio antes de empezar." },
    { titulo: "Recógela", texto: "Te avisamos por WhatsApp cuando esté lista." }
  ],

  /* --- Horario y zona --- */
  tituloHorario: "Horario y zona",
  horarioDias: "Lunes a sábado",
  horarioHoras: "9 a. m. a 7 p. m.",
  zona: "Tu distrito y alrededores",

  /* --- Notas: solo salen cuando demostracion es true --- */
  notaPrecios: "Precios de ejemplo",
  notaHorario: "Horario y zona de ejemplo",

  /* --- Colores ---
     principal: oscuro, lleva letras blancas encima.
     acento:    claro y vivo, lleva letras oscuras encima.
     oscuro:    casi negro, para textos y fondos.
     Los dibujos de img/ tienen sus propios colores: se cambian con la imagen. */
  colores: {
    principal: "#0B5D43",
    acento: "#F6C21C",
    oscuro: "#1E2422",
    claro: "#FFFFFF"
  },

  /* --- Imágenes: guárdalas en img/ y escribe aquí su nombre --- */
  logo: "img/logo.svg",
  portada: "img/portada.svg",
  portadaDescripcion: "Dibujo de una bicicleta amarilla en un soporte de taller",
  /* Fondo desenfocado detrás de la portada. Déjalo vacío ("") para quitarlo. */
  fondo: "img/fondo.svg",

  /* --- Google y la tarjeta de WhatsApp ---
     En la demostración se añade solo la palabra «demostración». */
  titulo: "Taller Ejemplo · Reparación de bicicletas",
  descripcion: "Mantenimiento y reparación de bicicletas en tu barrio. Mira los precios y escríbenos por WhatsApp.",

  /* Dirección donde quedará publicada, p. ej. "https://www.negocio.pe/". Vacía si aún no se sabe. */
  direccionPublica: "",

  /* Imagen de la tarjeta de WhatsApp: PNG o JPG de 1200 x 630 (un SVG no sirve),
     p. ej. "img/compartir.jpg". Necesita también la dirección pública. */
  imagenCompartir: ""
};
