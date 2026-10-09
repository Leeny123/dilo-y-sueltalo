import { h, toast } from '../dom.js';
import { T, TEMA, CLIMA, evento, infoCarta } from '../textos.js';
import { cartaEl, pilaEl, ordenarMano, imgUrl, chipColor } from '../cards.js';
import { crearModal } from '../efectos.js';
import { accion } from '../app.js';

let refs = null;
let manoEls = new Map();
let modal = null;
let zoomId = null;
let ultimaCartaArriba = null;
let ultimoEvento = 0;
let primeraVez = true;
let ctx = null;
let ultimaFirmaRivales = '';

export function montar(cont) {
  manoEls = new Map(); modal = null; zoomId = null; ultimaCartaArriba = null; ultimoEvento = 0; primeraVez = true; ultimaFirmaRivales = '';
  ctx = { yo: null, jugadores: [], mano: [], accion, nombre: () => '', avatar: () => '' };
  refs = {
    sala: h('span', { class: 'sala-codigo' }),
    sentido: h('span', { class: 'sentido' }),
    rivales: h('div', { class: 'rivales' }),
    mazo: h('div', { class: 'mazo', 'aria-label': T.mesa.mazo }),
    descarte: h('div', { class: 'descarte', 'aria-label': T.mesa.descarte }),
    chip: h('div', { class: 'color-activo', 'aria-live': 'polite' }),
    registro: h('div', { class: 'registro', 'aria-live': 'polite' }),
    banner: h('div', { class: 'banner-turno' }),
    acciones: h('div', { class: 'acciones-mesa' }),
    mano: h('div', { class: 'mano', role: 'list', 'aria-label': 'Tu mano' }),
    manoIn: h('div', { class: 'mano-in' }),
    capaModal: h('div', { class: 'modal-capa' }),
    capaZoom: h('div', { class: 'zoom-capa', hidden: true })
  };
  refs.capaZoom.addEventListener('click', (e) => { if (e.target === refs.capaZoom) cerrarZoom(); });
  const mesa = h('div', { class: 'mesa' },
    h('header', { class: 'barra' }, refs.sala, refs.sentido),
    refs.rivales,
    h('div', { class: 'centro' },
      h('div', { class: 'montones' }, refs.mazo, refs.descarte),
      refs.chip),
    refs.registro,
    refs.banner,
    refs.acciones,
    refs.mano,
    refs.capaModal, refs.capaZoom);
  refs.mano.append(refs.manoIn);
  cont.replaceChildren(mesa);
  window.addEventListener('resize', ajustarSolape);
}

export function destruir() {
  modal?.destroy();
  modal = null; refs = null;
  window.removeEventListener('resize', ajustarSolape);
  document.body.classList.remove('sin-scroll');
}

export function actualizar(S) {
  if (!refs) return;
  const st = S.estado;
  const g = st.game;
  const yo = st.you;
  const porId = new Map(st.players.map((p) => [p.id, p]));
  ctx.yo = yo;
  ctx.jugadores = st.players;
  ctx.mano = g.hand;
  ctx.nombre = (id) => porId.get(id)?.name || '';
  ctx.avatar = (id) => porId.get(id)?.avatar || '';

  const miTurno = g.turn === yo && !g.pending;
  ultimo = { g, miTurno };

  refs.sala.textContent = T.mesa.sala(st.code);
  refs.sentido.textContent = T.mesa.sentido(g.dir);
  pintarRivales(st, g, yo);
  pintarCentro(g);
  pintarRegistro(g);
  pintarBanner(g, porId, yo, miTurno);
  pintarAcciones(g, miTurno);
  pintarMano(g, miTurno);
  pintarModal(g);
  if (zoomId) pintarZoom(g, miTurno);
  primeraVez = false;
}

// ---------------------------------------------------------------- piezas

function pintarRivales(st, g, yo) {
  const lista = st.players;
  const i = lista.findIndex((p) => p.id === yo);
  const orden = [...lista.slice(i + 1), ...lista.slice(0, Math.max(0, i))];
  const firma = JSON.stringify([orden.map((p) => [p.id, p.count, p.connected, p.name, p.avatar]), g.turn]);
  if (firma === ultimaFirmaRivales) return;
  ultimaFirmaRivales = firma;
  refs.rivales.replaceChildren(...orden.map((p) =>
    h('div', { class: `rival${g.turn === p.id ? ' turno' : ''}${p.connected ? '' : ' offline'}`, 'aria-label': `${p.name}, ${T.mesa.cartas(p.count)}` },
      h('div', { class: 'rival-av' }, p.avatar),
      h('div', { class: 'rival-nombre' }, p.name),
      pilaEl(p.count),
      p.connected ? null : h('div', { class: 'rival-off' }, T.lobby.desconectado))));
}

function pintarCentro(g) {
  refs.mazo.replaceChildren(pilaEl(g.deckCount, 'pila-grande'), h('span', { class: 'rotulo' }, T.mesa.mazo));
  const arriba = g.top;
  const cambio = ultimaCartaArriba && ultimaCartaArriba !== arriba.id;
  const el = cartaEl(arriba, { clase: `carta-descarte${cambio ? ' pop' : ''}` });
  refs.descarte.replaceChildren(h('div', { class: 'sombra-descarte' }), el, h('span', { class: 'rotulo' }, T.mesa.descarte));
  ultimaCartaArriba = arriba.id;

  const c = g.activeColor;
  const t = TEMA[c];
  const clima = g.activeFromClima ? CLIMA[c] : null;
  refs.chip.replaceChildren(
    h('span', { class: 'rotulo' }, T.mesa.colorActivo),
    h('span', { class: `chip chip-${c} chip-grande` },
      clima ? h('span', { class: 'chip-ico' }, clima.icono) : null,
      clima ? `${clima.nombre} · ${t.nombre}` : t.nombre));
}

function pintarRegistro(g) {
  const nuevos = g.log.filter((e) => e.i > ultimoEvento);
  if (!nuevos.length && refs.registro.childElementCount) return;
  const ultimos = g.log.slice(-3);
  refs.registro.replaceChildren(...ultimos.map((e) => h('div', { class: `ev${e.i > ultimoEvento && ultimoEvento ? ' nuevo' : ''}` }, evento(e))));
  ultimoEvento = g.log.length ? g.log[g.log.length - 1].i : 0;
}

function pintarBanner(g, porId, yo, miTurno) {
  let texto;
  let clase = '';
  if (g.pending) texto = T.mesa.turnoDe(porId.get(g.pending.by)?.name || '');
  else if (g.turn === yo) { texto = g.drawn ? T.mesa.robadaPuedes : T.mesa.tuTurno; clase = 'mio'; }
  else texto = T.mesa.turnoDe(porId.get(g.turn)?.name || '');
  refs.banner.className = `banner-turno ${clase}`;
  refs.banner.textContent = texto;
  refs.banner.dataset.miTurno = miTurno ? '1' : '0';
}

function pintarAcciones(g, miTurno) {
  const sinPuedo = !miTurno;
  const hijos = [];
  if (g.drawn) {
    hijos.push(h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => accion({ a: 'pass' }) }, T.botones.pasarTurno));
  } else {
    hijos.push(h('button', {
      type: 'button', class: 'btn btn-primario', disabled: sinPuedo,
      onclick: () => accion({ a: 'draw' })
    }, T.botones.robar));
  }
  refs.acciones.replaceChildren(...hijos);
}

function pintarMano(g, miTurno) {
  const jugables = new Set(g.playable);
  const cartas = ordenarMano(g.hand);
  const ids = new Set(cartas.map((c) => c.id));
  for (const [id, el] of manoEls) if (!ids.has(id)) { el.remove(); manoEls.delete(id); }
  cartas.forEach((c, i) => {
    let el = manoEls.get(c.id);
    if (!el) {
      el = cartaEl(c, { clase: 'carta-mano entra', etiqueta: true });
      el.setAttribute('role', 'listitem');
      el.setAttribute('tabindex', '0');
      el.style.animationDelay = primeraVez ? `${i * 90}ms` : '0ms';
      el.addEventListener('animationend', () => el.classList.remove('entra'), { once: true });
      el.addEventListener('click', () => abrirZoom(c.id));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirZoom(c.id); } });
      manoEls.set(c.id, el);
    }
    if (refs.manoIn.children[i] !== el) refs.manoIn.insertBefore(el, refs.manoIn.children[i] || null);
    el.classList.toggle('jugable', miTurno && jugables.has(c.id));
    el.classList.toggle('apagada', miTurno && !jugables.has(c.id));
  });
  ajustarSolape();
}

// Cuántas cartas se traslapan: nada si caben, lo justo si no (el resto se desliza con el dedo).
function ajustarSolape() {
  if (!refs) return;
  const n = manoEls.size;
  const primera = refs.manoIn.firstElementChild;
  if (n < 2 || !primera) return;
  const w = primera.offsetWidth || 90;
  const disponible = refs.mano.clientWidth - 36;
  let solape = (n * w <= disponible) ? 8 : (n * w - disponible) / (n - 1);
  solape = Math.max(8, Math.min(solape, w * 0.5));
  refs.manoIn.style.setProperty('--solape', `${solape.toFixed(1)}px`);
}

// ---------------------------------------------------------------- zoom

let ultimo = null; // { g, miTurno } del último estado, para pintar el zoom al instante

function abrirZoom(id) {
  if (!refs || modal || !ultimo) return;
  zoomId = id;
  refs.capaZoom.hidden = false;
  document.body.classList.add('sin-scroll');
  pintarZoom(ultimo.g, ultimo.miTurno);
}
function cerrarZoom() {
  zoomId = null;
  if (!refs) return;
  refs.capaZoom.hidden = true;
  refs.capaZoom.replaceChildren();
  document.body.classList.remove('sin-scroll');
}

function pintarZoom(g, miTurno) {
  const c = g.hand.find((x) => x.id === zoomId);
  if (!c || g.pending) { cerrarZoom(); return; }
  const info = infoCarta(c);
  const puede = miTurno && g.playable.includes(c.id);
  const motivo = !miTurno ? T.mesa.noTurno : (puede ? T.zoom.jugable : (g.drawn ? T.mesa.robadaPuedes : T.mesa.noJugable));
  refs.capaZoom.replaceChildren(h('div', { class: 'zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': info.nombre },
    h('img', { class: 'zoom-img', src: imgUrl(c), alt: info.nombre, draggable: 'false' }),
    h('div', { class: 'zoom-texto' },
      h('div', { class: 'zoom-titulo' }, info.titulo === info.nombre ? info.nombre : info.nombre,
        info.color ? chipColor(info.color) : h('span', { class: 'chip chip-clima' }, 'Comodín')),
      info.frase ? h('p', { class: 'zoom-frase' }, info.frase) : null,
      h('p', { class: 'zoom-linea' }, info.linea),
      h('p', { class: `zoom-motivo${puede ? ' ok' : ''}` }, motivo)),
    h('div', { class: 'acciones-modal' },
      h('button', {
        type: 'button', class: 'btn btn-primario', disabled: !puede,
        onclick: () => { const id = c.id; cerrarZoom(); accion({ a: 'play', cardId: id }); }
      }, T.botones.jugarCarta),
      h('button', { type: 'button', class: 'btn btn-secundario', onclick: cerrarZoom }, T.botones.cerrar))));
}

// ---------------------------------------------------------------- modales de efecto

function cerrarModal() {
  if (!modal) return;
  modal.destroy();
  modal = null;
  refs.capaModal.classList.remove('on');
  refs.capaModal.replaceChildren();
}

function pintarModal(g) {
  const p = g.pending;
  if (!p) { cerrarModal(); return; }
  if (zoomId) cerrarZoom();
  if (modal && modal.key === p.key) { modal.update(p, ctx); return; }
  const mismoTipo = modal && modal.tipo === p.kind;
  modal?.destroy();
  modal = crearModal(p, ctx);
  modal.tipo = p.kind;
  if (mismoTipo) modal.el.classList.add('sin-anim');
  refs.capaModal.replaceChildren(modal.el);
  refs.capaModal.classList.add('on');
}

export { toast };
