// Carga bajo demanda de lo que se compra en la tienda y lo adapta al motor: mallas con el esqueleto del juego, texturas, clips y escenarios. Un partido solo descarga lo equipado.
import { parseGLB } from './glb.js';
import { buildClips, measure, zurdea, repartePeso, HUESOS, GIROS } from './anim.js';
import { invert } from './render.js';
import { M, V } from './mates.js';
import { producto } from './catalogo.js';
import { TIRAS } from './mandos.js';
import { ESPECIALES } from './especiales.js';
const RUTA = 'assets/tienda/';
const trae = async (u, como) => { const r = await fetch(RUTA + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[como](); }, foto = (n, d = 'texturas') => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `${RUTA}${d}/${n}.webp`; });
/** luz de cada estadio: horizonte, cenit, suelo, color del sol, estrellas y corte del césped (0 franjas, 1 ajedrez, 2 rombos, 3 anillos) */
export const TEMAS = {
  volcan: { h: [.95, .30, .10], c: [.10, .025, .05], s: [.032, .024, .022], l: [1.06, .86, .72], e: .25, g: 3 }, orbital: { h: [.10, .06, .34], c: [.004, .004, .030], s: [.012, .015, .050], l: [.86, .90, 1.06], e: 1, g: 3 },
  catedral: { h: [.72, .80, .88], c: [.20, .38, .66], s: [.085, .150, .040], l: [1.02, .98, .92], e: 0, g: 1 }, nova: { h: [.10, .13, .30], c: [.008, .012, .040], s: [.040, .046, .060], l: [.92, .97, 1.08], e: .6, g: 2 }, puerto: { h: [1.0, .66, .42], c: [.13, .34, .66], s: [.36, .27, .16], l: [1.12, .97, .78], e: 0, g: 0 },
  palacio: { h: [.98, .72, .44], c: [.16, .36, .72], s: [.42, .31, .17], l: [1.08, .98, .84], e: 0, g: 2 }, glaciar: { h: [.66, .86, .98], c: [.07, .24, .56], s: [.62, .74, .84], l: [.96, 1.0, 1.06], e: .15, g: 0 }
};
export class Equipo {
  constructor(RX, skin, clips) { this.RX = RX; this.skin = skin; this.clips = clips; this.r = new Map(); }
  /** recurso de un producto, cargado una sola vez */
  pide(id) { let q = this.r.get(id); if (!q) { q = { id }; q.p = this.carga(producto(id)).then(d => { q.d = d; return d; }); q.p.catch(() => this.r.delete(id)); this.r.set(id, q); } return q.p; }
  ya(id) { const q = this.r.get(id); return q && q.d || null; }
  async mapas(n) { const [c, r, m] = await Promise.all([foto(n + '_c'), foto(n + '_n'), foto(n + '_m')]), t = (i, srgb) => this.RX.texture(i, { srgb, repeat: true }); return [t(c, true), t(r, false), t(m, false)]; }
  async carga(p) {
    const { cat, clave, id } = p, RX = this.RX;
    if (cat === 'balon') { const [g, tex] = await Promise.all([trae(`modelos/${id}.glb`, 'arrayBuffer').then(parseGLB), this.mapas(id)]); return { malla: RX.mesh(g.meshes[0]), tex }; }
    if (cat === 'guante' || cat === 'bota' || cat === 'acc') { const [g, tex] = await Promise.all([trae(`modelos/${id}.glb`, 'arrayBuffer').then(parseGLB), this.mapas(id)]); return { g, tex, en: new Map() }; }
    if (cat === 'kit') { const [c, m] = await Promise.all([foto(id + '_c'), foto(id + '_m')]); return { tex: [RX.texture(c), RX.texture(m, { srgb: false })] }; }
    if (cat === 'efecto') return { tex: [RX.texture(await foto('destello_' + clave))] };
    if (cat === 'estadio') { const gente = clave === 'nova', [g, b, h] = await Promise.all([trae(`modelos/${id}.glb`, 'arrayBuffer').then(parseGLB), gente && trae(`modelos/${id}.bin`, 'arrayBuffer'), gente && foto('hinchas')]), e = { mallas: g.meshes.map(RX.mesh), tex: [], tema: TEMAS[clave] }; if (gente) { const t = RX.texture(h), o = RX.hinchada(b); e.hinchas = { ...o, tex: t }; e.tex = [t]; e.suelta = o; } return e; }          // solo Arena Nova tiene tribunas con público
    if (cat === 'fest') { if (!this.clips[id]) { const f = `modelos/${p.archivo || 'celebraciones'}`, [g, meta] = await Promise.all([trae(f + '.glb', 'arrayBuffer').then(parseGLB), trae(f + '.json', 'json')]); if (!this.clips[id]) { const C = buildClips(g, meta, this.skin); measure(this.skin, C); delete C.carrera; Object.assign(this.clips, C); } } return { clip: id }; }
    if (p.sitio === 'patada') { const clip = id === 'patada_corta' ? 'corta' : id, hay = clip + '_penal'; if (!this.clips[hay]) { const [g, meta] = await Promise.all([trae(`modelos/${id}.glb`, 'arrayBuffer').then(parseGLB), trae(`modelos/${id}.json`, 'json')]); if (!this.clips[hay]) { const C = buildClips(g, meta, this.skin); measure(this.skin, C); delete C.carrera; if (C[clip].pie === 'l') Object.assign(C, zurdea(this.skin, this.clips)); Object.assign(this.clips, C); } } return { clip }; }
    if (cat === 'atajada') { const { clip } = ESPECIALES[clave]; if (!this.clips[clip]) { const [g, meta] = await Promise.all([trae('modelos/especiales.glb', 'arrayBuffer').then(parseGLB), trae('modelos/especiales.json', 'json')]); if (!this.clips[clip]) { const C = buildClips(g, meta, this.skin); measure(this.skin, C); delete C.carrera; Object.assign(this.clips, C); } } return { clip, clave }; }
    if (cat === 'mandos') return { clave, img: await Promise.all(TIRAS.map(async t => { const i = await foto(`${clave}_${t}`, 'mandos'); if (i.decode) await i.decode().catch(() => {}); return i; })) };          // se guardan las imágenes para que el navegador no las suelte en mitad del partido
    return {};          // los marcos de carta se dibujan en cartaUI.js: no descargan nada
  }
  /** mallas de una prenda ajustadas al esqueleto de un arquero: cada punto conserva su sitio respecto a los huesos */
  prenda(id, model) {
    const d = this.ya(id); if (!d || !d.g) return null; let q = d.en.get(model.id); if (q) return q; const { g } = d, S = model.skin, ix = g.skin.names.map(n => S.names.indexOf(n)), T = g.skin.names.map((_, j) => M.mul(invert(S.ibm.subarray(ix[j] * 16, ix[j] * 16 + 16)), g.skin.ibm.subarray(j * 16, j * 16 + 16)));
    const meshes = g.meshes.map(m => {
      const n = m.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), joi = new Uint8Array(n * 4);
      for (let v = 0; v < n; v++) { const p = [0, 0, 0], q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = m.wei[v * 4 + k], j = m.joi[v * 4 + k]; joi[v * 4 + k] = ix[j]; if (!w) continue; const A = T[j]; for (let i = 0; i < 3; i++) { p[i] += w * (A[i] * m.pos[v * 3] + A[4 + i] * m.pos[v * 3 + 1] + A[8 + i] * m.pos[v * 3 + 2] + A[12 + i]); q[i] += w * (A[i] * m.nor[v * 3] + A[4 + i] * m.nor[v * 3 + 1] + A[8 + i] * m.nor[v * 3 + 2]); } } pos.set(p, v * 3); nor.set(q, v * 3); }
      return { ...m, pos, nor, joi, wei: m.wei.slice() };
    });
    let a = [9, 9, 9], b = [-9, -9, -9]; const cen = {}; for (const s of ['l', 'r']) { a = [9, 9, 9]; b = [-9, -9, -9]; const P = meshes[0].pos; for (let i = 0; i < P.length; i += 3) if (P[i] * (s === 'l' ? 1 : -1) > 0) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], P[i + k]); b[k] = Math.max(b[k], P[i + k]); } cen[s] = { a, b, c: V.lerp(a, b, .5) }; }
    repartePeso({ skin: S, meshes }); const L = meshes.map(m => this.RX.mesh(m)), lod = L.filter(m => m.node.endsWith('_lod')); q = { parts: L.filter(m => !m.node.endsWith('_lod')), lod, tex: d.tex, cen, skin: S }; d.en.set(model.id, q); return q;
  }
  /** todo lo que lleva puesto un arquero, listo para dibujar. `ids`: productos equipados que ya cargaron */
  viste(k, ids) {
    const l = { piezas: [], corte: [9, 0], prensa: new Float32Array(8), licra: -9, manga: null }; for (const id of ids) { const p = producto(id), d = p && this.ya(id); if (!d) continue; if (p.cat === 'kit') l.kit = d.tex; else if (d.g) { const q = this.prenda(id, k.model); l.piezas.push(q); if (p.licra) l.licra = p.licra; if (p.manga) l.manga = manga(k.model.skin, ...p.manga); if (p.cat === 'guante') l.guantes = q; if (p.cat === 'bota') l.botas = q; if (p.corte || p.prensa) { const s = k.model.skin, h = s.names.indexOf('head') * 16, I = invert(s.ibm.subarray(h, h + 16)); if (p.corte) l.corte = [I[13] + p.corte[0] - p.corte[1] * I[14], p.corte[1]]; else l.prensa.set([I[13] + p.prensa[0] + p.prensa[2] * I[14], ...p.prensa.slice(1)], p.sitio === 'cara' ? 4 : 0); } } }
    return l;
  }
  /** libera lo que no está puesto ni a la vista */
  poda(vivos, modelo) { for (const [id, q] of this.r) { if (!q.d) continue; if (vivos.has(id)) { if (q.d.en) for (const [k, e] of q.d.en) if (k !== modelo) { this.RX.suelta([...e.parts, ...e.lod], []); q.d.en.delete(k); } continue; } const d = q.d, m = []; if (d.suelta) m.push(d.suelta); if (d.malla) m.push(d.malla); if (d.mallas) m.push(...d.mallas); if (d.en) for (const e of d.en.values()) m.push(...e.parts, ...e.lod); this.RX.suelta(m, d.tex || []); this.r.delete(id); } }
}
/** planos que limitan la manga interior teñida, en fracción del brazo de hombro a mano (igual que `armu` en blender/pinturas.py, donde se pinta el borde de la manga corta) */
function manga(s, t0, t1) { const P = n => { const h = s.names.indexOf(n) * 16, I = invert(s.ibm.subarray(h, h + 16)); return [Math.abs(I[12]), I[13]]; }, a = P('upperarm_l'), c = P('hand_l'), d = [c[0] - a[0], c[1] - a[1], 0], e = t => [...d, d[0] * (a[0] + d[0] * t) + d[1] * (a[1] + d[1] * t)]; return new Float32Array([...e(t0), ...e(t1)]); }
/** matrices para enseñar una prenda sola: cada lado se gira por su cuenta. `m(s)` devuelve la matriz del lado 'l', 'r' o '' */
export function sueltas(skin, m, out) { const lado = n => /_l$/.test(n) ? 'l' : /_r$/.test(n) ? 'r' : '', C = { l: m('l'), r: m('r'), '': m('') }; for (let i = 0; i < HUESOS; i++) { const A = C[i < skin.names.length ? lado(skin.names[i]) : GIROS[i - skin.names.length].s]; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[i * 12 + r * 4 + c] = A[c * 4 + r]; } return out; }
