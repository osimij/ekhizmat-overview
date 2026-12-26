"""The finished pictures into the citizen app.  python3 pack.py [id,id]
  out/<id>.png  → life-scenes/<id>.webp       840 x 1120, the card
  page/<id>.png → life-scenes/<id>-page.webp  640 wide, cut to the thing's height, the head of the guide page
  (and both by night, -dark)
  sky.json: the flat ink at the top of each card. The card and the head of its page take it as their own colour,
  so either can be taller or wider than the picture without a seam."""
import sys, pathlib, json, statistics
from PIL import Image, ImageChops
here = pathlib.Path(__file__).parent; to = here / '../../apps/citizen/assets/life-scenes'; book = to / 'sky.json'; to.mkdir(exist_ok=True)
only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; sky = json.loads(book.read_text()) if book.exists() else {}; total = n = 0

def pictures(folder):
    for f in sorted((here / folder).glob('*.png')):
        id = f.stem.removesuffix('-dark')
        if (not only or id in only) and (here / 'cards' / f'{id}.mjs').exists(): yield id, f.stem[len(id):], Image.open(f).convert('RGB')
def save(picture, name):
    global total, n; picture.save(to / f'{name}.webp', quality=82, method=6); total += (to / f'{name}.webp').stat().st_size; n += 1

for id, dark, picture in pictures('out'):
    save(picture.resize((840, 1120), Image.LANCZOS), id + dark)
    p = Image.open(to / f'{id}{dark}.webp').convert('RGB').load(); top = [p[x, y] for y in range(4, 60) for x in range(0, 840, 2)]
    sky[id + dark] = '#%02x%02x%02x' % tuple(int(statistics.median(c[i] for c in top)) for i in range(3))
for id, dark, picture in pictures('page'):
    picture = picture.resize((640, 853), Image.LANCZOS); flat = Image.new('RGB', picture.size, sky[id + dark])
    drawn = ImageChops.difference(picture, flat).convert('L').point(lambda v: 255 * (v > 6)); rows = [drawn.crop((0, y, 640, y + 1)).histogram()[255] for y in range(853)]
    start = max(0, next(y for y, w in enumerate(rows) if w) - 16)
    fade = Image.new('L', (640, 853)); fade.putdata([int(255 * min(1, x / 38, (639 - x) / 38, max(0, y - start) / 12)) for y in range(853) for x in range(640)])   # a shadow or a rail may run off the side
    save(Image.composite(picture, flat, fade).crop((0, start, 640, 853)), f'{id}-page{dark}')
book.write_text(json.dumps(dict(sorted(sky.items())), indent=1) + '\n'); print(f'{n} pictures, {total // 1024} KB; {len(sky) // 2} cards in sky.json')
