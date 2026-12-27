"""poster/*.png -> <folder>/<id>.webp and <id>-dark.webp, 840x1120, and sky.json: the flat ink at the top
of each, so a card can be taller than its picture
python3 pack-poster.py ../../../apps/citizen/assets/life-scenes [id,id]"""
import sys, pathlib, json, statistics
from PIL import Image
src = pathlib.Path(__file__).parent / 'poster'; to = pathlib.Path(sys.argv[1]); only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
book = to / 'sky.json'; sky = json.loads(book.read_text()) if book.exists() else {}
for f in sorted(src.glob('*.png')):
    if only and f.stem.removesuffix('-dark') not in only: continue
    out = to / f'{f.stem}.webp'; Image.open(f).convert('RGB').resize((840, 1120), Image.LANCZOS).save(out, quality=80, method=6)
    page = Image.open(out).convert('RGB'); top = list(page.crop((0, 4, 840, 60)).getdata()); sky[f.stem] = '#%02x%02x%02x' % tuple(int(statistics.median(p[i] for p in top)) for i in range(3)); print(f.stem, out.stat().st_size // 1024, 'KB', sky[f.stem])
book.write_text(json.dumps(sky, indent=1) + '\n')
