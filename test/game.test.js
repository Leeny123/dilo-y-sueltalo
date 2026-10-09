import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS, COLORS, buildDeck, createGame, act, isPlayable, onTimeout, removePlayer, setAway, viewFor, topCard
} from '../server/game.js';
import { nextBotMove } from '../server/bots.js';

// ---- ayudas ----
function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function juego(n = 3, seed = 1) {
  return createGame(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), { rng: seeded(seed), now: 0 });
}
// Arma una situación concreta: manos, carta de arriba, y de quién es el turno.
function armar(s, manos, arriba, turno = 0) {
  s.players.forEach((p, i) => { p.hand = [...(manos[i] || [])]; });
  s.discard = [arriba];
  s.activeColor = CARDS.get(arriba).color;
  s.turn = turno; s.dir = 1; s.pending = null; s.drawn = null;
  return s;
}
const jug = (s, pid, cardId) => act(s, pid, { a: 'play', cardId }, 0);
const hacer = (s, pid, a) => act(s, pid, a, 0);

// ---- mazo y reparto ----
test('el mazo tiene 76 cartas: 56 número, 8 efecto, 8 Dilo, 4 clima', () => {
  const d = buildDeck();
  assert.equal(d.length, 76);
  assert.equal(new Set(d).size, 76);
  const por = {};
  for (const id of d) por[CARDS.get(id).type] = (por[CARDS.get(id).type] || 0) + 1;
  assert.deepEqual(por, { num: 56, duo: 2, pausa: 2, consejo: 2, pide: 2, dilo: 8, clima: 4 });
  for (const c of COLORS) {
    for (let n = 1; n <= 7; n++) assert.equal(d.filter((id) => id.startsWith(`num-${c}-${n}-`)).length, 2);
  }
});

test('reparto de 5 cartas, carta inicial de número y empieza el anfitrión', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = juego(4, seed);
    assert.ok(s.players.every((p) => p.hand.length === 5));
    assert.equal(topCard(s).type, 'num');
    assert.equal(s.deck.length + s.discard.length + 20, 76);
    assert.equal(s.turn, 0);
    assert.equal(s.dir, 1);
  }
});

// ---- coincidencias ----
test('coincide por color, por número y por tipo; el clima siempre', () => {
  const s = armar(juego(), [[], [], []], 'num-lima-3-0');
  const c = (id) => CARDS.get(id);
  assert.ok(isPlayable(s, c('num-lima-6-0')), 'mismo color');
  assert.ok(isPlayable(s, c('num-rojo-3-0')), 'mismo número');
  assert.ok(!isPlayable(s, c('num-rojo-4-0')), 'nada en común');
  assert.ok(isPlayable(s, c('duo-a')), 'especial lima sobre lima');
  assert.ok(!isPlayable(s, c('pausa-a')), 'especial oliva sobre lima');
  assert.ok(isPlayable(s, c('clima-0')), 'clima siempre');
  // tipo: Dúo sobre Dúo de otro color / Dilo sobre Dilo
  s.discard = ['pausa-a']; s.activeColor = 'oliva';
  assert.ok(isPlayable(s, c('pausa-b')), 'mismo tipo');
  assert.ok(!isPlayable(s, c('duo-a')), 'tipo y color distintos');
  s.discard = ['dilo-rojo-a']; s.activeColor = 'rojo';
  assert.ok(isPlayable(s, c('dilo-lima-b')), 'Dilo sobre Dilo de otro color');
  assert.ok(!isPlayable(s, c('num-lima-7-0')));
});

test('jugar una carta ilegal o fuera de turno falla', () => {
  const s = armar(juego(), [['num-rojo-4-0'], ['num-lima-1-0', 'num-lima-2-0'], ['num-lima-5-0']], 'num-lima-3-0');
  assert.equal(jug(s, 'p0', 'num-rojo-4-0').ok, false);
  assert.equal(jug(s, 'p1', 'num-lima-1-0').ok, false, 'no es su turno');
  assert.equal(jug(s, 'p0', 'num-lima-9-0').ok, false, 'no la tiene');
});

// ---- carta de número y turnos ----
test('una carta de número no tiene efecto y pasa el turno', () => {
  const s = armar(juego(), [['num-lima-6-0', 'num-rojo-1-0'], ['num-lima-1-0'], ['num-lima-5-0']], 'num-lima-3-0');
  assert.ok(jug(s, 'p0', 'num-lima-6-0').ok);
  assert.equal(s.turn, 1);
  assert.equal(topCard(s).id, 'num-lima-6-0');
  assert.equal(s.pending, null);
});

// ---- robar ----
test('robar: si la carta sirve se puede jugar o pasar; si no, pasa el turno', () => {
  const s = armar(juego(), [['num-rojo-4-0'], ['num-rojo-1-0'], ['num-rojo-2-0']], 'num-lima-3-0');
  s.deck = ['num-oliva-1-0', 'num-lima-7-1'];
  // roba num-lima-7-1 (se puede jugar)
  assert.ok(hacer(s, 'p0', { a: 'draw' }).ok);
  assert.equal(s.drawn, 'num-lima-7-1');
  assert.equal(s.turn, 0);
  assert.equal(hacer(s, 'p0', { a: 'draw' }).ok, false, 'no puede robar dos veces');
  assert.equal(jug(s, 'p0', 'num-rojo-4-0').ok, false, 'solo puede jugar la robada');
  assert.ok(hacer(s, 'p0', { a: 'pass' }).ok);
  assert.equal(s.turn, 1);
  // roba num-oliva-1-0 (no sirve): pasa solo
  s.players[1].hand = ['num-rojo-9-0'];
  assert.ok(hacer(s, 'p1', { a: 'draw' }).ok);
  assert.equal(s.turn, 2);
  assert.equal(s.players[1].hand.length, 2);
});

test('si se acaba el mazo se baraja el descarte menos la carta de arriba', () => {
  const s = armar(juego(), [['num-rojo-4-0'], ['num-rojo-1-0'], ['num-rojo-2-0']], 'num-lima-3-0');
  s.deck = [];
  s.discard = ['num-oliva-1-0', 'num-oliva-2-0', 'num-oliva-3-0', 'num-lima-3-0'];
  hacer(s, 'p0', { a: 'draw' });
  assert.equal(s.discard.length, 1);
  assert.equal(topCard(s).id, 'num-lima-3-0');
  assert.equal(s.deck.length + s.players[0].hand.length, 3 + 1);
  assert.equal(s.players[0].hand.length, 2);
});

test('sin cartas para robar el turno pasa', () => {
  const s = armar(juego(), [['num-rojo-4-0'], ['num-rojo-1-0'], []], 'num-lima-3-0');
  s.deck = [];
  assert.ok(hacer(s, 'p0', { a: 'draw' }).ok);
  assert.equal(s.turn, 1);
});

// ---- Cambio de clima ----
test('Cambio de clima: siempre se juega, se elige color y queda activo', () => {
  const s = armar(juego(), [['clima-0', 'num-rojo-4-0'], ['num-oliva-2-0', 'num-lima-2-0'], ['num-rojo-5-0']], 'num-lima-3-0');
  assert.ok(jug(s, 'p0', 'clima-0').ok);
  assert.equal(s.pending.kind, 'clima');
  assert.equal(hacer(s, 'p1', { a: 'clima', color: 'rojo' }).ok, false, 'solo quien lo jugó');
  assert.equal(hacer(s, 'p0', { a: 'clima', color: 'morado' }).ok, false);
  assert.ok(hacer(s, 'p0', { a: 'clima', color: 'oliva', text: 'Nublado' }).ok);
  assert.equal(s.activeColor, 'oliva');
  assert.equal(s.pending, null);
  assert.equal(s.turn, 1);
  assert.ok(isPlayable(s, CARDS.get('num-oliva-2-0')));
  assert.ok(!isPlayable(s, CARDS.get('num-lima-2-0')), 'ya no es lima');
  assert.ok(!isPlayable(s, CARDS.get('num-rojo-5-0')), 'sobre un clima no vale coincidir por número');
});

// ---- Dúo ----
test('Dúo: elige pareja, "Ya lo dije" y los dos sueltan 1 carta sin cambiar la de arriba', () => {
  const s = armar(juego(), [['duo-a', 'num-rojo-1-0'], ['num-rojo-2-0', 'num-rojo-3-0'], ['num-rojo-5-0', 'num-oliva-1-0']], 'num-lima-3-0');
  assert.ok(jug(s, 'p0', 'duo-a').ok);
  assert.equal(s.pending.stage, 'pick');
  assert.equal(hacer(s, 'p0', { a: 'duo_pick', target: 'p0' }).ok, false);
  assert.ok(hacer(s, 'p0', { a: 'duo_pick', target: 'p2' }).ok);
  assert.equal(s.pending.stage, 'say');
  assert.ok(hacer(s, 'p0', { a: 'dije' }).ok);
  assert.equal(s.pending.stage, 'drop');
  assert.deepEqual(s.pending.drops, { p0: 1, p2: 1 });
  assert.equal(hacer(s, 'p1', { a: 'drop', cardId: 'num-rojo-2-0' }).ok, false, 'p1 no participa');
  assert.ok(hacer(s, 'p0', { a: 'drop', cardId: 'num-rojo-1-0' }).ok);
  assert.ok(s.pending);
  assert.ok(hacer(s, 'p2', { a: 'drop', cardId: 'num-oliva-1-0' }).ok);
  assert.equal(s.pending, null);
  assert.equal(topCard(s).id, 'duo-a', 'la carta de arriba no cambia');
  assert.equal(s.discard.length, 4, 'carta inicial + Dúo + 2 soltadas');
  assert.equal(s.players[2].hand.length, 1);
  assert.equal(s.turn, 1);
});

test('Dúo con "Paso": se juega la carta pero nadie suelta', () => {
  const s = armar(juego(), [['duo-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'duo-a');
  hacer(s, 'p0', { a: 'duo_pick', target: 'p1' });
  assert.ok(hacer(s, 'p0', { a: 'paso' }).ok);
  assert.equal(s.pending, null);
  assert.equal(s.players[0].hand.length, 1);
  assert.equal(s.players[1].hand.length, 1);
  assert.equal(s.activeColor, 'lima', 'cuenta para el color');
  assert.equal(s.stats.paso.duo, 1);
  assert.equal(s.turn, 1);
});

test('Dúo con 2 jugadores no pregunta pareja', () => {
  const s = armar(juego(2), [['duo-a', 'num-rojo-1-0'], ['num-rojo-2-0']], 'num-lima-3-0');
  jug(s, 'p0', 'duo-a');
  assert.equal(s.pending.stage, 'say');
  assert.equal(s.pending.partner, 'p1');
});

test('Dúo: si quien debe soltar tiene menos cartas, suelta las que tenga', () => {
  const s = armar(juego(), [['duo-a'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'duo-a');
  hacer(s, 'p0', { a: 'duo_pick', target: 'p1' });
  hacer(s, 'p0', { a: 'dije' });
  assert.deepEqual(s.pending.drops, { p1: 1 }, 'p0 no tiene cartas: solo suelta p1');
  hacer(s, 'p1', { a: 'drop', cardId: 'num-rojo-2-0' });
  assert.equal(s.finished, true, 'p0 se quedó sin cartas');
});

// ---- Pausa ----
test('Pausa: todos hacen la pausa y el siguiente jugador descansa un turno', () => {
  const s = armar(juego(4), [['pausa-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0'], ['num-rojo-6-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'pausa-a');
  assert.equal(s.pending.kind, 'pausa');
  assert.equal(s.pending.dur, 24);
  hacer(s, 'p0', { a: 'ready' }); hacer(s, 'p1', { a: 'ready' }); hacer(s, 'p2', { a: 'ready' });
  assert.ok(s.pending, 'falta uno');
  hacer(s, 'p3', { a: 'ready' });
  assert.equal(s.pending, null);
  assert.equal(s.turn, 2, 'p1 descansa');
});

test('Pausa B dura 10 s y con 2 jugadores el otro descansa (juega de nuevo el mismo)', () => {
  const s = armar(juego(2), [['pausa-b', 'num-rojo-1-0'], ['num-rojo-2-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'pausa-b');
  assert.equal(s.pending.dur, 10);
  hacer(s, 'p0', { a: 'ready' }); hacer(s, 'p1', { a: 'ready' });
  assert.equal(s.turn, 0);
});

test('Pausa: un jugador desconectado no la bloquea y el tiempo agotado la cierra', () => {
  const s = armar(juego(3), [['pausa-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'pausa-a');
  hacer(s, 'p0', { a: 'ready' }); hacer(s, 'p1', { a: 'ready' });
  setAway(s, 'p2', true, 0);
  assert.equal(s.pending, null);
  const t = armar(juego(3), [['pausa-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-oliva-3-0');
  jug(t, 'p0', 'pausa-a');
  assert.equal(onTimeout(t, 1000), false, 'aún no vence');
  assert.equal(onTimeout(t, 10 ** 9), true);
  assert.equal(t.pending, null);
});

// ---- Consejo ----
test('Consejo: "Me pasa" es anónimo (solo conteo) y cambia el sentido', () => {
  const s = armar(juego(4), [['consejo-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0'], ['num-rojo-6-0']], 'num-granate-3-0', 1);
  s.turn = 1; s.players[1].hand = ['consejo-a', 'num-rojo-1-0'];
  jug(s, 'p1', 'consejo-a');
  hacer(s, 'p0', { a: 'me_pasa' }); hacer(s, 'p2', { a: 'me_pasa' });
  const v = viewFor(s, 'p3', 0).pending;
  assert.equal(v.raisedCount, 2);
  assert.equal(v.myRaised, false);
  assert.ok(!JSON.stringify(v).includes('p0'), 'no revela quién levantó la mano');
  assert.equal(hacer(s, 'p2', { a: 'seguir' }).ok, false, 'solo sigue quien jugó');
  hacer(s, 'p1', { a: 'seguir' });
  assert.equal(s.dir, -1);
  assert.equal(s.turn, 0, 'ahora el sentido es contrario');
});

test('Consejo con 2 jugadores equivale a saltar el turno del otro', () => {
  const s = armar(juego(2), [['consejo-a', 'num-rojo-1-0'], ['num-rojo-2-0']], 'num-granate-3-0');
  jug(s, 'p0', 'consejo-a');
  hacer(s, 'p0', { a: 'seguir' });
  assert.equal(s.turn, 0);
});

// ---- Pide una mano ----
test('Pide una mano: el primero que ayuda toma 1 carta al azar y suelta 1', () => {
  const s = armar(juego(3), [['pide-a', 'num-rojo-1-0', 'num-rojo-2-0'], ['num-oliva-2-0', 'num-oliva-3-0'], ['num-oliva-5-0']], 'num-rojo-3-0');
  jug(s, 'p0', 'pide-a');
  assert.equal(s.pending.stage, 'ask');
  assert.ok(hacer(s, 'p0', { a: 'dije', text: '  necesito una mano con mates  ' }).ok);
  assert.equal(s.pending.stage, 'window');
  assert.equal(s.pending.text, 'necesito una mano con mates');
  assert.equal(hacer(s, 'p0', { a: 'ayudo' }).ok, false, 'no puede ayudarse');
  assert.ok(hacer(s, 'p1', { a: 'ayudo' }).ok);
  assert.equal(hacer(s, 'p2', { a: 'ayudo' }).ok, false, 'solo el primero');
  assert.equal(s.players[0].hand.length, 1, 'p0 perdió una carta');
  assert.equal(s.players[1].hand.length, 3);
  assert.equal(s.pending.stage, 'drop');
  hacer(s, 'p1', { a: 'drop', cardId: 'num-oliva-2-0' });
  assert.equal(s.pending, null);
  assert.equal(s.players[1].hand.length, 2);
  assert.equal(s.stats.ayuda, 1);
  assert.equal(s.turn, 1);
});

test('Pide una mano: si nadie ayuda solo se juega la carta; el texto se limita a 80', () => {
  const s = armar(juego(3), [['pide-a', 'num-rojo-1-0'], ['num-oliva-2-0'], ['num-oliva-5-0']], 'num-rojo-3-0');
  jug(s, 'p0', 'pide-a');
  hacer(s, 'p0', { a: 'dije', text: 'x'.repeat(200) });
  assert.equal(s.pending.text.length, 80);
  assert.equal(s.pending.deadline, 25000);
  assert.equal(onTimeout(s, 24999), false);
  assert.equal(onTimeout(s, 25000), true);
  assert.equal(s.pending, null);
  assert.equal(s.players[0].hand.length, 1);
  assert.equal(s.turn, 1);
});

test('Pide una mano con "Paso": no abre ventana de ayuda', () => {
  const s = armar(juego(3), [['pide-a', 'num-rojo-1-0'], ['num-oliva-2-0'], ['num-oliva-5-0']], 'num-rojo-3-0');
  jug(s, 'p0', 'pide-a');
  assert.ok(hacer(s, 'p0', { a: 'paso' }).ok);
  assert.equal(s.pending, null);
  assert.equal(s.stats.paso.pide, 1);
  assert.equal(hacer(s, 'p1', { a: 'ayudo' }).ok, false);
});

test('la ventana de ayuda usa el tiempo configurado', () => {
  const s = createGame([{ id: 'p0', name: 'A' }, { id: 'p1', name: 'B' }], { rng: seeded(3), now: 0, helpSeconds: 40 });
  armar(s, [['pide-b', 'num-rojo-1-0'], ['num-oliva-2-0']], 'num-rojo-3-0');
  jug(s, 'p0', 'pide-b');
  hacer(s, 'p0', { a: 'dije' });
  assert.equal(s.pending.deadline, 40000);
});

// ---- Dilo ----
test('Dilo con "Paso": sin bonus', () => {
  const s = armar(juego(3), [['dilo-lima-a', 'num-lima-1-0'], ['num-oliva-2-0'], ['num-oliva-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'dilo-lima-a');
  assert.ok(hacer(s, 'p0', { a: 'paso' }).ok);
  assert.equal(s.pending, null);
  assert.equal(s.players[0].hand.length, 1);
  assert.equal(s.stats.paso.dilo, 1);
});

test('Dilo → soltar hasta 3 cartas más de ese color', () => {
  const mano = ['dilo-lima-a', 'num-lima-1-0', 'num-lima-2-0', 'num-lima-4-0', 'num-lima-5-0', 'duo-a', 'num-rojo-1-0'];
  const s = armar(juego(3), [mano, ['num-oliva-2-0'], ['num-oliva-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'dilo-lima-a');
  hacer(s, 'p0', { a: 'dije' });
  assert.equal(s.pending.stage, 'choose');
  assert.equal(hacer(s, 'p0', { a: 'dilo_soltar', cardIds: ['num-lima-1-0', 'num-lima-2-0', 'num-lima-4-0', 'num-lima-5-0'] }).ok, false, 'máximo 3');
  assert.equal(hacer(s, 'p0', { a: 'dilo_soltar', cardIds: ['num-rojo-1-0'] }).ok, false, 'otro color');
  assert.ok(hacer(s, 'p0', { a: 'dilo_soltar', cardIds: ['num-lima-1-0', 'duo-a', 'num-lima-4-0'] }).ok, 'cuentan los especiales del color');
  assert.equal(s.pending, null);
  assert.deepEqual(s.players[0].hand.sort(), ['num-lima-2-0', 'num-lima-5-0', 'num-rojo-1-0']);
  assert.equal(topCard(s).id, 'dilo-lima-a');
  assert.equal(s.turn, 1);
});

test('Dilo → soltar 0 cartas es válido', () => {
  const s = armar(juego(3), [['dilo-lima-a', 'num-lima-1-0'], ['num-oliva-2-0'], ['num-oliva-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'dilo-lima-a'); hacer(s, 'p0', { a: 'dije' });
  assert.ok(hacer(s, 'p0', { a: 'dilo_soltar', cardIds: [] }).ok);
  assert.equal(s.players[0].hand.length, 1);
});

test('Dilo → compartir: el receptor acepta, recibe las cartas y suelta 1 de premio', () => {
  const mano = ['dilo-oliva-a', 'num-oliva-1-0', 'num-oliva-2-0', 'num-oliva-4-0', 'num-rojo-1-0'];
  const s = armar(juego(3), [mano, ['num-rojo-2-0', 'num-rojo-3-0'], ['num-rojo-5-0', 'num-lima-1-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'dilo-oliva-a'); hacer(s, 'p0', { a: 'dije' });
  assert.ok(hacer(s, 'p0', {
    a: 'dilo_compartir',
    gifts: [{ cardId: 'num-oliva-1-0', to: 'p1' }, { cardId: 'num-oliva-2-0', to: 'p1' }, { cardId: 'num-oliva-4-0', to: 'p2' }]
  }).ok);
  assert.equal(s.pending.stage, 'share');
  assert.deepEqual(s.players[0].hand, ['num-rojo-1-0']);
  // Las cartas en tránsito no se revelan
  const vista = viewFor(s, 'p2', 0).pending;
  assert.equal(vista.myShare.n, 1);
  assert.ok(!JSON.stringify(vista).includes('num-oliva-1-0'));
  assert.ok(hacer(s, 'p1', { a: 'ayudo' }).ok);
  assert.equal(s.players[1].hand.length, 4);
  assert.equal(s.pending.drops.p1, 1);
  assert.ok(hacer(s, 'p2', { a: 'ahora_no' }).ok);
  assert.equal(s.players[0].hand.length, 2, 'la carta no aceptada vuelve a quien la dio');
  hacer(s, 'p1', { a: 'drop', cardId: 'num-rojo-2-0' });
  assert.equal(s.pending, null);
  assert.equal(s.players[1].hand.length, 3);
  assert.equal(s.turn, 1);
});

test('Dilo → compartir sin respuesta: al vencer, las cartas vuelven a quien las compartió', () => {
  const s = armar(juego(3), [['dilo-oliva-a', 'num-oliva-1-0', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'dilo-oliva-a'); hacer(s, 'p0', { a: 'dije' });
  hacer(s, 'p0', { a: 'dilo_compartir', gifts: [{ cardId: 'num-oliva-1-0', to: 'p1' }] });
  assert.equal(onTimeout(s, 10 ** 9), true);
  assert.equal(s.pending, null);
  assert.equal(s.players[0].hand.length, 2);
  assert.equal(s.players[1].hand.length, 1);
});

test('Dilo → no se puede compartir a uno mismo ni más de 3', () => {
  const mano = ['dilo-oliva-a', 'num-oliva-1-0', 'num-oliva-2-0', 'num-oliva-4-0', 'num-oliva-5-0'];
  const s = armar(juego(3), [mano, ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-oliva-3-0');
  jug(s, 'p0', 'dilo-oliva-a'); hacer(s, 'p0', { a: 'dije' });
  assert.equal(hacer(s, 'p0', { a: 'dilo_compartir', gifts: [{ cardId: 'num-oliva-1-0', to: 'p0' }] }).ok, false);
  assert.equal(hacer(s, 'p0', {
    a: 'dilo_compartir',
    gifts: ['num-oliva-1-0', 'num-oliva-2-0', 'num-oliva-4-0', 'num-oliva-5-0'].map((cardId) => ({ cardId, to: 'p1' }))
  }).ok, false);
});

// ---- victoria ----
test('gana quien se queda primero sin cartas', () => {
  const s = armar(juego(3), [['num-lima-6-0'], ['num-lima-1-0'], ['num-lima-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'num-lima-6-0');
  assert.equal(s.finished, true);
  assert.equal(s.winner, 'p0');
  assert.equal(hacer(s, 'p1', { a: 'draw' }).ok, false);
  assert.ok(hacer(s, 'p0', { a: 'mensaje', text: '¡Ánimo mesa!' }).ok);
  assert.equal(s.winnerMessage, '¡Ánimo mesa!');
  assert.equal(hacer(s, 'p1', { a: 'mensaje', text: 'hola' }).ok, false);
});

test('si la última carta es un efecto, se resuelve y después se declara ganador', () => {
  const s = armar(juego(3), [['duo-a'], ['num-rojo-2-0', 'num-rojo-3-0'], ['num-rojo-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'duo-a');
  assert.equal(s.finished, false, 'aún falta resolver el efecto');
  hacer(s, 'p0', { a: 'duo_pick', target: 'p1' });
  hacer(s, 'p0', { a: 'dije' });
  hacer(s, 'p1', { a: 'drop', cardId: 'num-rojo-2-0' });
  assert.equal(s.finished, true);
  assert.equal(s.winner, 'p0');
});

test('la palabra de ánimo se limita a 60 caracteres', () => {
  const s = armar(juego(2), [['num-lima-6-0'], ['num-lima-1-0']], 'num-lima-3-0');
  jug(s, 'p0', 'num-lima-6-0');
  hacer(s, 'p0', { a: 'mensaje', text: 'a'.repeat(100) });
  assert.equal(s.winnerMessage.length, 60);
});

// ---- desconexiones ----
test('un jugador que se va devuelve sus cartas al mazo y la partida sigue', () => {
  const s = armar(juego(3), [['num-lima-6-0', 'num-rojo-1-0'], ['num-lima-1-0', 'num-rojo-3-0'], ['num-lima-5-0']], 'num-lima-3-0', 1);
  const antes = s.deck.length;
  removePlayer(s, 'p1', 0);
  assert.equal(s.players.length, 2);
  assert.equal(s.deck.length, antes + 2);
  assert.equal(cur0(s), 'p2', 'el turno pasa al siguiente');
  assert.equal(s.finished, false);
  removePlayer(s, 'p2', 0);
  assert.equal(s.finished, true);
  assert.equal(s.reason, 'solo');
});
const cur0 = (s) => s.players[s.turn].id;

test('si se va quien debía soltar una carta, el efecto continúa', () => {
  const s = armar(juego(3), [['duo-a', 'num-rojo-1-0'], ['num-rojo-2-0'], ['num-rojo-5-0']], 'num-lima-3-0');
  jug(s, 'p0', 'duo-a'); hacer(s, 'p0', { a: 'duo_pick', target: 'p1' }); hacer(s, 'p0', { a: 'dije' });
  hacer(s, 'p0', { a: 'drop', cardId: 'num-rojo-1-0' });
  removePlayer(s, 'p1', 0);
  assert.equal(s.pending, null);
  assert.equal(s.finished, true, 'p0 se quedó sin cartas');
});

// ---- privacidad ----
test('la vista de un jugador nunca incluye manos ajenas ni el orden del mazo', () => {
  const s = juego(4, 7);
  const v = viewFor(s, 'p1', 0);
  const texto = JSON.stringify(v);
  assert.equal(v.hand.length, 5);
  for (const p of s.players) {
    if (p.id === 'p1') continue;
    for (const id of p.hand) {
      if (s.players[1].hand.includes(id)) continue;
      assert.ok(!texto.includes(`"${id}"`), `no debe aparecer la carta ajena ${id}`);
    }
  }
  assert.ok(!('deck' in v));
  assert.ok(v.players.every((p) => typeof p.count === 'number' && !('hand' in p)));
});

// ---- simulación: partidas solo con bots hasta el final ----
test('simulación: 40 partidas de solo bots terminan sin errores', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const n = 2 + (seed % 4);
    const rng = seeded(seed * 97);
    const s = createGame(Array.from({ length: n }, (_, i) => ({ id: 'b' + i, name: 'B' + i, bot: true })), { rng, now: 0 });
    let ahora = 0;
    let pasos = 0;
    while (!s.finished && pasos++ < 20000) {
      const m = nextBotMove(s, rng);
      if (!m) { ahora += 100000; assert.ok(onTimeout(s, ahora), `atascado en semilla ${seed}: ${JSON.stringify(s.pending)}`); continue; }
      const r = act(s, m.pid, m.a, ahora);
      assert.ok(r.ok, `jugada inválida de bot (semilla ${seed}): ${JSON.stringify(m)} -> ${r.err}`);
      // invariante: 76 cartas en total (mano + mazo + descarte + en tránsito)
      const enTransito = s.pending?.shares ? Object.values(s.pending.shares).reduce((a, x) => a + x.cards.length, 0) : 0;
      const total = s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0) + enTransito;
      assert.equal(total, 76, `se perdieron cartas (semilla ${seed})`);
    }
    assert.ok(s.finished, `la partida ${seed} no terminó`);
    assert.ok(s.winner);
  }
});
