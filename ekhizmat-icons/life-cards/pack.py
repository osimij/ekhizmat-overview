"""The finished pictures into the citizen app, as SVG.  python3 pack.py [id,id]
  out/<id>.png  → life-scenes/<id>.svg       the card
  page/<id>.png → life-scenes/<id>-page.svg  the thing alone on nothing, cut to its height: the head of the guide page
  (and both by night, -dark)
  sky.json: the flat ink at the top of each card. The card and the head of its page take it as their own colour,
  so either can be taller or wider than the picture without a seam."""
import sys, os, pathlib, json, gzip, re
from concurrent.futures import ProcessPoolExecutor
from shapes import trace, svg
here = pathlib.Path(__file__).parent; to = here / '../../apps/citizen/assets/life-scenes'; book = to / 'sky.json'
W, H, AIR, FADE = 1200, 1600, 30, 70            # in SVG units: the card, the air over the thing on the page, how softly a shadow ends at the side
long = lambda c: c if len(c) == 7 else '#' + ''.join(x * 2 for x in c[1:])

def pack(id):
    size = 0; sky = {}
    def save(name, text):
        nonlocal size; (to / f'{name}.svg').write_text(text); size += len(gzip.compress(text.encode(), 9, mtime=0))
    card = trace(here / f'out/{id}.png', here / f'out/{id}-dark.png')
    for n, dark in enumerate(('', '-dark')):
        sky[id + dark] = long(card[0][n]); save(id + dark, svg(card, n, f'0 0 {W} {H}', f'<path fill="{card[0][n]}" d="M0 0h{W}v{H}H0z"/>'))
    page = trace(here / f'page/{id}.png', here / f'page/{id}-dark.png'); xs, ys = [], []
    for *_, d in page[1:]:                       # every point of every shape, to find the top and what runs off the sides
        x = y = 0
        for op, nums in re.findall(r'([Mclhv])([^Mclhvz]*)', d):
            v = [int(k) for k in re.findall(r'-?\d+', nums)]
            if op == 'M': x, y = v; xs.append(x); ys.append(y); continue
            step = {'c': 6, 'l': 2, 'h': 1, 'v': 1}[op]
            for i in range(0, len(v), step): x += 0 if op == 'v' else v[i] if op == 'h' else v[i + step - 2]; y += 0 if op == 'h' else v[i + step - 1]; xs.append(x); ys.append(y)
    top = max(0, min(ys) - AIR)
    for n, dark in enumerate(('', '-dark')):
        if page[0][n] != card[0][n]: print(f'{id}{dark}: the page stands on {page[0][n]}, the card on {card[0][n]}')
        c = page[0][n]; ends = [(0, FADE)] * (min(xs) <= 0) + [(W, -FADE)] * (max(xs) >= W); over = ''
        if ends:                                 # a shadow or a rail that runs off the side melts into the ground
            over = '<defs>' + ''.join(f'<linearGradient id="{"lr"[a > 0]}" gradientUnits="userSpaceOnUse" x1="{a}" x2="{a + b}" y1="0" y2="0"><stop stop-color="{c}"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></linearGradient>' for a, b in ends) + '</defs>' \
                + ''.join(f'<path fill="url(#{"lr"[a > 0]})" d="M{min(a, a + b)} {top}h{FADE}V{H}h-{FADE}z"/>' for a, b in ends)
        save(f'{id}-page{dark}', svg(page, n, f'0 {top} {W} {H - top}', over=over))
    return id, sky, size, len(card)

if __name__ == '__main__':
    only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; sky = json.loads(book.read_text()) if book.exists() else {}; total = 0; to.mkdir(exist_ok=True)
    ids = [f.stem for f in sorted((here / 'cards').glob('*.mjs')) if not only or f.stem in only]
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 4) - 2)) as pool:
        for id, ground, size, shapes in pool.map(pack, ids): sky |= ground; total += size; print(f'{id}: {shapes} shapes, {size / 4096:.1f} KB a picture')
    book.write_text(json.dumps(dict(sorted(sky.items())), indent=1) + '\n'); print(f'{len(ids) * 4} pictures, {total // 1024} KB as sent; {len(sky) // 2} cards in sky.json')
