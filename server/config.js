// Tiempos y límites del juego. Cámbialos aquí (en milisegundos salvo que diga lo contrario).
export const CONFIG = {
  minPlayers: 2,
  maxPlayers: 5,
  handSize: 5,

  // Ventana de "Yo te ayudo" (segundos). El anfitrión elige una de estas opciones.
  helpSecondsDefault: 25,
  helpSecondsOptions: [15, 25, 40],

  // Tiempo que se espera a un jugador desconectado antes de sacarlo de la partida.
  reconnectGraceMs: 60000,

  // Tiempos máximos por etapa (si nadie responde, el juego sigue solo con "Paso" o una acción por defecto).
  stageMs: {
    pick: 60000,        // elegir pareja del Dúo
    say: 60000,         // decir la frase (Dúo / Dilo)
    pideAsk: 90000,     // pensar qué pedir
    diloChoose: 60000,  // elegir soltar / compartir
    drop: 40000,        // soltar una carta
    consejo: 25000,     // leer el consejo
    clima: 60000,       // elegir el clima
    pausaExtra: 15000   // margen sobre la duración de la pausa
  },

  // Duración de las pausas (segundos). A = respirar 3 veces (4 s + 4 s). B = apretar 5 s + soltar 5 s.
  pausaSeconds: { a: 24, b: 10 },

  bots: {
    helpChance: 0.4,
    helpDelayMs: [3000, 8000],
    declineDelayMs: [2000, 5000],
    actDelayMs: [900, 2000],
    pasoChance: 0.3,
    playChance: 0.9
  },

  maxLen: { name: 12, helpText: 80, message: 60, climaText: 40, fav: 60 }
};
