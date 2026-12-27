import sys
from PIL import Image
o, s, *f = sys.argv[1:]; I = [Image.open(x) for x in f]; w = max(i.width for i in I); S = Image.new('RGB', (w, sum(i.height for i in I))); y = 0
for i in I: S.paste(i, (0, y)); y += i.height
S.resize((int(S.width * float(s)), int(S.height * float(s)))).save(o, quality=90)
