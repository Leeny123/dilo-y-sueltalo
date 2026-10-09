// "Cómo se juega": overlay que se puede abrir en cualquier momento sin pausar ni romper la partida.
import { h } from '../dom.js';
import { T, COMO } from '../textos.js';
import { imgPorRuta } from '../cards.js';
import { S, ir, app } from '../app.js';

let capa = null;
let paso = 0;
let tecla = null;

export function abrirHowto() {
  if (capa) return;
  paso = 0;
  capa = h('div', { class: 'howto-capa', role: 'dialog', 'aria-modal': 'true', 'aria-label': COMO.titulo });
  capa.addEventListener('click', (e) => { if (e.target === capa) cerrarHowto(); });
  document.body.appendChild(capa);
  document.body.classList.add('sin-scroll');
  tecla = (e) => { if (e.key === 'Escape') cerrarHowto(); };
  document.addEventListener('keydown', tecla);
  pintar();
}

export function cerrarHowto() {
  if (!capa) return;
  capa.remove(); capa = null;
  document.body.classList.remove('sin-scroll');
  document.removeEventListener('keydown', tecla);
}

function fila(rutas) {
  return h('div', { class: 'howto-cartas' }, rutas.map((r) => h('img', { src: imgPorRuta(`cards/${r}`), alt: '', draggable: 'false' })));
}

function pintar() {
  const p = COMO.pasos[paso];
  const ultimo = paso === COMO.pasos.length - 1;
  const enSala = !!S.estado;

  const cuerpo = [h('h2', { class: 'howto-titulo' }, p.titulo)];
  if (p.texto) cuerpo.push(h('p', { class: 'howto-texto' }, p.texto));
  if (p.cartas) cuerpo.push(fila(p.cartas));
  if (p.galeria) {
    cuerpo.push(h('div', { class: 'howto-galeria' }, COMO.galeria.map((g) =>
      h('div', { class: 'howto-item' },
        h('img', { src: imgPorRuta(`cards/${g.img}`), alt: g.nombre, draggable: 'false' }),
        h('div', null, h('strong', null, g.nombre), h('span', null, g.texto))))));
  }
  if (p.botonPaso) {
    cuerpo.push(h('div', { class: 'howto-paso' },
      h('span', { class: 'btn btn-primario falso' }, T.botones.yaLoDije),
      h('span', { class: 'btn btn-paso falso' }, T.botones.paso)));
  }
  if (p.ejemplo) cuerpo.push(h('ol', { class: 'howto-ejemplo' }, p.ejemplo.map((l) => h('li', null, l))));

  const pie = [];
  pie.push(h('div', { class: 'puntos-paso', 'aria-hidden': 'true' }, COMO.pasos.map((_, i) => h('i', { class: i === paso ? 'on' : '' }))));
  const botones = h('div', { class: 'howto-botones' },
    paso > 0 ? h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => { paso--; pintar(); } }, T.botones.anterior) : h('span'),
    ultimo
      ? h('button', { type: 'button', class: 'btn btn-primario', onclick: cerrarHowto }, T.botones.entendido)
      : h('button', { type: 'button', class: 'btn btn-primario', onclick: () => { paso++; pintar(); } }, T.botones.siguiente));
  pie.push(botones);
  if (ultimo && !enSala) {
    pie.push(h('button', {
      type: 'button', class: 'btn-texto',
      onclick: () => { cerrarHowto(); ir('form', { modo: 'practica' }); }
    }, `${T.botones.practicar} →`));
  }

  capa.replaceChildren(h('div', { class: 'howto' },
    h('button', { type: 'button', class: 'howto-x', 'aria-label': T.botones.cerrar, onclick: cerrarHowto }, '✕'),
    h('p', { class: 'howto-tiempo' }, COMO.tiempo),
    h('div', { class: 'howto-cuerpo' }, cuerpo),
    h('div', { class: 'howto-pie' }, pie)));
  capa.querySelector('.howto-cuerpo').scrollTop = 0;
}

export { app };
