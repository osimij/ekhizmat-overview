"""Every letter pair, shaped with its kerning, at one weight: smallest gap between the two outlines."""
import sys,numpy as np,freetype as ft,uharfbuzz as hb
n,w=sys.argv[1],int(sys.argv[2]); p=f'out/{n}.ttf'; f=ft.Face(p); f.set_pixel_sizes(0,250); f.set_var_design_coords([w]); font=hb.Font(hb.Face(open(p,'rb').read())); font.set_variations({'wght':w})
ru='абвгғдеёжзийӣкқлмнопрстуӯфхҳцчҷшщъыьэюя'; la='abcdefghijklmnopqrstuvwxyz'; d={}
for c in ru+ru.upper()+la+la.upper()+'0123456789.,':
    f.load_char(c,ft.FT_LOAD_RENDER|ft.FT_LOAD_NO_HINTING); b=f.glyph.bitmap; a=np.array(b.buffer).reshape(b.rows,b.pitch)[:,:b.width]>96; L=np.full(400,9999); R=np.full(400,-9999); y=250-f.glyph.bitmap_top+np.arange(b.rows); m=a.any(1); L[y[m]]=f.glyph.bitmap_left+a.argmax(1)[m]; R[y[m]]=f.glyph.bitmap_left+b.width-a[:,::-1].argmax(1)[m]; d[c]=(L,R)
hit=[];N=0
for A,B in ((ru,ru),(ru.upper(),ru.upper()),(ru.upper(),ru),(la,la),(la.upper(),la.upper()),(la.upper(),la),(ru+ru.upper()+la,'.,'),('0123456789','0123456789')):
    for a in A:
        for b in B:
            u=hb.Buffer(); u.add_str(a+b); u.guess_segment_properties(); hb.shape(font,u); q=u.glyph_positions; g=q[0].x_advance+4*int((d[b][0]-d[a][1]).min()); N+=1
            if g<=4: hit.append((g,a+b))
print(n,w,N,'pairs, touching:',len(hit),sorted(hit)[:14])
