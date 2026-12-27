"""Puts the page inside Safari on the Mac."""
import glob, numpy as np; from PIL import Image, ImageDraw
O = '../data/screens/'
sh = Image.open(O + 'shell.png').convert('RGB')
for f in glob.glob(O + 'm[12]/*.png'): p = Image.open(f).convert('RGB'); w = sh.copy(); w.paste(p, (0, 164)); w.save(f)
