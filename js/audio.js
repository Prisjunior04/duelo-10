// Sonido sintetizado: público, silbato, guantes, patadas, palo y red (sin archivos externos).
let A = null, master, crowd, sala, noiseB, on = true; const BASE = .045, last = {};
export const audio = {
  start() {
    if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); master = A.createGain(); master.gain.value = on ? .8 : 0;
    const c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .002; c.release.value = .16; master.connect(c).connect(A.destination);
    const N = A.sampleRate * 3; noiseB = A.createBuffer(1, N, A.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
    // eco corto de las gradas, para que los golpes no suenen secos
    const ir = A.createBuffer(2, A.sampleRate * .55, A.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); let y = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length; y += ((Math.random() * 2 - 1) - y) * .35; x[i] = y * Math.exp(-t * 6) * (t < .05 ? .2 : 1); } } sala = A.createConvolver(); sala.buffer = ir; const sg = A.createGain(); sg.gain.value = .22; sala.connect(sg).connect(master);
    // murmullo: bandas de voz con vaivén lento e independiente
    crowd = A.createGain(); crowd.gain.value = BASE; for (const [f, q, g] of [[330, .8, 1], [620, 1.1, .8], [1150, 1.3, .38], [190, .8, .5]]) { const s = A.createBufferSource(); s.buffer = noiseB; s.loop = true; s.playbackRate.value = .6 + Math.random() * .4; const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const v = A.createGain(); v.gain.value = g; for (const r of [.11, .43]) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = r + Math.random() * .2; lg.gain.value = g * .2; l.connect(lg).connect(v.gain); l.start(); } s.connect(b).connect(v).connect(crowd); s.start(0, Math.random() * 2); } crowd.connect(master);
  },
  toggle() { on = !on; if (master) master.gain.value = on ? .8 : 0; return on; },
  pause(p) { if (A) p ? A.suspend() : A.resume(); },
  hype(v, t = .4) { if (A) crowd.gain.setTargetAtTime(v, A.currentTime, t); }
};
const j = (x, r = .08) => x * (1 + (Math.random() * 2 - 1) * r);
/** evita que un mismo contacto suene varias veces seguidas */
const una = (k, s) => { if (!A || A.currentTime - (last[k] || -9) < s) return false; last[k] = A.currentTime; return true; };
function sale(v, eco) { v.connect(master); if (eco) { const e = A.createGain(); e.gain.value = eco; v.connect(e).connect(sala); } }
function noise(f, q, g, d, { type = 'bandpass', at = 0, atk = 0, f1, eco = 0 } = {}) { if (!A || g < .002) return; const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = noiseB; b.type = type; b.frequency.setValueAtTime(j(f), t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; v.gain.setValueAtTime(atk ? .0008 : g, t); if (atk) v.gain.exponentialRampToValueAtTime(g, t + atk); v.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(v); sale(v, eco); s.start(t, Math.random() * 2); s.stop(t + d); }
function tone(f0, f1, g, d, { type = 'sine', at = 0, eco = 0 } = {}) { if (!A || g < .002) return; const t = A.currentTime + at, o = A.createOscillator(), v = A.createGain(), r = j(1, .04); o.type = type; o.frequency.setValueAtTime(f0 * r, t); o.frequency.exponentialRampToValueAtTime(f1 * r, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v); sale(v, eco); o.start(t); o.stop(t + d); }
/** palmas: muchos golpes cortos repartidos en el tiempo */
const palmas = (n, d, g) => { for (let i = 0; i < n; i++) noise(1100 + Math.random() * 1300, 1.2, g * (.3 + Math.random() * .7), .035, { at: .1 + Math.random() * d, eco: .5 }); };
const voces = (f0, f1, g, d) => { for (const f of [1, 1.9, 2.9]) noise(f0 * f, 2.2, g / f, d, { atk: .12, f1: f1 * f, eco: .6 }); };
export const sfx = {
  bote: f => { if (!una('bote', .05)) return; const k = Math.min(1, f / 9); tone(165, 70, .42 * k, .09); noise(520, .8, .22 * k, .06); noise(3800, .7, .06 * k, .05); },
  valla: f => { if (!una('valla', .08)) return; const k = Math.min(1, f / 12); tone(120, 58, .5 * k, .2, { eco: .4 }); noise(900, .7, .3 * k, .1, { eco: .4 }); },
  palo: f => { if (!una('palo', .08)) return; const k = Math.min(1, .25 + f / 14); noise(2600, .7, .3 * k, .025); for (const [h, g, d] of [[418, .24, .5], [1132, .17, .75], [2210, .09, .5], [3470, .04, .3]]) tone(h, h * .992, g * k, d, { eco: .5 }); tone(180, 90, .35 * k, .08); },
  red: f => { if (!una('red', .35)) return; const k = Math.min(1, .45 + (f || 6) / 18); noise(5200, .6, .26 * k, .2, { atk: .02, f1: 2600 }); noise(1900, .7, .2 * k, .42, { atk: .05, f1: 700, eco: .3 }); noise(6200, 2, .05 * k, .3, { at: .16, atk: .05 }); },
  guante: f => { if (!una('guante', .07)) return; const k = Math.min(1, .4 + f / 20); noise(1500, .8, .55 * k, .035, { eco: .3 }); noise(480, .8, .5 * k, .08); tone(210, 95, .32 * k, .07); },
  cuerpo: () => { if (!una('cuerpo', .1)) return; tone(115, 52, .5, .13); noise(320, .8, .32, .09); },
  atrapa: f => { const k = Math.min(1, .45 + (f || 8) / 26); noise(980, .8, .7 * k, .05, { eco: .35 }); tone(170, 82, .5 * k, .11); noise(2900, .9, .14, .09, { at: .035, atk: .02 }); },
  pie: (f, pw = .5) => { const k = Math.min(1, f / 24); tone(195 - pw * 35, 46, .95 * k, .13, { eco: .35 }); noise(2700, .8, .42 * k, .022); noise(700, .8, .36 * k, .06); if (pw > .7) noise(1500, .5, .10, .3, { at: .03, f1: 420 }); },
  mano: f => { const k = Math.min(1, f / 20); noise(700, .7, .26 * k, .2, { atk: .06, f1: 1900 }); noise(2500, 1, .08 * k, .04, { at: .05 }); },
  caida: () => { tone(88, 40, .5, .18); noise(420, .5, .3, .16); noise(3000, .6, .06, .22, { at: .04, atk: .04 }); },
  silbato: (n = 1) => { if (!A) return; for (let i = 0; i < n; i++) { const d = i === n - 1 ? .6 : .2, t = A.currentTime + i * .3, g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 38; lg.gain.value = 95; l.connect(lg); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(.085, t + .02); g.gain.setValueAtTime(.085, t + d - .05); g.gain.linearRampToValueAtTime(.0008, t + d); for (const f of [2870, 3120]) { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d); } l.start(t); l.stop(t + d); sale(g, .5); noise(3000, 3, .05, d, { at: i * .3, atk: .02 }); } },
  gol: () => { audio.hype(.40, .07); setTimeout(() => audio.hype(BASE, 1.6), 2300); voces(420, 520, .34, 2.2); palmas(46, 2.4, .10); },
  aplauso: () => { audio.hype(.15, .08); setTimeout(() => audio.hype(BASE, .8), 700); palmas(26, 1.2, .09); },
  uy: () => { audio.hype(.17, .1); setTimeout(() => audio.hype(BASE, .8), 700); voces(520, 270, .30, .9); }
};
