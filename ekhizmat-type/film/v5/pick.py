# python pick.py DIR OUT COLS WIDTH i i i …  -> labelled contact sheet of finished frames
import sys, cv2, numpy as np; d, o, c, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); L = [int(x) for x in sys.argv[5:]]; h = w * 9 // 16; r = -(-len(L) // c); S = np.zeros((r * (h + 4), c * (w + 4), 3), 'u1')
for k, i in enumerate(L):
    a = cv2.resize(cv2.imread(f'{d}/{i:05d}.png'), (w, h), interpolation=cv2.INTER_AREA); cv2.putText(a, str(i), (6, h - 8), 0, .45, (90, 200, 90), 1, cv2.LINE_AA); y, x = k // c * (h + 4), k % c * (w + 4); S[y:y + h, x:x + w] = a
cv2.imwrite(o, S, [1, 90])
