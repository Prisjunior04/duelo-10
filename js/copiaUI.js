// Pantalla de la copia de seguridad: copiar o guardar el código, y recuperarlo después de enseñar qué se cambia.
import * as C from './copia.js';
const $ = i => document.getElementById(i), ANTES = 'duelo10-antes';
const ERRORES = { formato: 'Eso no es un código de Keeper Rush. Cópialo entero, desde «KR».', 'dañada': 'El código está incompleto o dañado. Cópialo otra vez entero.', navegador: 'Este navegador es muy antiguo para leer la copia. Actualízalo.' };
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const cuenta = r => [r.arquero ? `carrera de ${r.arquero}: ${pl(r.torneos, 'torneo ganado', 'torneos ganados')} y ${pl(r.victorias, 'victoria', 'victorias')}` : 'sin carrera', pl(r.saldo, 'moneda', 'monedas'), pl(r.compras, 'compra', 'compras')].join(', ');
export class MenuCopia {
  constructor(m) {
    this.m = m; const clic = (i, f) => $(i).addEventListener('click', f); clic('coC', () => this.copia()); clic('coF', () => this.archivo()); clic('coA', () => $('coI').click()); clic('coR', () => this.recupera()); clic('coU', () => this.deshace());
    $('coI').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 2e6) return m.aviso(ERRORES.formato); $('coT_').value = (await f.text()).trim(); this.duda(null); }); $('coT_').addEventListener('input', () => this.duda(null));
  }
  async entra() { this.duda(null); $('coT_').value = ''; const d = C.reune(localStorage), hay = Object.keys(d).length > 0; $('coY').textContent = hay ? `Ahora tienes: ${cuenta(C.resume(d))}.` : 'Todavía no hay nada que guardar.'; $('coC').disabled = $('coF').disabled = !hay; $('coU').hidden = !localStorage.getItem(ANTES); this.cod = null; try { this.cod = hay ? await C.escribe(d) : null; } catch (e) { console.warn(e); } }
  async copia() {
    if (!this.cod) return; try { await navigator.clipboard.writeText(this.cod); this.m.aviso('Código copiado. Pégalo en tus notas o envíatelo.'); }
    catch (_) { const t = $('coT_'); t.value = this.cod; t.focus(); t.select(); this.m.aviso('Selecciona el código del recuadro y cópialo.'); }
  }
  archivo() { if (!this.cod) return; const a = document.createElement('a'), u = URL.createObjectURL(new Blob([this.cod], { type: 'text/plain' })), f = new Date(), d = n => String(n).padStart(2, '0'); a.href = u; a.download = `keeper-rush-${f.getFullYear()}-${d(f.getMonth() + 1)}-${d(f.getDate())}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  /** pide confirmación en el mismo botón */
  duda(r) { this.r = r; $('coR').textContent = r ? 'Sí, reemplazar' : 'Recuperar'; }
  async recupera() {
    if (this.r) return this.pone(this.r.d); try { const r = await C.lee($('coT_').value); this.duda(r); this.m.aviso(`La copia tiene: ${cuenta(C.resume(r.d))}. Reemplaza todo lo que hay ahora.`); } catch (e) { this.m.aviso(ERRORES[e.message] || ERRORES['dañada']); }
  }
  /** cambia el progreso y vuelve a abrir el juego. Lo que había se guarda para poder deshacerlo */
  pone(d) { const antes = JSON.stringify(C.reune(localStorage)); let ok = true; try { localStorage.setItem(ANTES, antes); } catch (_) { ok = false; } if (!ok || !C.pon(localStorage, d)) { this.duda(null); return this.m.aviso('El navegador no tiene espacio para guardar la copia. No se cambió nada.'); } location.reload(); }
  deshace() { let d = null; try { d = JSON.parse(localStorage.getItem(ANTES)); } catch (_) {} if (d && typeof d === 'object') this.pone(d); }
}
