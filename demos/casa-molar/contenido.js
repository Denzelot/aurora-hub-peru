// Textos y precios de las páginas interiores. Todo es de muestra: la clínica debe revisarlo.
window.CONTENIDO = {
implantes: {
  nombre: 'Implantes', cita: 'Implantes', tono: 'petroleo', visor: 'piezas',
  titulo: 'Implantes dentales: un diente nuevo desde la raíz',
  intro: 'Reemplazan uno o varios dientes sin tocar los que tienes al lado.',
  datos: [['Desde', 'S/ 3,200'], ['Duración total', 'Suele ser de 3 a 6 meses'], ['Anestesia', 'Local']],
  control: { tipo: 'botones', titulo: 'Toca una pieza', ops: [
    ['Todo junto', 'Tres piezas que trabajan como un solo diente. Arrástralas para girarlas.'],
    ['Corona', 'La parte que se ve. Se hace a medida para acercarse a la forma y el color de tus dientes.'],
    ['Pilar', 'Atraviesa la encía y une la corona con el implante.'],
    ['Implante', 'El tornillo de titanio que se une al hueso y cumple la función de la raíz.']] },
  opciones: { titulo: 'Tres maneras de reemplazar un diente', filas: ['Cómo se sostiene', 'Dientes vecinos', 'A tener en cuenta'], cols: [
    ['Implante con corona', 3200, ['En el hueso', 'No se tocan', 'Requiere cirugía y suficiente hueso']],
    ['Puente fijo', 1900, ['En los dientes vecinos', 'Se desgastan para apoyarlo', 'El hueso de esa zona puede reducirse']],
    ['Prótesis removible', 650, ['En la encía y en ganchos', 'Casi no se tocan', 'Se retira para limpiarla y puede moverse al comer']]] },
  pasos: [['Evaluación e imágenes', 'Revisamos encías, hueso y salud general.'], ['Colocación', 'Se coloca el implante con anestesia local.'], ['Espera', 'El hueso se une al titanio, con controles.'], ['Pilar y corona', 'Se toman medidas y se coloca el diente nuevo.']],
  dudas: [['¿Cualquier persona puede ponerse un implante?', 'No siempre. Influyen el hueso disponible, las encías, el tabaco y algunas enfermedades o medicamentos. Por eso se evalúa cada caso.'],
    ['¿Me quedo sin diente durante la espera?', 'En muchos casos se puede usar una pieza provisional. El especialista te dirá si es posible en el tuyo.'],
    ['¿Cuánto dura?', 'Puede durar muchos años con higiene diaria y controles. La corona puede necesitar un cambio antes que el implante.']],
  otros: ['limpieza', 'urgencias']
},
ortodoncia: {
  nombre: 'Ortodoncia', cita: 'Ortodoncia', tono: 'rosa', visor: 'aparatos',
  titulo: 'Ortodoncia que se adapta a tu rutina',
  intro: 'Brackets o alineadores: los dos ordenan los dientes. La elección depende de tu mordida y de tus hábitos.',
  datos: [['Desde', 'S/ 1,800'], ['Duración', 'Depende de cada caso'], ['Edades', 'Niños y adultos']],
  control: { tipo: 'botones', titulo: 'Compara los aparatos', ops: [
    ['Brackets', 'Van fijos en los dientes. El especialista ajusta el arco en cada control.'],
    ['Alineador', 'Es transparente y se retira. Funciona solo si lo usas las horas indicadas.']] },
  opciones: { titulo: '¿Cuál va contigo?', filas: ['Se nota', 'Para comer', 'A tener en cuenta'], cols: [
    ['Brackets metálicos', 1800, ['Sí', 'Evita lo duro y pegajoso', 'Exigen más cuidado al cepillarse']],
    ['Brackets estéticos', 2600, ['Menos', 'Evita lo duro y pegajoso', 'Las ligas pueden mancharse']],
    ['Alineadores', 5900, ['Muy poco', 'Se retiran', 'Dependen de tu constancia y no sirven para todos los casos']]] },
  pasos: [['Estudio', 'Fotos, imágenes y registro de tu mordida.'], ['Plan', 'Te mostramos opciones, tiempos y precio.'], ['Tratamiento', 'Controles periódicos para ajustar el avance.'], ['Retención', 'Retenedores para mantener el resultado.']],
  dudas: [['¿Duele?', 'Es normal sentir presión o molestia los primeros días y después de cada ajuste.'],
    ['¿Hay edad límite?', 'No hay una edad máxima fija. Se necesita que los dientes, las encías y el hueso estén en condiciones.'],
    ['¿Qué pasa si no uso el retenedor?', 'Los dientes tienden a moverse con el tiempo. Por eso el retenedor es parte del tratamiento.']],
  otros: ['limpieza', 'blanqueamiento']
},
blanqueamiento: {
  nombre: 'Blanqueamiento', cita: 'Blanqueamiento', tono: 'verde', visor: 'tono',
  titulo: 'Blanqueamiento con un tono que se vea tuyo',
  intro: 'Primero revisamos que tus dientes y encías estén sanos. Después elegimos juntos hasta dónde llegar.',
  datos: [['Desde', 'S/ 450'], ['Dónde', 'En casa o en consultorio'], ['Antes', 'Revisión y limpieza']],
  control: { tipo: 'barra', titulo: 'Desliza para aclarar el lado derecho', de: 'Tono inicial', a: 'Más claro', texto: 'Simulación en 3D. El cambio real varía en cada persona.' },
  opciones: { titulo: 'En casa, en consultorio o ambos', filas: ['Cómo es', 'Ritmo', 'A tener en cuenta'], cols: [
    ['En casa', 450, ['Cubetas a medida con gel', 'Gradual', 'Necesita constancia']],
    ['En consultorio', 650, ['Lo aplica el especialista', 'Más rápido', 'Puede causar sensibilidad temporal']],
    ['Combinado', 950, ['Consultorio y refuerzo en casa', 'Rápido, con mantenimiento', 'Suma los cuidados de los dos']]] },
  pasos: [['Revisión', 'Buscamos caries, encías inflamadas o sensibilidad.'], ['Tono inicial', 'Lo registramos con una guía de color.'], ['Aplicación', 'En casa o en consultorio, según el plan.'], ['Control', 'Revisamos el resultado y la sensibilidad.']],
  dudas: [['¿Aclara coronas o resinas?', 'No. Solo cambia el tono de los dientes naturales, así que conviene planificarlo antes de cambiar una corona.'],
    ['¿Causa sensibilidad?', 'Puede aparecer y suele ser temporal. Si ya tienes dientes sensibles, avísanos antes de empezar.'],
    ['¿Quién debe esperar?', 'Se recomienda posponerlo durante el embarazo y la lactancia, y si hay caries o encías inflamadas sin tratar.']],
  otros: ['limpieza', 'ortodoncia']
},
limpieza: {
  nombre: 'Limpieza', cita: 'Limpieza', tono: 'menta', visor: 'limpieza',
  titulo: 'Limpieza dental para cuidar también las encías',
  intro: 'El sarro no sale con el cepillo. Lo retiramos y te mostramos dónde se acumula más en tu boca.',
  datos: [['Desde', 'S/ 120'], ['Visitas', 'Una en la mayoría de casos'], ['Incluye', 'Revisión de encías']],
  control: { tipo: 'barra', titulo: 'Desliza para retirar el sarro', de: 'Con sarro', a: 'Limpio', texto: 'El sarro suele juntarse cerca de la encía, donde cuesta más llegar con el cepillo.' },
  opciones: { titulo: 'La limpieza depende de tus encías', filas: ['Para quién', 'Qué se hace', 'A tener en cuenta'], cols: [
    ['Limpieza regular', 120, ['Encías sanas o con inflamación leve', 'Retiro de sarro y pulido', 'Puede haber sensibilidad breve']],
    ['Mantenimiento', 160, ['Quienes ya trataron sus encías', 'Control y limpieza periódica', 'La frecuencia la define el especialista']],
    ['Limpieza profunda, por zona', 180, ['Encías con enfermedad', 'Limpieza debajo de la encía', 'Suele requerir anestesia y varias citas']]] },
  pasos: [['Revisión', 'Medimos el estado de tus encías.'], ['Retiro de sarro', 'Con ultrasonido e instrumentos manuales.'], ['Pulido', 'Quita manchas superficiales.'], ['Tu técnica', 'Practicamos cepillado e hilo donde más lo necesitas.']],
  dudas: [['¿La limpieza daña el esmalte?', 'Hecha de forma correcta, no. Puedes sentir más los espacios porque ya no están cubiertos de sarro.'],
    ['Me sangran las encías, ¿debo esperar?', 'No. El sangrado suele ser señal de inflamación y conviene revisarlo pronto.'],
    ['¿Blanquea los dientes?', 'Retira manchas superficiales, pero no cambia el color natural del diente.']],
  otros: ['blanqueamiento', 'ninos']
},
ninos: {
  nombre: 'Niños', cita: 'Consulta para niños', tono: 'arena', foto: 'ninos',
  titulo: 'Una primera visita al dentista sin apuro',
  intro: 'Explicamos cada instrumento antes de usarlo y avanzamos a su ritmo, con un adulto presente.',
  datos: [['Desde', 'S/ 90'], ['Primera visita', 'Al salir el primer diente o antes del año'], ['Acompañante', 'Siempre']],
  opciones: { titulo: 'Lo que más se atiende', filas: ['Para qué sirve', 'Cómo es', 'A tener en cuenta'], cols: [
    ['Consulta', 90, ['Revisar dientes y mordida', 'Corta y conversada', 'Trae sus medicamentos o alergias anotados']],
    ['Limpieza y flúor', 110, ['Prevenir caries', 'Pulido suave y barniz', 'Evitar comer por el tiempo que indiquen']],
    ['Curación', 130, ['Tratar una caries', 'Se retira y se rellena', 'Los dientes de leche también se tratan']]] },
  pasos: [['En casa', 'Cuéntale que van a contar sus dientes. Evita decir «no te va a doler».'], ['Al llegar', 'Conoce el sillón y los instrumentos.'], ['La revisión', 'Contamos dientes y vemos su mordida.'], ['Al salir', 'Te llevas un plan de cuidado simple.']],
  dudas: [['¿Para qué tratar un diente de leche?', 'Porque puede doler o infectarse, y porque guarda el espacio del diente definitivo.'],
    ['¿Desde cuándo se usa pasta con flúor?', 'Desde el primer diente, en una cantidad muy pequeña, como un grano de arroz. Desde los tres años, como una arveja. Siempre con un adulto.'],
    ['¿Y si no quiere abrir la boca?', 'Es normal. A veces la primera cita sirve solo para conocer el lugar.']],
  otros: ['limpieza', 'ortodoncia']
},
urgencias: {
  nombre: 'Urgencias', cita: 'Urgencia', tono: 'coral', foto: 'urgencias',
  titulo: '¿Dolor o golpe? Empieza por aquí',
  intro: 'Elige qué pasó y mira qué hacer mientras llegas a la clínica.',
  datos: [['Evaluación desde', 'S/ 80'], ['Horario', 'Lunes a sábado, 9 a. m. a 7 p. m.']],
  guia: [
    ['Se salió un diente', 'Actúa rápido: lo ideal es que te atiendan en menos de una hora.', ['Tómalo por la corona, no por la raíz.', 'Si está sucio, enjuágalo unos segundos con leche o agua fría. No lo frotes.', 'Si es un diente definitivo y la persona está consciente, vuelve a ponerlo en su lugar y muerde una gasa.', 'Si no puedes, llévalo en leche, nunca seco.', 'Un diente de leche no se vuelve a colocar.']],
    ['Dolor fuerte', 'Un dolor que no pasa necesita revisión, aunque se calme con pastillas.', ['Enjuaga con agua tibia y pasa hilo con cuidado.', 'Aplica frío por fuera de la mejilla.', 'No pongas aspirina ni alcohol sobre la encía.', 'Toma solo medicamentos que ya te hayan indicado.']],
    ['Se rompió una pieza', 'Guarda el fragmento: a veces se puede usar.', ['Enjuaga con agua tibia.', 'Lleva el pedazo en leche o agua.', 'Cubre el borde filoso con cera de ortodoncia si tienes.', 'Evita morder de ese lado.']],
    ['Hinchazón', 'Puede ser una infección y no conviene esperar.', ['Pide atención el mismo día.', 'Aplica frío por fuera, nunca calor.', 'No intentes reventar ni drenar la zona.', 'Con fiebre o si crece rápido, ve a emergencias.']]],
  alerta: 'Ve a emergencias o llama al 106 (SAMU) si cuesta respirar o tragar, si el sangrado no para tras presionar 20 minutos, o si hubo un golpe fuerte en la cabeza.',
  opciones: { titulo: 'Atención frecuente', filas: ['Cuándo', 'Qué se hace', 'A tener en cuenta'], cols: [
    ['Evaluación de urgencia', 80, ['Dolor, golpe o hinchazón', 'Revisión y alivio inicial', 'Las imágenes se cobran aparte']],
    ['Curación provisional', 150, ['Pieza rota o relleno caído', 'Se protege el diente', 'Necesita una segunda cita']],
    ['Tratamiento de conducto', 480, ['Nervio inflamado o infectado', 'Se limpia y sella por dentro', 'Suele necesitar una corona después']]] },
  dudas: [['¿Atienden sin cita?', 'Escríbenos primero para separar el espacio más cercano y decirte qué hacer mientras llegas.'],
    ['Se me cayó una corona, ¿es urgente?', 'Guárdala y pide cita pronto. No la pegues con pegamento casero.']],
  otros: ['implantes', 'limpieza']
}
};
