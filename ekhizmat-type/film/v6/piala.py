"""Paints the cobalt and white cotton-boll pattern of a Tajik tea bowl -> data/crafts/piala.png (wraps left to right)."""
from PIL import Image, ImageDraw, ImageFilter; import math, random
W, H, S = 3072, 768, 2; im = Image.new('RGB', (W * S, H * S), (10, 34, 128)); d = ImageDraw.Draw(im); w, h = W * S, H * S; IV, GD, BL = (244, 240, 228), (196, 146, 52), (10, 34, 128); random.seed(4)
def blob(cx, cy, r, a, k=.62, col=IV, out=GD, t=10):
    P = [(cx + r * math.cos(q) * math.cos(a) - r * k * math.sin(q) * math.sin(a), cy + r * math.cos(q) * math.sin(a) + r * k * math.sin(q) * math.cos(a)) for q in [i / 60 * 2 * math.pi for i in range(60)]]; d.polygon(P, fill=col); d.line(P + [P[0], P[1]], fill=out, width=t, joint='curve')
def boll(cx, cy, s, up=1):
    for a, r, o in ((-2.45, 1.0, .92), (-.69, 1.0, .92), (-1.57, 1.18, 1.12)):
        x, y = cx + math.cos(a) * s * o, cy + math.sin(a) * s * o * up; blob(x, y, s * r * .78, a * up)
        for j in range(-2, 3): q = a * up + j * .22; d.line([(cx + math.cos(q) * s * .55, cy + math.sin(q) * s * .55), (cx + math.cos(q) * s * (1.45 + .15 * (2 - abs(j))), cy + math.sin(q) * s * (1.45 + .15 * (2 - abs(j))))], fill=BL, width=int(s * .045))
    blob(cx, cy + s * .12 * up, s * .26, 0, .8, GD, IV, 7)
n = 7
P = [(x, h * (.80 + .055 * math.cos(x / w * 2 * math.pi * n))) for x in range(0, w + 20, 20)]; d.line(P, fill=GD, width=16, joint='curve')
for i in range(-1, n + 1): x = (i + .5) * w / n; boll(x, h * .56, h * .185); boll(x + w / n / 2, h * .74, h * .085)
for y, t, c in ((.045, 46, GD), (.085, 14, IV), (.925, 14, IV), (.965, 34, GD)): d.line([(0, h * y), (w, h * y)], fill=c, width=t)
for i in range(72): x = (i + .5) * w / 72; d.ellipse((x - 17, h * .135 - 17, x + 17, h * .135 + 17), fill=IV)
im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)).save('data/crafts/piala.png')
