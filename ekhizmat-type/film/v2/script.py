"""Outlines for the Perso-Arabic line, shaped with Noto Nastaliq (SIL OFL) by HarfBuzz."""
import uharfbuzz as hb, json, os, sys
from fontTools.ttLib import TTCollection, TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
here=os.path.dirname(os.path.abspath(__file__)); P='/System/Library/Fonts/NotoNastaliq.ttc'
f=TTCollection(P).fonts[0]; print(f['name'].getDebugName(4), f['name'].getDebugName(13))
b=open(P,'rb').read(); face=hb.Face(b,0); font=hb.Font(face); upm=face.upem; out={}
for k,t in {'tojiki':'تاجیکی'}.items():
    buf=hb.Buffer(); buf.add_str(t); buf.direction='rtl'; buf.script='Arab'; buf.language='fa'; hb.shape(font,buf)
    gs=f.getGlyphSet(); pen=SVGPathPen(gs); x=y=0
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        gs[f.getGlyphName(i.codepoint)].draw(TransformPen(pen,(1,0,0,-1,x+p.x_offset,-(y+p.y_offset)))); x+=p.x_advance; y+=p.y_advance
    out[k]={'d':pen.getCommands(),'w':x,'upm':upm}
json.dump(out,open(here+'/build/script.json','w')); print({k:v['w'] for k,v in out.items()})
