// Tiro del jugador en dos pasos: arrastrar desde el balón (dirección y potencia) y tocar el balón ampliado (punto de contacto).
import { clamp } from './mates.js';
const $ = i => document.getElementById(i);
/** segundos para elegir el contacto, giro máximo de la mira (radianes) y arrastre mínimo (px) */
export const ELIGE = 4.8, GIRO = .62, MIN = 16;
const FLECHAS = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };
export class Golpeo {
  /** api: { listo(), empieza(), cancela(), golpea(prep, toque), rumbo(dx, dy), balon(), aviso() } */
  constructor(G, api) {
    this.G = G; this.api = api; this.asa = $('asa'); this.el = $('elige'); this.bola = $('bola'); this.dedo = null;
    const A = this.asa;
    A.addEventListener('pointerdown', e => { e.preventDefault(); if (this.dedo || G.prep) return; A.setPointerCapture(e.pointerId); const B = this.api.balon(); this.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, d: [0, 0], max: clamp(innerHeight - e.clientY - 16, 36, 130) }; if (!B) return; this.intenta(); });
    A.addEventListener('pointermove', e => { const q = this.dedo; if (!q || q.id !== e.pointerId) return; q.d = [e.clientX - q.x, e.clientY - q.y]; this.mide(); });
    const fin = (e, ok) => { const q = this.dedo; if (!q || q.id !== e.pointerId) return; this.dedo = null; const p = G.prep; if (!p || p.fase !== 'apunta' || p.tecla) return; ok ? this.suelta() : this.cancela(); };
    A.addEventListener('pointerup', e => fin(e, true)); A.addEventListener('pointercancel', e => fin(e, false)); A.addEventListener('lostpointercapture', e => fin(e, false));
    this.el.addEventListener('pointerdown', e => { e.preventDefault(); const p = G.prep; if (!p || p.fase !== 'elige') return; const r = this.bola.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / R, y = -(e.clientY - r.top - R) / R; if (Math.hypot(x, y) > 1.45) return; this.toca(x, y); });
  }
  /** empieza a preparar en cuanto el arquero puede; si aún se acomoda, la orden espera mientras se mantenga el dedo */
  intenta(tecla) { const k = this.api.listo() && this.api.empieza(); if (!k) return false; this.G.prep = { fase: 'apunta', kind: k, pow: 0, dir: 0, vale: !!tecla, tecla: !!tecla, t: 0 }; this.mide(); return true; }
  mide() { const p = this.G.prep, q = this.dedo; if (!p || p.fase !== 'apunta' || p.tecla || !q) return; const l = Math.hypot(...q.d), a = l > 5 ? this.api.rumbo(-q.d[0], -q.d[1]) : null; p.vale = l >= MIN && a !== null && Math.abs(a) < 1.75; if (a !== null) p.dir = clamp(a, -GIRO, GIRO); p.pow = p.vale ? clamp((l - MIN) / (q.max - MIN), 0, 1) : 0; }
  suelta() { const p = this.G.prep; if (!p || p.fase !== 'apunta') return; if (!p.vale) { this.cancela(); return; } p.fase = 'elige'; p.t = 0; this.teclas = new Set(); this.punto = null; this.el.classList.remove('mira'); this.pinta(); }
  cancela() { this.dedo = null; this.el.classList.remove('mira'); if (this.G.prep) { this.G.prep = null; this.api.cancela(); } this.pinta(); }
  /** punto de contacto: fuera del borde cuenta como el borde */
  toca(x, y) { const p = this.G.prep; if (!p || p.fase !== 'elige') return; const l = Math.max(1, Math.hypot(x, y) / .96); this.golpe(p, [x / l, y / l], true); }
  golpe(p, toque, marca) { this.G.prep = null; this.el.classList.remove('mira'); if (marca) { const m = $('marca'); m.style.left = 50 + toque[0] * 50 + '%'; m.style.top = 50 - toque[1] * 50 + '%'; this.hecho = .28; } this.api.golpea(p, toque); this.pinta(); }
  // ---------- teclado: espacio carga, A/D giran la mira, flechas eligen el contacto ----------
  tecla(k, abajo) {
    const p = this.G.prep; if (k === ' ') { if (abajo && !p) this.intenta(true); else if (abajo && p.fase === 'elige') this.golpe(p, this.deTeclas(), true); else if (!abajo && p && p.tecla) this.suelta(); return; }
    if (!FLECHAS[k]) return; if (p && p.fase === 'elige') abajo ? this.teclas.add(k) : 0; if (abajo) (this.giro = this.giro || new Set()).add(k); else this.giro && this.giro.delete(k);
  }
  // ---------- mando: la palanca hace de dedo, un botón suelta y otro toque golpea ----------
  /** palanca derecha: hacia atrás apunta y carga, igual que arrastrar; al volver al centro cancela */
  palanca(x, y) {
    const l = Math.hypot(x, y), q = this.dedo, p = this.G.prep; if (q && q.id !== 'mando') return; if (l < .12) { if (q) { this.dedo = null; if (p && p.fase === 'apunta' && !p.tecla) this.cancela(); } return; }
    if (!q && p) return; const max = 130, r = MIN + .5 + clamp((l - .12) / .8, 0, 1) * (max - MIN); this.dedo = { id: 'mando', max, d: [x / l * r, y / l * r] };
  }
  confirma() { const p = this.G.prep; if (!p) return; if (p.fase === 'elige') return this.golpe(p, this.deTeclas(), true); if (!p.tecla && p.vale) { this.dedo = null; this.suelta(); } }
  /** punto de contacto con la palanca; se ve la marca antes de golpear */
  mira(x, y) { const l = Math.max(1, Math.hypot(x, y)), q = this.punto = [x / l * .92, y / l * .92], m = $('marca'); m.style.left = 50 + q[0] * 50 + '%'; m.style.top = 50 - q[1] * 50 + '%'; this.el.classList.add('mira'); }
  deTeclas() { if (this.punto) return this.punto; let x = 0, y = 0; for (const k of this.teclas || []) { x += FLECHAS[k][0]; y += FLECHAS[k][1]; } return [clamp(x, -1, 1) * .6, clamp(y, -1, 1) * .45]; }
  /** avanza los plazos. `queda`: segundos de posesión que restan */
  paso(dt, queda) {
    if (this.hecho > 0 && (this.hecho -= dt) <= 0) this.pinta(); const p = this.G.prep; if (!p) { if (this.dedo && queda > 0) this.intenta(); if (queda <= 0 && this.api.listo()) { const k = this.api.empieza(); if (k) this.golpe({ kind: k, pow: .45, dir: 0 }, [0, 0]); } return; }
    p.t += dt; if (p.fase === 'apunta') { if (p.tecla) { p.pow = Math.min(1, p.pow + dt / 1.2); const g = this.giro || new Set(); p.dir = clamp(p.dir + ((g.has('d') || g.has('arrowright') ? 1 : 0) - (g.has('a') || g.has('arrowleft') ? 1 : 0)) * .32 * dt, -GIRO, GIRO); } else this.mide(); if (queda <= 0) { this.dedo = null; if (!p.vale) { p.vale = true; p.dir = 0; p.pow = .45; } this.suelta(); } }
    else if (p.t >= ELIGE) this.golpe(p, this.deTeclas(), false);          // se acabó el tiempo: golpe al centro
  }
  /** muestra u oculta el balón ampliado */
  pinta() { const on = !!this.G.prep && this.G.prep.fase === 'elige', h = this.hecho > 0; document.body.classList.toggle('elige', on || h); this.el.classList.toggle('hecho', h); if (on) this.el.style.setProperty('--t', '1'); }
  /** coloca el asa sobre el balón y actualiza los indicadores. Se llama en cada cuadro */
  dibuja(visible, contra, queda) {
    const p = this.G.prep, A = this.asa, on = visible && (!p || p.fase === 'apunta'); if (this.on !== on) { this.on = on; A.classList.toggle('on', on); }
    if (on) { const b = this.api.balon(); if (b) A.style.transform = `translate(${clamp(b[0], 40, innerWidth - 40).toFixed(1)}px,${clamp(b[1], 40, innerHeight - 40).toFixed(1)}px)`; }
    const ap = p && p.fase === 'apunta', c = ap ? (p.vale ? 'apunta' : 'nula') : contra ? 'contra' : queda < 4 ? 'prisa' : ''; if (c !== this.c) { this.c = c; A.dataset.e = c; document.body.classList.toggle('apunta', !!ap); }
    const v = ap ? p.pow : queda < 4 ? clamp(queda / 4, 0, 1) : 0; A.style.setProperty('--p', (v * 100).toFixed(1) + '%'); const t = ap ? p.vale ? Math.round(p.pow * 100) + '%' : 'Cancelar' : contra ? 'Contra' : ''; if (t !== this.txt) { this.txt = t; $('dato').textContent = t; } A.classList.toggle('tope', !!ap && p.pow > .9);
    if (p && p.fase === 'elige') this.el.style.setProperty('--t', clamp(1 - p.t / ELIGE, 0, 1).toFixed(3));
  }
}
