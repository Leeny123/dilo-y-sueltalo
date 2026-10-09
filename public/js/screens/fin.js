import { h } from '../dom.js';
import { T } from '../textos.js';
import { LOGO } from '../cards.js';
import { S, accion, salir } from '../app.js';
import { enviar } from '../net.js';
import { confeti } from '../confetti.js';

let cont = null;
let zonaMensaje = null;
let zonaBotones = null;
let pararConfeti = null;
let fb = null;
let idPartida = null;

export function montar(c) {
  cont = c;
  const st = S.estado;
  const g = st.game;
  fb = { facil: 0, comodo: 0, otraVez: 0, carta: '', enviado: false };
  idPartida = `${st.code}`;

  const gano = g.reason === 'gano';
  const titulo = !gano ? T.fin.solo : (g.winner === st.you ? T.fin.ganasteTu : T.fin.gano(g.winnerName));
  if (gano) pararConfeti = confeti();

  zonaMensaje = h('div', { class: 'mensaje-animo' });
  zonaBotones = h('div', { class: 'fila-botones' });

  cont.replaceChildren(h('main', { class: 'fin' },
    h('img', { class: 'logo-chico', src: LOGO, alt: T.marca }),
    h('h1', { class: 'titulo-fin' }, titulo),
    h('p', { class: 'slogan chico' }, T.slogan),
    gano ? zonaMensaje : null,
    formularioFeedback(),
    zonaBotones));
  actualizar();
}

export function destruir() { pararConfeti?.(); pararConfeti = null; }

export function actualizar() {
  const st = S.estado;
  if (!st || !zonaMensaje) return;
  const g = st.game;
  const soyGanador = g.winner === st.you;

  // Palabra de ánimo
  if (g.reason === 'gano') {
    if (g.winnerMessage) {
      zonaMensaje.replaceChildren(h('blockquote', { class: 'cita' }, h('p', null, `«${g.winnerMessage}»`), h('cite', null, T.fin.palabraDe(g.winnerName))));
    } else if (soyGanador && !g.messageDone) {
      if (!zonaMensaje.querySelector('input')) {
        const campo = h('input', { class: 'campo', type: 'text', maxlength: '60', placeholder: T.fin.cierraPlaceholder, 'aria-label': T.fin.cierraTitulo });
        zonaMensaje.replaceChildren(
          h('h3', null, T.fin.cierraTitulo), campo,
          h('div', { class: 'fila-botones' },
            h('button', { type: 'button', class: 'btn btn-primario', onclick: () => accion({ a: 'mensaje', text: campo.value }) }, T.botones.enviar),
            h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => accion({ a: 'mensaje', text: '' }) }, T.botones.saltar)));
      }
    } else if (!g.messageDone) {
      zonaMensaje.replaceChildren(h('p', { class: 'nota' }, T.esperando(g.winnerName)));
    } else zonaMensaje.replaceChildren();
  }

  // Botones
  const soyAnfitrion = st.hostId === st.you;
  zonaBotones.replaceChildren(
    soyAnfitrion
      ? h('button', { type: 'button', class: 'btn btn-primario', onclick: () => enviar({ t: 'again' }) }, T.botones.otraVez)
      : h('p', { class: 'nota' }, T.fin.esperaAnfitrion),
    h('button', { type: 'button', class: 'btn btn-secundario', onclick: salir }, T.botones.alInicio));
}

function escala(clave, pregunta) {
  const botones = T.fin.emojis.map((e, i) =>
    h('button', {
      type: 'button', class: 'emoji', role: 'radio', 'aria-checked': 'false', 'aria-label': `${i + 1} de 5`,
      onclick: () => {
        fb[clave] = i + 1;
        botones.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-checked', j === i ? 'true' : 'false'); });
        habilitar();
      }
    }, e));
  return h('div', { class: 'pregunta' }, h('p', null, pregunta), h('div', { class: 'escala', role: 'radiogroup', 'aria-label': pregunta }, botones));
}

let botonEnviar = null;
const habilitar = () => { if (botonEnviar) botonEnviar.disabled = fb.enviado || !(fb.facil || fb.comodo || fb.otraVez || fb.carta.trim()); };

function formularioFeedback() {
  const carta = h('input', { class: 'campo', type: 'text', maxlength: '60', placeholder: T.fin.q4ph, 'aria-label': T.fin.q4 });
  carta.addEventListener('input', () => { fb.carta = carta.value; habilitar(); });
  const gracias = h('p', { class: 'gracias', hidden: true }, T.fin.gracias);
  botonEnviar = h('button', {
    type: 'button', class: 'btn btn-primario', disabled: true,
    onclick: () => {
      enviar({ t: 'feedback', facil: fb.facil || null, comodo: fb.comodo || null, otraVez: fb.otraVez || null, carta: fb.carta });
      fb.enviado = true; botonEnviar.hidden = true; gracias.hidden = false;
      formulario.querySelectorAll('button.emoji, input').forEach((x) => { x.disabled = true; });
    }
  }, T.botones.enviar);
  const formulario = h('section', { class: 'feedback' },
    h('h3', null, T.fin.feedbackTitulo),
    escala('facil', T.fin.q1), escala('comodo', T.fin.q2), escala('otraVez', T.fin.q3),
    h('div', { class: 'pregunta' }, h('p', null, T.fin.q4), carta),
    botonEnviar, gracias);
  return formulario;
}

export { idPartida };
