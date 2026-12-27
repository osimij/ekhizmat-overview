"""The light a pierced lantern throws: eight-pointed stars and small crosses -> data/crafts/stars.png (tiles)."""
from PIL import Image, ImageDraw, ImageFilter; import math
N, S = 1536, 3; T = N * S // 6; im = Image.new('L', (N * S, N * S), 0); d = ImageDraw.Draw(im)
star = lambda x, y, r, k, n, a=0: d.polygon([(x + (r if i % 2 == 0 else r * k) * math.cos(a + i * math.pi / n), y + (r if i % 2 == 0 else r * k) * math.sin(a + i * math.pi / n)) for i in range(2 * n)], fill=255)
for i in range(-1, 8):
    for j in range(-1, 8):
        x, y = i * T, j * T; star(x, y, T * .27, .765, 8); star(x + T / 2, y + T / 2, T * .17, .42, 4, math.pi / 4)
        for q in (0, 1): d.ellipse([x + (T / 2 if q else 0) - T * .035, y + (0 if q else T / 2) - T * .035, x + (T / 2 if q else 0) + T * .035, y + (0 if q else T / 2) + T * .035], fill=255)
im.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)).save('data/crafts/stars.png')
