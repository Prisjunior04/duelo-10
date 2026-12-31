// Compartir la mejor jugada: mientras se ve la repetición, se copia a un lienzo de 1280 x 720 con el marcador y el nombre del juego, y se graba. Todo ocurre en el teléfono: nada se sube a ningún sitio.
const W = 1280, H = 720, $ = i => document.getElementById(i);
/** MP4 primero: es lo que mejor aceptan WhatsApp y las demás */
const TIPOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const tipo = () => typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : TIPOS.find(t => MediaRecorder.isTypeSupported(t)) || null;
export class Grabacion {
  /** `datos`: { titulo, sub, marcador, web } · `sonido`: MediaStream con el audio del juego, o null */
  constructor(origen, datos, sonido) {
    this.o = origen; this.d = datos; const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d', { alpha: false }); this.foto = null; this.partes = []; this.rec = null; const t = tipo(); if (!t) return;
    try { const s = c.captureStream(30); if (sonido) for (const a of sonido.getAudioTracks()) s.addTrack(a); this.rec = new MediaRecorder(s, { mimeType: t, videoBitsPerSecond: 6e6 }); this.pistas = s.getVideoTracks(); this.rec.ondataavailable = e => { if (e.data.size) this.partes.push(e.data); }; } catch (e) { console.warn('Sin video:', e); this.rec = null; }
  }
  /** copia lo que se acaba de dibujar. `clave`: es el instante para la foto */
  cuadro(clave) {
    const { x, o, d } = this, k = Math.max(W / o.width, H / o.height), w = W / k, h = H / k; x.drawImage(o, (o.width - w) / 2, (o.height - h) / 2, w, h, 0, 0, W, H);
    const g = x.createLinearGradient(0, H - 210, 0, H); g.addColorStop(0, '#07120c00'); g.addColorStop(1, '#07120cee'); x.fillStyle = g; x.fillRect(0, H - 210, W, 210); x.textBaseline = 'alphabetic';
    const f = (t, px, X, Y, color, lado = 'left', max = 760, letra = 'Archivo, "Arial Black"', peso = 900) => { x.font = `${peso} ${px}px ${letra}, sans-serif`; x.textAlign = lado; x.fillStyle = color; x.fillText(t, X, Y, max); };
    x.fillStyle = '#1565e8'; x.fillRect(48, H - 128, 10, 84); f(d.titulo, 52, 78, H - 82, '#fff'); f(d.sub, 30, 78, H - 46, '#c8d4cc', 'left', 760, '"Barlow Condensed"', 600); f('KEEPER RUSH', 34, W - 48, H - 82, '#ffc83a', 'right', 360); f(d.web, 24, W - 48, H - 48, '#fff', 'right', 380, '"Barlow Condensed"', 600);
    if (d.marcador) { x.font = '700 34px "Barlow Condensed", sans-serif'; const a = x.measureText(d.marcador).width + 48; x.fillStyle = '#07120cd9'; x.fillRect(48, 40, a, 56); x.fillStyle = '#ffc83a'; x.fillRect(48, 94, a, 5); f(d.marcador, 34, 72, 79, '#fff', 'left', 900, '"Barlow Condensed"', 700); }
    if (clave && !this.foto) this.foto = new Promise(r => this.c.toBlob(r, 'image/jpeg', .92)); if (this.rec && this.rec.state === 'inactive' && !this.cerrada) { try { this.rec.start(500); } catch (_) { this.rec = null; } }
  }
  suelta() { this.cerrada = true; for (const p of this.pistas || []) p.stop(); }
  cancela() { const r = this.rec; if (r && r.state !== 'inactive') { r.ondataavailable = null; r.stop(); } this.suelta(); }
  /** termina y devuelve { video, foto }: archivos, o null lo que no se pudo */
  async termina() {
    const r = this.rec; if (!this.foto) this.foto = new Promise(q => this.c.toBlob(q, 'image/jpeg', .92)); if (r && r.state !== 'inactive') await new Promise(q => { r.onstop = r.onerror = q; r.stop(); }); this.suelta();
    const t = r ? (r.mimeType || 'video/webm').split(';')[0] : '', b = this.partes.length ? new Blob(this.partes, { type: t }) : null, foto = await this.foto;
    return { video: b && b.size > 2000 ? new File([b], `keeper-rush.${t.includes('mp4') ? 'mp4' : 'webm'}`, { type: t }) : null, foto: foto ? new File([foto], 'keeper-rush.jpg', { type: 'image/jpeg' }) : null };
  }
}
// ---------- cuadro para compartir ----------
let urls = [];
const url = f => { const u = URL.createObjectURL(f); urls.push(u); return u; }, cierra = () => { const e = $('compa'); e.hidden = true; e.querySelector('.caja').innerHTML = ''; for (const u of urls) URL.revokeObjectURL(u); urls = []; };
const baja = f => { const a = document.createElement('a'); a.href = url(f); a.download = f.name; a.click(); };
const sePuede = f => { try { return !!(f && navigator.canShare && navigator.canShare({ files: [f] })); } catch (_) { return false; } };
/** enseña el resultado. Compartir necesita un toque del jugador, por eso no se abre solo. `avisa(texto)` */
export function muestra({ video, foto }, texto, avisa) {
  cierra(); const e = $('compa'), f = video || foto; if (!f) return avisa('No se pudo grabar la jugada en este navegador.'); const que = video ? 'video' : 'foto', m = [video, foto].find(sePuede), u = url(f);
  e.querySelector('.caja').innerHTML = `${video ? `<video src="${u}" autoplay loop muted playsinline controls></video>` : `<img src="${u}" alt="Tu jugada">`}<div class="coB"><h3 id="coT">Tu jugada</h3>${m ? '<button class="pri" data-c="comparte">Compartir</button>' : ''}<button class="${m ? 'sec' : 'pri'}" data-c="${que}">${video ? 'Guardar video' : 'Guardar foto'}</button>${video && foto ? '<button class="sec" data-c="foto">Guardar foto</button>' : ''}<button class="sec" data-c="cierra">Cerrar</button></div>`;
  e.hidden = false; e.onclick = async q => { const b = q.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c; if (c === 'cierra') return cierra(); if (c === 'video') return baja(video); if (c === 'foto') return baja(foto); try { await navigator.share({ files: [m], text: texto }); } catch (x) { if (x.name !== 'AbortError') avisa('No se pudo compartir. Guarda el archivo y envíalo desde tu galería.'); } };
}
export const oculta = () => { const e = $('compa'); if (!e || e.hidden) return false; cierra(); return true; };
