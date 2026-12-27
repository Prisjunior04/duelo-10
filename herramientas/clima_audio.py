# Lluvia, viento y truenos sintetizados desde cero (sin grabaciones): escribe assets/audio/{lluvia,viento,trueno_1,trueno_2}.mp3.  Uso: python herramientas/clima_audio.py   (numpy, scipy y ffmpeg)
import subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt
SR = 44100; rng = np.random.default_rng(7); SALE = 'assets/audio'
fil = lambda x, t, f, n=2: sosfiltfilt(butter(n, f, t, fs=SR, output='sos'), x)
def rosa(n): X = np.fft.rfft(rng.normal(size=n)); f = np.arange(len(X)); f[0] = 1; y = np.fft.irfft(X / f ** .5, n); return y / np.abs(y).max()
def bucle(x, P, cruce=1.0):  # P segundos que empalman consigo mismos, con un poco de margen al final para que el punto de salto caiga dentro
    n, c = int(P * SR), int(cruce * SR); y = x[:n].copy(); u = np.linspace(0, 1, c); y[:c] = x[:c] * np.sqrt(u) + x[n:n + c] * np.sqrt(1 - u); return np.concatenate([y, y[:int(.4 * SR)]])
def guarda(n, x, pico=.8, kb=80):
    x = (x / np.abs(x).max() * pico * 32767).astype('<i2'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', f'{SALE}/{n}.mp3'], input=x.tobytes(), check=True)
def lluvia(P=8):
    n = int((P + 2) * SR); x = fil(rosa(n), 'bandpass', [500, 9000]) * .55
    for _ in range(int(P * 170)):  # gotas sueltas cerca del oído
        i, m = rng.integers(0, n - 900), rng.integers(200, 800); f, t = rng.uniform(1500, 6500), np.arange(m) / SR; x[i:i + m] += np.sin(2 * np.pi * f * t) * np.exp(-t * rng.uniform(300, 900)) * rng.uniform(.02, .16) ** 1.3
    return bucle(x, P)
def viento(P=12):
    n = int((P + 2) * SR); t = np.arange(n) / SR; y = fil(rosa(n), 'lowpass', 420) * 1.0
    for f, a, w, p in [(330, .5, 1, 0), (520, .32, 2, 1.7), (790, .16, 3, 4.0)]: y += fil(rosa(n), 'bandpass', [f * .82, f * 1.2]) * a * (.55 + .45 * np.sin(2 * np.pi * w * t / P + p))
    return bucle(y * (.75 + .25 * np.sin(2 * np.pi * t / P + 1)), P, 1.5)
def trueno(d, golpe):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(9): en = rng.uniform(0, d * .45) if k else 0; e = np.where(t > en, np.exp(-(t - en) * rng.uniform(1.4, 3.2)) * np.minimum(1, (t - en) * 14), 0); x += sosfilt(butter(2, rng.uniform(90, 260), 'lowpass', fs=SR, output='sos'), rng.normal(size=n)) * e * (1 if not k else rng.uniform(.3, .8))
    return (x + fil(rng.normal(size=n), 'bandpass', [300, 2600]) * np.exp(-t * 7) * golpe) * np.minimum(1, (d - t) / 1.2)
guarda('lluvia', lluvia()); guarda('viento', viento()); guarda('trueno_1', trueno(4.6, .10)); guarda('trueno_2', trueno(5.4, .03))
