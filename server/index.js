import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { CONFIG } from './config.js';
import { clean } from './game.js';
import { RoomManager } from './rooms.js';
import { appendJsonl, readJsonl } from './store.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function registrarPartida(room) {
  if (!(room.debug || process.env.DATOS === '1')) return;
  const g = room.game;
  if (!g) return;
  appendJsonl('partidas', {
    ts: new Date().toISOString(),
    jugadores: g.players.length + 0,
    bots: g.players.filter((p) => p.bot).length,
    terminada: g.reason === 'gano',
    duracion_s: Math.round(((g.endedAt || Date.now()) - g.startedAt) / 1000),
    turnos: g.stats.turns,
    paso_por_tipo: g.stats.paso,
    yo_te_ayudo: g.stats.ayuda,
    cartas_jugadas_por_tipo: g.stats.played,
    ayuda_segundos: g.helpSeconds
  });
}

export function startServer({ port = Number(process.env.PORT) || 3000, quiet = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' ws: wss:; font-src 'self'; base-uri 'none'; form-action 'none'");
    next();
  });

  app.get('/health', (req, res) => res.json({ ok: true }));

  // QR del link de la sala (se genera aquí para no depender de servicios externos)
  app.get('/qr.svg', async (req, res) => {
    const u = String(req.query.u || '').slice(0, 300);
    if (!/^https?:\/\//i.test(u)) return res.status(400).end();
    try {
      const svg = await QRCode.toString(u, { type: 'svg', margin: 1, color: { dark: '#222222', light: '#ffffff' } });
      res.type('image/svg+xml').set('Cache-Control', 'public, max-age=3600').send(svg);
    } catch { res.status(400).end(); }
  });

  // Descarga de datos anónimos (útil si el hosting no guarda archivos): /admin/data?clave=TU_CLAVE
  app.get('/admin/data', (req, res) => {
    const clave = process.env.ADMIN_KEY;
    if (!clave || req.query.clave !== clave) return res.status(404).end();
    res.type('text/plain').send(`# feedback\n${readJsonl('feedback')}\n# partidas\n${readJsonl('partidas')}`);
  });

  app.use('/img', express.static(path.join(raiz, 'public', 'img'), { maxAge: '1h' }));
  app.use('/fonts', express.static(path.join(raiz, 'public', 'fonts'), { maxAge: '30d', immutable: true }));
  app.use(express.static(path.join(raiz, 'public'), { extensions: ['html'] }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8 * 1024 });
  const manager = new RoomManager({ onGameEnd: registrarPartida });

  const latido = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.vivo === false) { ws.terminate(); continue; }
      ws.vivo = false;
      try { ws.ping(); } catch { /* nada */ }
    }
  }, 25000);
  latido.unref?.();

  wss.on('connection', (ws) => {
    const conn = { ws, room: null, player: null, fbPara: null, ultimo: 0, cuenta: 0 };
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });
    ws.on('message', (raw) => {
      // límite sencillo: 40 mensajes por segundo
      const t = Date.now();
      if (t - conn.ultimo > 1000) { conn.ultimo = t; conn.cuenta = 0; }
      if (++conn.cuenta > 40) return;
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return; }
      if (!m || typeof m !== 'object') return;
      try { manejar(conn, m); } catch (e) { console.error('Error al manejar mensaje:', e); send(ws, { t: 'error', code: 'interno' }); }
    });
    ws.on('close', () => { if (conn.room && conn.player) conn.room.detach(conn.player, ws); });
    ws.on('error', () => { /* se maneja en close */ });
  });

  const send = (ws, obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
  const esAnfitrion = (c) => c.room && c.player && c.room.hostId === c.player.id;

  function entrar(conn, m) {
    if (conn.player) return send(conn.ws, { t: 'error', code: 'ya_en_sala' });
    const token = typeof m.token === 'string' ? m.token.slice(0, 64) : null;
    let room;
    let player;
    if (m.create) {
      room = manager.create();
      if (!room) return send(conn.ws, { t: 'error', code: 'servidor_lleno' });
      room.debug = m.debug === true;
      player = room.addHuman({ name: m.name, avatar: m.avatar, token }).player;
      if (m.practice) {
        for (let i = 0; i < 3; i++) room.addBot();
        room.start();
      }
    } else {
      room = manager.get(m.room);
      if (!room) return send(conn.ws, { t: 'error', code: 'no_existe' });
      player = room.byToken(token);
      if (!player) {
        if (room.phase !== 'lobby') return send(conn.ws, { t: 'error', code: 'ya_empezo' });
        const r = room.addHuman({ name: m.name, avatar: m.avatar, token });
        if (r.error) return send(conn.ws, { t: 'error', code: r.error });
        player = r.player;
      }
    }
    conn.room = room;
    conn.player = player;
    room.attach(player, conn.ws);
    send(conn.ws, { t: 'joined', code: room.code, token: player.token, you: player.id });
    room.afterChange();
  }

  function manejar(conn, m) {
    switch (m.t) {
      case 'join': return entrar(conn, m);
      case 'ping': return send(conn.ws, { t: 'pong' });
      default:
    }
    const { room, player } = conn;
    if (!room || !player) return;
    switch (m.t) {
      case 'config':
        if (esAnfitrion(conn) && room.phase === 'lobby') { room.configure(Number(m.helpSeconds)); room.broadcast(); }
        break;
      case 'addBot':
        if (esAnfitrion(conn) && room.addBot()) room.broadcast();
        break;
      case 'removeBot':
        if (esAnfitrion(conn) && room.phase === 'lobby' && room.byId(m.id)?.bot) { room.removePlayer(m.id); }
        break;
      case 'start': {
        if (!esAnfitrion(conn)) break;
        const r = room.start();
        if (r.error) send(conn.ws, { t: 'error', code: r.error });
        break;
      }
      case 'act': {
        const r = room.doAct(player.id, m.a);
        if (!r.ok) send(conn.ws, { t: 'rechazo', code: r.err });
        break;
      }
      case 'again':
        if (esAnfitrion(conn)) room.backToLobby();
        break;
      case 'leave':
        room.removePlayer(player.id);
        conn.room = null; conn.player = null;
        break;
      case 'feedback': {
        const g = room.game;
        const clave = g ? g.startedAt : 'x';
        if (conn.fbPara === clave) break;
        conn.fbPara = clave;
        const n15 = (v) => (Number.isInteger(v) && v >= 1 && v <= 5 ? v : null);
        appendJsonl('feedback', {
          ts: new Date().toISOString(),
          facil: n15(m.facil), comodo: n15(m.comodo), otra_vez: n15(m.otraVez),
          carta_favorita: clean(m.carta, CONFIG.maxLen.fav) || null
        });
        break;
      }
      default:
    }
  }

  return new Promise((resolve) => {
    server.listen(port, () => {
      const real = server.address().port;
      if (!quiet) console.log(`Dilo y suéltalo listo en http://localhost:${real}`);
      resolve({
        port: real, server, manager,
        close: () => new Promise((r) => { clearInterval(latido); manager.stop(); for (const ws of wss.clients) ws.terminate(); server.close(() => r()); })
      });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
  // Si el diseño cambió una carta, regenera las copias livianas (solo si 'sharp' está instalado).
  import('../scripts/optimizar-imagenes.mjs').then((m) => m.optimizar({ silencioso: true })).catch(() => {});
}
