import numpy as np, soundfile as sf
from scipy import signal as sg
y, sr = sf.read('build/score.wav'); m = y.mean(1); db = lambda v: 20 * np.log10(v + 1e-9)
print('loudness per second (dB rms):', ' '.join(f'{db(np.sqrt((m[i*sr:(i+1)*sr]**2).mean())):.0f}' for i in range(int(len(m) / sr))))
f, t, Z = sg.stft(m, sr, nperseg=1024, noverlap=1024 - 240); M = np.log1p(200 * np.abs(Z)); flux = np.maximum(np.diff(M, axis=1), 0).sum(0); ft = t[1:]; med = sg.medfilt(flux, 151)
C = {'Q': 4.5, 'F': 5.917, 'J': 6.96, 'U': 7.875, 'H': 8.86, 'I': 9.59, 'row1': 10.22, 'row6': 11.053, 'pl1': 12, 'pl3': 13, 'pl5': 14, 'cl2': 15, 'wd3': 17, 'thr': 18, 'fold1': 20.08, 'fold4': 21.03, 'fold8': 21.78, 'silk': 22, 'silk1': 23.5, 'silk2': 25, 'phone': 26.25, 'turn': 29.5, 'scroll': 31.2, 'mac': 32.5, 'w1': 34.25, 'w2': 34.75, 'w3': 35.25, 'N': 36.833, 'last': 37.833}
for k, c in C.items(): w = (ft > c - .07) & (ft < c + .07); i = np.argmax(flux[w]); print(f'{k} {1000 * (ft[w][i] - c):+.0f}ms x{flux[w][i] / max(med[w][i], 1):.1f}', end='; ')
print('\nclipped samples', int((np.abs(y) > .99).sum()), 'silence at end', db(np.abs(y[-2400:]).max()).round())
