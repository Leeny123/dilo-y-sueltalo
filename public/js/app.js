// Estado compartido del cliente y acciones hacia el servidor.
import { enviar, sesion } from './net.js';
import { almacen, toast } from './dom.js';
import { T } from './textos.js';

export const AVATARES = ['🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🐯', '🐧'];

const params = new URLSearchParams(location.search);

export const S = {
  estado: null,            // último estado saneado que mandó el servidor
  conn: 'conectando',      // conectando | conectado | caido
  vista: 'intro',          // intro | form (cuando aún no hay sala)
  modo: 'elegir',          // elegir | practica
  codigoInicial: (params.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4),
  debug: params.get('debug') === '1',
  cargado: false,
  howto: false,
  yo: null,
  uniendo: false
};

export const app = { render: () => {} };

export function ir(vista, extra = {}) {
  S.vista = vista;
  Object.assign(S, extra);
  app.render();
}

export const perfil = () => ({
  name: almacen.leer('local', 'dys.nombre', ''),
  avatar: almacen.leer('local', 'dys.avatar', AVATARES[0])
});

export function unirse({ create = false, room = '', practice = false, name, avatar }) {
  almacen.guardar('local', 'dys.nombre', name);
  almacen.guardar('local', 'dys.avatar', avatar);
  const ses = sesion.get();
  S.uniendo = true;
  enviar({
    t: 'join', create, practice, room, name, avatar, debug: S.debug,
    token: ses && ses.room === room ? ses.token : null
  });
}

// Al reconectar el WebSocket: volver a la sala en la que estábamos.
export function reunirse() {
  const ses = sesion.get();
  if (ses?.room && ses.token) {
    const p = perfil();
    enviar({ t: 'join', create: false, room: ses.room, token: ses.token, name: p.name, avatar: p.avatar });
  }
}

export const accion = (a) => enviar({ t: 'act', a });

export function salir() {
  enviar({ t: 'leave' });
  sesion.clear();
  S.estado = null;
  S.vista = 'intro';
  history.replaceState(null, '', location.pathname);
  app.render();
}

export function manejar(m) {
  switch (m.t) {
    case 'joined':
      sesion.set({ token: m.token, room: m.code, you: m.you });
      S.yo = m.you;
      S.uniendo = false;
      history.replaceState(null, '', `${location.pathname}?sala=${m.code}${S.debug ? '&debug=1' : ''}`);
      break;
    case 'state':
      S.estado = m.s;
      S.yo = m.s.you;
      S.uniendo = false;
      app.render();
      break;
    case 'error':
      S.uniendo = false;
      if (m.code === 'ya_en_sala') break;
      if (m.code === 'no_existe' || m.code === 'ya_empezo') {
        const habiaSesion = !!sesion.get()?.room && !S.estado;
        if (habiaSesion) sesion.clear();
        S.estado = null;
        if (S.vista !== 'form') S.vista = 'intro';
      }
      toast(T.errores[m.code] || T.errores.desconocido);
      app.render();
      break;
    case 'rechazo':
      // Jugada rechazada (por ejemplo, dos personas tocaron a la vez): el estado ya es el correcto.
      if (m.code === 'no_se_puede_jugar') toast(T.errores.no_se_puede_jugar);
      break;
    default:
  }
}
