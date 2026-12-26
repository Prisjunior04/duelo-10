// Sonido sintetizado: viento, pájaros, silbato, guantes, patadas, palo y red (sin archivos externos).
let A = null, master, sala, noiseB, on = true; const last = {};
export const audio = {
  start() {
    if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); master = A.createGain(); master.gain.value = on ? .8 : 0;
    const c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .002; c.release.value = .16; master.connect(c).connect(A.destination);
    const N = A.sampleRate * 3; noiseB = A.createBuffer(1, N, A.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
    // reflejo leve del campo abierto: corto y muy bajo
    const ir = A.createBuffer(2, A.sampleRate * .35, A.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); let y = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length; y += ((Math.random() * 2 - 1) - y) * .35; x[i] = y * Math.exp(-t * 6) * (t < .05 ? .2 : 1); } } sala = A.createConvolver(); sala.buffer = ir; const sg = A.createGain(); sg.gain.value = .10; sala.connect(sg).connect(master);
    // viento: ruido grave con ráfagas lentas e independientes
    for (const [f, q, g] of [[150, .5, .060], [420, .6, .022], [1900, .5, .005]]) { const s = A.createBufferSource(); s.buffer = noiseB; s.loop = true; s.playbackRate.value = .5 + Math.random() * .3; const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const v = A.createGain(); v.gain.value = g; for (const r of [.07, .19]) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = r + Math.random() * .05; lg.gain.value = g * .4; l.connect(lg).connect(v.gain); l.start(); } s.connect(b).connect(v).connect(master); s.start(0, Math.random() * 2); }
    const canta = () => { if (A.state === 'running' && !document.hidden) pajaro(); setTimeout(canta, 3500 + Math.random() * 8000); }; setTimeout(canta, 2500);
  },
  toggle() { on = !on; if (master) master.gain.value = on ? .8 : 0; return on; },
  pause(p) { if (A) p ? A.suspend() : A.resume(); }
};
const j = (x, r = .08) => x * (1 + (Math.random() * 2 - 1) * r);
/** evita que un mismo contacto suene varias veces seguidas */
const una = (k, s) => { if (!A || A.currentTime - (last[k] || -9) < s) return false; last[k] = A.currentTime; return true; };
function sale(v, eco) { v.connect(master); if (eco) { const e = A.createGain(); e.gain.value = eco; v.connect(e).connect(sala); } }
function noise(f, q, g, d, { type = 'bandpass', at = 0, atk = 0, f1, eco = 0 } = {}) { if (!A || g < .002) return; const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = noiseB; b.type = type; b.frequency.setValueAtTime(j(f), t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; v.gain.setValueAtTime(atk ? .0008 : g, t); if (atk) v.gain.exponentialRampToValueAtTime(g, t + atk); v.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(v); sale(v, eco); s.start(t, Math.random() * 2); s.stop(t + d); }
function tone(f0, f1, g, d, { type = 'sine', at = 0, eco = 0 } = {}) { if (!A || g < .002) return; const t = A.currentTime + at, o = A.createOscillator(), v = A.createGain(), r = j(1, .04); o.type = type; o.frequency.setValueAtTime(f0 * r, t); o.frequency.exponentialRampToValueAtTime(f1 * r, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v); sale(v, eco); o.start(t); o.stop(t + d); }
/** trino corto y lejano */
function pajaro() { const f = 2600 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4), g = .005 + Math.random() * .007; for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * .12), f * (.82 + Math.random() * .3), g, .07 + Math.random() * .06, { at: i * (.11 + Math.random() * .03), eco: 1.5 }); }
export const sfx = {
  bote: f => { if (!una('bote', .05)) return; const k = Math.min(1, f / 9); tone(165, 70, .42 * k, .09); noise(520, .8, .22 * k, .06); noise(3800, .7, .06 * k, .05); },
  palo: f => { if (!una('palo', .08)) return; const k = Math.min(1, .25 + f / 14); noise(2600, .7, .3 * k, .025); for (const [h, g, d] of [[418, .24, .5], [1132, .17, .75], [2210, .09, .5], [3470, .04, .3]]) tone(h, h * .992, g * k, d, { eco: .5 }); tone(180, 90, .35 * k, .08); },
  // la red: golpe sordo del balón contra las cuerdas, roce del nailon y el paño que vuelve. El fondo suena más grave y largo; el techo, más seco
  red: (f, pano = 'fondo') => { if (!una('red', .3)) return; const k = Math.min(1, Math.max(.12, (f || 6) / 30)), m = pano === 'fondo' ? 1 : pano === 'lateral' ? 1.18 : 1.35, d = (.16 + .30 * k) / m; tone(150 * m, 62 * m, .34 * k, .09 + .05 * k); noise(5200 * m, .6, .10 + .30 * k, d * .7, { atk: .008, f1: 2300 }); noise(1700 * m, .7, .06 + .26 * k, d * 1.4, { atk: .02, f1: 520, eco: .3 }); noise(6000, 1.6, .07 * k, .3, { at: .10 + .06 * k, atk: .05 }); if (k > .5) noise(2400 * m, .8, .06 * k, .26, { at: .32, atk: .06, f1: 1200 }); },
  guante: f => { if (!una('guante', .07)) return; const k = Math.min(1, .4 + f / 20); noise(1500, .8, .55 * k, .035, { eco: .3 }); noise(480, .8, .5 * k, .08); tone(210, 95, .32 * k, .07); },
  cuerpo: () => { if (!una('cuerpo', .1)) return; tone(115, 52, .5, .13); noise(320, .8, .32, .09); },
  atrapa: f => { const k = Math.min(1, .45 + (f || 8) / 26); noise(980, .8, .7 * k, .05, { eco: .35 }); tone(170, 82, .5 * k, .11); noise(2900, .9, .14, .09, { at: .035, atk: .02 }); },
  pie: (f, pw = .5) => { const k = Math.min(1, .15 + f / 34); tone(205 - pw * 45, 42, 1.05 * k, .12 + .05 * pw, { eco: .35 }); tone(420, 120, .30 * k, .035); noise(2900, .8, .48 * k, .02); noise(700, .8, .40 * k, .065); if (pw > .6) noise(1500, .5, .16 * pw, .34, { at: .03, f1: 380 }); },
  mano: f => { const k = Math.min(1, f / 20); noise(700, .7, .26 * k, .2, { atk: .06, f1: 1900 }); noise(2500, 1, .08 * k, .04, { at: .05 }); },
  caida: () => { tone(88, 40, .5, .18); noise(420, .5, .3, .16); noise(3000, .6, .06, .22, { at: .04, atk: .04 }); },
  silbato: (n = 1) => { if (!A) return; for (let i = 0; i < n; i++) { const d = i === n - 1 ? .6 : .2, t = A.currentTime + i * .3, g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 38; lg.gain.value = 95; l.connect(lg); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(.085, t + .02); g.gain.setValueAtTime(.085, t + d - .05); g.gain.linearRampToValueAtTime(.0008, t + d); for (const f of [2870, 3120]) { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d); } l.start(t); l.stop(t + d); sale(g, .5); noise(3000, 3, .05, d, { at: i * .3, atk: .02 }); } },
  // avisos discretos: aquí no hay público
  gol: () => { for (const [f, t] of [[523, .25], [659, .36], [784, .47], [1047, .60]]) tone(f, f * .998, .10, .55, { type: 'triangle', at: t, eco: .8 }); },
  fanfarria: () => { for (const [f, t, d] of [[392, 0, .18], [392, .2, .14], [523, .36, .42], [659, .82, .2], [784, 1.04, .9]]) { tone(f, f, .10, d, { type: 'triangle', at: t, eco: .7 }); tone(f * 1.5, f * 1.5, .035, d, { type: 'triangle', at: t, eco: .7 }); } },
  aplauso: () => { for (const [f, t] of [[587, .12], [880, .21]]) tone(f, f * .998, .07, .32, { type: 'triangle', at: t, eco: .6 }); },
  uy: () => tone(392, 262, .06, .32, { type: 'triangle', at: .15, eco: .6 })
};
