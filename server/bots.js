// Bots simples para probar a solas. Deciden con el estado completo del motor (son parte del servidor).
import { CONFIG } from './config.js';
import { COLORS, CARDS, isPlayable } from './game.js';

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const LEER_MS = [8000, 10000]; // un bot que juega Consejo espera para que los humanos levanten la mano

// Devuelve { pid, a, delay: [min,max] } con la siguiente jugada de algún bot, o null.
export function nextBotMove(s, rng = Math.random, cfg = CONFIG) {
  if (s.finished) return null;
  const B = cfg.bots;
  const act = B.actDelayMs;
  const p = s.pending;

  if (!p) {
    const b = s.players[s.turn];
    if (!b?.bot) return null;
    return { pid: b.id, a: elegirJugada(s, b, rng, B), delay: act };
  }

  const actor = s.players.find((x) => x.id === p.by);
  const actorBot = !!actor?.bot;
  p._b = p._b || {};

  // Soltar cartas pendientes (Dúo, Pide una mano, compartir de Dilo)
  for (const id of Object.keys(p.drops)) {
    const b = s.players.find((x) => x.id === id);
    if (b?.bot && b.hand.length) return { pid: b.id, a: { a: 'drop', cardId: pick(rng, b.hand) }, delay: act };
  }

  switch (p.kind) {
    case 'duo':
      if (!actorBot) return null;
      if (p.stage === 'pick') {
        const otros = s.players.filter((x) => x.id !== p.by);
        return { pid: p.by, a: { a: 'duo_pick', target: pick(rng, otros).id }, delay: act };
      }
      if (p.stage === 'say') return { pid: p.by, a: rng() < B.pasoChance ? { a: 'paso' } : { a: 'dije' }, delay: act };
      return null;

    case 'consejo': {
      for (const b of s.players) {
        if (b.bot && b.id !== p.by && !p.raised[b.id] && p._b[b.id] === undefined) {
          p._b[b.id] = rng() < 0.3;
          if (p._b[b.id]) return { pid: b.id, a: { a: 'me_pasa' }, delay: act };
        }
      }
      return actorBot ? { pid: p.by, a: { a: 'seguir' }, delay: LEER_MS } : null;
    }

    case 'pide':
      if (p.stage === 'ask' && actorBot) return { pid: p.by, a: rng() < B.pasoChance ? { a: 'paso' } : { a: 'dije' }, delay: act };
      if (p.stage === 'window') {
        for (const b of s.players) {
          if (!b.bot || b.id === p.by) continue;
          if (p._b[b.id] === undefined) p._b[b.id] = rng() < B.helpChance;
          if (p._b[b.id] === true) return { pid: b.id, a: { a: 'ayudo' }, delay: B.helpDelayMs };
        }
      }
      return null;

    case 'dilo':
      if (p.stage === 'say' && actorBot) return { pid: p.by, a: rng() < B.pasoChance ? { a: 'paso' } : { a: 'dije' }, delay: act };
      if (p.stage === 'choose' && actorBot) return { pid: p.by, a: elegirDilo(s, actor, p, rng), delay: act };
      if (p.stage === 'share') {
        for (const [to, sh] of Object.entries(p.shares)) {
          const b = s.players.find((x) => x.id === to);
          if (!b?.bot || sh.decided) continue;
          if (p._b[to] === undefined) p._b[to] = rng() < B.helpChance;
          return p._b[to]
            ? { pid: to, a: { a: 'ayudo' }, delay: B.helpDelayMs }
            : { pid: to, a: { a: 'ahora_no' }, delay: B.declineDelayMs };
        }
      }
      return null;

    case 'clima':
      return actorBot ? { pid: p.by, a: { a: 'clima', color: pick(rng, COLORS) }, delay: act } : null;

    default:
      return null; // pausa: los bots cuentan como "listos" automáticamente
  }
}

function elegirJugada(s, b, rng, B) {
  if (s.drawn) return rng() < 0.75 ? { a: 'play', cardId: s.drawn } : { a: 'pass' };
  const jugables = b.hand.filter((id) => isPlayable(s, CARDS.get(id)));
  if (jugables.length && rng() < B.playChance) return { a: 'play', cardId: pick(rng, jugables) };
  return { a: 'draw' };
}

function elegirDilo(s, actor, p, rng) {
  const mias = actor.hand.filter((id) => CARDS.get(id).color === p.color);
  const otros = s.players.filter((x) => x.id !== actor.id);
  if (mias.length && rng() < 0.5) {
    const n = 1 + Math.floor(rng() * Math.min(3, mias.length));
    const gifts = mias.slice(0, n).map((cardId) => ({ cardId, to: pick(rng, otros).id }));
    return { a: 'dilo_compartir', gifts };
  }
  const n = Math.floor(rng() * (Math.min(3, mias.length) + 1));
  return { a: 'dilo_soltar', cardIds: mias.slice(0, n) };
}
