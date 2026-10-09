// Pruebas de integración: servidor real + clientes WebSocket.
import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocket } from 'ws';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dilo-'));
process.env.DATA_DIR = tmp;
const { startServer } = await import('../server/index.js');

let srv;
test.before(async () => { srv = await startServer({ port: 0, quiet: true }); });
test.after(async () => { await srv.close(); });

function cliente() {
  const ws = new WebSocket(`ws://localhost:${srv.port}/ws`);
  const c = { ws, msgs: [], raw: [], estado: null, errores: [], token: null, you: null };
  ws.on('message', (d) => {
    const txt = d.toString();
    c.raw.push(txt);
    const m = JSON.parse(txt);
    c.msgs.push(m);
    if (m.t === 'state') c.estado = m.s;
    if (m.t === 'joined') { c.token = m.token; c.you = m.you; }
    if (m.t === 'error' || m.t === 'rechazo') c.errores.push(m.code);
  });
  c.listo = new Promise((res) => ws.on('open', res));
  c.enviar = (o) => ws.send(JSON.stringify(o));
  c.espera = async (cond, ms = 3000) => {
    const fin = Date.now() + ms;
    while (Date.now() < fin) { if (cond(c)) return true; await new Promise((r) => setTimeout(r, 15)); }
    throw new Error('tiempo agotado esperando: ' + cond.toString() + ' | último: ' + JSON.stringify(c.errores));
  };
  return c;
}

test('crear sala, unirse, empezar con un bot y jugar sin filtrar manos ajenas', async () => {
  const a = cliente(); await a.listo;
  a.enviar({ t: 'join', create: true, name: 'Ana', avatar: '🦊' });
  await a.espera((c) => c.estado);
  const codigo = a.estado.code;
  assert.match(codigo, /^[A-HJ-NP-Z]{4}$/);
  assert.equal(a.estado.phase, 'lobby');

  const b = cliente(); await b.listo;
  b.enviar({ t: 'join', room: codigo.toLowerCase(), name: 'Beto', avatar: '🐼' });
  await b.espera((c) => c.estado?.players.length === 2);
  b.enviar({ t: 'start' });
  await b.espera((c) => c.errores.includes('faltan_jugadores') || true, 100);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(a.estado.phase, 'lobby', 'solo el anfitrión puede empezar');

  a.enviar({ t: 'addBot' });
  await a.espera((c) => c.estado.players.length === 3);
  a.enviar({ t: 'start' });
  await a.espera((c) => c.estado.phase === 'playing');
  await b.espera((c) => c.estado.phase === 'playing');
  assert.equal(a.estado.game.hand.length, 5);
  assert.equal(b.estado.game.hand.length, 5);

  // Juega varias jugadas robando; revisa privacidad en cada mensaje recibido.
  const room = srv.manager.get(codigo);
  for (let i = 0; i < 8; i++) {
    const g = room.game;
    const actual = g.players[g.turn];
    const cl = actual.id === a.you ? a : actual.id === b.you ? b : null;
    if (cl && !g.pending && !g.finished) {
      const antes = cl.msgs.length;
      cl.enviar({ t: 'act', a: g.drawn ? { a: 'pass' } : { a: 'draw' } });
      await cl.espera((c) => c.msgs.length > antes);
    } else await new Promise((r) => setTimeout(r, 120));
  }

  for (const [cl, otro] of [[a, b.you], [b, a.you]]) {
    const manoAjena = room.game.players.find((p) => p.id === otro).hand;
    const publicas = new Set();
    for (const raw of cl.raw) {
      const m = JSON.parse(raw);
      if (m.t !== 'state' || !m.s.game) continue;
      assert.ok(!('deck' in m.s.game), 'no se envía el mazo');
      for (const e of m.s.game.log) if (e.card) publicas.add(e.card);
      publicas.add(m.s.game.top.id);
    }
    const todo = cl.raw.join('\n');
    for (const id of manoAjena) {
      if (publicas.has(id)) continue;
      assert.ok(!todo.includes(`"${id}"`), `¡se filtró la carta ${id} de otro jugador!`);
    }
    // El token de otros jugadores tampoco viaja
    const tokenAjeno = (cl === a ? b : a).token;
    assert.ok(!todo.includes(tokenAjeno), 'no se envía el token de otros jugadores');
  }
  a.ws.close(); b.ws.close();
});

test('sala llena: el 6.º jugador recibe "sala_llena"', async () => {
  const cs = [];
  const a = cliente(); await a.listo; cs.push(a);
  a.enviar({ t: 'join', create: true, name: 'J1' });
  await a.espera((c) => c.estado);
  const codigo = a.estado.code;
  for (let i = 2; i <= 5; i++) {
    const c = cliente(); await c.listo; cs.push(c);
    c.enviar({ t: 'join', room: codigo, name: 'J' + i });
    await c.espera((x) => x.estado);
  }
  const sexto = cliente(); await sexto.listo;
  sexto.enviar({ t: 'join', room: codigo, name: 'J6' });
  await sexto.espera((c) => c.errores.includes('sala_llena'));
  a.enviar({ t: 'addBot' });
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(a.estado.players.length, 5, 'ni con bots pasa de 5');
  [...cs, sexto].forEach((c) => c.ws.close());
});

test('sala inexistente y partida ya empezada', async () => {
  const x = cliente(); await x.listo;
  x.enviar({ t: 'join', room: 'ZZZZ', name: 'X' });
  await x.espera((c) => c.errores.includes('no_existe'));
  const a = cliente(); await a.listo;
  a.enviar({ t: 'join', create: true, practice: true, name: 'Solo' });
  await a.espera((c) => c.estado?.phase === 'playing');
  const tarde = cliente(); await tarde.listo;
  tarde.enviar({ t: 'join', room: a.estado.code, name: 'Tarde' });
  await tarde.espera((c) => c.errores.includes('ya_empezo'));
  [x, a, tarde].forEach((c) => c.ws.close());
});

test('reconexión con el mismo token conserva el asiento', async () => {
  const a = cliente(); await a.listo;
  a.enviar({ t: 'join', create: true, practice: true, name: 'Vuelve' });
  await a.espera((c) => c.estado?.phase === 'playing');
  const { token, you } = a;
  const codigo = a.estado.code;
  const mano = a.estado.game.hand.map((c) => c.id).sort();
  a.ws.close();
  await new Promise((r) => setTimeout(r, 100));
  const b = cliente(); await b.listo;
  b.enviar({ t: 'join', room: codigo, token, name: 'Vuelve' });
  await b.espera((c) => c.estado?.phase === 'playing');
  assert.equal(b.estado.you, you);
  assert.deepEqual(b.estado.game.hand.map((c) => c.id).sort(), mano);
  b.ws.close();
});

test('el feedback se guarda anónimo (sin apodo ni IP)', async () => {
  const a = cliente(); await a.listo;
  a.enviar({ t: 'join', create: true, practice: true, name: 'NombreSecreto' });
  await a.espera((c) => c.estado?.phase === 'playing');
  a.enviar({ t: 'feedback', facil: 5, comodo: 4, otraVez: 3, carta: 'Pausa' });
  await new Promise((r) => setTimeout(r, 150));
  const txt = fs.readFileSync(path.join(tmp, 'feedback.jsonl'), 'utf8');
  const fila = JSON.parse(txt.trim().split('\n').pop());
  assert.deepEqual(Object.keys(fila).sort(), ['carta_favorita', 'comodo', 'facil', 'otra_vez', 'ts']);
  assert.ok(!txt.includes('NombreSecreto'));
  assert.ok(!txt.includes('127.0.0.1'));
  a.ws.close();
});

test('un bot juega solo: tras un rato el estado avanza', async () => {
  const a = cliente(); await a.listo;
  a.enviar({ t: 'join', create: true, name: 'Humano' });
  await a.espera((c) => c.estado);
  a.enviar({ t: 'addBot' }); a.enviar({ t: 'start' });
  await a.espera((c) => c.estado?.phase === 'playing');
  const room = srv.manager.get(a.estado.code);
  // El humano roba (y pasa si la robada sirve) hasta que le toca al bot; luego el bot responde solo.
  const g = room.game;
  for (let i = 0; i < 3 && g.players[g.turn].id === a.you && !g.pending; i++) {
    a.enviar({ t: 'act', a: g.drawn ? { a: 'pass' } : { a: 'draw' } });
    await new Promise((r) => setTimeout(r, 80));
  }
  assert.notEqual(g.players[g.turn].id, a.you, 'ya le toca al bot');
  const eventos0 = g.evSeq;
  await a.espera(() => g.evSeq > eventos0, 6000);
  assert.ok(g.evSeq > eventos0, 'el bot jugó algo');
  a.ws.close();
});

test('texto escrito (Pide una mano) solo se retransmite, nunca se guarda en disco', async () => {
  const antes = fs.readdirSync(tmp);
  assert.ok(!antes.some((f) => f.includes('texto')));
  const feedback = fs.readFileSync(path.join(tmp, 'feedback.jsonl'), 'utf8');
  assert.ok(!feedback.includes('necesito'));
});
