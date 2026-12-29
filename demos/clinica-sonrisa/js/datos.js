/* ============================================================
   DATOS DEL NEGOCIO: este es el ÚNICO archivo que se edita.
   - Cambia solo lo que está entre comillas "así".
   - No borres las comas ni las comillas.
   - Al terminar, abre index.html?preparar (lo explica LEEME.txt).
   ============================================================ */
var DATOS = {

  /* true  = muestra: se ven la franja y las notas de ejemplo, y Google no la guarda (noindex).
     false = web definitiva: todo eso desaparece. */
  demostracion: true,

  /* --- Negocio --- */
  nombre: "Clínica Sonrisa",
  frase: "Tu dentista en Miraflores",
  apoyo: "Cuéntanos qué necesitas por WhatsApp y coordinamos tu cita.",

  /* --- WhatsApp de Aurora Hub Perú (demo) --- */
  whatsapp: "51932462537",
  mensaje: "Hola Aurora Hub Perú, vi la demo «Clínica Sonrisa» y quiero una web así para mi negocio",
  boton: "Agendar por WhatsApp",
  botonCabecera: "Agendar cita",
  botonTratamiento: "Consultar por WhatsApp",

  /* --- Tratamientos: 4 ---
     foto: ruta en img/ o enlace. foco: qué parte se ve si la foto se recorta (horizontal vertical).
     zoom (opcional): acerca la foto hacia el foco; 1.8 = 80 % más grande.
     dientes: el dibujo en la esquina de la foto. "todos", "arco" (con la línea del alineador),
     "frente", "uno" (implante) o "" para no poner dibujo. */
  tituloTratamientos: "Tratamientos",
  tratamientos: [
    {
      nombre: "Limpieza dental",
      texto: "Retiramos sarro y manchas superficiales.",
      mensaje: "Hola Aurora Hub Perú, vi la demo «Clínica Sonrisa» y quiero una web así para mi negocio",
      foto: "img/3881290.jpg",
      descripcion: "Dos especialistas con mascarilla y guantes realizan una limpieza dental a una paciente",
      foco: "45% 60%",
      dientes: "todos"
    },
    {
      nombre: "Ortodoncia",
      texto: "Evaluamos tu mordida y la posición de tus dientes.",
      mensaje: "Hola Aurora Hub Perú, vi la demo «Clínica Sonrisa» y quiero una web así para mi negocio",
      foto: "img/3845985.jpg",
      descripcion: "Mano que sostiene un alineador transparente de ortodoncia sobre fondo blanco",
      foco: "50% 50%",
      zoom: 1.8,
      dientes: "arco"
    },
    {
      nombre: "Blanqueamiento",
      texto: "Revisamos si es adecuado para ti antes de empezar.",
      mensaje: "Hola Aurora Hub Perú, vi la demo «Clínica Sonrisa» y quiero una web así para mi negocio",
      foto: "img/5622239.jpg",
      descripcion: "Especialista muestra a un paciente una guía de tonos de dientes",
      foco: "62% 50%",
      dientes: "frente"
    },
    {
      nombre: "Implantes",
      texto: "Una opción para reemplazar dientes perdidos.",
      mensaje: "Hola Aurora Hub Perú, vi la demo «Clínica Sonrisa» y quiero una web así para mi negocio",
      foto: "img/6502343.jpg",
      descripcion: "Modelo de un implante dental entre dos dientes, con la corona al lado",
      foco: "50% 55%",
      dientes: "uno"
    }
  ],

  /* --- Cómo agendar: 3 pasos --- */
  tituloPasos: "Cómo agendar",
  pasos: [
    { titulo: "Escríbenos", texto: "Dinos qué tratamiento buscas." },
    { titulo: "Elige tu horario", texto: "Coordinamos el día y la hora por chat." },
    { titulo: "Ven a tu cita", texto: "Te esperamos en Miraflores." }
  ],
  /* Va sobre la foto del consultorio, encima del mensaje general de WhatsApp */
  etiquetaMensaje: "Este botón escribe a Aurora",

  /* --- Dónde y cuándo ---
     Escribe la dirección exacta cuando la confirme la clínica, p. ej. "Calle, número, piso".
     Vacía: en la muestra sale «notaDireccion»; en la web definitiva, solo la zona. */
  tituloDonde: "Dónde y cuándo",
  etiquetaZona: "Dónde",
  zona: "Miraflores, Lima",
  direccion: "",
  etiquetaHorario: "Cuándo",
  horarioDias: "Lunes a sábado",
  horarioHoras: "9 a. m. a 7 p. m.",
  /* Los 7 días, de lunes a domingo: true = atiende, false = cerrado. Que coincida con horarioDias. */
  diasLetras: "LMMJVSD",
  diasAtencion: [true, true, true, true, true, true, false],

  /* --- Pie --- */
  notaFotos: "Fotos referenciales",

  /* --- Franja y notas: solo salen cuando demostracion es true --- */
  franja: "Demostración de Aurora Hub Perú · clínica de ejemplo",
  notaTratamientos: "Tratamientos de ejemplo",
  notaDireccion: "Dirección de ejemplo",
  notaHorario: "Horario de ejemplo",

  /* --- Colores ---
     whatsapp: solo para botones y enlaces de WhatsApp, lleva letra blanca encima. */
  colores: {
    fondo: "#FFFFFF",
    bloque: "#F4F8F8",
    texto: "#12303A",
    whatsapp: "#0B7A4B"
  },

  /* --- Logo y fotos grandes: ruta en img/ o enlace --- */
  logo: "img/logo.svg",
  portada: "img/3881161.jpg",
  portadaDescripcion: "Paciente sonriendo en el sillón de un consultorio dental",
  portadaFoco: "38% 50%",
  consultorio: "img/6812480.jpg",
  consultorioDescripcion: "Consultorio dental moderno, blanco y con luz natural",

  /* --- Google y la tarjeta de WhatsApp --- */
  titulo: "Clínica Sonrisa (demostración) · Aurora Hub Perú",
  descripcion: "Página de demostración. Limpieza dental, ortodoncia, blanqueamiento e implantes en Miraflores, Lima. Agenda tu cita por WhatsApp.",

  /* Dirección donde quedará publicada, p. ej. "https://www.negocio.pe/". Vacía si aún no se sabe. */
  direccionPublica: "",

  /* Imagen de la tarjeta de WhatsApp: JPG de 1200 x 630. Un enlace completo, o una
     ruta como "img/compartir.jpg" (la ruta necesita también la dirección pública). */
  imagenCompartir: ""
};
