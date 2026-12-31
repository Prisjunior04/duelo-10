// Mando (Xbox, PlayStation y compatibles): juega el partido y recorre los menús. Solo traduce botones a las mismas órdenes que ya dan los dedos y el teclado.
// Botones de la distribución estándar: 0 A/✕ · 1 B/○ · 2 X/□ · 3 Y/△ · 4 LB/L1 · 5 RB/R1 · 6 LT/L2 · 7 RT/R2 · 8 Ver/Share · 9 Menú/Options · 12-15 cruceta
const $ = i => document.getElementById(i), MUERTA = .2, REPITE = [.38, .13];
/** palanca con zona muerta y recorrido completo */
const eje = (x = 0, y = 0) => { const l = Math.hypot(x, y); if (l < MUERTA) return [0, 0]; const k = Math.min(1, (l - MUERTA) / (.95 - MUERTA)) / l; return [x * k, y * k]; };
const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible'; };
export class Gamepad {
  /** `tiro`: Golpeo · `avisa(texto)` · `clase()`: clase del body, para saber qué pantalla hay */
  constructor(G, api, ctl, tiro, avisa) {
    this.G = G; this.api = api; this.ctl = ctl; this.tiro = tiro; this.antes = []; this.dir = null; this.rep = 0; this.foco = null; this.libre = true;
    addEventListener('gamepadconnected', () => { ctl.usa('mando'); avisa('Mando conectado'); });
    addEventListener('gamepaddisconnected', () => { this.antes = []; ctl.pad = null; tiro.palanca(0, 0); ctl.usa(matchMedia('(pointer:coarse)').matches ? 'toque' : 'teclado'); if (G.mode === 'juego' && !G.pausa && !G.repe) api.pausa(true); avisa('Mando desconectado'); });
  }
  get actual() { if (!navigator.getGamepads) return null; for (const g of navigator.getGamepads()) if (g && g.connected && g.buttons.length > 9) return g; return null; }
  /** se llama en cada fotograma */
  paso(dt) {
    const g = this.actual; if (!g) return; const b = g.buttons.map(q => q.pressed || q.value > .5), nuevo = i => b[i] && !this.antes[i], izq = eje(g.axes[0], g.axes[1]), der = eje(g.axes[2], g.axes[3]);
    const cruz = [(b[15] ? 1 : 0) - (b[14] ? 1 : 0), (b[13] ? 1 : 0) - (b[12] ? 1 : 0)], mueve = cruz[0] || cruz[1] ? cruz : izq; if (b.some((x, i) => x && !this.antes[i]) || Math.hypot(...izq) > .3 || Math.hypot(...der) > .3) this.ctl.usa('mando');
    const { G, api, ctl } = this, c = document.body.classList; ctl.pad = null;
    if (G.repe) { if (nuevo(0) || nuevo(1) || nuevo(9)) api.finRep(); }
    else if (G.mode === 'intro') { if (nuevo(0) || nuevo(9)) api.saque(); }
    else if (G.festejo) { if (nuevo(0) || nuevo(9)) api.sigueFestejo(); }
    else if (c.contains('juego') && !G.pausa) this.juega(nuevo, mueve, izq, der);
    else if (c.contains('campeon') && !c.contains('panel')) { if (nuevo(0) || nuevo(9)) api.sigueCopa(); }
    else this.menu(dt, nuevo, mueve);
    this.antes = b;
  }
  juega(nuevo, mueve, izq, der) {
    const { G, api, ctl, tiro } = this, p = G.prep; this.foco = null; if (nuevo(9)) { tiro.palanca(0, 0); return api.pausa(true); } if (nuevo(8)) api.camara();
    if (p && p.fase === 'elige') { // el punto de contacto: palanca izquierda, o la derecha cuando ya volvió al centro
      if (!Math.hypot(...der)) this.libre = true; const q = Math.hypot(...mueve) ? mueve : this.libre ? der : [0, 0]; tiro.mira(q[0], -q[1]); if (nuevo(0) || nuevo(7) || nuevo(5)) tiro.confirma(); return;
    }
    ctl.pad = mueve; if (!api.hasBall()) { // defender
      tiro.palanca(0, 0); const alto = izq[1] < -.45 ? true : izq[1] > .45 ? false : undefined; if (nuevo(4) || nuevo(6)) api.dive(-1, alto); if (nuevo(5) || nuevo(7)) api.dive(1, alto); if (nuevo(0)) api.jump(); if (nuevo(2) || nuevo(1)) api.despeja(); return;
    }
    if (nuevo(2)) api.gesto('mano'); if (nuevo(3)) api.gesto('volea'); if (nuevo(1) && !p) api.gesto('suelo'); tiro.palanca(...der); if (nuevo(0) || nuevo(7) || nuevo(5)) { this.libre = false; tiro.confirma(); }
  }
  // ---------- menús ----------
  /** lo que se puede elegir ahora; con un cuadro de diálogo abierto, solo lo suyo */
  opciones() { const d = [...document.querySelectorAll('[role=dialog]')].filter(visible).pop(); return [...(d || document).querySelectorAll('button,select,textarea,input[type=range]')].filter(e => !e.disabled && e.tabIndex >= 0 && visible(e)); }
  menu(dt, nuevo, m) {
    if (nuevo(1)) return this.atras(); if (nuevo(9) && this.G.pausa) return this.api.pausa(false); const L = this.opciones(); if (!L.length) { if (nuevo(0)) { const g = $('gala'); if (visible(g)) g.click(); } return; }
    const ya = L.includes(document.activeElement) ? document.activeElement : null, k = Math.hypot(...m) < .5 ? null : Math.abs(m[0]) > Math.abs(m[1]) ? [Math.sign(m[0]), 0] : [0, Math.sign(m[1])];
    if (nuevo(0)) { const e = ya || L.find(e => e.matches('.op.sel')); if (e) e.matches('select') ? this.gira(e, 1) : e.click(); else this.enfoca(this.primero(L)); return; }
    const s = k && k.join(); if (s !== this.dir) { this.dir = s; this.rep = REPITE[0]; } else if (!k || (this.rep -= dt) > 0) return; else this.rep = REPITE[1]; if (!k) return;
    if (!ya) { const r = this.foco; return this.enfoca(r ? this.cerca(L, r) : this.primero(L)); }          // la pantalla se volvió a dibujar: sigue donde estaba
    if (k[0] && ya.matches('input,select')) return this.gira(ya, k[0]); const e = this.hacia(L, ya, k); if (e) this.enfoca(e);
  }
  primero(L) { return L.find(e => e.matches('.op.sel')) || L.find(e => e.matches('.pri')) || L.find(e => !e.matches('.atras')) || L[0]; }
  cerca(L, r) { const d = e => { const q = e.getBoundingClientRect(); return Math.hypot(q.left - r.left, q.top - r.top); }; return L.reduce((a, b) => d(b) < d(a) ? b : a); }
  /** el botón más próximo en esa dirección, de borde a borde; lo que está al lado cuenta más que lo que está en diagonal */
  hacia(L, de, [x, y]) {
    const a = de.getBoundingClientRect(); let mejor = null, min = 1e9;
    for (const e of L) { if (e === de) continue; const b = e.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2, va = (bx - ax) * x + (by - ay) * y; if (va < 4) continue; const hueco = x ? Math.max(0, x > 0 ? b.left - a.right : a.left - b.right) : Math.max(0, y > 0 ? b.top - a.bottom : a.top - b.bottom), lado = x ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), n = hueco + lado * 3 + (x ? Math.abs(by - ay) : Math.abs(bx - ax)) * .3 + va * .1; if (n < min) { min = n; mejor = e; } }
    return mejor;
  }
  enfoca(e) { if (!e) return; e.focus({ focusVisible: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); this.foco = e.getBoundingClientRect(); this.api.audio.suena('ui_elige', { v: .5, cada: .05 }); }
  /** cambia una barra o una lista */
  gira(e, d) { if (e.matches('select')) e.selectedIndex = (e.selectedIndex + d + e.options.length) % e.options.length; else e.value = +e.value + d * +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
  /** volver: lo mismo que la tecla Escape, y en los resultados, al menú */
  atras() { const f = $('finB').querySelector('[data-f=inicio]'); if (document.body.classList.contains('fin') && ![...document.querySelectorAll('[role=dialog]')].some(visible)) return f && f.click(); for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { key: 'Escape', bubbles: true, cancelable: true })); }
}
/** vibración del mando, si la tiene */
export function vibra(n) { try { for (const g of navigator.getGamepads()) if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: Array.isArray(n) ? n.reduce((a, b) => a + b, 0) : Math.max(40, n * 2), strongMagnitude: Array.isArray(n) ? .8 : .4, weakMagnitude: .6 }).catch(() => {}); } catch (_) {} }
