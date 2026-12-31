// Escribe sin-internet.json: los archivos que hacen falta para jugar sin conexión (todo menos la tienda).  node herramientas/sin_internet.mjs [comprueba]
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), L = ['index.html', 'manifest.webmanifest']; let n = 0;
const anda = d => { for (const f of readdirSync(join(raiz, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const p = `${d}/${f.name}`; if (p === 'assets/tienda' || /\.(md|txt)$/.test(p)) continue; f.isDirectory() ? anda(p) : L.push(p); } };
for (const d of ['css', 'js', 'assets']) anda(d); for (const p of L) n += statSync(join(raiz, p)).size;
const mb = Math.round(n / 1e6), salida = join(raiz, 'sin-internet.json');
if (process.argv[2] === 'comprueba') { const y = JSON.parse(readFileSync(salida, 'utf8')); const falta = L.filter(x => !y.archivos.includes(x)), sobra = y.archivos.filter(x => !L.includes(x)); if (falta.length || sobra.length) { console.log('Desactualizado: ejecuta node herramientas/sin_internet.mjs', { falta, sobra }); process.exit(1); } console.log('sin-internet.json al día:', L.length, 'archivos,', mb, 'MB'); }
else { writeFileSync(salida, JSON.stringify({ mb, archivos: L }) + '\n'); console.log(L.length, 'archivos,', mb, 'MB'); }
