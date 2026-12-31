// Motor de sonido (Web Audio): carga las grabaciones una vez, las reutiliza y mezcla en dos canales, efectos y ambiente. Qué suena y cuándo lo decide sonidos.js.
/** archivos de assets/audio. v: volumen base · amb: va por el canal de ambiente · P: periodo exacto de un bucle (s) */
const n = (a, k) => Array.from({ length: k }, (_, i) => `${a}_${i + 1}`);
const BANCO = {
  // balón
  patada_suave: { f: n('patada_suave', 2), v: .62 }, patada: { f: n('patada', 3), v: .85 }, patada_fuerte: { f: n('patada_fuerte', 2), v: 1 }, bote: { f: n('bote', 3), v: .6 }, roce: { f: n('roce', 2), v: .12 }, rueda: { v: .07, P: 3.4 },
  poste_izq: { f: ['poste_1'], v: .95 }, poste_der: { f: ['poste_2'], v: .95 }, travesano: { v: .95 }, red: { f: n('red', 3), v: .9 }, red_tensa: { v: .3 }, pasa: { f: n('pasa', 3), v: .25 },
  // arquero
  paso: { f: n('paso', 6), v: .05 }, desliza: { f: n('desliza', 2), v: .34 }, salto: { v: .5 }, caida: { f: n('caida', 2), v: .7 }, guante: { f: n('guante', 3), v: .85 }, blocaje: { f: n('blocaje', 2), v: .85 }, despeje: { f: n('despeje', 2), v: .85 }, roza: { f: n('roza', 2), v: .4 }, cuerpo: { v: .6 }, toma: { v: .4 }, respira: { f: n('respira', 3), v: .16 },
  // árbitro
  silbato: { v: .30 }, silbato_corto: { v: .26 }, silbato_final: { v: .30 },
  // interfaz
  ui_toca: { v: .22 }, ui_elige: { v: .20 }, ui_entra: { v: .16 }, ui_vuelve: { v: .20 }, pausa: { v: .20 }, mejora: { v: .34 }, nivel: { v: .30 }, desbloqueo: { v: .42 },
  // público
  publico: { v: .1, amb: 1, P: 16.2 }, tension: { v: .09, amb: 1, P: 12 }, gol: { f: n('gol', 2), v: .19, amb: 1 }, gol_rival: { v: .12, amb: 1 }, uy: { f: n('uy', 2), v: .17, amb: 1 }, paradon: { v: .19, amb: 1 }, lamento: { f: n('lamento', 2), v: .14, amb: 1 }, campeon_publico: { v: .24, amb: 1 },
  // clima
  lluvia: { v: .10, amb: 1, P: 8 }, viento: { v: .11, amb: 1, P: 12 }, trueno: { f: n('trueno', 2), v: .34, amb: 1 },
  // música breve
  torneo: { v: .55 }, presenta: { v: .45 }, victoria: { v: .5 }, derrota: { v: .5 }, campeon: { v: .62 }
};
/** nivel de salida: pensado para el altavoz de un teléfono; el limitador contiene los picos */
const SALIDA = 1.9, VOCES = 20, BUF = new Map(), ult = new Map(), rev = new Map();
let A = null, limite = null, toma = null, master, bus = {}, baja, eco, voces = 0, despierta = 0, oculto = false, guardaP = null, pide = null;
const P = { g: .8, a: .7, e: .9, mudo: false };
const curva = v => v * v, lim = (v, a, b) => Math.max(a, Math.min(b, v)), t0 = () => A.currentTime;
const va = (p, v, tau) => { p.cancelScheduledValues(t0()); p.setTargetAtTime(v, t0(), tau); };
export const audio = {
  /** solo para las pruebas: con una lista aquí, se apunta todo lo que suena */
  anota: null,
  /** descarga y decodifica todo una sola vez, primero lo que hace falta al jugar. Un contexto sin salida decodifica fuera del hilo principal y sin esperar al primer toque */
  carga() {
    if (pide) return pide; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return pide = Promise.resolve(); const dec = new O(1, 1, 44100), L = Object.entries(BANCO).sort((a, b) => !!a[1].amb - !!b[1].amb).flatMap(([k, s]) => s.f || [k]);
    const uno = async () => { for (let f; (f = L.shift());) { try { const r = await fetch(`assets/audio/${f}.mp3`); if (!r.ok) throw new Error(r.status); const d = await r.arrayBuffer(), b = await new Promise((ok, no) => { const p = dec.decodeAudioData(d, ok, no); if (p && p.catch) p.catch(no); }); BUF.set(f, { b, ini: inicio(b) }); } catch (e) { console.warn('Sin sonido: assets/audio/' + f + '.mp3', e); } } };          // si falta un archivo, el juego sigue sin él
    return pide = Promise.all([uno(), uno(), uno()]);
  },
  /** se llama en cada toque: crea la salida en el primero y la recupera si el sistema la detuvo (llamada, cambio de aplicación) */
  start() {
    if (oculto) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}          // iPhone: sonar también con el interruptor de silencio puesto
    if (!A) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C({ latencyHint: 'interactive' }); } catch (_) { A = new C(); } monta(); } if (A.state !== 'running') { despierta = performance.now(); const p = A.resume(); if (p && p.catch) p.catch(() => {}); const o = A.createBufferSource(); o.buffer = A.createBuffer(1, 1, A.sampleRate); o.connect(A.destination); o.start(0); }          // un sonido vacío dentro del toque: Safari antiguo solo así abre la salida
  },
  /** otra aplicación, otra pestaña o el teléfono en vertical: todo el sonido se detiene y luego sigue donde estaba */
  pause(p) { oculto = p; if (!A) return; if (p) A.suspend(); else this.start(); },
  get activo() { return !!A && !oculto && (A.state === 'running' || performance.now() - despierta < 400); },
  /** en qué momento de la salida estamos (s), para espaciar sonidos */
  get t() { return A ? A.currentTime : 0; },
  // ---------- preferencias ----------
  prefs: P,
  lee(txt, fija) { guardaP = fija; try { const o = JSON.parse(txt || '{}'); for (const k of 'gae') if (Number.isFinite(o[k])) P[k] = lim(o[k], 0, 1); P.mudo = o.mudo === true; } catch (_) {} },
  pon(k, v) { P[k] = v; volumen(); guardaP && guardaP(JSON.stringify(P)); },
  // ---------- sonar ----------
  /** v: volumen 0..1 · tono: velocidad · pan: -1..1 · eco: rebote lejano del estadio · en: retraso (s) · cada: tiempo mínimo entre dos iguales (s) · opaco: corte de agudos (Hz) */
  suena(k, { v = 1, tono = 1, pan = 0, eco: e = 0, en = 0, cada = 0, opaco = 0, vario = .03 } = {}) {
    const s = BANCO[k]; if (!s || !this.activo || v <= .01) return null; if (cada && t0() - (ult.get(k) ?? -9) < cada) return null; const L = s.f || [k]; let i = L.length > 1 ? Math.random() * L.length | 0 : 0; if (L.length > 1 && i === rev.get(k)) i = (i + 1) % L.length;          // nunca la misma toma dos veces seguidas
    const q = BUF.get(L[i]); if (!q || voces >= VOCES && !s.amb) return null; ult.set(k, t0()); rev.set(k, i); if (this.anota) this.anota.push({ k, f: L[i], v: +v.toFixed(2), tono: +tono.toFixed(2), pan: +pan.toFixed(2), en, t: +t0().toFixed(3) });
    const o = A.createBufferSource(), g = A.createGain(), T = t0() + en, r = tono * (1 + (Math.random() * 2 - 1) * vario); o.buffer = q.b; o.playbackRate.value = r; g.gain.value = s.v * lim(v, 0, 1.2); let u = o; if (opaco) { const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = opaco; u.connect(b); u = b; } u.connect(g); u = g;
    if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = lim(pan, -.75, .75); u.connect(p); u = p; } u.connect(s.amb ? baja : bus.e); if (e) { const x = A.createGain(); x.gain.value = e; u.connect(x); x.connect(eco); }
    voces++; o.onended = () => { voces--; u.disconnect(); }; o.start(T, q.ini); return { apaga(seg = .3) { try { g.gain.setTargetAtTime(0, t0(), seg / 3); o.stop(t0() + seg * 2); } catch (_) {} } };
  },
  /** bucle continuo que se crea una sola vez y solo cambia de volumen y tono. `anchos`: copias desfasadas y abiertas a los lados, para dar anchura con un sonido mono */
  bucle(k, v, tono = 1, tau = .3, anchos = [0]) {
    const s = BANCO[k]; if (!A) return; let l = s.vivo; if (!l) { const q = BUF.get(k); if (!q || v <= .001) return; const g = A.createGain(); g.gain.value = 0; g.connect(s.amb ? baja : bus.e);
      l = s.vivo = { g, v: 0, tono, o: anchos.map((p, i) => { const o = A.createBufferSource(); o.buffer = q.b; o.loop = true; o.loopStart = .1; o.loopEnd = .1 + s.P; let u = o; if (p && A.createStereoPanner) { u = A.createStereoPanner(); u.pan.value = p; o.connect(u); } u.connect(g); o.start(0, .1 + s.P * i / anchos.length); return o; }) }; }
    v *= s.v; if (Math.abs(v - l.v) > .004 || !v && l.v) { l.v = v; va(l.g.gain, v, tau); } if (Math.abs(tono - l.tono) > .02) { l.tono = tono; for (const o of l.o) va(o.playbackRate, tono, .06); }
  },
  /** el público se aparta un instante para que se oiga el balón */
  aparta(k = .5, seg = .3) { if (!this.activo) return; const g = baja.gain; g.cancelScheduledValues(t0()); g.setTargetAtTime(k, t0(), .012); g.setTargetAtTime(1, t0() + seg, .22); },
  /** pausa del partido: el ambiente baja a un murmullo y vuelve al seguir */
  fondo(v) { if (A && bus.v !== v) { bus.v = v; va(bus.a.gain, curva(P.a) * v, .12); } },
  /** lo que suena, como pista para grabar una jugada; null si no hay sonido. `noGraba` la suelta */
  graba() { if (!A || !A.createMediaStreamDestination || P.mudo) return null; this.noGraba(); toma = A.createMediaStreamDestination(); limite.connect(toma); return toma.stream; },
  noGraba() { if (toma) { try { limite.disconnect(toma); } catch (_) {} for (const t of toma.stream.getTracks()) t.stop(); toma = null; } },
  /** para las pruebas: la salida y cuántas voces y bucles hay vivos */
  get salida() { return { A, master, voces, bucles: Object.keys(BANCO).filter(k => BANCO[k].vivo), listos: BUF.size, total: Object.entries(BANCO).reduce((s, [, b]) => s + (b.f ? b.f.length : 1), 0) }; }
};
/** dónde empieza de verdad el sonido: algunos navegadores dejan el silencio que añade el MP3, y un golpe tiene que sonar al instante */
function inicio(b) { const d = b.getChannelData(0), m = Math.min(d.length, b.sampleRate * .09 | 0); let i = 0; while (i < m && Math.abs(d[i]) < .02) i++; return i >= m ? 0 : Math.max(0, i / b.sampleRate - .002); }
function monta() {
  const c = A.createDynamicsCompressor(); c.threshold.value = -9; c.knee.value = 6; c.ratio.value = 10; c.attack.value = .003; c.release.value = .18; master = A.createGain(); master.connect(c); c.connect(A.destination); limite = c;          // limitador: muchos golpes a la vez no saturan el altavoz
  for (const k of 'ea') { bus[k] = A.createGain(); bus[k].connect(master); } bus.v = 1; baja = A.createGain(); baja.connect(bus.a);
  eco = A.createDelay(.5); eco.delayTime.value = .17; const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 1800; g.gain.value = .32; eco.connect(f); f.connect(g); g.connect(bus.e);          // un solo rebote: mucho más barato que una reverberación
  master.gain.value = P.mudo ? 0 : curva(P.g) * SALIDA; bus.e.gain.value = curva(P.e); bus.a.gain.value = curva(P.a);
}
function volumen() { if (!A) return; va(master.gain, P.mudo ? 0 : curva(P.g) * SALIDA, .03); va(bus.e.gain, curva(P.e), .03); va(bus.a.gain, curva(P.a) * bus.v, .03); }
// Safari y Chrome móvil solo dejan sonar después de un toque real (al levantar el dedo, no al apoyarlo). Se queda escuchando: tras una llamada, iOS también espera un toque
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (!A || A.state !== 'running') audio.start(); }, { capture: true, passive: true });
