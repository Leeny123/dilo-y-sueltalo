// Motor del juego "Dilo y suéltalo". Módulo PURO: sin red, sin timers.
// El estado vive en un objeto `s`; se cambia solo con act(), onTimeout(), removePlayer() y setAway().
import { CONFIG } from './config.js';

export const COLORS = ['lima', 'oliva', 'granate', 'rojo'];
export const TYPE_BY_COLOR = { lima: 'duo', oliva: 'pausa', granate: 'consejo', rojo: 'pide' };
export const THEME = { lima: 'Amabilidad', oliva: 'Calma', granate: 'Consejo', rojo: 'Pedir ayuda' };

// ---------- Cartas ----------
export const CARDS = new Map(); // id -> carta (inmutable)
const DECK_IDS = [];
(function construirCatalogo() {
  const add = (c) => { CARDS.set(c.id, Object.freeze(c)); DECK_IDS.push(c.id); };
  for (const color of COLORS) {
    for (let n = 1; n <= 7; n++) for (let copia = 0; copia < 2; copia++) {
      add({ id: `num-${color}-${n}-${copia}`, type: 'num', color, n });
    }
  }
  for (const color of COLORS) {
    for (const v of ['a', 'b']) {
      add({ id: `${TYPE_BY_COLOR[color]}-${v}`, type: TYPE_BY_COLOR[color], color, v });
      add({ id: `dilo-${color}-${v}`, type: 'dilo', color, v });
    }
  }
  for (let i = 0; i < 4; i++) add({ id: `clima-${i}`, type: 'clima', color: null });
})();

export const buildDeck = () => DECK_IDS.slice();
export const cardOf = (id) => CARDS.get(id);

export function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function clean(str, max) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

// ---------- Utilidades de estado ----------
const topId = (s) => s.discard[s.discard.length - 1];
export const topCard = (s) => CARDS.get(topId(s));
const cur = (s) => s.players[s.turn];
const pl = (s, id) => s.players.find((p) => p.id === id);
const ok = () => ({ ok: true });
const err = (code) => ({ ok: false, err: code });
const pick = (s, arr) => arr[Math.floor(s.rng() * arr.length)];

function ev(s, e) {
  e.i = ++s.evSeq;
  s.log.push(e);
  if (s.log.length > 60) s.log.shift();
}

export function createGame(playerInfos, opts = {}) {
  const rng = opts.rng || Math.random;
  const cfg = { ...CONFIG, ...(opts.cfg || {}) };
  const s = {
    rng, cfg,
    players: playerInfos.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, away: false, hand: [] })),
    deck: shuffle(buildDeck(), rng),
    discard: [],
    turn: 0, dir: 1, activeColor: null, activeFromClima: false,
    drawn: null, pending: null, uid: 0, evSeq: 0, log: [],
    finished: false, winner: null, winnerName: null, reason: null,
    winnerMessage: null, messageDone: false,
    helpSeconds: opts.helpSeconds || cfg.helpSecondsDefault,
    startedAt: opts.now ?? Date.now(), endedAt: null,
    stats: { turns: 0, paso: {}, ayuda: 0, played: {} }
  };
  for (let r = 0; r < cfg.handSize; r++) for (const p of s.players) p.hand.push(s.deck.pop());
  // Carta inicial: debe ser de número; si no, se devuelve al mazo y se baraja de nuevo.
  for (;;) {
    const id = s.deck.pop();
    if (CARDS.get(id).type === 'num') { s.discard.push(id); break; }
    s.deck.push(id);
    shuffle(s.deck, rng);
  }
  s.activeColor = CARDS.get(s.discard[0]).color;
  ev(s, { k: 'start', first: cur(s).name });
  return s;
}

// ---------- Reglas de coincidencia ----------
export function isPlayable(s, c) {
  if (c.type === 'clima') return true;
  const t = topCard(s);
  if (c.color === s.activeColor) return true;
  if (c.type === 'num') return t.type === 'num' && t.n === c.n;
  return c.type === t.type; // especiales y Dilo: mismo tipo
}

function advance(s, steps = 1) {
  const n = s.players.length;
  s.turn = (((s.turn + s.dir * steps) % n) + n) % n;
  s.drawn = null;
  s.stats.turns++;
}

function drawFromDeck(s) {
  if (!s.deck.length) {
    if (s.discard.length <= 1) return null;
    const arriba = s.discard.pop();
    s.deck = shuffle(s.discard, s.rng);
    s.discard = [arriba];
    ev(s, { k: 'reshuffle' });
  }
  return s.deck.pop() ?? null;
}

// Suelta una carta "debajo" de la de arriba (no cambia la carta visible).
function dropCard(s, p, cardId) {
  const i = p.hand.indexOf(cardId);
  if (i < 0) return false;
  p.hand.splice(i, 1);
  s.discard.splice(s.discard.length - 1, 0, cardId);
  return true;
}

function checkWin(s, preferId, now) {
  if (s.pending || s.finished) return;
  const vacios = s.players.filter((p) => p.hand.length === 0);
  if (!vacios.length) return;
  const w = vacios.find((p) => p.id === preferId) || vacios[0];
  s.finished = true;
  s.winner = w.id;
  s.winnerName = w.name;
  s.reason = 'gano';
  s.endedAt = now;
  ev(s, { k: 'win', who: w.name });
}

function openPending(s, now, obj, ms) {
  s.pending = { key: ++s.uid, drops: {}, ...obj, deadline: now + ms };
}
function restage(s, now, patch, ms) {
  Object.assign(s.pending, patch, { key: ++s.uid, deadline: now + ms });
}

function closePending(s, now) {
  const p = s.pending;
  s.pending = null;
  const n = s.players.length;
  if (p.kind === 'pausa') {
    const descansa = s.players[(((s.turn + s.dir) % n) + n) % n].name;
    advance(s, 2); // el siguiente descansa (con 2 jugadores vuelve a jugar el mismo)
    ev(s, { k: 'pausaFin', skipped: descansa });
  } else if (p.kind === 'consejo') {
    if (n === 2) advance(s, 2);
    else { s.dir *= -1; advance(s, 1); }
  } else {
    advance(s, 1);
  }
  checkWin(s, p.by, now);
}

function checkComplete(s, now) {
  const p = s.pending;
  if (!p) return;
  const quedan = Object.keys(p.drops).length;
  switch (p.kind) {
    case 'duo':
    case 'pide':
      if (p.stage === 'drop' && !quedan) closePending(s, now);
      break;
    case 'dilo':
      if (p.stage === 'share' && !quedan && Object.values(p.shares).every((x) => x.decided)) closePending(s, now);
      break;
    case 'pausa':
      if (s.players.every((x) => x.bot || x.away || p.ready[x.id])) closePending(s, now);
      break;
    default:
  }
}

function giveDrops(p, who) {
  if (who.hand.length > 0) p.drops[who.id] = 1;
}

function countPaso(s, kind) {
  s.stats.paso[kind] = (s.stats.paso[kind] || 0) + 1;
}

// ---------- Efectos al jugar una carta ----------
function startEffect(s, p, c, now) {
  const cfg = s.cfg;
  switch (c.type) {
    case 'num':
      advance(s, 1);
      checkWin(s, p.id, now);
      return;
    case 'duo': {
      const otros = s.players.filter((x) => x.id !== p.id);
      if (otros.length === 1) {
        openPending(s, now, { kind: 'duo', by: p.id, v: c.v, stage: 'say', partner: otros[0].id }, cfg.stageMs.say);
      } else {
        openPending(s, now, { kind: 'duo', by: p.id, v: c.v, stage: 'pick', partner: null }, cfg.stageMs.pick);
      }
      return;
    }
    case 'pausa': {
      const dur = cfg.pausaSeconds[c.v];
      openPending(s, now, { kind: 'pausa', by: p.id, v: c.v, dur, ready: {} }, (dur * 1000) + cfg.stageMs.pausaExtra);
      checkComplete(s, now);
      return;
    }
    case 'consejo':
      openPending(s, now, { kind: 'consejo', by: p.id, v: c.v, raised: {} }, cfg.stageMs.consejo);
      return;
    case 'pide':
      openPending(s, now, { kind: 'pide', by: p.id, v: c.v, stage: 'ask', text: null, helper: null }, cfg.stageMs.pideAsk);
      return;
    case 'dilo':
      openPending(s, now, { kind: 'dilo', by: p.id, v: c.v, color: c.color, stage: 'say', shares: {} }, cfg.stageMs.say);
      return;
    case 'clima':
      openPending(s, now, { kind: 'clima', by: p.id, stage: 'choose' }, cfg.stageMs.clima);
      return;
    default:
  }
}

// ---------- Acciones ----------
export function act(s, pid, a, now = Date.now()) {
  if (!a || typeof a.a !== 'string') return err('accion_invalida');
  const p = pl(s, pid);
  if (!p) return err('no_jugador');
  if (s.finished) return actFin(s, p, a);
  const pend = s.pending;
  switch (a.a) {
    case 'play': return aPlay(s, p, a, now);
    case 'draw': return aDraw(s, p, now);
    case 'pass': return aPass(s, p);
    default:
  }
  if (!pend) return err('sin_efecto');
  return actPending(s, p, pend, a, now);
}

function actFin(s, p, a) {
  if (a.a === 'mensaje' && p.id === s.winner && !s.messageDone) {
    s.winnerMessage = clean(a.text, s.cfg.maxLen.message) || null;
    s.messageDone = true;
    return ok();
  }
  return err('partida_terminada');
}

function aPlay(s, p, a, now) {
  if (s.pending) return err('ocupado');
  if (cur(s).id !== p.id) return err('no_es_tu_turno');
  if (!p.hand.includes(a.cardId)) return err('no_tienes_esa_carta');
  if (s.drawn && s.drawn !== a.cardId) return err('solo_la_robada');
  const c = CARDS.get(a.cardId);
  if (!isPlayable(s, c)) return err('no_se_puede_jugar');
  p.hand.splice(p.hand.indexOf(c.id), 1);
  s.discard.push(c.id);
  s.drawn = null;
  if (c.color) { s.activeColor = c.color; s.activeFromClima = false; }
  s.stats.played[c.type] = (s.stats.played[c.type] || 0) + 1;
  ev(s, { k: 'play', who: p.name, card: c.id });
  startEffect(s, p, c, now);
  return ok();
}

function aDraw(s, p, now) {
  if (s.pending) return err('ocupado');
  if (cur(s).id !== p.id) return err('no_es_tu_turno');
  if (s.drawn) return err('ya_robaste');
  const id = drawFromDeck(s);
  if (!id) {
    ev(s, { k: 'sinmazo', who: p.name });
    advance(s, 1);
    return ok();
  }
  p.hand.push(id);
  ev(s, { k: 'draw', who: p.name });
  if (isPlayable(s, CARDS.get(id))) s.drawn = id;
  else {
    ev(s, { k: 'robadaNo', who: p.name });
    advance(s, 1);
  }
  return ok();
}

function aPass(s, p) {
  if (s.pending) return err('ocupado');
  if (cur(s).id !== p.id) return err('no_es_tu_turno');
  if (!s.drawn) return err('primero_roba');
  ev(s, { k: 'pasaTurno', who: p.name });
  advance(s, 1);
  return ok();
}

function actPending(s, p, pend, a, now) {
  const cfg = s.cfg;
  const esActor = pend.by === p.id;
  const by = pl(s, pend.by);
  const fin = () => { checkComplete(s, now); return ok(); };

  switch (a.a) {
    // ----- Paso universal (Dúo, Pide una mano, Dilo) -----
    case 'paso': {
      if (!esActor) return err('no_eres_quien_juega');
      const okStage = (pend.kind === 'duo' && (pend.stage === 'say' || pend.stage === 'pick'))
        || (pend.kind === 'pide' && pend.stage === 'ask')
        || (pend.kind === 'dilo' && pend.stage === 'say');
      if (!okStage) return err('etapa_invalida');
      countPaso(s, pend.kind);
      ev(s, { k: 'paso', who: p.name, type: pend.kind });
      closePending(s, now);
      return ok();
    }

    // ----- Dúo -----
    case 'duo_pick': {
      if (pend.kind !== 'duo' || pend.stage !== 'pick' || !esActor) return err('etapa_invalida');
      const t = pl(s, a.target);
      if (!t || t.id === p.id) return err('pareja_invalida');
      restage(s, now, { stage: 'say', partner: t.id }, cfg.stageMs.say);
      return ok();
    }

    case 'dije': {
      if (!esActor) return err('no_eres_quien_juega');
      if (pend.kind === 'duo' && pend.stage === 'say') {
        const t = pl(s, pend.partner);
        if (!t) return err('pareja_invalida');
        giveDrops(pend, p); giveDrops(pend, t);
        ev(s, { k: 'duo', who: p.name, to: t.name });
        restage(s, now, { stage: 'drop' }, cfg.stageMs.drop);
        return fin();
      }
      if (pend.kind === 'pide' && pend.stage === 'ask') {
        const text = clean(a.text, cfg.maxLen.helpText);
        ev(s, { k: 'pide', who: p.name, text: text || null });
        restage(s, now, { stage: 'window', text: text || null }, s.helpSeconds * 1000);
        return ok();
      }
      if (pend.kind === 'dilo' && pend.stage === 'say') {
        ev(s, { k: 'dilo', who: p.name });
        restage(s, now, { stage: 'choose' }, cfg.stageMs.diloChoose);
        return ok();
      }
      return err('etapa_invalida');
    }

    // ----- Soltar una carta (Dúo, Pide una mano, Dilo/compartir) -----
    case 'drop': {
      if (!pend.drops[p.id]) return err('nada_que_soltar');
      if (!dropCard(s, p, a.cardId)) return err('no_tienes_esa_carta');
      pend.drops[p.id]--;
      if (pend.drops[p.id] <= 0 || p.hand.length === 0) delete pend.drops[p.id];
      ev(s, { k: 'drop', who: p.name });
      return fin();
    }

    // ----- Pausa -----
    case 'ready': {
      if (pend.kind !== 'pausa') return err('etapa_invalida');
      pend.ready[p.id] = true;
      return fin();
    }

    // ----- Consejo -----
    case 'me_pasa': {
      if (pend.kind !== 'consejo') return err('etapa_invalida');
      pend.raised[p.id] = true;
      return ok();
    }
    case 'seguir': {
      if (pend.kind !== 'consejo' || !esActor) return err('etapa_invalida');
      ev(s, { k: 'consejo', who: p.name, n: Object.keys(pend.raised).length });
      closePending(s, now);
      return ok();
    }

    // ----- Yo te ayudo (Pide una mano / Dilo-compartir) -----
    case 'ayudo': {
      if (pend.kind === 'pide' && pend.stage === 'window') {
        if (esActor || pend.helper) return err('no_se_puede');
        pend.helper = p.id;
        let tomada = null;
        if (by && by.hand.length) {
          tomada = pick(s, by.hand);
          by.hand.splice(by.hand.indexOf(tomada), 1);
          p.hand.push(tomada);
        }
        s.stats.ayuda++;
        ev(s, { k: 'ayudo', who: p.name, to: by ? by.name : '', took: !!tomada });
        giveDrops(pend, p);
        restage(s, now, { stage: 'drop' }, cfg.stageMs.drop);
        return fin();
      }
      if (pend.kind === 'dilo' && pend.stage === 'share') {
        const sh = pend.shares[p.id];
        if (!sh || sh.decided) return err('no_se_puede');
        sh.decided = true;
        p.hand.push(...sh.cards);
        const n = sh.cards.length;
        sh.cards = [];
        s.stats.ayuda++;
        ev(s, { k: 'aceptaCartas', who: p.name, from: pl(s, sh.from)?.name || '', n });
        giveDrops(pend, p);
        return fin();
      }
      return err('etapa_invalida');
    }
    case 'ahora_no': {
      if (pend.kind !== 'dilo' || pend.stage !== 'share') return err('etapa_invalida');
      const sh = pend.shares[p.id];
      if (!sh || sh.decided) return err('no_se_puede');
      devolverShare(s, sh);
      return fin();
    }

    // ----- Dilo: soltar o compartir -----
    case 'dilo_soltar': {
      if (pend.kind !== 'dilo' || pend.stage !== 'choose' || !esActor) return err('etapa_invalida');
      const ids = [...new Set(Array.isArray(a.cardIds) ? a.cardIds : [])];
      if (ids.length > 3) return err('maximo_3');
      for (const id of ids) {
        if (!p.hand.includes(id)) return err('no_tienes_esa_carta');
        if (CARDS.get(id).color !== pend.color) return err('color_incorrecto');
      }
      for (const id of ids) dropCard(s, p, id);
      ev(s, { k: 'diloSoltar', who: p.name, n: ids.length });
      closePending(s, now);
      return ok();
    }
    case 'dilo_compartir': {
      if (pend.kind !== 'dilo' || pend.stage !== 'choose' || !esActor) return err('etapa_invalida');
      const gifts = Array.isArray(a.gifts) ? a.gifts : [];
      if (!gifts.length) return err('sin_cartas');
      if (gifts.length > 3) return err('maximo_3');
      const usados = new Set();
      for (const g of gifts) {
        if (!g || usados.has(g.cardId)) return err('carta_repetida');
        usados.add(g.cardId);
        if (!p.hand.includes(g.cardId)) return err('no_tienes_esa_carta');
        if (CARDS.get(g.cardId).color !== pend.color) return err('color_incorrecto');
        const t = pl(s, g.to);
        if (!t || t.id === p.id) return err('receptor_invalido');
      }
      for (const g of gifts) {
        p.hand.splice(p.hand.indexOf(g.cardId), 1);
        const sh = pend.shares[g.to] || (pend.shares[g.to] = { from: p.id, cards: [], decided: false });
        sh.cards.push(g.cardId);
      }
      ev(s, { k: 'diloCompartir', who: p.name, n: gifts.length, to: Object.keys(pend.shares).map((id) => pl(s, id).name) });
      restage(s, now, { stage: 'share' }, (s.helpSeconds * 1000) + 8000);
      return ok();
    }

    // ----- Cambio de clima -----
    case 'clima': {
      if (pend.kind !== 'clima' || !esActor) return err('etapa_invalida');
      if (!COLORS.includes(a.color)) return err('color_invalido');
      s.activeColor = a.color;
      s.activeFromClima = true;
      ev(s, { k: 'clima', who: p.name, color: a.color, text: clean(a.text, s.cfg.maxLen.climaText) || null });
      closePending(s, now);
      return ok();
    }
    default:
      return err('accion_desconocida');
  }
}

function devolverShare(s, sh) {
  sh.decided = true;
  const g = pl(s, sh.from);
  if (g) g.hand.push(...sh.cards);
  else s.deck.push(...sh.cards);
  sh.cards = [];
}

// ---------- Tiempo agotado: acción por defecto de la etapa ----------
export function onTimeout(s, now = Date.now()) {
  const p = s.pending;
  if (!p || s.finished || now < p.deadline) return false;
  const by = pl(s, p.by);
  const autoDrops = () => {
    for (const id of Object.keys(p.drops)) {
      const q = pl(s, id);
      if (q && q.hand.length) dropCard(s, q, pick(s, q.hand));
      delete p.drops[id];
    }
  };
  switch (p.kind) {
    case 'duo':
      if (p.stage === 'pick') { act(s, p.by, { a: 'duo_pick', target: pick(s, s.players.filter((x) => x.id !== p.by)).id }, now); }
      else if (p.stage === 'say') act(s, p.by, { a: 'paso' }, now);
      else { autoDrops(); checkComplete(s, now); }
      break;
    case 'pausa':
    case 'consejo':
      closePending(s, now);
      break;
    case 'pide':
      if (p.stage === 'ask') act(s, p.by, { a: 'paso' }, now);
      else if (p.stage === 'window') { ev(s, { k: 'nadieAyudo', who: by?.name || '' }); closePending(s, now); }
      else { autoDrops(); checkComplete(s, now); }
      break;
    case 'dilo':
      if (p.stage === 'say') act(s, p.by, { a: 'paso' }, now);
      else if (p.stage === 'choose') act(s, p.by, { a: 'dilo_soltar', cardIds: [] }, now);
      else {
        for (const sh of Object.values(p.shares)) if (!sh.decided) devolverShare(s, sh);
        autoDrops();
        checkComplete(s, now);
      }
      break;
    case 'clima':
      act(s, p.by, { a: 'clima', color: pick(s, COLORS) }, now);
      break;
    default:
  }
  return true;
}

// ---------- Presencia ----------
export function setAway(s, pid, away, now = Date.now()) {
  const p = pl(s, pid);
  if (!p) return;
  p.away = !!away;
  if (away) checkComplete(s, now);
}

// Saca a un jugador: sus cartas vuelven al mazo y la partida sigue (mínimo 2).
export function removePlayer(s, pid, now = Date.now()) {
  const i = s.players.findIndex((p) => p.id === pid);
  if (i < 0 || s.finished) return;
  const p = s.players[i];
  const pend = s.pending;
  ev(s, { k: 'leave', who: p.name });

  if (pend) {
    delete pend.drops[pid];
    if (pend.shares) {
      // Cartas que le compartieron a quien se va: vuelven a quien las dio. Las que él compartió: al mazo.
      const propio = pend.shares[pid];
      if (propio && !propio.decided) devolverShare(s, propio);
      delete pend.shares[pid];
      for (const [to, sh] of Object.entries(pend.shares)) {
        if (sh.from === pid) { s.deck.push(...sh.cards); sh.cards = []; sh.decided = true; delete pend.shares[to]; }
      }
    }
    if (pend.ready) delete pend.ready[pid];
    if (pend.raised) delete pend.raised[pid];
  }

  s.deck.push(...p.hand);
  shuffle(s.deck, s.rng);
  p.hand = [];
  const eraActual = i === s.turn;
  s.players.splice(i, 1);
  if (i < s.turn) s.turn--;
  if (eraActual) {
    s.drawn = null;
    s.turn = s.dir === -1 ? (((i - 1) % s.players.length) + s.players.length) % s.players.length : i % s.players.length;
  }
  s.turn = Math.max(0, Math.min(s.turn, s.players.length - 1));

  if (s.players.length < 2) {
    s.finished = true; s.winner = null; s.winnerName = null; s.reason = 'solo'; s.endedAt = now;
    s.pending = null;
    return;
  }
  if (pend && pend.by === pid) {
    s.pending = null; // el efecto se cancela
    return;
  }
  if (pend && pend.kind === 'duo' && pend.partner === pid && pend.stage !== 'drop') {
    closePending(s, now); // la pareja se fue: el Dúo se da por jugado sin efecto
    return;
  }
  if (pend && pend.helper === pid) pend.helper = null;
  checkComplete(s, now);
}

// ---------- Vista saneada por jugador ----------
function pendingView(s, pid, now) {
  const p = s.pending;
  if (!p) return null;
  const nom = (id) => pl(s, id)?.name || '';
  const v = {
    kind: p.kind, key: p.key, stage: p.stage || null, by: p.by, byName: nom(p.by), v: p.v || null,
    left: Math.max(0, p.deadline - now),
    myDrops: p.drops[pid] || 0,
    waitingDrops: Object.keys(p.drops).map((id) => ({ id, name: nom(id) }))
  };
  switch (p.kind) {
    case 'duo':
      v.partner = p.partner; v.partnerName = p.partner ? nom(p.partner) : null;
      break;
    case 'pausa':
      v.dur = p.dur;
      v.ready = s.players.filter((x) => x.bot || x.away || p.ready[x.id]).length;
      v.total = s.players.length;
      v.myReady = !!p.ready[pid];
      break;
    case 'consejo':
      v.raisedCount = Object.keys(p.raised).length;
      v.myRaised = !!p.raised[pid];
      break;
    case 'pide':
      v.text = p.text; v.helper = p.helper; v.helperName = p.helper ? nom(p.helper) : null;
      break;
    case 'dilo':
      v.color = p.color;
      v.shares = Object.entries(p.shares).map(([to, sh]) => ({ to, toName: nom(to), n: sh.cards.length, decided: sh.decided }));
      v.myShare = p.shares[pid] && !p.shares[pid].decided
        ? { from: p.shares[pid].from, fromName: nom(p.shares[pid].from), n: p.shares[pid].cards.length } : null;
      break;
    default:
  }
  return v;
}

export function viewFor(s, pid, now = Date.now()) {
  const me = pl(s, pid);
  const miTurno = !!me && !s.pending && !s.finished && cur(s)?.id === pid;
  let jugables = [];
  if (miTurno) {
    jugables = me.hand.filter((id) => isPlayable(s, CARDS.get(id)) && (!s.drawn || s.drawn === id));
  }
  return {
    players: s.players.map((p) => ({ id: p.id, name: p.name, count: p.hand.length })),
    turn: s.finished ? null : cur(s)?.id ?? null,
    dir: s.dir,
    top: topCard(s),
    activeColor: s.activeColor,
    activeFromClima: s.activeFromClima,
    deckCount: s.deck.length,
    hand: me ? me.hand.map((id) => CARDS.get(id)) : [],
    playable: jugables,
    drawn: miTurno ? s.drawn : null,
    pending: pendingView(s, pid, now),
    log: s.log.slice(-12),
    finished: s.finished,
    winner: s.winner, winnerName: s.winnerName, reason: s.reason,
    winnerMessage: s.winnerMessage, messageDone: s.messageDone,
    helpSeconds: s.helpSeconds
  };
}
