// Controles táctiles (varios dedos), ratón y teclado, y botones de la interfaz.
const $ = i => document.getElementById(i), all = s => [...document.querySelectorAll(s)];
const TECLAS = { 1: 'mano', 2: 'volea', 3: 'suelo' };
export class Controles {
  constructor(canvas, G, api) {
    this.G = G; this.api = api; this.k = new Set(); this.pad = null; this.st = null; this.v = [0, 0]; this.sw = new Map(); const pad = $('pad'), nub = $('nub'); this.nub = nub; this.padE = pad;
    const Z = $('zona'), M = 46;          // palanca flotante: nace donde se apoya el dedo y lo acompaña si se aleja
    Z.addEventListener('pointerdown', e => { if (this.st) return; Z.setPointerCapture(e.pointerId); this.st = { id: e.pointerId, x: e.clientX, y: e.clientY }; pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.classList.add('on'); e.preventDefault(); });
    Z.addEventListener('pointermove', e => {
      const s = this.st; if (!s || s.id !== e.pointerId) return; let dx = e.clientX - s.x, dy = e.clientY - s.y; const l = Math.hypot(dx, dy); if (l > M) { const q = Math.max(0, l - M * 1.35) / l; if (q) { s.x += dx * q; s.y += dy * q; pad.style.left = s.x + 'px'; pad.style.top = s.y + 'px'; } dx *= M / l; dy *= M / l; }
      nub.style.transform = `translate(${dx}px,${dy}px)`; const d = Math.min(l, M) / M, g = d < .14 ? 0 : (d - .14) / .86 / d; this.v = [dx / M * g, dy / M * g];
    });
    const up = e => { if (this.st && this.st.id === e.pointerId) this.reset(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) Z.addEventListener(n, up);
    for (const b of all('[data-gesto]')) b.addEventListener('pointerdown', e => { e.preventDefault(); api.gesto(b.dataset.gesto); });
    const tap = (i, f) => $(i).addEventListener('pointerdown', e => { e.preventDefault(); f(); }); tap('dl', () => api.dive(-1)); tap('dr', () => api.dive(1)); tap('sj', () => api.jump()); tap('dp', () => api.despeja());
    canvas.addEventListener('pointerdown', e => { this.sw.set(e.pointerId, { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }); });
    canvas.addEventListener('pointermove', e => {
      const s = this.sw.get(e.pointerId); if (!s) return;
      if (!api.hasBall() && !s.done && performance.now() - s.t < 350) { const prof = this.prof, dx = prof ? e.clientY - s.y : e.clientX - s.x, dy = prof ? 0 : e.clientY - s.y; if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * .6) { s.done = 1; api.dive(Math.sign(dx), dy < -Math.abs(dx) * .35 ? true : dy > Math.abs(dx) * .25 ? false : undefined); } else if (dy < -50) { s.done = 1; api.jump(); } }
      s.lx = e.clientX; s.ly = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { this.sw.delete(e.pointerId); });
    /* con qué se juega ahora: 'toque', 'teclado' o 'mando'. Cambia los textos de ayuda y las letras de los botones */ this.usa(matchMedia('(pointer:coarse)').matches ? 'toque' : 'teclado'); addEventListener('pointerdown', e => this.usa(e.pointerType === 'mouse' ? 'teclado' : 'toque'), true);
    addEventListener('keydown', e => {
      if (e.target.matches && e.target.matches('textarea,select,input')) return; if (e.isTrusted) this.usa('teclado');
      if (e.repeat || e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return; const k = e.key.toLowerCase(); if (G.mode === 'intro' && (k === ' ' || k === 'enter' || k === 'escape')) { e.preventDefault(); api.saque(); return; } if (G.repe) { e.preventDefault(); api.finRep(); return; } if (G.festejo) { e.preventDefault(); api.sigueFestejo(); return; }
      this.k.add(k); if (k === 'p' || k === 'escape') api.pausa(!G.pausa); if (k === 'c' && G.mode === 'juego') api.camara(); if (k === 'q') api.dive(-1); if (k === 'e') api.dive(1); if (k === 'f') api.despeja();
      if (G.mode !== 'juego') return; if (k === ' ') { e.preventDefault(); if (!api.hasBall()) api.jump(); } api.tecla(k, true); if (TECLAS[k]) api.gesto(TECLAS[k]);
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.k.delete(k); api.tecla(k, false); }); addEventListener('blur', () => { this.k.clear(); this.reset(); });
    $('bCam').onclick = () => api.camara(); $('bPausa').onclick = () => api.pausa(true); $('sigue').onclick = () => api.pausa(false);
    const son = $('son'), au = api.audio, mudo = m => { au.pon('mudo', m); if (!m) au.suena('ui_entra'); pinta(); }, pinta = () => { const o = !au.prefs.mudo; son.setAttribute('aria-pressed', o); son.classList.toggle('off', !o); for (const b of all('[data-sonido]')) b.setAttribute('aria-checked', (b.dataset.sonido === '1') === o); }; son.onclick = () => mudo(!au.prefs.mudo); for (const b of all('[data-sonido]')) b.onclick = () => mudo(b.dataset.sonido === '0'); pinta();
    // tres volúmenes. Al soltar suena una muestra del canal; subir cualquiera quita el silencio
    for (const e of all('[data-vol]')) { const k = e.dataset.vol, v = () => { e.style.setProperty('--v', e.value + '%'); e.nextElementSibling.textContent = e.value; }; e.value = Math.round(au.prefs[k] * 100); v(); e.addEventListener('input', () => { v(); au.pon(k, e.value / 100); if (au.prefs.mudo && +e.value) { au.pon('mudo', false); pinta(); } }); e.addEventListener('change', () => au.suena(k === 'a' ? 'lamento' : 'guante')); }
    $('cele').addEventListener('pointerdown', e => { e.preventDefault(); api.sigueFestejo(); });
    $('repe').addEventListener('pointerdown', e => { e.preventDefault(); api.finRep(); });
    const grupo = (a, f, v) => { const N = all(`[data-${a}]`), m = () => N.forEach(b => b.setAttribute('aria-checked', b.dataset[a] === String(v()))); N.forEach(b => b.onclick = () => { f(b.dataset[a]); m(); }); m(); return m; };
    grupo('reps', api.reps, () => G.reps); $('fPant').hidden = $('fPantT').hidden = !puedeLlenar; $('fPant').firstElementChild.onclick = alternaPantalla;
    const mP = () => { $('fPant').firstElementChild.textContent = llena() ? 'Salir de pantalla completa' : 'Usar pantalla completa'; }; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, mP); mP();
    $('giraYa').hidden = !puedeGirar; $('giraYa').onclick = () => pantalla(true); addEventListener('click', () => pantalla(), { once: true });          // el primer toque pide pantalla completa y horizontal; si el navegador no lo admite, no pasa nada
    // toque tolerante: el navegador descarta el toque si el dedo se desliza un poco, y con el juego en la mano pasa a menudo. Mientras el dedo se levante cerca del botón, cuenta
    let dedo = null;
    document.addEventListener('touchstart', e => { const b = e.target.closest('button'), t = e.changedTouches[0]; dedo = b && e.touches.length === 1 && !b.closest('.rueda,.bot,#atq') ? { b, id: t.identifier, x: t.clientX, y: t.clientY } : null; }, { passive: true });
    document.addEventListener('touchend', e => {
      const d = dedo, t = d && [...e.changedTouches].find(t => t.identifier === d.id); if (!t) return; dedo = null; if (d.b.disabled || Math.hypot(t.clientX - d.x, t.clientY - d.y) > 60) return;
      const q = d.b.getBoundingClientRect(), m = 24; if (t.clientX < q.left - m || t.clientX > q.right + m || t.clientY < q.top - m || t.clientY > q.bottom + m || !e.cancelable) return; e.preventDefault(); d.b.click();          // preventDefault: que no llegue además el clic del navegador
    }, { passive: false });
    document.addEventListener('touchcancel', () => { dedo = null; });
    // respuesta visual: el destello dura lo mismo aunque el toque sea muy corto
    document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; b.classList.remove('toca'); void b.offsetWidth; b.classList.add('toca'); clearTimeout(b.tq); b.tq = setTimeout(() => b.classList.remove('toca'), 260); }, { passive: true });
    grupo('calidad', api.calidad, api.calidadAct); this.mCam = grupo('camara', api.camara, () => G.vista); this.marca();
    document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.rueda')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', e => { if (!e.target.closest('textarea')) e.preventDefault(); }); document.addEventListener('dblclick', e => e.preventDefault());
  }
  /** en las cámaras laterales, izquierda y derecha pasan a ser fondo y frente */
  marca() { const v = this.G.vista; this.prof = v === 'lateral' || v === 'tv' || v === 'panoramica'; document.body.dataset.cam = v; this.mCam(); $('dl').lastElementChild.textContent = this.prof ? 'Al fondo' : 'Izquierda'; $('dr').lastElementChild.textContent = this.prof ? 'Al frente' : 'Derecha'; }
  reset() { this.st = null; this.v = [0, 0]; this.nub.style.transform = ''; this.padE.classList.remove('on'); this.padE.style.left = this.padE.style.top = ''; }
  move() { const k = this.k, h = (a, b) => (k.has(a) || k.has(b)) ? 1 : 0; const x = h('d', 'arrowright') - h('a', 'arrowleft'), y = h('s', 'arrowdown') - h('w', 'arrowup'); return x || y ? [x, y] : this.pad && (this.pad[0] || this.pad[1]) ? this.pad : this.v; }
  usa(m) { if (this.medio === m) return; this.medio = m; document.body.dataset.medio = m; }
  /** `has`: el jugador tiene el balón; `g`: gesto activo ('mano', 'volea' o 'suelo') */
  ui(has, g) {
    if (this.h !== has) { this.h = has; document.body.classList.toggle('ataca', !!has); }
    if (this.g !== g) { this.g = g; for (const b of all('[data-gesto]')) b.setAttribute('aria-checked', b.dataset.gesto === g); }
  }
}
/** Android: pantalla completa y horizontal si el navegador lo permite (iPhone: agregar a la pantalla de inicio) */
const raiz = document.documentElement, pide = raiz.requestFullscreen || raiz.webkitRequestFullscreen, llena = () => document.fullscreenElement || document.webkitFullscreenElement;
export const puedeLlenar = !!pide && (document.fullscreenEnabled || document.webkitFullscreenEnabled) !== false, puedeGirar = puedeLlenar && !!(screen.orientation && screen.orientation.lock);
const bloquea = () => { try { const p = puedeGirar && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
export function pantalla(fuerza) { if (!puedeLlenar || !fuerza && !matchMedia('(pointer:coarse)').matches) return; if (llena()) return bloquea(); try { const p = pide.call(raiz, { navigationUI: 'hide' }); if (p && p.then) p.then(bloquea).catch(() => {}); else bloquea(); } catch (_) {} }
/** botón de los ajustes: entra o sale de pantalla completa */
export function alternaPantalla() { if (!llena()) return pantalla(true); try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
