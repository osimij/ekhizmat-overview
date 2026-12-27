"""<from, print by default>/*.png -> one optical size on one ground line -> <folder>/<id>.webp and <id>-dark.webp
python3 pack.py <folder> id[,id] [from]"""
import sys, pathlib
from PIL import Image
here = pathlib.Path(__file__).parent; to = pathlib.Path(sys.argv[1]); src = here / (sys.argv[3] if len(sys.argv) > 3 else 'print'); W, H, GROUND, SIDE = 800, 640, 556, 468
for i in sys.argv[2].split(','):
    light = Image.open(src / f'{i}.png'); x0, y0, x1, y1 = light.getchannel('A').point(lambda a: 255 if a > 235 else 0).getbbox()
    w, h = x1 - x0, y1 - y0; k = min(SIDE / (w * h) ** .5, 600 / w, 510 / h)
    for name in (i, i + '-dark'):
        im = Image.open(src / f'{name}.png').convert('RGBa'); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        page = Image.new('RGBa', (W, H)); page.paste(im, (round(W / 2 - (x0 + x1) / 2 * k), round(GROUND - y1 * k))); page.convert('RGBA').save(to / f'{name}.webp', quality=86, method=6)
    print(i, round(k, 2), (to / f'{i}.webp').stat().st_size // 1024, 'KB')
