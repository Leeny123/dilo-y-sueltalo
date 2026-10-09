// Datos anónimos en archivos .jsonl (una línea JSON por registro). Sin IP, sin apodos, sin textos escritos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.DATA_DIR || path.join(raiz, 'data');

export function appendJsonl(nombre, obj) {
  const linea = JSON.stringify(obj);
  console.log(`[${nombre}] ${linea}`); // también va al log del hosting, por si el disco es efímero
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(path.join(DATA_DIR, `${nombre}.jsonl`), linea + '\n');
  } catch (e) {
    console.error('No se pudo guardar', nombre, e.message);
  }
}

export function readJsonl(nombre) {
  try { return fs.readFileSync(path.join(DATA_DIR, `${nombre}.jsonl`), 'utf8'); } catch { return ''; }
}
