// Confeti suave (canvas), con los colores de la marca. Se detiene solo.
const COLORES = ['#d3ef07', '#f9100c', '#ffffff', '#6f7206', '#a80404'];

export function confeti(duracionMs = 5500) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const c = document.createElement('canvas');
  c.className = 'confeti';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const ajustar = () => { c.width = innerWidth; c.height = innerHeight; };
  ajustar();
  const piezas = Array.from({ length: 70 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height * 0.6,
    w: 6 + Math.random() * 6, h: 9 + Math.random() * 8,
    vy: 1 + Math.random() * 1.6, vx: -0.6 + Math.random() * 1.2,
    r: Math.random() * Math.PI, vr: -0.05 + Math.random() * 0.1,
    color: COLORES[Math.floor(Math.random() * COLORES.length)]
  }));
  const inicio = performance.now();
  let raf = 0;
  const paso = (t) => {
    ctx.clearRect(0, 0, c.width, c.height);
    const fade = Math.max(0, 1 - Math.max(0, t - inicio - duracionMs + 1200) / 1200);
    ctx.globalAlpha = fade;
    for (const p of piezas) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t - inicio < duracionMs) raf = requestAnimationFrame(paso); else c.remove();
  };
  raf = requestAnimationFrame(paso);
  window.addEventListener('resize', ajustar);
  return () => { cancelAnimationFrame(raf); c.remove(); window.removeEventListener('resize', ajustar); };
}
