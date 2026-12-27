"""How close is each letter to the same letter in known fonts? Both are stretched to one box, then overlapped."""
import sys,os,json
import numpy as np, freetype as ft
from PIL import Image
L=os.path.expanduser('~/Library/Fonts/'); S='/System/Library/Fonts/'; U=S+'Supplemental/'
REF={'NavKhat':('../NavKhat.ttf',0),'Narm':('../n/out/Narm.ttf',0),'Manrope':(L+'Manrope-Regular.ttf',0),'Inter':(L+'Inter-VariableFont_slnt,wght.ttf',0),'San Francisco':(S+'SFNS.ttf',0),'Helvetica Neue':(S+'HelveticaNeue.ttc',0),'Arial':(U+'Arial.ttf',0),'PT Sans':(U+'PTSans.ttc',None),'Verdana':(U+'Verdana.ttf',0),'Tahoma':(U+'Tahoma.ttf',0),'Trebuchet':(U+'Trebuchet MS.ttf',0),'Suisse':(L+'SuisseIntl-Regular.ttf',0),'Graphik':(L+'Graphik-Regular-Web.ttf',0)}
T='абвгғдежзийӣкқлмнопрстуӯфхҳцчҷшщъыьэюя'; T+=T.upper()+'0123456789'+'bdfghijklmnqrstuvwzDFGIJLNQRSUVWZ'
def load(p,i):
    if i is None:
        for i in range(12):
            f=ft.Face(p,i)
            if f.style_name==b'Regular' and b'Caption' not in f.family_name and b'Narrow' not in f.family_name: break
    f=ft.Face(p,i); f.set_pixel_sizes(0,300)
    try:
        ax=f.get_variation_info().axes; f.set_var_design_coords([400 if a.tag=='wght' else a.default for a in ax])
    except Exception: pass
    r={}
    for c in T:
        if not f.get_char_index(ord(c)): continue
        f.load_char(c,ft.FT_LOAD_RENDER|ft.FT_LOAD_NO_HINTING); b=f.glyph.bitmap
        if b.width: r[c]=np.asarray(Image.fromarray(np.array(b.buffer,np.uint8).reshape(b.rows,b.pitch)[:,:b.width]).resize((160,200),Image.LANCZOS))>127
    return r
R={k:load(*v) for k,v in REF.items() if os.path.exists(v[0])}
def table(n,g,skip=()):
    best={}
    for c,a in g.items():
        q=[((a&r[c]).sum()/(a|r[c]).sum(),k) for k,r in R.items() if c in r and k not in skip and k!=n]
        if q: best[c]=max(q)
    v=np.array([b[0] for b in best.values()]); 
    print(f"{n:8} {len(v)} characters | nearly the same (97%+): {(v>=.97).sum():3} | 90%+: {(v>=.90).sum():3} | median {np.median(v)*100:.0f}% | most different:",' '.join(c for c,_ in sorted(best.items(),key=lambda x:x[1])[:16]),'| closest:',' '.join(f'{c}({b[1]})' for c,b in sorted(best.items(),key=lambda x:-x[1][0])[:5]))
print(list(R)); 
print('NavKhat to Manrope:',(np.array([(R['NavKhat'][c]&R['Manrope'][c]).sum()/(R['NavKhat'][c]|R['Manrope'][c]).sum() for c in R['Manrope'] if c in R['NavKhat']])>=.97).sum())
table('NavKhat',R['NavKhat'],('Narm',))
for n in ('Devon','Sutun','Qonun'): table(n,load(f'out/{n}.ttf',0))
