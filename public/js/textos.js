// TODOS los textos de la interfaz están aquí. Edita con confianza: es español peruano, tuteo y tono cálido.

export const T = {
  marca: 'Dilo y suéltalo',
  slogan: 'Hoy no tienes que poder con todo.',
  frasePortada: 'Un juego de cartas para soltar, ayudar y que pese menos. Entre todos pesa menos.',
  avisoPrototipo: 'Prototipo de prueba. No guardamos tus datos.',
  hashtag: '#Saludmental',

  cargando: 'Preparando las cartas…',
  cargandoSub: 'Un momentito, ya casi estamos.',

  botones: {
    jugar: 'Jugar', comoSeJuega: 'Cómo se juega', practicar: 'Probar con bots',
    crearSala: 'Crear sala', unirme: 'Unirme con código', entrar: 'Entrar',
    copiarLink: 'Copiar link', copiado: '¡Copiado!', empezar: 'Empezar',
    agregarBot: 'Agregar bot 🤖', quitar: 'Quitar', volver: 'Volver', cerrar: 'Cerrar',
    robar: 'Robar', pasarTurno: 'Pasar turno', jugarCarta: 'Jugar esta carta',
    yaLoDije: 'Ya lo dije', paso: 'Paso', listo: 'Listo', seguir: 'Seguir',
    yoTeAyudo: '🤝 Yo te ayudo', ahoraNo: 'Ahora no', mePasa: '✋ Me pasa',
    enviar: 'Enviar', saltar: 'Saltar', otraVez: 'Jugar otra vez', alInicio: 'Volver al inicio',
    anterior: 'Atrás', siguiente: 'Siguiente', entendido: '¡Entendido!', salir: 'Salir de la sala'
  },

  lobby: {
    titulo: 'Arma tu mesa',
    apodo: 'Tu apodo', apodoAyuda: 'Máximo 12 letras. Sin cuentas ni correo.',
    avatar: 'Elige tu avatar',
    codigo: 'Código de sala', codigoAyuda: '4 letras',
    unirseTitulo: 'Unirme a una sala',
    crearTitulo: 'Crear una sala nueva',
    practicaTitulo: 'Práctica con 3 bots',
    practicaAyuda: 'Juegas tú solo contra 3 compañeros 🤖 para aprender las cartas.',
    salaTitulo: 'Sala', jugadores: (n, max) => `Jugadores (${n}/${max})`,
    compartir: 'Pasa este link o el código a tu mesa', escanea: 'O escanea el QR',
    esperandoAnfitrion: 'Esperando que el anfitrión empiece…',
    necesitas2: 'Se necesitan al menos 2 jugadores para empezar.',
    anfitrion: 'Anfitrión', tiempoAyuda: 'Tiempo para "Yo te ayudo"', segundos: (n) => `${n} s`,
    faltaApodo: 'Escribe tu apodo para continuar.', faltaCodigo: 'Escribe el código de 4 letras.',
    o: 'o', empezarPractica: 'Empezar práctica',
    tuApodoPlaceholder: 'Ej: Dani', codigoPlaceholder: 'ABCD',
    desconectado: 'sin conexión'
  },

  mesa: {
    tuTurno: '¡Es tu turno!', turnoDe: (n) => `Turno de ${n}`,
    sentido: (d) => (d === 1 ? 'Sentido ↻' : 'Sentido ↺'),
    mazo: 'Mazo', descarte: 'Descarte', cartas: (n) => (n === 1 ? '1 carta' : `${n} cartas`),
    colorActivo: 'Color activo',
    tocaCarta: 'Toca una carta para verla',
    noJugable: 'Esta carta no encaja ahora mismo.',
    noTurno: 'Aún no es tu turno.',
    robadaPuedes: 'Robaste una carta que sí encaja: juégala o pasa el turno.',
    sala: (c) => `Sala ${c}`,
    ayudaFlotante: '?', ayudaTitulo: 'Cómo se juega',
    reconectando: 'Reconectando…', sinConexion: 'Se cortó la conexión. Intentando volver…'
  },

  zoom: { jugable: 'Se puede jugar', noJugable: 'Ahora no encaja', tipoNumero: 'Carta de número · sin efecto' },

  // ----- Efectos -----
  duo: {
    titulo: 'Dúo',
    elige: 'Elige con quién haces el Dúo',
    eligiendo: (n) => `${n} está eligiendo con quién hacer el Dúo…`,
    dilo: 'Dilo en voz alta (o escríbelo)',
    entre: (a, b) => `${a} y ${b}`,
    escuchan: (a, b) => `${a} le va a decir algo a ${b}. ¡Atentos! 👂`,
    sueltan: 'Los dos sueltan 1 carta',
    elegirSoltar: 'Suelta 1 carta de tu mano',
    esperaSoltar: (nombres) => `Esperando que ${nombres} suelte una carta…`
  },
  pausa: {
    titulo: 'Pausa',
    inhala: 'Inhala…', exhala: 'Exhala…', aprieta: 'Aprieta los puños…', suelta: 'Suelta… y baja los hombros',
    listoEn: (s) => `Listo en ${s} s`,
    esperando: (n, t) => `Esperando a los demás (${n}/${t})`,
    descansa: 'El siguiente jugador descansa un turno 😌'
  },
  consejo: {
    titulo: 'Consejo', pregunta: '¿A quién le pasa? Levanten la mano', pie: 'Pruébalo esta semana',
    levantaron: (n) => (n === 0 ? 'Aún nadie levantó la mano' : n === 1 ? '1 persona levantó la mano' : `${n} personas levantaron la mano`),
    levantaste: 'Levantaste la mano ✓', cambiaSentido: 'Cambia el sentido del juego',
    esperaSeguir: (n) => `${n} va a seguir cuando todos hayan leído.`
  },
  pide: {
    titulo: 'Pide una mano',
    pedir: 'Pide lo que necesites', eligiendo: (n) => `${n} está pensando qué pedir… 💬`,
    fijo: 'Si hoy no te sale decirlo en voz alta, hay otra forma: escríbelo o pasa.',
    placeholder: 'Escríbelo aquí (opcional)', ayudaTexto: 'Solo lo ve tu mesa. No se guarda.',
    yaPedi: 'Ya lo pedí',
    pidio: (n) => `${n} pidió una mano`, ventana: (n) => `Ayuda a ${n} y suelta una carta de las tuyas.`,
    esperandoAyuda: 'Esperando que alguien te ayude…', tiempo: (s) => `${s} s`,
    ayudoTomaste: (n) => `Tomaste una carta de ${n}. Ahora suelta una de las tuyas.`,
    ayudoElla: (a, b) => `${a} ayudó a ${b} 💛`
  },
  dilo: {
    titulo: 'Dilo', dilo: 'Dilo en voz alta',
    eligeOpcion: 'Elige una opción',
    soltar: 'Soltar', soltarAyuda: (c) => `Suelta hasta 3 cartas más de ${c}`,
    compartir: 'Compartir', compartirAyuda: (c) => `Comparte hasta 3 cartas de ${c} con tus compañeros`,
    soltarN: (n) => (n === 0 ? 'Seguir sin soltar' : n === 1 ? 'Soltar 1 carta' : `Soltar ${n} cartas`),
    compartirN: (n) => (n === 1 ? 'Compartir 1 carta' : `Compartir ${n} cartas`),
    tocaCartas: 'Toca las cartas que quieras soltar (máximo 3)',
    tocaCompartir: 'Elige a quién le das cada carta (máximo 3)',
    sinCartas: 'No tienes más cartas de este color.',
    recibe: (n, from) => (n === 1 ? `${from} te compartió 1 carta` : `${from} te compartió ${n} cartas`),
    recibeAyuda: 'Si dices "Yo te ayudo", las recibes y sueltas 1 carta de premio.',
    esperaRespuestas: 'Esperando respuestas de tus compañeros…',
    esperaRespuestasDe: (nombres) => `Esperando a ${nombres}…`,
    elegirPremio: 'De premio, suelta 1 carta de tu mano'
  },
  clima: {
    titulo: 'Cambio de clima',
    texto: 'Elige el color que sigue. Si quieres, di cómo está tu clima hoy.',
    placeholder: '¿Cómo está tu clima hoy? (opcional)',
    eligiendo: (n) => `${n} está eligiendo el clima…`
  },

  esperando: (n) => `Esperando a ${n}…`,
  suelta: { titulo: 'Suelta una carta', ayuda: 'Toca la carta que quieres soltar.' },

  // ----- Fin -----
  fin: {
    gano: (n) => `¡${n} se quedó sin cartas!`, ganasteTu: '¡Te quedaste sin cartas! 🎉',
    solo: 'La mesa se quedó sin jugadores.',
    cierraTitulo: 'Cierra con una palabra de ánimo para tu mesa',
    cierraPlaceholder: 'Una palabra de ánimo (opcional)',
    palabraDe: (n) => `Palabra de ánimo de ${n}`,
    feedbackTitulo: 'Cuéntanos qué tal estuvo (es anónimo)',
    q1: '¿Fue fácil de entender?', q2: '¿Te sentiste cómodo/a jugando?', q3: '¿Jugarías otra vez?',
    q4: '¿Qué carta te gustó más? (opcional)', q4ph: 'Ej: Pausa, Dúo…',
    gracias: '¡Gracias! Tu opinión nos ayuda mucho 💛',
    esperaAnfitrion: 'El anfitrión puede armar otra partida. Te avisamos aquí.',
    emojis: ['😞', '😕', '😐', '🙂', '😄']
  },

  ayuda: {
    pasoNota: '«Paso» siempre está disponible: nadie te obliga a hablar.'
  },

  errores: {
    no_existe: 'No encontramos esa sala. Revisa el código.',
    sala_llena: 'Sala llena (máximo 5 jugadores).',
    ya_empezo: 'Esa partida ya empezó. Pide que te inviten a la siguiente.',
    faltan_jugadores: 'Se necesitan al menos 2 jugadores.',
    servidor_lleno: 'Hay muchas salas ahora mismo. Intenta en un ratito.',
    ya_en_sala: 'Ya estás en una sala.',
    interno: 'Algo no salió bien. Intenta de nuevo.',
    desconocido: 'No se pudo hacer eso. Intenta de nuevo.',
    no_se_puede_jugar: 'Esa carta no encaja ahora.',
    no_es_tu_turno: 'Todavía no es tu turno.'
  },

  conexion: { volver: 'Volver a intentar' }
};

// ---------- Colores y temas ----------
export const TEMA = {
  lima: { nombre: 'Amabilidad', color: 'Lima', hex: '#d3ef07', texto: '#222' },
  oliva: { nombre: 'Calma', color: 'Oliva', hex: '#6f7206', texto: '#fff' },
  granate: { nombre: 'Consejo', color: 'Granate', hex: '#a80404', texto: '#fff' },
  rojo: { nombre: 'Pedir ayuda', color: 'Escarlata', hex: '#f9100c', texto: '#fff' }
};
export const CLIMA = {
  lima: { icono: '☀️', nombre: 'Soleado' },
  oliva: { icono: '☁️', nombre: 'Nublado' },
  granate: { icono: '🌧️', nombre: 'Lluvioso' },
  rojo: { icono: '⛈️', nombre: 'Tormentoso' }
};

// ---------- Textos de cada carta ----------
export const CARTAS = {
  duo: {
    nombre: 'Dúo', color: 'lima', efecto: 'Dile algo bueno a alguien; los dos sueltan 1 carta.',
    a: 'Dile algo bueno a un compañero.',
    b: 'Agradece a alguien algo que hizo esta semana.'
  },
  pausa: {
    nombre: 'Pausa', color: 'oliva', efecto: 'Todos hacen una pausa; el siguiente jugador descansa un turno.',
    a: 'Todos respiran 3 veces lento (entra el aire 4 segundos, sale 4).',
    b: 'Todos aprietan los puños 5 segundos y los sueltan. Suelta los hombros al final.'
  },
  consejo: {
    nombre: 'Consejo', color: 'granate', efecto: 'Un consejo para todos; cambia el sentido del juego.',
    a: 'Si tienes muchas cosas, divídelas en 3 pasos pequeños y empieza por el más fácil.',
    b: 'Dormir mal hace que todo pese más. Prueba dejar el celular 30 minutos antes de dormir.'
  },
  pide: {
    nombre: 'Pide una mano', color: 'rojo', efecto: 'Pides ayuda; quien te ayude primero toma 1 carta tuya y suelta 1 suya.',
    a: 'Di: «necesito una mano con…» y complétalo.',
    b: 'Di: «me ayudaría que…» y pide algo concreto.'
  },
  dilo: {
    nombre: 'Dilo', efecto: 'Dilo en voz alta y suelta o comparte hasta 3 cartas de ese color.',
    lima: { a: 'Algo que te gusta de ti', b: 'Algo que te gusta de alguien de la mesa' },
    oliva: { a: 'Cómo te sientes hoy, en una palabra', b: 'Algo que te calma cuando estás estresado/a' },
    granate: { a: 'Un consejo que a ti te ha servido', b: 'Algo que aprendiste esta semana' },
    rojo: { a: 'Algo en lo que te gustaría que te ayuden', b: 'Alguien a quien acudes cuando algo te pesa' }
  },
  clima: { nombre: 'Cambio de clima', efecto: 'Se puede jugar siempre. Eliges el color que sigue.' }
};

export function infoCarta(c) {
  if (c.type === 'num') {
    return { titulo: `${c.n}`, nombre: `${c.n} de ${TEMA[c.color].nombre}`, tema: TEMA[c.color].nombre, color: c.color, linea: 'Carta de número: no tiene efecto.', frase: null };
  }
  if (c.type === 'clima') return { titulo: CARTAS.clima.nombre, nombre: CARTAS.clima.nombre, tema: null, color: null, linea: CARTAS.clima.efecto, frase: null };
  if (c.type === 'dilo') {
    return { titulo: 'Dilo', nombre: `Dilo (${TEMA[c.color].nombre})`, tema: TEMA[c.color].nombre, color: c.color, linea: CARTAS.dilo.efecto, frase: CARTAS.dilo[c.color][c.v] };
  }
  const i = CARTAS[c.type];
  return { titulo: i.nombre, nombre: i.nombre, tema: TEMA[c.color].nombre, color: c.color, linea: i.efecto, frase: i[c.v] };
}

// ---------- Registro de la mesa ----------
export function evento(e) {
  const n = (k) => (k === 1 ? '1 carta' : `${k} cartas`);
  switch (e.k) {
    case 'start': return `¡Empieza ${e.first}!`;
    case 'play': return `${e.who} jugó ${nombreCartaId(e.card)}`;
    case 'draw': return `${e.who} robó una carta`;
    case 'robadaNo': return `Esa carta no encaja: pasa el turno`;
    case 'pasaTurno': return `${e.who} pasó el turno`;
    case 'reshuffle': return 'Se barajó el descarte para seguir robando';
    case 'sinmazo': return `${e.who} no pudo robar: ya no quedan cartas`;
    case 'paso': return `${e.who} dijo «Paso» 💛`;
    case 'duo': return `¡${e.who} y ${e.to} sueltan 1 carta!`;
    case 'drop': return `${e.who} soltó una carta`;
    case 'pide': return e.text ? `${e.who} pidió una mano: «${e.text}»` : `${e.who} pidió una mano`;
    case 'ayudo': return `${e.who} ayudó a ${e.to} 🤝`;
    case 'nadieAyudo': return 'Esta vez nadie tomó la mano (no pasa nada)';
    case 'dilo': return `${e.who} dijo su Dilo 🎤`;
    case 'diloSoltar': return e.n ? `${e.who} soltó ${n(e.n)} más` : `${e.who} siguió sin soltar`;
    case 'diloCompartir': return `${e.who} compartió ${n(e.n)} con ${e.to.join(', ')}`;
    case 'aceptaCartas': return `${e.who} recibió ${n(e.n)} de ${e.from} 🤝`;
    case 'consejo': return `${T.consejo.levantaron(e.n)} con el consejo de ${e.who}`;
    case 'pausaFin': return `Pausa lista. ${e.skipped} descansa este turno 😌`;
    case 'clima': return `${e.who} cambió el clima: ${CLIMA[e.color].icono} ${CLIMA[e.color].nombre}${e.text ? ` («${e.text}»)` : ''}`;
    case 'win': return `¡${e.who} se quedó sin cartas! 🎉`;
    case 'leave': return `${e.who} salió de la partida`;
    default: return '';
  }
}

export function nombreCartaId(id) {
  if (id.startsWith('num-')) { const [, color, num] = id.split('-'); return `${num} de ${TEMA[color].nombre}`; }
  if (id.startsWith('dilo-')) { const [, color] = id.split('-'); return `Dilo (${TEMA[color].nombre})`; }
  if (id.startsWith('clima')) return 'Cambio de clima';
  const tipo = id.split('-')[0];
  return CARTAS[tipo]?.nombre || id;
}

// ---------- Cómo se juega ----------
export const COMO = {
  titulo: 'Cómo se juega',
  tiempo: 'Se lee en 1 minuto ⏱️',
  pasos: [
    {
      titulo: '1. El objetivo',
      texto: 'Quédate sin cartas… pero ojo: este juego no es una carrera contra nadie. Cada carta te invita a soltar algo, ayudar o pedir una mano. Entre todos pesa menos.',
      cartas: ['num/lima-7', 'special/duo-a', 'special/pausa-a']
    },
    {
      titulo: '2. Tu turno',
      texto: 'Juega UNA carta que coincida con la de arriba del descarte: mismo color o mismo número. Si no puedes (o no quieres), roba 1. Si la que robaste encaja, puedes jugarla; si no, pasa el turno.',
      cartas: ['num/oliva-3', 'num/oliva-6', 'num/rojo-3']
    },
    {
      titulo: '3. Las cartas',
      texto: 'Las de número no hacen nada. Las demás sí. Un Dúo, una Pausa o un Consejo coinciden por color o por tipo; el Cambio de clima se juega siempre.',
      galeria: true
    },
    {
      titulo: '4. La palabra mágica: «Paso»',
      texto: 'En Dúo, Pide una mano y Dilo puedes decir «Paso»: la carta se juega igual, pero te saltas lo de hablar o pedir. Nunca te obligamos. Pasar es tan válido como hacerlo.',
      botonPaso: true
    },
    {
      titulo: '5. Cómo se gana',
      texto: 'Gana quien se queda primero sin cartas. No hay castigos ni cartas de +2: aquí todos suman. Al ganar, dejas una palabra de ánimo para tu mesa.',
      cartas: ['special/pide-b']
    },
    {
      titulo: '6. Un turno de ejemplo',
      ejemplo: [
        'Arriba hay un 3 de Calma. Ana tiene un 3 rojo y lo juega: mismo número.',
        'Dani juega un Dúo lima y elige a Sol. Dice en voz alta: «Gracias por ayudarme con la tarea».',
        'Tocan «Ya lo dije»: Dani y Sol sueltan 1 carta cada uno. ¡Pesa menos!',
        'Sol no tiene nada que jugar: roba una carta, no encaja y pasa el turno.'
      ],
      cartas: ['num/oliva-3', 'num/rojo-3', 'special/duo-a']
    }
  ],
  galeria: [
    { img: 'special/duo-a', nombre: 'Dúo', texto: 'Dices algo bueno a alguien; los dos sueltan 1 carta.' },
    { img: 'special/pausa-a', nombre: 'Pausa', texto: 'Todos respiran juntos; el siguiente descansa un turno.' },
    { img: 'special/consejo-a', nombre: 'Consejo', texto: 'Un consejo para todos; cambia el sentido.' },
    { img: 'special/pide-a', nombre: 'Pide una mano', texto: 'Pides ayuda; quien te ayuda primero suelta 1 carta.' },
    { img: 'dilo/lima-a', nombre: 'Dilo', texto: 'Dices una frase; sueltas o compartes hasta 3 cartas del color.' },
    { img: 'clima/clima', nombre: 'Cambio de clima', texto: 'Se juega siempre; eliges el color que sigue.' }
  ]
};
