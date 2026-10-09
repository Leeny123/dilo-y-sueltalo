import { $, h } from './dom.js';
import { T } from './textos.js';
import { precargar } from './cards.js';
import { conectar, sesion, reintentarYa } from './net.js';
import { S, app, manejar, reunirse } from './app.js';
import * as intro from './screens/intro.js';
import * as form from './screens/form.js';
import * as sala from './screens/sala.js';
import * as mesa from './screens/mesa.js';
import * as fin from './screens/fin.js';
import { abrirHowto } from './screens/howto.js';

const raiz = $('#pantalla');
const cargaEl = $('#carga');
const barra = $('#carga-barra');
const bannerConexion = $('#banner-conexion');
const btnAyuda = $('#btn-ayuda');

const PANTALLAS = { intro, form, sala, mesa, fin };
let actual = null;

function vistaActual() {
  const e = S.estado;
  if (e) return e.phase === 'lobby' ? 'sala' : e.phase === 'playing' ? 'mesa' : 'fin';
  return S.vista === 'form' ? 'form' : 'intro';
}

function render() {
  if (!S.cargado) return;
  const v = vistaActual();
  const p = PANTALLAS[v];
  if (v !== actual) {
    PANTALLAS[actual]?.destruir?.();
    actual = v;
    document.body.dataset.vista = v;
    window.scrollTo(0, 0);
    p.montar(raiz);
    if (v === 'mesa') p.actualizar(S);
    if (v === 'sala' || v === 'fin') p.actualizar?.(S);
  } else {
    p.actualizar?.(S);
  }
  const caido = S.estado && S.conn !== 'conectado';
  bannerConexion.hidden = !caido;
}

app.render = render;

btnAyuda.textContent = T.mesa.ayudaFlotante;
btnAyuda.setAttribute('aria-label', T.mesa.ayudaTitulo);
btnAyuda.addEventListener('click', abrirHowto);
bannerConexion.append(h('span', null, T.mesa.sinConexion), h('button', { type: 'button', class: 'btn-texto', onclick: reintentarYa }, T.conexion.volver));
$('#carga-texto').textContent = T.cargando;
$('#carga-sub').textContent = T.cargandoSub;

conectar({
  onEstado: (e) => { S.conn = e; if (S.cargado) render(); },
  onAbrir: reunirse,
  onMensaje: manejar
});

// Link con ?sala=ABCD: si veníamos de otra sala, se olvida y se abre el formulario con el código puesto.
if (S.codigoInicial) {
  if (sesion.get()?.room !== S.codigoInicial) sesion.clear();
  if (!sesion.get()) { S.vista = 'form'; S.modo = 'elegir'; }
}

precargar((p) => { barra.style.width = `${Math.round(p * 100)}%`; }).then(() => {
  S.cargado = true;
  cargaEl.classList.add('listo');
  setTimeout(() => { cargaEl.hidden = true; }, 500);
  btnAyuda.hidden = false;
  render();
});
