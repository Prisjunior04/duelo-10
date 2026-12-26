// Controles táctiles (varios dedos), ratón y teclado, y botones de la interfaz.
const $ = i => document.getElementById(i), all = s => [...document.querySelectorAll(s)];
const TECLAS = { j: 'mano', u: 'efecto', i: 'raso', k: 'volea', l: 'suelo', h: 'contra' };
export class Controles {
  constructor(canvas, G, api) {
    this.G = G; this.api = api; this.k = new Set(); this.st = null; this.v = [0, 0]; this.sw = new Map(); this.pide = null; const pad = $('pad'), nub = $('nub'); this.nub = nub; this.padE = pad;
    const Z = $('zona'), M = 46;          // palanca flotante: nace donde se apoya el dedo y lo acompaña si se aleja
    Z.addEventListener('pointerdown', e => { if (this.st) return; Z.setPointerCapture(e.pointerId); this.st = { id: e.pointerId, x: e.clientX, y: e.clientY }; pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.classList.add('on'); e.preventDefault(); });
    Z.addEventListener('pointermove', e => {
      const s = this.st; if (!s || s.id !== e.pointerId) return; let dx = e.clientX - s.x, dy = e.clientY - s.y; const l = Math.hypot(dx, dy); if (l > M) { const q = Math.max(0, l - M * 1.35) / l; if (q) { s.x += dx * q; s.y += dy * q; pad.style.left = s.x + 'px'; pad.style.top = s.y + 'px'; } dx *= M / l; dy *= M / l; }
      nub.style.transform = `translate(${dx}px,${dy}px)`; const d = Math.min(l, M) / M, g = d < .14 ? 0 : (d - .14) / .86 / d; this.v = [dx / M * g, dy / M * g];
    });
    const up = e => { if (this.st && this.st.id === e.pointerId) this.reset(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) Z.addEventListener(n, up);
    for (const b of all('[data-tiro]')) {
      let id = null, x, y; const k = b.dataset.tiro;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null || this.pide) return; id = e.pointerId; b.setPointerCapture(id); x = e.clientX; y = e.clientY; b.classList.add('ap'); if (!api.charge(k)) this.pide = k; });          // si el arquero aún se acomoda, la orden queda en espera mientras se mantenga el dedo
      b.addEventListener('pointermove', e => { if (e.pointerId !== id) return; api.aimBy(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; });
      const f = e => { if (e.pointerId !== id) return; id = null; b.classList.remove('ap'); this.pide = null; api.release(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f);
    }
    const tap = (i, f) => $(i).addEventListener('pointerdown', e => { e.preventDefault(); f(); }); tap('dl', () => api.dive(-1)); tap('dr', () => api.dive(1)); tap('sj', () => api.jump());
    canvas.addEventListener('pointerdown', e => { this.sw.set(e.pointerId, { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }); if (e.pointerType === 'mouse' && api.hasBall()) api.charge('mano'); });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && api.hasBall()) { api.aimAt(e.clientX, e.clientY); return; } const s = this.sw.get(e.pointerId); if (!s) return;
      if (api.hasBall()) api.aimBy(e.clientX - s.lx, e.clientY - s.ly);
      else if (!s.done && performance.now() - s.t < 350) { const prof = this.prof, dx = prof ? e.clientY - s.y : e.clientX - s.x, dy = prof ? 0 : e.clientY - s.y; if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * .6) { s.done = 1; api.dive(Math.sign(dx), dy < -Math.abs(dx) * .35 ? true : dy > Math.abs(dx) * .25 ? false : undefined); } else if (dy < -50) { s.done = 1; api.jump(); } }
      s.lx = e.clientX; s.ly = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { this.sw.delete(e.pointerId); if (e.pointerType === 'mouse') api.release(); });
    addEventListener('keydown', e => {
      if (e.repeat || e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return; const k = e.key.toLowerCase(); if (G.repe) { e.preventDefault(); api.finRep(); return; }
      this.k.add(k); if (k === 'p' || k === 'escape') api.pausa(!G.pausa); if (k === 'c' && G.mode === 'juego') api.camara(); if (k === 'q') api.dive(-1); if (k === 'e') api.dive(1);
      if (k === ' ') { e.preventDefault(); api.hasBall() ? api.charge('mano') : api.jump(); } if (TECLAS[k]) api.charge(TECLAS[k]);
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.k.delete(k); if (k === ' ' || TECLAS[k]) api.release(); }); addEventListener('blur', () => { this.k.clear(); this.reset(); });
    const jugar = () => { pantalla(); api.start(); }; $('jugar').onclick = jugar; $('otra').onclick = jugar; $('reinicia').onclick = () => api.start();
    $('bCam').onclick = () => api.camara(); $('bPausa').onclick = () => api.pausa(true); $('sigue').onclick = () => api.pausa(false);
    const son = $('son'); son.onclick = () => { const o = api.sound(); son.setAttribute('aria-pressed', o); son.classList.toggle('off', !o); };
    $('repe').addEventListener('pointerdown', e => { e.preventDefault(); api.finRep(); });
    const grupo = (a, f, v) => { const N = all(`[data-${a}]`), m = () => N.forEach(b => b.setAttribute('aria-checked', b.dataset[a] === String(v()))); N.forEach(b => b.onclick = () => { f(b.dataset[a]); m(); }); m(); return m; };
    grupo('nivel', api.nivel, () => G.nivel); grupo('reps', api.reps, () => G.reps); grupo('calidad', api.calidad, api.calidadAct); this.mCam = grupo('camara', api.camara, () => G.vista); this.marca();
    document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.rueda')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
  }
  /** en las cámaras laterales, izquierda y derecha pasan a ser fondo y frente */
  marca() { const v = this.G.vista; this.prof = v === 'lateral' || v === 'tv' || v === 'panoramica'; document.body.dataset.cam = v; this.mCam(); $('dl').lastElementChild.textContent = this.prof ? 'Al fondo' : 'Izquierda'; $('dr').lastElementChild.textContent = this.prof ? 'Al frente' : 'Derecha'; }
  reset() { this.st = null; this.v = [0, 0]; this.nub.style.transform = ''; this.padE.classList.remove('on'); this.padE.style.left = this.padE.style.top = ''; }
  move() { const k = this.k, h = (a, b) => (k.has(a) || k.has(b)) ? 1 : 0; const x = h('d', 'arrowright') - h('a', 'arrowleft'), y = h('s', 'arrowdown') - h('w', 'arrowup'); return x || y ? [x, y] : this.v; }
  ui(has, ch, G) {
    if (this.pide && this.api.hasBall() && this.api.charge(this.pide)) this.pide = null;
    if (this.h !== has) { this.h = has; document.body.classList.toggle('ataca', !!has); } const c = !!this.api.contra() || ch === 'contra'; if (c !== this.c) { this.c = c; $('contra').classList.toggle('on', c); }
    if (ch !== this.ch) { if (this.bt) this.bt.style.removeProperty('--p'); this.ch = ch; this.bt = ch ? document.querySelector(`[data-tiro=${ch}]`) : null; } if (this.bt) this.bt.style.setProperty('--p', Math.round(G.pow * 100) + '%');
  }
}
/** Android: pantalla completa y horizontal si el navegador lo permite (iPhone: agregar a la pantalla de inicio) */
function pantalla() { if (!matchMedia('(pointer:coarse)').matches) return; const e = document.documentElement; try { if (e.requestFullscreen && !document.fullscreenElement) e.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (_) {} }
