// Salas en memoria: jugadores, conexiones, bots y temporizadores. La lógica del juego vive en game.js.
import crypto from 'node:crypto';
import { CONFIG } from './config.js';
import { createGame, act, onTimeout, removePlayer, setAway, viewFor, clean } from './game.js';
import { nextBotMove } from './bots.js';

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin O ni I; sin dígitos
const NOMBRES_BOT = ['Lía', 'Gael', 'Mía', 'Thiago', 'Luna', 'Dante', 'Nía'];
const AVATARES = ['🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🐯', '🐧'];
const rand = (a, b) => a + Math.random() * (b - a);

export class Room {
  constructor(code, hooks = {}) {
    this.code = code;
    this.hooks = hooks;            // { onGameEnd(room) }
    this.players = [];             // { id, token, name, avatar, bot, ws, connected, leaveTimer }
    this.hostId = null;
    this.phase = 'lobby';          // lobby | playing | ended
    this.game = null;
    this.helpSeconds = CONFIG.helpSecondsDefault;
    this.debug = false;
    this.lastActivity = Date.now();
    this.botTimer = null;
    this.pendingTimer = null;
    this.pendingKey = null;
    this.recorded = false;
  }

  // ---------- jugadores ----------
  humans() { return this.players.filter((p) => !p.bot); }
  byId(id) { return this.players.find((p) => p.id === id); }
  byToken(t) { return t ? this.players.find((p) => !p.bot && p.token === t) : null; }

  uniqueName(base, exceptId = null) {
    let name = clean(base, CONFIG.maxLen.name) || 'Jugador';
    const usados = new Set(this.players.filter((p) => p.id !== exceptId).map((p) => p.name.toLowerCase()));
    if (!usados.has(name.toLowerCase())) return name;
    for (let i = 2; i < 10; i++) {
      const cand = `${name.slice(0, CONFIG.maxLen.name - 2)} ${i}`;
      if (!usados.has(cand.toLowerCase())) return cand;
    }
    return name;
  }

  addHuman({ name, avatar, token }) {
    if (this.players.length >= CONFIG.maxPlayers) return { error: 'sala_llena' };
    const usados = new Set(this.players.map((x) => x.avatar));
    let av = AVATARES.includes(avatar) ? avatar : '';
    if (!av || usados.has(av)) av = AVATARES.find((a) => !usados.has(a)) || AVATARES[0]; // cada quien con su avatar
    const p = {
      id: 'j' + crypto.randomBytes(3).toString('hex'),
      token: token || crypto.randomUUID(),
      name: this.uniqueName(name),
      avatar: av,
      bot: false, ws: null, connected: true, leaveTimer: null
    };
    this.players.push(p);
    if (!this.hostId) this.hostId = p.id;
    return { player: p };
  }

  addBot() {
    if (this.phase !== 'lobby' || this.players.length >= CONFIG.maxPlayers) return null;
    const usados = new Set(this.players.map((p) => p.name));
    const nombre = NOMBRES_BOT.find((n) => !usados.has(n)) || `Bot ${this.players.length}`;
    const p = {
      id: 'b' + crypto.randomBytes(3).toString('hex'), token: null,
      name: nombre, avatar: '🤖', bot: true, ws: null, connected: true, leaveTimer: null // el 🤖 los marca en toda la interfaz
    };
    this.players.push(p);
    return p;
  }

  attach(p, ws) {
    if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'otra_sesion'); } catch { /* nada */ } }
    p.ws = ws;
    p.connected = true;
    clearTimeout(p.leaveTimer);
    p.leaveTimer = null;
    if (this.game) setAway(this.game, p.id, false);
    this.lastActivity = Date.now();
  }

  // Conexión caída: tiene 60 s para volver.
  detach(p, ws) {
    if (p.ws !== ws) return;
    p.ws = null;
    p.connected = false;
    if (this.game) { setAway(this.game, p.id, true); this.afterChange(); }
    clearTimeout(p.leaveTimer);
    p.leaveTimer = setTimeout(() => this.removePlayer(p.id), CONFIG.reconnectGraceMs);
    this.broadcast();
  }

  removePlayer(id) {
    const p = this.byId(id);
    if (!p) return;
    clearTimeout(p.leaveTimer);
    if (this.game && this.phase === 'playing') removePlayer(this.game, id);
    this.players = this.players.filter((x) => x.id !== id);
    if (this.hostId === id) {
      const h = this.humans()[0];
      this.hostId = h ? h.id : null;
    }
    if (this.game && this.game.finished && this.phase === 'playing') this.finishGame();
    this.afterChange();
  }

  isEmpty() { return this.humans().every((p) => !p.connected); }

  // ---------- partida ----------
  configure(helpSeconds) {
    if (CONFIG.helpSecondsOptions.includes(helpSeconds)) this.helpSeconds = helpSeconds;
  }

  start() {
    if (this.phase !== 'lobby') return { error: 'ya_empezo' };
    if (this.players.length < CONFIG.minPlayers) return { error: 'faltan_jugadores' };
    this.game = createGame(this.players.map((p) => ({ id: p.id, name: p.name, bot: p.bot })), { helpSeconds: this.helpSeconds });
    for (const p of this.players) if (!p.connected && !p.bot) setAway(this.game, p.id, true);
    this.phase = 'playing';
    this.recorded = false;
    this.afterChange();
    return {};
  }

  backToLobby() {
    if (this.phase !== 'ended') return;
    this.clearTimers();
    this.game = null;
    this.phase = 'lobby';
    this.players = this.players.filter((p) => p.bot || p.connected); // quien se cayó ya no vuelve
    this.broadcast();
  }

  clearTimers() {
    clearTimeout(this.botTimer); this.botTimer = null;
    clearTimeout(this.pendingTimer); this.pendingTimer = null;
    this.pendingKey = null;
  }

  doAct(playerId, a) {
    if (this.phase !== 'playing' && !(this.phase === 'ended' && a?.a === 'mensaje')) return { ok: false, err: 'no_hay_partida' };
    const r = act(this.game, playerId, a);
    if (r.ok) this.afterChange();
    return r;
  }

  finishGame() {
    if (this.phase === 'playing') {
      this.phase = 'ended';
      this.clearTimers();
      if (!this.recorded) { this.recorded = true; this.hooks.onGameEnd?.(this); }
    }
  }

  // Todo cambio de estado pasa por aquí: fin, temporizadores, bots y difusión.
  afterChange() {
    const g = this.game;
    this.lastActivity = Date.now();
    if (g) {
      if (g.finished) this.finishGame();
      else {
        this.schedulePendingTimer();
        this.pumpBots();
      }
    }
    this.broadcast();
  }

  schedulePendingTimer() {
    const p = this.game?.pending;
    if (!p) { clearTimeout(this.pendingTimer); this.pendingTimer = null; this.pendingKey = null; return; }
    if (this.pendingKey === p.key) return;
    clearTimeout(this.pendingTimer);
    this.pendingKey = p.key;
    const espera = Math.max(0, p.deadline - Date.now()) + 30;
    this.pendingTimer = setTimeout(() => {
      this.pendingTimer = null; this.pendingKey = null;
      if (this.game && onTimeout(this.game, Date.now())) this.afterChange();
      else if (this.game?.pending) this.afterChange(); // sigue vigente: reprograma
    }, espera);
  }

  pumpBots() {
    if (this.botTimer || !this.game || this.game.finished) return;
    const m = nextBotMove(this.game);
    if (!m) return;
    const [a, b] = m.delay;
    this.botTimer = setTimeout(() => {
      this.botTimer = null;
      const g = this.game;
      if (!g || g.finished) return;
      const r = act(g, m.pid, m.a);
      if (!r.ok) this.rescueBot(m);
      this.afterChange();
    }, rand(a, b));
  }

  // Si una jugada de bot falla (no debería), se destraba con una acción segura.
  rescueBot(m) {
    const g = this.game;
    if (g.pending) { g.pending.deadline = 0; onTimeout(g, Date.now()); }
    else {
      const r = act(g, m.pid, { a: 'draw' });
      if (!r.ok) act(g, m.pid, { a: 'pass' });
    }
  }

  // ---------- vistas ----------
  publicPlayers(gameView) {
    const orden = gameView ? gameView.players : null;
    const lista = orden
      ? orden.map((gp) => ({ gp, rp: this.byId(gp.id) })).filter((x) => x.rp)
      : this.players.map((rp) => ({ gp: null, rp }));
    return lista.map(({ gp, rp }) => ({
      id: rp.id, name: rp.name, avatar: rp.avatar, bot: rp.bot, connected: rp.connected,
      host: rp.id === this.hostId, count: gp ? gp.count : null
    }));
  }

  viewFor(playerId) {
    const game = this.game ? viewFor(this.game, playerId) : null;
    return {
      code: this.code,
      phase: this.phase,
      you: playerId,
      hostId: this.hostId,
      max: CONFIG.maxPlayers,
      min: CONFIG.minPlayers,
      helpSeconds: this.helpSeconds,
      helpOptions: CONFIG.helpSecondsOptions,
      players: this.publicPlayers(game),
      game: game ? { ...game, players: undefined } : null
    };
  }

  send(p, obj) {
    if (p.ws && p.ws.readyState === 1) {
      try { p.ws.send(JSON.stringify(obj)); } catch { /* conexión cerrada */ }
    }
  }

  broadcast() {
    for (const p of this.players) {
      if (p.bot || !p.ws) continue;
      this.send(p, { t: 'state', s: this.viewFor(p.id) });
    }
  }

  destroy() {
    this.clearTimers();
    for (const p of this.players) clearTimeout(p.leaveTimer);
  }
}

export class RoomManager {
  constructor(hooks = {}) {
    this.rooms = new Map();
    this.hooks = hooks;
    this.sweeper = setInterval(() => this.sweep(), 60000);
    this.sweeper.unref?.();
  }

  newCode() {
    for (let i = 0; i < 200; i++) {
      let c = '';
      for (let k = 0; k < 4; k++) c += LETRAS[crypto.randomInt(LETRAS.length)];
      if (!this.rooms.has(c)) return c;
    }
    return null;
  }

  create() {
    const code = this.newCode();
    if (!code) return null;
    const r = new Room(code, this.hooks);
    this.rooms.set(code, r);
    return r;
  }

  get(code) {
    return this.rooms.get(String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4));
  }

  sweep() {
    const ahora = Date.now();
    for (const [code, r] of this.rooms) {
      if (r.isEmpty() && ahora - r.lastActivity > 10 * 60000) { r.destroy(); this.rooms.delete(code); }
    }
  }

  stop() { clearInterval(this.sweeper); for (const r of this.rooms.values()) r.destroy(); }
}
