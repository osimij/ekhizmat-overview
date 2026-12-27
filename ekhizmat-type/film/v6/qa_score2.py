"""Numbers for the score: loudness over time, how far the hand sounds sit under the dutor, clicks, and strokes against cuts."""
import soundfile as sf, numpy as np, scipy.signal as sg, scipy.ndimage as ndi, json
a, SR = sf.read('build/score.wav', always_2d=True); b, _ = sf.read('build/dutor_solo.wav', always_2d=True); m, d = a.mean(1), b.mean(1); n = min(len(m), len(d)); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
g = (m[:n] @ d[:n]) / (d[:n] @ d[:n]); h = m[:n] - g * d[:n]; print('length', round(len(m) / SR, 2), 'peak', round(20 * np.log10(np.abs(a).max()), 2))
print('second: mix / hands under dutor'); print(' '.join(f'{i}:{db(m[i*SR:(i+1)*SR]):.0f}/{db(h[i*SR:(i+1)*SR]) - db(g*d[i*SR:(i+1)*SR]):.0f}' for i in range(54)))
_, t, Z = sg.stft(d, SR, nperseg=1024, noverlap=1024 - 128); M = np.log1p(300 * np.abs(Z)); f = np.maximum(0, np.diff(M[4:200], axis=1)).sum(0); f = ndi.gaussian_filter1d(f, 2); base = ndi.median_filter(f, 401); pk, _ = sg.find_peaks(f, height=base * 1.8 + .5, distance=int(.07 * SR / 128)); on = t[pk + 1]
c = 0; r = []
for l in open('cut.txt'):
    if l.strip() and l[0] != '#': s = l.split(); k = on[np.argmin(abs(on - c))]; r.append(f'{s[0]} {c:.2f} {1000 * (k - c):+.0f}ms'); c += float(s[1])
print(len(on), 'strokes; nearest stroke to each cut:', '; '.join(r)); j = np.abs(np.diff(m)); print('largest step', round(j.max(), 3), 'at', round(np.argmax(j) / SR, 3))
