// Utilidades de DOM. Todo el texto se inserta con textContent: nunca se interpreta HTML de jugadores.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, val] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, val); else el.style[p] = val; }
      }
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'text') el.textContent = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  add(el, children);
  return el;
}

function add(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) add(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

export const $ = (sel, root = document) => root.querySelector(sel);

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function mount(el, ...children) { clear(el); add(el, children); return el; }

let toastTimer = null;
export function toast(msg, ms = 2600) {
  let el = $('#toast');
  if (!el) { el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// localStorage / sessionStorage con try/catch (pueden estar bloqueados)
export const almacen = {
  leer(tipo, clave, defecto = null) {
    try { const v = (tipo === 'sesion' ? sessionStorage : localStorage).getItem(clave); return v === null ? defecto : JSON.parse(v); } catch { return defecto; }
  },
  guardar(tipo, clave, valor) {
    try { (tipo === 'sesion' ? sessionStorage : localStorage).setItem(clave, JSON.stringify(valor)); } catch { /* nada */ }
  },
  borrar(tipo, clave) {
    try { (tipo === 'sesion' ? sessionStorage : localStorage).removeItem(clave); } catch { /* nada */ }
  }
};

export const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
