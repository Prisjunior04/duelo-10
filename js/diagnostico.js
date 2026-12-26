// Pantalla de diagnóstico del sonido: se abre añadiendo ?sonido a la dirección del juego. Tres pruebas separan dónde se corta.
import { audio } from './audio.js';
const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;background:#07120c;color:#fff;font:15px/1.4 system-ui;padding:12px max(16px,env(safe-area-inset-left));touch-action:manipulation';
d.innerHTML = '<b>Prueba de sonido</b><div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap"></div><pre style="white-space:pre-wrap;margin:0"></pre>'; document.body.append(d);
const [, fila, txt] = d.children, notas = [], nota = t => { notas.push(t); pinta(); };
const boton = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'padding:12px 16px;font:600 15px system-ui;background:#2f7bf5;color:#fff;border:0;border-radius:8px'; b.onclick = () => { try { f(); } catch (e) { nota(t + ': ' + e); } pinta(); }; fila.append(b); };
boton('1. Pitido', () => { audio.start(); const A = audio.salida.A, o = A.createOscillator(), g = A.createGain(); g.gain.value = .5; o.frequency.value = 660; o.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + .6); nota('1 lanzado'); });
boton('2. Sonido del juego', () => { audio.start(); setTimeout(() => nota(audio.suena('silbato', { v: 1 }) ? '2 lanzado' : '2 NO se pudo lanzar'), 100); });
boton('3. Reproductor simple', () => { const a = new Audio('assets/audio/silbato.mp3'); a.play().then(() => nota('3 lanzado'), e => nota('3: ' + e.message)); });
boton('Cerrar', () => { clearInterval(reloj); d.remove(); });
function pinta() {
  const s = audio.salida, A = s.A;
  txt.textContent = [`Salida: ${A ? A.state : 'sin crear'}${A ? ` · reloj ${A.currentTime.toFixed(1)} s · ${A.sampleRate} Hz` : ''}`, `Archivos cargados: ${s.listos} de ${s.total}`, `Sesión de audio: ${navigator.audioSession ? navigator.audioSession.type : 'no disponible'}`,
    `Silencio: ${audio.prefs.mudo ? 'SÍ' : 'no'} · general ${Math.round(audio.prefs.g * 100)} · efectos ${Math.round(audio.prefs.e * 100)} · ambiente ${Math.round(audio.prefs.a * 100)}`, navigator.userAgent, ...notas.slice(-6)].join('\n');
}
const reloj = setInterval(pinta, 500); pinta();
