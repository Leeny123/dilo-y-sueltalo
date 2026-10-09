import { h } from './dom.js';
import { TEMA } from './textos.js';

const RAIZ = '/img/';
export const ORDEN_COLOR = ['lima', 'oliva', 'granate', 'rojo'];
const ORDEN_TIPO = { duo: 1, pausa: 1, consejo: 1, pide: 1, dilo: 2, num: 3, clima: 0 };

export const LOGO = `${RAIZ}logo.webp`;
export const REVERSO_NEUTRO = `${RAIZ}cards/reverso/neutro.webp`;
export const reversoColor = (color) => `${RAIZ}cards/reverso/${color}.webp`;

export function ruta(c) {
  switch (c.type) {
    case 'num': return `cards/num/${c.color}-${c.n}`;
    case 'dilo': return `cards/dilo/${c.color}-${c.v}`;
    case 'clima': return 'cards/clima/clima';
    default: return `cards/special/${c.type}-${c.v}`;
  }
}
export const imgUrl = (c) => `${RAIZ}${ruta(c)}.webp`;
export const imgPorRuta = (r) => `${RAIZ}${r}.webp`;

export function ordenarMano(cartas) {
  return [...cartas].sort((a, b) => {
    const ca = a.color ? ORDEN_COLOR.indexOf(a.color) : -1;
    const cb = b.color ? ORDEN_COLOR.indexOf(b.color) : -1;
    if (ca !== cb) return ca - cb;
    if (ORDEN_TIPO[a.type] !== ORDEN_TIPO[b.type]) return ORDEN_TIPO[a.type] - ORDEN_TIPO[b.type];
    if (a.type === 'num' && a.n !== b.n) return a.n - b.n;
    return a.id.localeCompare(b.id);
  });
}

const ETIQUETA = { duo: 'Dúo', pausa: 'Pausa', consejo: 'Consejo', pide: 'Pide', dilo: 'Dilo', clima: '☀⛈' };

export function cartaEl(c, { clase = '', alt, etiqueta = false } = {}) {
  const t = c.color ? TEMA[c.color].nombre : 'Comodín';
  const nombre = alt || (c.type === 'num' ? `${c.n} de ${t}` : `${c.type} ${t}`);
  return h('div', { class: `carta ${clase}`, dataset: { id: c.id } },
    h('img', { src: imgUrl(c), alt: nombre, draggable: 'false', decoding: 'async' }),
    etiqueta ? h('span', { class: `etq etq-${c.type}`, 'aria-hidden': 'true' }, c.type === 'num' ? String(c.n) : ETIQUETA[c.type]) : null);
}

export function pilaEl(n, clase = '') {
  return h('div', { class: `pila ${clase}` },
    h('img', { src: REVERSO_NEUTRO, alt: '', draggable: 'false' }),
    h('span', { class: 'pila-n' }, String(n)));
}

export function chipColor(color, { grande = false } = {}) {
  const t = TEMA[color];
  return h('span', { class: `chip chip-${color}${grande ? ' chip-grande' : ''}` }, t.nombre);
}

// Todas las imágenes que usa el juego (para la precarga).
export function todasLasImagenes() {
  const rutas = [LOGO, REVERSO_NEUTRO];
  for (const color of ORDEN_COLOR) {
    rutas.push(reversoColor(color));
    for (let n = 1; n <= 7; n++) rutas.push(imgUrl({ type: 'num', color, n }));
    for (const v of ['a', 'b']) rutas.push(imgUrl({ type: 'dilo', color, v }));
  }
  for (const t of ['duo', 'pausa', 'consejo', 'pide']) for (const v of ['a', 'b']) rutas.push(imgUrl({ type: t, v }));
  rutas.push(imgUrl({ type: 'clima' }));
  return rutas;
}

// Precarga con progreso. Nunca bloquea para siempre: si una imagen falla, sigue.
export function precargar(onProgreso) {
  const lista = todasLasImagenes();
  let listas = 0;
  return new Promise((resolve) => {
    let fin = false;
    const termina = () => { if (!fin) { fin = true; resolve(); } };
    const tope = setTimeout(termina, 25000); // conexión muy lenta: entra igual
    for (const src of lista) {
      const im = new Image();
      const listo = () => { listas++; onProgreso?.(listas / lista.length); if (listas >= lista.length) { clearTimeout(tope); termina(); } };
      im.onload = listo; im.onerror = listo;
      im.src = src;
    }
  });
}
