import sys,os,subprocess,tempfile
from pathlib import Path
import ufoLib2
from ufoLib2.objects import Info
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
import numpy as np
from letters import Font
NAMES={}
def ufo(name,w,kern=None):
    F=Font(name,w); u=ufoLib2.Font(); i=u.info; i.familyName=name; i.styleName=str(w); i.unitsPerEm=1000; i.ascender=950; i.descender=-250; i.capHeight=round(F.C); i.xHeight=round(F.lo.Y)
    i.openTypeHheaAscender=i.openTypeOS2TypoAscender=i.openTypeOS2WinAscent=970; i.openTypeHheaDescender=i.openTypeOS2TypoDescender=-250; i.openTypeOS2WinDescent=250; i.openTypeHheaLineGap=i.openTypeOS2TypoLineGap=0; i.openTypeOS2WeightClass=w; i.openTypeOS2Selection=[7]
    def draw(gn,contours,width,codes):
        g=u.newGlyph(gn); g.width=round(width); g.unicodes=codes; p=g.getPen()
        for c in contours:
            for s in c:
                q=[(round(a,1),round(b,1)) for a,b in s[1:]]
                {'M':p.moveTo,'L':p.lineTo,'C':p.curveTo}[s[0]](*q)
            p.closePath()
    draw('.notdef',[],500,[])
    draw('space',[],238-10*F.g_,[32,160])
    for ch,g in F.out.items(): draw('u%04X'%ord(ch),g.final(),g.w,[ord(ch)])
    draw('u2009',[],120,[0x2009,0x202F])
    u.lib['public.glyphOrder']=['.notdef','space']+['u%04X'%ord(c) for c in F.out]+['u2009']
    return u,F
def profile(F,ch,N=44):
    """Left and right edges of a letter at heights from the baseline to its top."""
    from fontTools.pens.recordingPen import RecordingPen
    pts=[]; g=F.out[ch]
    for _,c in g.c:
        cur=None; st=c[0][1]
        for s in c+[('L',st)]:
            if s[0]=='M': cur=s[1]
            elif s[0]=='L': pts+=[tuple(cur[k]+(s[1][k]-cur[k])*t for k in(0,1)) for t in np.linspace(0,1,40)]; cur=s[1]
            else:
                a,b,e=s[1:]; pts+=[tuple((1-t)**3*cur[k]+3*t*(1-t)**2*a[k]+3*t*t*(1-t)*b[k]+t**3*e[k] for k in(0,1)) for t in np.linspace(0,1,40)]; cur=e
    P=np.array(pts); L=np.full(N,np.inf); R=np.full(N,np.inf); y=((P[:,1]+200)/1000*N).astype(int).clip(0,N-1)
    for j in range(N):
        m=y==j
        if m.any(): L[j]=P[m,0].min(); R[j]=g.w-P[m,0].max()
    return L,R
def kerning(F):
    lc='абвгғдеёжзийӣкқлмнопрстуӯфхҳцчҷшщъыьэюя'; uc=lc.upper(); la='abcdefghijklmnopqrstuvwxyz'; La=la.upper(); pun='.,-–»«'
    pr={c:profile(F,c) for c in lc+uc+la+La+pun}; N=44; yy=(np.arange(N)+.5)/N*1000-200; cap=150; K={}
    def white(a,b,hi):
        R=pr[a][1];L=pr[b][0]; m=(yy>0)&(yy<hi); g=np.minimum(R,cap)+np.minimum(L,cap); return np.minimum(g,cap*1.25)[m].mean(), (R+L)[yy>-200].min()
    ref={h:white(*p,h)[0] for h,p in ((F.lo.Y,'нн'),(F.C,'НН'))}
    for A,B in ((lc,lc),(uc,uc),(uc,lc),(la,la),(La,La),(La,la),(lc+uc+la+La,pun),(pun,lc+uc+la+La)):
        for a in A:
            for b in B:
                hi=F.C if (a in uc+La and b in uc+La) else F.lo.Y; w,mn=white(a,b,hi); d=w-ref[hi]
                k=-.46*max(0,d-18)
                if mn+k<46: k=max(k,min(0,46-mn))          # never let two letters close up
                if mn<30: k=30-mn
                k=max(k,-76); 
                if abs(k)>=6: K[('u%04X'%ord(a),'u%04X'%ord(b))]=round(k)
    return K
def build(name,out):
    out=Path(out).resolve(); out.mkdir(exist_ok=True,parents=True); t=Path(tempfile.mkdtemp()); ds=DesignSpaceDocument(); ds.addAxisDescriptor(name='Weight',tag='wght',minimum=300,default=400,maximum=800)
    for w in (400,300,800):
        u,F=ufo(name,w); k=kerning(F); u.kerning.update(k); u.save(t/f'{name}-{w}.ufo'); ds.addSourceDescriptor(filename=f'{name}-{w}.ufo',path=str(t/f'{name}-{w}.ufo'),name=str(w),familyName=name,styleName=str(w),location={'Weight':w})
    ds.write(t/'f.designspace')
    r=subprocess.run([sys.executable,'-m','fontmake','-m',str(t/'f.designspace'),'-o','variable','--keep-overlaps','--output-path',str(out/f'{name}.ttf')],capture_output=True,text=True)
    if r.returncode: print(r.stdout[-1500:],r.stderr[-2500:]); sys.exit(1)
    f=TTFont(out/f'{name}.ttf'); f.flavor='woff2'; f.save(out/f'{name}.woff2'); print(name,len(f.getBestCmap()),'chars',os.path.getsize(out/f'{name}.woff2')//1024,'KB kern',len(k))
if __name__=='__main__': build(sys.argv[1],'out')
