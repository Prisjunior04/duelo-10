"""Prepara assets/audio a partir de grabaciones CC0 de Freesound: recorta, mezcla, iguala el nivel y codifica en MP3.

    pip install numpy scipy        (además, ffmpeg en el sistema)
    python herramientas/audio.py CARPETA_DE_ORIGINALES

Cada original se guarda en la carpeta como ID.ogg (también vale ID.wav); el ID es el número del sonido en freesound.org/s/ID.
Para cambiar un efecto basta con sustituir su .mp3 en assets/audio: el juego quita solo el silencio del principio.
"""
import subprocess, sys, os
import numpy as np
from scipy.signal import butter, sosfilt
SR, AQUI = 44100, os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(AQUI, '..', 'assets', 'audio')

def lee(i, a, d):
    f = next(p for p in (f'{ORIG}/{i}.{e}' for e in ('wav', 'ogg')) if os.path.exists(p))
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(d), '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def filtro(x, tipo, f, n=2): return sosfilt(butter(n, np.array(f) / (SR / 2), tipo, output='sos'), x)
def c(i, a, d, g=1, tono=1, hp=40, lp=None, ataque=.002, cola=.4, en=0, ini=True):
    """un corte: g ganancia sobre su pico, tono = velocidad, cola = parte final que se apaga, en = retraso, ini = empieza justo en el golpe"""
    x = lee(i, a, d + (.05 if ini else 0)); x = filtro(x, 'highpass', hp)
    if lp: x = filtro(x, 'lowpass', lp)
    if ini: x = x[max(0, int(np.argmax(np.abs(x) > .12 * np.abs(x).max())) - 60):][:int(d * SR)]
    if tono != 1: x = np.interp(np.arange(0, len(x) - 1, tono), np.arange(len(x)), x)
    x = x / np.abs(x).max() * g; n = max(1, int(ataque * SR)); x[:n] *= np.linspace(0, 1, n); m = int(len(x) * cola); x[len(x) - m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return np.concatenate([np.zeros(int(en * SR)), x])
def suma(*L): y = np.zeros(max(map(len, L))); [y.__setitem__(slice(0, len(x)), y[:len(x)] + x) for x in L]; return y
def presencia(x, k=1.6):
    """el altavoz de un teléfono no da los graves de un golpe: refuerza el cuerpo medio, que es lo que se oye en él"""
    return x + k * filtro(filtro(x, 'highpass', 350), 'lowpass', 4500)
def resuena(x, k=.45):
    """acerca la resonancia al golpe: en una grabación de metal el primer chasquido tapa el resto"""
    e = np.sqrt(filtro(x ** 2, 'lowpass', 25, 1).clip(1e-7)); g = (e / e.max()).clip(.02) ** -k; return x * g / g.max()
def bucle(x, cruce=1.0):
    """periodo exacto: la cola se funde con el principio; se repite un poco para que el corte no dependa del relleno del MP3"""
    n = int(cruce * SR); u = np.linspace(0, np.pi / 2, n); p = x[:len(x) - n].copy(); p[:n] = p[:n] * np.sin(u) + x[len(x) - n:] * np.cos(u); return np.concatenate([p, p[:int(.4 * SR)]]), len(p) / SR
def aplana(x, k=.5):
    """baja los picos sueltos de una grabación larga para que el fondo sea parejo"""
    e = np.sqrt(filtro(np.concatenate([x[:SR][::-1], x]) ** 2, 'lowpass', 1.2, 1).clip(1e-9))[SR:]; return x * (np.median(e) / e) ** k
def guarda(n, x, pico=.89, kb=96):
    x = x - x.mean(); x = np.tanh(x / np.abs(x).max() * 1.05) / np.tanh(1.05) * pico
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{SALE}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True)

def efectos():
    G = guarda
    # ---- balón
    # una sola grabación real por golpe, sin mezclas (al sumar varias suena a doble golpe); cada fuerza sale de una patada de esa fuerza y `resuena` le devuelve el cuerpo que pierde al grabarse de cerca
    G('patada_suave_1', presencia(resuena(c(515908, .97, .22), .45))); G('patada_suave_2', presencia(resuena(c(515908, 25.87, .22), .45)))
    G('patada_1', presencia(resuena(c(515908, 5.15, .26), .45))); G('patada_2', presencia(resuena(c(515908, 3.91, .26), .45))); G('patada_3', presencia(resuena(c(515908, 28.74, .26), .45)))
    G('patada_fuerte_1', presencia(resuena(c(515908, 18.99, .32), .45))); G('patada_fuerte_2', presencia(resuena(c(515908, 20.52, .32), .45)))
    G('bote_1', presencia(c(154786, 3.26, .24, lp=6000))); G('bote_2', presencia(c(154786, 7.14, .22, lp=6000))); G('bote_3', presencia(c(154786, 9.24, .24, lp=6000)))
    G('roce_1', c(364712, 1.55, .34, hp=500, lp=6000, ataque=.03, cola=.7, ini=False)); G('roce_2', c(364712, 3.6, .36, hp=500, lp=6000, ataque=.03, cola=.7, ini=False))
    G('poste_1', suma(resuena(c(734237, 0, 1.5, cola=.8)) * 1.6, c(418552, .82, .2, .4, lp=2500))); G('poste_2', suma(resuena(c(734237, 0, 1.5, tono=1.12, cola=.8)) * 1.6, c(336000, .02, .4, .18, cola=.9), c(418552, .82, .2, .4, lp=2500)))
    G('travesano', suma(resuena(c(435223, 0, 2.0, .9, tono=.8, cola=.85, lp=6500), .3) * 1.2, resuena(c(734237, 0, 1.2, .5, tono=.8, cola=.8)), c(418552, .82, .24, .4, .9, lp=2200)))
    # balones de verdad entrando en la malla de un arco; `red_tensa` es el roce largo de la malla al estirarse
    G('red_1', c(503079, 63.88, .55, hp=120, cola=.6)); G('red_2', c(503079, 99.115, .52, hp=120, cola=.6)); G('red_3', c(503079, 90.145, .52, hp=120, cola=.6))
    G('red_tensa', c(503079, 75.36, .6, hp=300, ataque=.03, cola=.7, ini=False))
    for k, (a, t) in enumerate([(.0, .9), (2.9, .85), (4.0, .8)], 1): G(f'pasa_{k}', c(181263, a, .42, tono=t, hp=150, ataque=.04, cola=.6, ini=False))
    # ---- arquero
    for k, a in enumerate([.27, .57, 1.12, 1.41, 1.68, 2.22], 1): G(f'paso_{k}', c(781080, a, .20, hp=70, lp=1400, ataque=.008, cola=.5, ini=False))
    G('desliza_1', c(504383, .12, .62, hp=250, lp=5000, ataque=.04, cola=.7, ini=False)); G('desliza_2', c(813533, 2.0, .7, hp=250, lp=5000, ataque=.05, cola=.7, ini=False))
    G('salto', suma(c(488074, .08, .28, hp=80), c(658410, 1.2, .35, .3, hp=600, ataque=.05, cola=.7, ini=False)))
    G('caida_1', suma(c(504626, .4, .36, hp=45), c(853591, 1.0, .5, .4))); G('caida_2', suma(c(614064, 0, .3, .8, lp=2500), c(853591, 2.05, .55, .7)))
    G('guante_1', c(164499, .2, .2)); G('guante_2', suma(c(432502, .4, .22), c(164499, .2, .2, .4))); G('guante_3', c(432502, 1.4, .22, tono=.93))
    G('blocaje_1', suma(c(432502, 2.4, .22, .7, .9), c(614064, 0, .22, .6, lp=700), c(658410, 1.3, .3, .2, hp=500, ataque=.04, cola=.7, ini=False))); G('blocaje_2', suma(c(816984, .02, .2, .8), c(614064, 0, .22, .6, 1.1, lp=700), c(658410, 6.3, .3, .2, hp=500, ataque=.04, cola=.7, ini=False)))
    G('despeje_1', suma(c(813394, 1.07, .2), c(88499, 3.8, .22, .7))); G('despeje_2', suma(c(88499, 6.35, .22), c(164499, .2, .16, .5, 1.1)))
    G('roza_1', suma(c(88499, 2.3, .12, .6, 1.25, hp=700), c(658410, 1.25, .22, .5, hp=1200, ataque=.01, cola=.8, ini=False))); G('roza_2', suma(c(88499, 7.8, .12, .6, 1.3, hp=700), c(658410, 6.5, .22, .5, hp=1200, ataque=.01, cola=.8, ini=False)))
    G('cuerpo', suma(c(614064, 0, .26, .9, lp=1200), c(88499, 3.2, .2, .6, .9, lp=2500)))
    G('toma', c(88499, 2.3, .16, lp=3000)); [G(f'respira_{k}', c(844287, a, .64, hp=250, lp=5500, ataque=.06, cola=.5, ini=False)) for k, a in enumerate((2.46, 4.13, 8.86), 1)]
    # ---- silbato
    G('silbato', c(568995, 12.65, .95, cola=.06, hp=300, ini=False)); G('silbato_corto', c(568995, 15.55, .26, cola=.2, hp=300))
    G('silbato_final', suma(c(568995, .7, .55, cola=.06, hp=300, ini=False), c(568995, .7, .55, cola=.06, hp=300, en=.62, ini=False), c(568995, 12.65, .95, cola=.06, hp=300, en=1.24, ini=False)))
    # ---- interfaz y música
    G('ui_toca', c(528561, 0, .16)); G('ui_elige', c(851556, .02, .2, cola=.6)); G('ui_entra', c(878249, 0, .6)); G('ui_vuelve', c(878251, 0, .24))
    G('pausa', c(878249, 0, .7, tono=.75)); G('mejora', c(523754, 0, .9)); G('nivel', c(442943, 0, 1.6, cola=.2)); G('desbloqueo', c(878604, 0, 2.2, cola=.3))
    t = lambda en, g=1, tono=1: c(373936, 0, 2.2, g, tono, hp=30, cola=.7, en=en)
    G('torneo', suma(c(653004, 0, 2.6, hp=30, cola=.5), c(653004, 0, 2.6, .8, .94, hp=30, cola=.5, en=.62), c(653604, 0, 1.5, .28, cola=.6, ataque=.05, en=1.2, ini=False)), kb=128); G('presenta', suma(t(0), t(.34, .7), t(.68, 1, 1.335)), kb=112)
    G('victoria', c(878609, 0, 2.6, cola=.3), kb=128); G('derrota', suma(t(0, .9), t(.42, .8, .89), t(.86, 1, .749), c(653604, 0, 1.4, .22, .56, lp=900, ataque=.1, cola=.8, en=.86, ini=False)), kb=112)
    G('campeon', suma(c(878608, 0, 3.4, cola=.3), c(456966, 0, 3.6, .95, cola=.25, en=2.75), t(2.75, .7), c(653004, 0, 2.2, .6, hp=30, cola=.6, en=3.3)), kb=128)
def publico():
    def G(n, x, kb=80): guarda(n, filtro(x, 'lowpass', 9000), kb=kb)
    # las reacciones conservan su curva real; solo se quita el retumbe grave
    G('gol_1', suma(c(528799, 3.2, 8.0, hp=120, ataque=.25, cola=.45, ini=False), c(494352, 5.6, 6.0, .55, hp=130, lp=6000, ataque=.3, cola=.4, ini=False))); G('gol_2', suma(c(494352, 5.5, 7.0, .9, hp=130, lp=6500, ataque=.12, cola=.5, ini=False), c(385920, 3, 6.5, .6, hp=130, ataque=.3, cola=.5, ini=False))); G('gol_rival', c(486190, 8, 4.4, hp=150, lp=3200, ataque=.3, cola=.6, ini=False))
    G('uy_1', c(494362, 2.9, 3.2, hp=130, ataque=.25, cola=.6, ini=False)); G('uy_2', c(763993, .9, 1.7, hp=130, ataque=.08, cola=.4, ini=False)); G('paradon', suma(c(189823, 23.2, 4.2, hp=130, ataque=.2, cola=.6, ini=False), c(397434, 9, 4.4, .8, hp=130, ataque=.5, cola=.6, ini=False)))
    G('lamento_1', c(764001, 2.6, 3.0, hp=130, ataque=.2, cola=.6, ini=False)); G('lamento_2', c(619007, .34, 1.5, hp=130, ataque=.05, cola=.4, ini=False)); G('campeon_publico', c(397434, .3, 11, hp=120, ataque=.4, cola=.35, ini=False))
    P = {}
    for n, i, a, d, lp, hp in [('publico', 868982, 1.4, 18.2, 7000, 110), ('tension', 480765, 8, 14, 6000, 130), ('rueda', 636945, 8, 4, 5000, 200)]:
        x = filtro(filtro(lee(i, a, d), 'highpass', hp), 'lowpass', lp); y, P[n] = bucle(aplana(x, .8 if d > 5 else 1), 2 if d > 5 else .6); guarda(n, y, kb=80)
    print('periodos', {k: round(v, 4) for k, v in P.items()})
if __name__ == '__main__': ORIG = sys.argv[1]; os.makedirs(SALE, exist_ok=True); efectos(); publico()
