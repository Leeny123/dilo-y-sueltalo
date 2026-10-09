import { h } from '../dom.js';
import { T } from '../textos.js';
import { LOGO, reversoColor, REVERSO_NEUTRO } from '../cards.js';
import { ir } from '../app.js';
import { abrirHowto } from './howto.js';

export function montar(cont) {
  const abanico = [reversoColor('lima'), reversoColor('oliva'), REVERSO_NEUTRO, reversoColor('granate'), reversoColor('rojo')];
  const el = h('main', { class: 'intro' },
    h('div', { class: 'fondo', 'aria-hidden': 'true' }, h('i', { class: 'blob b1' }), h('i', { class: 'blob b2' }), h('i', { class: 'blob b3' })),
    h('div', { class: 'abanico', 'aria-hidden': 'true' }, abanico.map((src, i) =>
      h('img', { src, alt: '', draggable: 'false', style: { '--i': String(i - 2) } }))),
    h('img', { class: 'logo', src: LOGO, alt: T.marca }),
    h('h1', { class: 'slogan' }, T.slogan),
    h('p', { class: 'frase-portada' }, T.frasePortada),
    h('div', { class: 'botones-portada' },
      h('button', { type: 'button', class: 'btn btn-primario btn-grande', onclick: () => ir('form', { modo: 'elegir' }) }, T.botones.jugar),
      h('button', { type: 'button', class: 'btn btn-secundario btn-grande', onclick: abrirHowto }, T.botones.comoSeJuega)),
    h('button', { type: 'button', class: 'btn-texto', onclick: () => ir('form', { modo: 'practica' }) }, `${T.botones.practicar} →`),
    h('p', { class: 'aviso' }, T.avisoPrototipo),
    h('p', { class: 'hashtag' }, T.hashtag));
  cont.replaceChildren(el);
}
