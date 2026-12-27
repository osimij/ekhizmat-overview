"""How far the dutor stands in front of the drums (K-weighted), second by second, and the finished mix's loudness."""
import numpy as np, soundfile as sf, subprocess
from scipy import signal as sg
a, SR = sf.read('build/dutor_solo_raw.wav'); b, _ = sf.read('build/score_raw.wav'); K = sg.butter(2, 90, 'hp', fs=SR, output='sos'); H = lambda x: sg.sosfiltfilt(K, x, axis=0) + .58 * sg.sosfiltfilt(sg.butter(2, 1700, 'hp', fs=SR, output='sos'), x, axis=0); a, b = H(a), H(b); W = SR; hp = sg.sosfiltfilt(sg.butter(4, 600, 'hp', fs=SR, output='sos'), np.stack([a[:, 0], b[:, 0]]), axis=1); g = (hp[0] @ hp[1]) / (hp[0] @ hp[0]); r = b - g * a
f = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12); print('dutor minus drums, dB:', [round(f(g * a[i * W:(i + 1) * W]) - f(r[i * W:(i + 1) * W]), 1) for i in range(25)])
for n in ('score', 'dutor_solo'): e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'build/{n}.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; print(n, [l.strip() for l in e[e.rindex('Summary'):].splitlines() if l.strip()[:2] in ('I:', 'LR') or 'Peak:' in l])
