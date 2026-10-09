// Genera copias WebP livianas de assets/ en public/img/ (no modifica assets/).
// Uso: npm run img   (corre esto cada vez que la diseñadora reemplace una carta)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origen = path.join(raiz, 'assets');
const destino = path.join(raiz, 'public', 'img');

export async function optimizar({ silencioso = false } = {}) {
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { if (!silencioso) console.log('sharp no está instalado; se usan las imágenes ya generadas.'); return 0; }
  let n = 0;
  const recorrer = async (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name.startsWith('_')) continue; await recorrer(p); continue; }
      if (!e.name.toLowerCase().endsWith('.png')) continue;
      const rel = path.relative(origen, p).replace(/\.png$/i, '.webp');
      const out = path.join(destino, rel);
      if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(p).mtimeMs) continue;
      fs.mkdirSync(path.dirname(out), { recursive: true });
      let img = sharp(p);
      if (/logo\.png$/i.test(p)) img = img.resize({ width: 700 });
      else if (/reverso[\\/]neutro\.png$/i.test(p)) img = img.resize({ width: 372 });
      await img.webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(out);
      n++;
    }
  };
  await recorrer(origen);
  if (!silencioso) console.log(`Imágenes optimizadas: ${n}`);
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await optimizar();
}
