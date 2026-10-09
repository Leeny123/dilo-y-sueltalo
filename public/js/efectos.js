// Ventanas (modales) de cada efecto. Cada constructor devuelve { el, update(pend, ctx), destroy() }.
import { h } from './dom.js';
import { T, TEMA, CLIMA, CARTAS } from './textos.js';
import { cartaEl, imgUrl, ordenarMano, chipColor } from './cards.js';

// ctx = { yo, jugadores:[{id,name,avatar,bot,connected}], mano:[cartas], accion(a), nombre(id), avatar(id) }

const BOTON = (texto, clase, onclick, extra = {}) => h('button', { type: 'button', class: `btn ${clase}`, onclick, ...extra }, texto);

function espera(texto) {
  return h('div', { class: 'espera' }, h('span', { class: 'puntos', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('p', null, texto));
}

function notaPaso() { return h('p', { class: 'nota' }, T.ayuda.pasoNota); }

function cartaDelEfecto(p) {
  if (p.kind === 'dilo') return { type: 'dilo', color: p.color, v: p.v };
  if (p.kind === 'clima') return { type: 'clima' };
  return { type: p.kind, v: p.v };
}

function colorDelEfecto(p) {
  if (p.kind === 'dilo') return p.color;
  if (p.kind === 'clima') return null;
  return { duo: 'lima', pausa: 'oliva', consejo: 'granate', pide: 'rojo' }[p.kind];
}

function tituloDelEfecto(p) {
  return { duo: T.duo.titulo, pausa: T.pausa.titulo, consejo: T.consejo.titulo, pide: T.pide.titulo, dilo: T.dilo.titulo, clima: T.clima.titulo }[p.kind];
}

function frase(p) {
  if (p.kind === 'dilo') return CARTAS.dilo[p.color][p.v];
  return CARTAS[p.kind]?.[p.v] || '';
}

// Selector de cartas de la mano (para soltar). onChange(selIds)
function selectorMano({ cartas, max = 1, onChange, filtro }) {
  const sel = new Set();
  const grid = h('div', { class: 'grid-mano' });
  const lista = ordenarMano(cartas).filter((c) => !filtro || filtro(c));
  for (const c of lista) {
    const el = cartaEl(c, { clase: 'carta-mini' });
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    const alternar = () => {
      if (sel.has(c.id)) sel.delete(c.id);
      else {
        if (max === 1) { sel.clear(); grid.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); }
        if (sel.size >= max) return;
        sel.add(c.id);
      }
      el.classList.toggle('sel', sel.has(c.id));
      onChange([...sel]);
    };
    el.addEventListener('click', alternar);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } });
    grid.appendChild(el);
  }
  return { el: grid, vacio: lista.length === 0 };
}

function pickerSoltar(ctx, titulo) {
  let elegida = null;
  const boton = BOTON('Soltar esta carta', 'btn-primario', () => { if (elegida) ctx.accion({ a: 'drop', cardId: elegida }); }, { disabled: true });
  const { el } = selectorMano({
    cartas: ctx.mano, max: 1,
    onChange: (ids) => { elegida = ids[0] || null; boton.disabled = !elegida; }
  });
  return [h('p', { class: 'instruccion' }, titulo || T.duo.elegirSoltar), el, h('div', { class: 'acciones-modal' }, boton)];
}

function nombres(lista) {
  if (lista.length <= 1) return lista[0] || '';
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
}

function esperandoSoltar(p) {
  return espera(T.duo.esperaSoltar(nombres(p.waitingDrops.map((x) => x.name))));
}

// Barra de cuenta regresiva local (usa los ms que quedan al recibir el estado)
function cuenta(left) {
  const total = Math.max(1, left);
  const fin = performance.now() + left;
  const barra = h('div', { class: 'barra-tiempo' }, h('i'));
  const num = h('span', { class: 'tiempo-num' });
  const tick = () => {
    const resta = Math.max(0, fin - performance.now());
    barra.firstChild.style.width = `${(resta / total) * 100}%`;
    num.textContent = T.pide.tiempo(Math.ceil(resta / 1000));
  };
  tick();
  const id = setInterval(tick, 200);
  return { el: h('div', { class: 'cuenta' }, barra, num), stop: () => clearInterval(id) };
}

// ---------------------------------------------------------------- constructores por tipo

function duo(p, ctx) {
  const cuerpo = h('div');
  const pintar = (pe) => {
    cuerpo.replaceChildren();
    const actor = pe.by === ctx.yo;
    if (pe.stage === 'pick') {
      if (!actor) return cuerpo.append(espera(T.duo.eligiendo(pe.byName)));
      cuerpo.append(
        h('p', { class: 'frase' }, frase(pe)),
        h('p', { class: 'instruccion' }, T.duo.elige),
        h('div', { class: 'lista-jugadores' }, ctx.jugadores.filter((j) => j.id !== ctx.yo).map((j) =>
          BOTON([h('span', { class: 'av' }, j.avatar), j.name], 'btn-jugador', () => ctx.accion({ a: 'duo_pick', target: j.id }))))
      );
    } else if (pe.stage === 'say') {
      cuerpo.append(
        h('p', { class: 'etiqueta' }, T.duo.entre(pe.byName, pe.partnerName)),
        h('p', { class: 'frase' }, frase(pe)),
        h('p', { class: 'instruccion' }, T.duo.dilo)
      );
      if (actor) {
        cuerpo.append(
          h('div', { class: 'acciones-modal' },
            BOTON(T.botones.yaLoDije, 'btn-primario', () => ctx.accion({ a: 'dije' })),
            BOTON(T.botones.paso, 'btn-paso', () => ctx.accion({ a: 'paso' }))),
          notaPaso());
      } else cuerpo.append(espera(T.duo.escuchan(pe.byName, pe.partnerName)));
    } else if (pe.myDrops > 0) cuerpo.append(...pickerSoltar(ctx));
    else cuerpo.append(h('p', { class: 'etiqueta' }, T.duo.sueltan), esperandoSoltar(pe));
  };
  pintar(p);
  return { el: cuerpo, update: pintar };
}

function pausa(p, ctx) {
  const dur = p.dur;
  const esA = p.v === 'a';
  const circulo = h('div', { class: 'respira', 'aria-hidden': 'true' });
  const fraseFase = h('p', { class: 'fase-txt', 'aria-live': 'polite' });
  circulo.style.setProperty('--dur', esA ? '4s' : '5s');
  const resto = h('p', { class: 'resto' });
  const boton = BOTON(T.botones.listo, 'btn-primario', () => ctx.accion({ a: 'ready' }), { disabled: true });
  const estado = h('p', { class: 'etiqueta' });
  const inicio = performance.now();
  let listo = false;
  let ya = false;

  const tick = () => {
    const t = (performance.now() - inicio) / 1000;
    const fin = t >= dur;
    const largo = esA ? 4 : 5;
    const fase = Math.min(Math.floor(t / largo), esA ? 5 : 1);
    const inhalando = esA ? fase % 2 === 0 : fase === 1;
    circulo.style.transform = esA ? `scale(${inhalando ? 1.55 : 0.8})` : `scale(${fase === 0 ? 0.65 : 1.45})`;
    circulo.classList.toggle('tenso', !esA && fase === 0 && !fin);
    fraseFase.textContent = fin ? '¡Muy bien! 💛' : esA ? (inhalando ? T.pausa.inhala : T.pausa.exhala) : (fase === 0 ? T.pausa.aprieta : T.pausa.suelta);
    resto.textContent = fin ? '' : T.pausa.listoEn(Math.ceil(dur - t));
    if (fin && !listo) { listo = true; boton.disabled = ya; }
  };
  tick();
  const id = setInterval(tick, 250);

  const pintarEstado = (pe) => {
    ya = pe.myReady;
    boton.disabled = !listo || ya;
    estado.textContent = ya ? T.pausa.esperando(pe.ready, pe.total) : T.pausa.descansa;
  };
  pintarEstado(p);

  const el = h('div', null,
    h('p', { class: 'frase' }, frase(p)),
    circulo, fraseFase, resto,
    h('div', { class: 'acciones-modal' }, boton),
    estado);
  return { el, update: pintarEstado, destroy: () => clearInterval(id) };
}

function consejo(p, ctx) {
  const contador = h('p', { class: 'contador' });
  const boton = BOTON(T.botones.mePasa, 'btn-primario btn-mano', () => ctx.accion({ a: 'me_pasa' }));
  const seguir = h('div');
  const pintar = (pe) => {
    contador.textContent = T.consejo.levantaron(pe.raisedCount);
    boton.disabled = pe.myRaised;
    boton.textContent = pe.myRaised ? T.consejo.levantaste : T.botones.mePasa;
    seguir.replaceChildren(pe.by === ctx.yo
      ? BOTON(T.botones.seguir, 'btn-secundario', () => ctx.accion({ a: 'seguir' }))
      : h('p', { class: 'nota' }, T.consejo.esperaSeguir(pe.byName)));
  };
  pintar(p);
  const el = h('div', null,
    h('p', { class: 'frase frase-grande' }, frase(p)),
    h('p', { class: 'instruccion' }, T.consejo.pregunta),
    h('div', { class: 'acciones-modal' }, boton),
    contador,
    h('p', { class: 'pie' }, T.consejo.pie),
    h('p', { class: 'nota' }, T.consejo.cambiaSentido),
    seguir);
  return { el, update: pintar };
}

function pide(p, ctx) {
  const cuerpo = h('div');
  let cd = null;
  const parar = () => { cd?.stop(); cd = null; };
  const pintar = (pe) => {
    parar();
    cuerpo.replaceChildren();
    const actor = pe.by === ctx.yo;
    if (pe.stage === 'ask') {
      if (!actor) return cuerpo.append(espera(T.pide.eligiendo(pe.byName)));
      const caja = h('textarea', { class: 'campo', rows: '2', maxlength: '80', placeholder: T.pide.placeholder, 'aria-label': T.pide.placeholder });
      cuerpo.append(
        h('p', { class: 'frase' }, frase(pe)),
        h('p', { class: 'instruccion' }, T.pide.fijo),
        caja,
        h('p', { class: 'nota' }, T.pide.ayudaTexto),
        h('div', { class: 'acciones-modal' },
          BOTON(T.pide.yaPedi, 'btn-primario', () => ctx.accion({ a: 'dije', text: caja.value })),
          BOTON(T.botones.paso, 'btn-paso', () => ctx.accion({ a: 'paso' }))),
        notaPaso());
    } else if (pe.stage === 'window') {
      cd = cuenta(pe.left);
      cuerpo.append(
        h('p', { class: 'etiqueta' }, T.pide.pidio(pe.byName)),
        pe.text ? h('p', { class: 'frase' }, `«${pe.text}»`) : h('p', { class: 'frase' }, frase(pe)),
        cd.el);
      if (actor) cuerpo.append(espera(T.pide.esperandoAyuda));
      else {
        cuerpo.append(
          h('p', { class: 'instruccion' }, T.pide.ventana(pe.byName)),
          h('div', { class: 'acciones-modal' }, BOTON(T.botones.yoTeAyudo, 'btn-primario btn-grande', () => ctx.accion({ a: 'ayudo' }))));
      }
    } else if (pe.myDrops > 0) {
      cuerpo.append(h('p', { class: 'etiqueta' }, T.pide.ayudoTomaste(pe.byName)), ...pickerSoltar(ctx));
    } else {
      cuerpo.append(h('p', { class: 'frase' }, T.pide.ayudoElla(pe.helperName || '', pe.byName)), esperandoSoltar(pe));
    }
  };
  pintar(p);
  // En 'ask' (con texto escrito) y 'window' (con cuenta regresiva) no se repinta: solo cuando se suelta carta.
  return { el: cuerpo, update: (pe) => { if (pe.stage === 'drop') pintar(pe); }, destroy: parar };
}

function dilo(p, ctx) {
  const cuerpo = h('div');
  let modo = null; // null | 'soltar' | 'compartir'
  const tema = TEMA[p.color].nombre;
  const nombreColor = tema;

  const eligibles = () => ctx.mano.filter((c) => c.color === p.color);

  const pintar = (pe) => {
    cuerpo.replaceChildren();
    const actor = pe.by === ctx.yo;

    if (pe.stage === 'say') {
      cuerpo.append(h('p', { class: 'frase frase-grande' }, frase(pe)), h('p', { class: 'instruccion' }, T.dilo.dilo));
      if (actor) {
        cuerpo.append(
          h('div', { class: 'acciones-modal' },
            BOTON(T.botones.yaLoDije, 'btn-primario', () => ctx.accion({ a: 'dije' })),
            BOTON(T.botones.paso, 'btn-paso', () => ctx.accion({ a: 'paso' }))),
          notaPaso());
      } else cuerpo.append(espera(T.esperando(pe.byName)));
      return;
    }

    if (pe.stage === 'choose') {
      if (!actor) return cuerpo.append(h('p', { class: 'frase' }, frase(pe)), espera(T.esperando(pe.byName)));
      if (!modo) {
        cuerpo.append(
          h('p', { class: 'instruccion' }, T.dilo.eligeOpcion),
          h('div', { class: 'opciones' },
            BOTON([h('strong', null, T.dilo.soltar), h('span', null, T.dilo.soltarAyuda(nombreColor))], 'btn-opcion', () => { modo = 'soltar'; pintar(pe); }),
            BOTON([h('strong', null, T.dilo.compartir), h('span', null, T.dilo.compartirAyuda(nombreColor))], 'btn-opcion', () => { modo = 'compartir'; pintar(pe); })));
        return;
      }
      const volver = BOTON(T.botones.anterior, 'btn-texto', () => { modo = null; pintar(pe); });
      if (modo === 'soltar') {
        let sel = [];
        const ok = BOTON(T.dilo.soltarN(0), 'btn-primario', () => ctx.accion({ a: 'dilo_soltar', cardIds: sel }));
        const { el, vacio } = selectorMano({
          cartas: eligibles(), max: 3, filtro: null,
          onChange: (ids) => { sel = ids; ok.textContent = T.dilo.soltarN(ids.length); }
        });
        cuerpo.append(h('p', { class: 'instruccion' }, vacio ? T.dilo.sinCartas : T.dilo.tocaCartas), el, h('div', { class: 'acciones-modal' }, ok, volver));
      } else {
        const asign = new Map(); // cardId -> jugadorId
        const ok = BOTON(T.dilo.compartirN(1), 'btn-primario', () => ctx.accion({ a: 'dilo_compartir', gifts: [...asign].map(([cardId, to]) => ({ cardId, to })) }), { disabled: true });
        const lista = h('div', { class: 'lista-compartir' });
        const cartas = ordenarMano(eligibles());
        const refrescar = () => {
          ok.disabled = asign.size === 0;
          ok.textContent = T.dilo.compartirN(Math.max(1, asign.size));
          lista.querySelectorAll('.fila-comp').forEach((fila) => {
            const to = asign.get(fila.dataset.id);
            fila.classList.toggle('on', !!to);
            fila.querySelectorAll('.chip-jug').forEach((b) => b.classList.toggle('on', b.dataset.to === to));
          });
        };
        for (const c of cartas) {
          lista.append(h('div', { class: 'fila-comp', dataset: { id: c.id } },
            cartaEl(c, { clase: 'carta-mini' }),
            h('div', { class: 'chips-jug' }, ctx.jugadores.filter((j) => j.id !== ctx.yo).map((j) =>
              h('button', {
                type: 'button', class: 'chip-jug', dataset: { to: j.id },
                onclick: () => {
                  if (asign.get(c.id) === j.id) asign.delete(c.id);
                  else if (asign.has(c.id) || asign.size < 3) asign.set(c.id, j.id);
                  refrescar();
                }
              }, `${j.avatar} ${j.name}`)))));
        }
        cuerpo.append(h('p', { class: 'instruccion' }, cartas.length ? T.dilo.tocaCompartir : T.dilo.sinCartas), lista, h('div', { class: 'acciones-modal' }, ok, volver));
      }
      return;
    }

    // stage 'share'
    if (pe.myShare) {
      cuerpo.append(
        h('p', { class: 'frase frase-grande' }, T.dilo.recibe(pe.myShare.n, pe.myShare.fromName)),
        h('p', { class: 'nota' }, T.dilo.recibeAyuda),
        h('div', { class: 'acciones-modal' },
          BOTON(T.botones.yoTeAyudo, 'btn-primario btn-grande', () => ctx.accion({ a: 'ayudo' })),
          BOTON(T.botones.ahoraNo, 'btn-secundario', () => ctx.accion({ a: 'ahora_no' }))));
    } else if (pe.myDrops > 0) {
      cuerpo.append(...pickerSoltar(ctx, T.dilo.elegirPremio));
    } else {
      const falta = pe.shares.filter((x) => !x.decided).map((x) => x.toName);
      cuerpo.append(h('p', { class: 'frase' }, frase(pe)), espera(falta.length ? T.dilo.esperaRespuestasDe(nombres(falta)) : T.dilo.esperaRespuestas));
      if (pe.waitingDrops.length) cuerpo.append(esperandoSoltar(pe));
    }
  };
  pintar(p);
  return { el: cuerpo, update: (pe) => { if (pe.stage === 'share' || pe.stage === 'say') pintar(pe); } };
}

function clima(p, ctx) {
  const cuerpo = h('div');
  const pintar = (pe) => {
    cuerpo.replaceChildren();
    if (pe.by !== ctx.yo) return cuerpo.append(espera(T.clima.eligiendo(pe.byName)));
    const caja = h('input', { class: 'campo', type: 'text', maxlength: '40', placeholder: T.clima.placeholder, 'aria-label': T.clima.placeholder });
    cuerpo.append(
      h('p', { class: 'instruccion' }, T.clima.texto),
      h('div', { class: 'climas' }, ['lima', 'oliva', 'granate', 'rojo'].map((c) =>
        h('button', { type: 'button', class: `clima-op clima-${c}`, onclick: () => ctx.accion({ a: 'clima', color: c, text: caja.value }) },
          h('span', { class: 'clima-ico' }, CLIMA[c].icono),
          h('strong', null, CLIMA[c].nombre),
          h('small', null, TEMA[c].nombre)))),
      caja);
  };
  pintar(p);
  return { el: cuerpo, update: () => {} };
}

const CONSTRUCTORES = { duo, pausa, consejo, pide, dilo, clima };

export function crearModal(p, ctx) {
  const color = colorDelEfecto(p);
  const interior = CONSTRUCTORES[p.kind](p, ctx);
  const cabeza = h('div', { class: 'sheet-head' },
    h('img', { class: 'mini-carta', src: imgUrl(cartaDelEfecto(p)), alt: '', draggable: 'false' }),
    h('div', null,
      h('h2', { class: 'sheet-titulo' }, tituloDelEfecto(p)),
      color ? chipColor(color) : h('span', { class: 'chip chip-clima' }, 'Comodín')));
  const el = h('div', { class: `sheet sheet-${color || 'clima'}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': tituloDelEfecto(p) },
    cabeza, h('div', { class: 'sheet-body' }, interior.el));
  return {
    el,
    key: p.key,
    update: (pe, c) => interior.update?.(pe, c),
    destroy: () => interior.destroy?.()
  };
}
