// Conexión WebSocket con reconexión automática.
// Identidad: el token vive en sessionStorage (una pestaña = un jugador; sobrevive a recargas y cortes de red).
import { almacen } from './dom.js';

const CLAVE = 'dys.sesion';
let ws = null;
let reintentos = 0;
let cerradoAPropósito = false;
let handlers = {};
let cola = [];
let timerReintento = null;

export const sesion = {
  get() { return almacen.leer('sesion', CLAVE, null); },
  set(s) { almacen.guardar('sesion', CLAVE, s); },
  clear() { almacen.borrar('sesion', CLAVE); }
};

function url() {
  const p = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${p}//${location.host}/ws`;
}

export function conectar(h) {
  handlers = h;
  abrir();
}

function abrir() {
  clearTimeout(timerReintento);
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  cerradoAPropósito = false;
  handlers.onEstado?.('conectando');
  try { ws = new WebSocket(url()); } catch { programar(); return; }
  ws.onopen = () => {
    reintentos = 0;
    handlers.onEstado?.('conectado');
    handlers.onAbrir?.();
    const pendientes = cola; cola = [];
    for (const m of pendientes) enviar(m);
  };
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    handlers.onMensaje?.(m);
  };
  ws.onclose = () => {
    handlers.onEstado?.('caido');
    if (!cerradoAPropósito) programar();
  };
  ws.onerror = () => { /* onclose se encarga */ };
}

function programar() {
  reintentos++;
  const espera = Math.min(8000, 600 * 2 ** Math.min(reintentos, 4));
  timerReintento = setTimeout(abrir, espera);
}

export function enviar(obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
  else cola.push(obj);
}

export function reintentarYa() { reintentos = 0; abrir(); }

// Al volver a la pestaña (celular que estuvo en segundo plano), reconecta enseguida.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (!ws || ws.readyState > 1)) reintentarYa();
});
window.addEventListener('online', reintentarYa);
