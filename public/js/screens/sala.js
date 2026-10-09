import { h, toast } from '../dom.js';
import { T } from '../textos.js';
import { LOGO } from '../cards.js';
import { S, salir } from '../app.js';
import { enviar } from '../net.js';

let cont = null;

export function montar(c) { cont = c; actualizar(); }

export function actualizar() {
  const st = S.estado;
  if (!st || !cont) return;
  const soyAnfitrion = st.hostId === st.you;
  const link = `${location.origin}/?sala=${st.code}`;
  const lleno = st.players.length >= st.max;
  const puedeEmpezar = st.players.length >= st.min;

  const campoLink = h('input', { class: 'campo link', type: 'text', value: link, readonly: true, 'aria-label': 'Link de la sala', onfocus: (e) => e.target.select() });
  const copiar = h('button', {
    type: 'button', class: 'btn btn-secundario',
    onclick: async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(link); } catch { campoLink.select(); try { document.execCommand('copy'); } catch { /* nada */ } }
      b.textContent = T.botones.copiado; setTimeout(() => { b.textContent = T.botones.copiarLink; }, 1800);
    }
  }, T.botones.copiarLink);

  const lista = h('ul', { class: 'lista-sala' }, st.players.map((p) =>
    h('li', { class: `jug${p.connected ? '' : ' offline'}` },
      h('span', { class: 'jug-av' }, p.avatar),
      h('span', { class: 'jug-nombre' }, p.name, p.id === st.you ? h('em', null, ' (tú)') : null),
      p.host ? h('span', { class: 'insignia' }, T.lobby.anfitrion) : null,
      p.connected ? null : h('span', { class: 'insignia off' }, T.lobby.desconectado),
      soyAnfitrion && p.bot ? h('button', { type: 'button', class: 'btn-texto chico', onclick: () => enviar({ t: 'removeBot', id: p.id }) }, T.botones.quitar) : null)));

  const controles = soyAnfitrion
    ? h('div', { class: 'controles-anfitrion' },
      h('p', { class: 'etiqueta-campo' }, T.lobby.tiempoAyuda),
      h('div', { class: 'segmentos', role: 'radiogroup' }, st.helpOptions.map((s) =>
        h('button', {
          type: 'button', role: 'radio', 'aria-checked': s === st.helpSeconds ? 'true' : 'false',
          class: `segmento${s === st.helpSeconds ? ' on' : ''}`, onclick: () => enviar({ t: 'config', helpSeconds: s })
        }, T.lobby.segundos(s)))),
      h('div', { class: 'fila-botones' },
        h('button', { type: 'button', class: 'btn btn-secundario', disabled: lleno, onclick: () => enviar({ t: 'addBot' }) }, T.botones.agregarBot),
        h('button', { type: 'button', class: 'btn btn-primario btn-grande', disabled: !puedeEmpezar, onclick: () => enviar({ t: 'start' }) }, T.botones.empezar)),
      puedeEmpezar ? null : h('p', { class: 'nota' }, T.lobby.necesitas2))
    : h('p', { class: 'espera-anfitrion' }, T.lobby.esperandoAnfitrion);

  cont.replaceChildren(h('main', { class: 'sala' },
    h('img', { class: 'logo-chico', src: LOGO, alt: T.marca }),
    h('p', { class: 'etiqueta-campo' }, T.lobby.codigo),
    h('div', { class: 'codigo-grande', 'aria-label': `Código ${st.code.split('').join(' ')}` }, st.code),
    h('p', { class: 'ayuda' }, T.lobby.compartir),
    h('div', { class: 'fila-link' }, campoLink, copiar),
    h('div', { class: 'qr' }, h('img', { src: `/qr.svg?u=${encodeURIComponent(link)}`, alt: T.lobby.escanea, width: '132', height: '132' }), h('span', null, T.lobby.escanea)),
    h('h3', null, T.lobby.jugadores(st.players.length, st.max)),
    lista,
    controles,
    h('button', { type: 'button', class: 'btn-texto', onclick: salir }, T.botones.salir)));
}

export { toast };
