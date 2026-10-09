import { h, toast } from '../dom.js';
import { T } from '../textos.js';
import { LOGO } from '../cards.js';
import { S, ir, perfil, unirse, AVATARES } from '../app.js';

export function montar(cont) {
  const p = perfil();
  let avatar = AVATARES.includes(p.avatar) ? p.avatar : AVATARES[0];
  const practica = S.modo === 'practica';

  const nombre = h('input', {
    id: 'apodo', class: 'campo', type: 'text', maxlength: '12', value: p.name, autocomplete: 'off', autocapitalize: 'words',
    placeholder: T.lobby.tuApodoPlaceholder, 'aria-describedby': 'apodo-ayuda'
  });
  const codigo = h('input', {
    id: 'codigo', class: 'campo campo-codigo', type: 'text', maxlength: '4', value: S.codigoInicial || '', autocomplete: 'off',
    autocapitalize: 'characters', spellcheck: 'false', placeholder: T.lobby.codigoPlaceholder, 'aria-label': T.lobby.codigo
  });
  codigo.addEventListener('input', () => { codigo.value = codigo.value.toUpperCase().replace(/[^A-Z]/g, ''); });

  const avatares = h('div', { class: 'avatares', role: 'radiogroup', 'aria-label': T.lobby.avatar }, AVATARES.map((a) =>
    h('button', {
      type: 'button', class: `avatar${a === avatar ? ' on' : ''}`, role: 'radio', 'aria-checked': a === avatar ? 'true' : 'false', 'aria-label': a,
      onclick: (e) => {
        avatar = a;
        avatares.querySelectorAll('.avatar').forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false'); });
      }
    }, a)));

  const datos = () => {
    const n = nombre.value.trim();
    if (!n) { toast(T.lobby.faltaApodo); nombre.focus(); return null; }
    return { name: n, avatar };
  };
  const ocupado = (btn) => { btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 4000); };

  const crear = h('button', { type: 'button', class: 'btn btn-primario btn-grande', onclick: (e) => { const d = datos(); if (d) { ocupado(e.currentTarget); unirse({ create: true, ...d }); } } }, T.botones.crearSala);
  const entrar = h('button', {
    type: 'button', class: 'btn btn-secundario btn-grande',
    onclick: (e) => {
      const d = datos(); if (!d) return;
      if (codigo.value.length !== 4) { toast(T.lobby.faltaCodigo); codigo.focus(); return; }
      ocupado(e.currentTarget); unirse({ room: codigo.value, ...d });
    }
  }, T.botones.entrar);
  const empezar = h('button', { type: 'button', class: 'btn btn-primario btn-grande', onclick: (e) => { const d = datos(); if (d) { ocupado(e.currentTarget); unirse({ create: true, practice: true, ...d }); } } }, T.lobby.empezarPractica);

  const seccionUnirme = h('section', { class: 'bloque' }, h('h3', null, T.lobby.unirseTitulo), codigo, entrar);
  const seccionCrear = h('section', { class: 'bloque' }, h('h3', null, T.lobby.crearTitulo), crear);
  const trasCodigo = !!S.codigoInicial;

  const el = h('main', { class: 'form' },
    h('img', { class: 'logo-chico', src: LOGO, alt: T.marca }),
    h('h2', { class: 'titulo-pantalla' }, practica ? T.lobby.practicaTitulo : T.lobby.titulo),
    practica ? h('p', { class: 'ayuda' }, T.lobby.practicaAyuda) : null,
    h('label', { class: 'etiqueta-campo', for: 'apodo' }, T.lobby.apodo),
    nombre,
    h('p', { id: 'apodo-ayuda', class: 'nota' }, T.lobby.apodoAyuda),
    h('p', { class: 'etiqueta-campo' }, T.lobby.avatar),
    avatares,
    practica
      ? h('div', { class: 'bloque' }, empezar)
      : (trasCodigo ? [seccionUnirme, h('p', { class: 'o' }, T.lobby.o), seccionCrear] : [seccionCrear, h('p', { class: 'o' }, T.lobby.o), seccionUnirme]),
    h('button', { type: 'button', class: 'btn-texto', onclick: () => ir('intro') }, `← ${T.botones.volver}`));
  cont.replaceChildren(el);
  if (!p.name) nombre.focus();
}
