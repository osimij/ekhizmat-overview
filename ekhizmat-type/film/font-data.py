"""Exports NavKhat's nine master corners (wdth x wght) so the film can
interpolate every letter on its own, exactly as the variable font does."""
import json, io, os, plistlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
import uharfbuzz as hb
here=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(here,'../../design-system/assets/fonts/NavKhat.woff2')
# The web file carries no glyph names. The drawings list them in the same order.
NAMES=plistlib.load(open(os.path.join(here,'../release/sources/NavKhat-Regular.ufo/lib.plist'),'rb'))['public.glyphOrder']
W=[75,100,125]; G=[300,400,800]
corners=[(w,g) for w in W for g in G]
insts=[]
for w,g in corners:
    f=TTFont(SRC); f.flavor=None; f.setGlyphOrder(NAMES); f=instantiateVariableFont(f,{'wdth':w,'wght':g},overlap=0); b=io.BytesIO(); f.save(b)
    insts.append((f,b.getvalue()))
base=insts[4][0]; order=base.getGlyphOrder(); cmap=base.getBestCmap()
glyphs={}; bad=[]
def outline(f,n):
    gs=f.getGlyphSet(); g=f['glyf']; c,e,fl=g[n].getCoordinates(g)
    return [list(map(tuple,c)),list(e),[x&1 for x in fl]]
for n in order:
    o=[outline(f,n) for f,_ in insts]
    if any(x[1]!=o[0][1] or x[2]!=o[0][2] for x in o): bad.append(n); continue
    glyphs[n]={'e':o[0][1],'f':''.join(map(str,o[0][2])),
      'p':[[round(v) for pt in x[0] for v in pt] for x in o],
      'a':[f['hmtx'][n][0] for f,_ in insts]}
print('glyphs',len(glyphs),'incompatible',bad)
chars=[c for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяҒғӢӣҚқӮӯҲҳҶҷ0123456789.,:;!?–—-«»()/№%+@& " if ord(c) in cmap]
kern={}
fonts=[hb.Font(hb.Face(b)) for _,b in insts]
for a in chars:
    for b in chars:
        ks=[]
        for i,hf in enumerate(fonts):
            buf=hb.Buffer(); buf.add_str(a+b); buf.guess_segment_properties(); hb.shape(hf,buf,{'kern':True,'liga':False,'calt':False})
            ks.append(buf.glyph_positions[0].x_advance-insts[i][0]['hmtx'][cmap[ord(a)]][0])
        if any(ks): kern[a+b]=ks
av=base and TTFont(SRC)
avar={t:sorted(m.items()) for t,m in av['avar'].segments.items()} if 'avar' in av else {}
print('kern pairs',len(kern),'avar',avar)
o2=base['OS/2']
tnum={}
for s in av['GSUB'].table.FeatureList.FeatureRecord:
    if s.FeatureTag=='tnum':
        for li in s.Feature.LookupListIndex:
            for st in av['GSUB'].table.LookupList.Lookup[li].SubTable:
                st=getattr(st,'ExtSubTable',st); tnum.update(getattr(st,'mapping',{}))
os.makedirs(here+'/build',exist_ok=True)
json.dump({'order':order,'cmap':{chr(k):v for k,v in cmap.items()},'glyphs':glyphs,'kern':kern,'avar':avar,'tnum':tnum,
 'm':{'asc':base['hhea'].ascent,'desc':base['hhea'].descent,'x':o2.sxHeight,'cap':o2.sCapHeight}},open(here+'/build/font.json','w'),ensure_ascii=False)
print(os.path.getsize(here+'/build/font.json')//1024,'KB',len(tnum))
