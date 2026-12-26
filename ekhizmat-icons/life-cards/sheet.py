"""One contact sheet of finished or draft pictures, to judge the cards together.
python3 sheet.py <out.png> [draft|out] [columns] [id,id] [--dark]"""
import sys, pathlib
from PIL import Image
here = pathlib.Path(__file__).parent; a = [x for x in sys.argv[1:] if x != '--dark']; dark = '-dark' if '--dark' in sys.argv else ''
to, folder, cols = a[0], a[1] if len(a) > 1 else 'out', int(a[2]) if len(a) > 2 else 8
ids = a[3].split(',') if len(a) > 3 else sorted(f.stem for f in (here / 'cards').glob('*.mjs'))
W, H, gap = 360, 480, 10; rows = -(-len(ids) // cols); page = Image.new('RGB', (cols * (W + gap) + gap, rows * (H + gap) + gap), '#0f0f10' if dark else 'white')
for i, k in enumerate(ids):
    f = here / folder / f'{k}{dark}.png'
    if f.exists(): page.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (gap + i % cols * (W + gap), gap + i // cols * (H + gap)))
page.save(to)
