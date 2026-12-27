"""Own letters on NavKhat's proven rhythm. Straight strokes stay straight; round strokes end in an upright cut."""
import sys
from copy import deepcopy
from pathlib import Path
import ufoLib2
from fontTools.cu2qu import curves_to_quadratic
from ufoLib2.objects import Contour, Point
HERE=Path(__file__).resolve().parent; TYPE=HERE.parent
sys.path.insert(0,str(TYPE/'narm'))
import draw
from draw import Master, STYLES, xy, bbox, isect
hyp=lambda s:(1+s*s)**.5
class B:
    """A contour as segments: ('L',p) | ('Q',offs,p) | ('C',a,b,p)."""
    def __init__(s,p): s.p=p; s.s=[]
    def L(s,*ps):
        for p in ps: s.s.append(('L',p))
        return s
    def C(s,a,b,p): s.s.append(('C',a,b,p)); return s
    def Q(s,o,p): s.s.append(('Q',o,p)); return s
    def h(s,p,k=.56,k2=None):  # leaves level, arrives upright
        a=s.end(); return s.C((a[0]+k*(p[0]-a[0]),a[1]),(p[0],p[1]-(k2 or k)*(p[1]-a[1])),p)
    def v(s,p,k=.56,k2=None):  # leaves upright, arrives level
        a=s.end(); return s.C((a[0],a[1]+k*(p[1]-a[1])),(p[0]-(k2 or k)*(p[0]-a[0]),p[1]),p)
    def end(s): return s.s[-1][-1] if s.s else s.p
def poly(*p): return B(p[0]).L(*p[1:])
def parse(ct):
    P=ct.points; on=[i for i,p in enumerate(P) if p.segmentType]; n=len(P); b=B(xy(P[on[0]]))
    for a,c in zip(on,on[1:]+[on[0]+n]):
        o=[xy(P[i%n]) for i in range(a+1,c)]; e=xy(P[c%n]); b.s.append(('Q',o,e) if o else ('L',e))
    return b
def write(font_glyphs):
    """font_glyphs: the same glyph in every master, as lists of B. Cubics become quadratics with one shared structure."""
    res=[[] for _ in font_glyphs]
    for cs in zip(*font_glyphs):
        assert len({tuple((x[0],len(x[1]) if x[0]=='Q' else 0) for x in c.s) for c in cs})==1
        pts=[[Point(*map(lambda z:round(float(z),1),c.p),'line')] for c in cs]
        for segs in zip(*(c.s for c in cs)):
            if segs[0][0]=='L':
                for q,x in zip(pts,segs): q.append(Point(round(float(x[1][0]),1),round(float(x[1][1]),1),'line'))
                continue
            if segs[0][0]=='C':
                cur=[((q[-1].x,q[-1].y),*x[1:]) for q,x in zip(pts,segs)]
                offs=[(c[1:-1],c[-1]) for c in curves_to_quadratic(cur,[.6]*len(cur))]
            else: offs=[(x[1],x[2]) for x in segs]
            for q,(o,e) in zip(pts,offs):
                q+=[Point(round(float(x),1),round(float(y),1),None) for x,y in o]+[Point(round(float(e[0]),1),round(float(e[1]),1),'qcurve')]
        for r,q,c in zip(res,pts,cs):
            if (q[-1].x,q[-1].y)==(q[0].x,q[0].y): q[0]=q.pop()
            k=Contour(); k.points=q; r.append(k)
    # every master must keep the same closing structure
    return res
# ---------- upright cuts ----------
def level(a,b): return abs(a[1]-b[1])<1.5
def cuts(b,o):
    """Turn each level cut at the end of a round stroke into an upright one."""
    S=b.s; n=len(S); P=lambda i:S[(i-1)%n][-1]; hit=[]
    for i in range(n):
        if S[i][0]!='L': continue
        p,c=S[i-1],S[(i+1)%n]
        if p[0]!='Q' or c[0]!='Q': continue
        a0=P(i-1); a1=P(i); b0=S[i][-1]; b1=c[-1]
        if not(level(a0,p[1][0]) and level(c[1][-1],b1)): continue
        if abs(a1[1]-b0[1])>.35*abs(a1[0]-b0[0])+1: continue
        if abs(a0[1]-b1[1])<10: continue
        hit.append(i)
    for i in hit:
        a0=P(i-1); a1=P(i); b0=S[i][-1]; b1=S[(i+1)%n][-1]
        first=abs(a1[0]-a0[0])>=abs(b0[0]-b1[0])          # the outer edge comes first
        O,I,oc=(a0,b1,a1) if first else (b1,a0,b0)
        t=abs(O[1]-I[1])
        if t<10: continue
        sy=1 if O[1]>I[1] else -1; R=(oc[0]-O[0])*o['reach']; xe=O[0]+R
        d=o['drop']*abs(oc[1]-O[1]); tt=t*o['tt']; yo=O[1]-sy*d; yi=yo-sy*tt; Ri=xe-I[0]; di=abs(I[1]-yi)
        def edge(S0,E,R,d):
            m=o['end']*d/abs(R); u=o['h2']*R
            return (S0[0]+o['h1']*R,S0[1]),(E[0]-u,E[1]+sy*abs(u)*m)
        eo,ei=(xe,yo),(xe,yi); oa,ob=edge(O,eo,R,d); ia,ib=edge(I,ei,Ri,di)
        if first: S[i-1]=('C',oa,ob,eo); S[i]=('L',ei); S[(i+1)%n]=('C',ib,ia,I)
        else:     S[i-1]=('C',ia,ib,ei); S[i]=('L',eo); S[(i+1)%n]=('C',ob,oa,O)
    b.p=S[-1][-1]; return len(hit)
O=dict(reach=.95,drop=.40,tt=1.06,end=1.95,h1=.30,h2=.32)
ROUND='c C G S s two three five six nine two.tf three.tf six.tf nine.tf ae uni0441 uni0421 uni0435 uni0415x uni0437 uni0417 uni044D uni042D uni0454 uni0404 e'.split()
# ---------- drawings ----------
def box(M,c): b=[bbox(k) for k in M.g(c).contours]; return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
def a_(M,o):
    g=M.g('а'); P=[p for p in g.contours[0].points if p.segmentType]; x0,_,x1,_=box(M,'а'); v,h,Y=M.v,M.h,M.xh
    xi=x1-v; e=[p for p in M.g('е').contours[0].points if p.segmentType]; by=e[5].y; bt=M.g('е').contours[1].points[0].y
    cx=P[3].x; T=P[3].y; ti=P[6].y; sh=P[2].y
    top=B((x1,0)).L((x1,sh)).v((cx,T),.60,.56)
    R=(P[4].x-cx)*.93; xe=cx+R; d=O['drop']*(T-P[4].y); yo=T-d; tt=(T-ti)*O['tt']; yi=yo-tt; m=O['end']*d/abs(R)
    top.C((cx+O['h1']*R,T),(xe-O['h2']*R,yo+abs(O['h2']*R)*m),(xe,yo)).L((xe,yi))
    ci=cx+.02*(x1-x0); Ri=xe-ci; mi=O['end']*(ti-yi)/abs(Ri)
    top.C((xe-O['h2']*Ri,yi+abs(O['h2']*Ri)*mi),(ci+O['h1']*Ri,ti),(ci,ti)).h((xi,sh-.01*Y),.56,.60)
    # a level bowl: its bar sits on the same line as the bar of е and э
    top.L((xi,bt)); bx=x0+.46*(xi-x0); bot=-6; m1=(bt+bot)/2+4
    top.L((bx,bt)).h((x0,m1),.56).v((x0+.42*(xi-x0),bot),.56)
    cr=.150*Y; top.C((x0+.42*(xi-x0)+.36*(xi-x0),bot),(xi-.12*(xi-x0),bot+.42*cr),(xi,cr*.62)).L((xi,0))
    hi=h*.93; xl=x0+v*1.0; m2=(by+bot+hi)/2; ix=x0+.45*(xi-x0)
    inn=B((xi,by)).L((xi,by-.055*Y)).C((xi,bot+hi+.09*Y),(ix+.32*(xi-ix)+.2*(xi-ix),bot+hi),(ix,bot+hi)).h((xl,m2),.56).v((bx+.02*(xi-x0),by),.56)
    return [top,inn]
def y_(M,o,c='у'):
    P=[xy(p) for p in M.g(c).contours[0].points if p.segmentType]; Y=max(p[1] for p in P); tops=sorted(p[0] for p in P if abs(p[1]-Y)<1.6)
    l0,l1,r0,r1=tops; tail=o; i=P.index((l0,Y)); j=P[(i+1)%len(P)] if P[(i+1)%len(P)][1]<.3*Y else P[i-1]; assert j[1]<.2*Y,(P,j)
    sl=(j[0]-l0)/(Y-j[1]); x2=j[0]+(0); sr=(r0-j[0])/(Y-j[1])
    b=lambda y:r0-sr*(Y-y)
    t=(r0-l1)/(sl+sr); crot=(l1+sl*t,Y-t)
    return [poly((r1,Y),(r0,Y),crot,(l1,Y),(l0,Y),j,(b(tail),tail),(b(tail)+r1-r0,tail))]
def l_(M,c,s):
    P=[xy(p) for p in M.g(c).contours[0].points if p.segmentType]; Y=max(p[1] for p in P); x0=min(p[0] for p in P); x1=max(p[0] for p in P)
    on=[p[0] for p in P if abs(p[1])<1.5]; v=x1-max(x for x in on if x<x1-1); yb=max(p[1] for p in P if .5*Y<p[1]<Y-1); h=Y-yb
    W=x1-x0; xt=min(p[0] for p in P if abs(p[1]-Y)<1.6); w=v*1.0; k=s; toe=h*.99
    y1=.52*Y; y2=y1-.02*Y; xo=lambda y:xt-k*(Y-y); xi=lambda y:xo(y)+w*hyp(k)
    a=xo(y1); c0=xi(y2); e0=x0+.10*(a-x0); e1=x0+.34*(a-x0)
    b=B((x1-v,0)).L((x1,0),(x1,Y),(xt,Y),(a,y1))
    b.C((a-k*.56*(y1-toe),y1-.56*(y1-toe)),(e0+.62*(a-e0),toe),(e0,toe)).L((x0,toe),(x0,0),(e1,0))
    b.C((e1+.60*(c0-e1),0),(c0-k*.56*y2,y2*.44),(c0,y2)).L((xi(yb),yb),(x1-v,yb)); return [b]
def d_(M,c,s):
    g=M.g(c); P=[xy(p) for p in g.contours[0].points if p.segmentType]; Y=max(p[1] for p in P); x0,yd,x1,_=box(M,c)
    base=max(p[1] for p in P if abs(p[0]-x1)<1.6); st=max(p[0] for p in P if abs(p[1]-Y)<1.6)
    I=[xy(p) for p in g.contours[1].points if p.segmentType]; yb=max(p[1] for p in I); si=max(p[0] for p in I)
    low=[p for p in P if yd-1<p[1]<yd+1]; xs=sorted(p[0] for p in low); xl=xs[1]; xr=xs[2]
    k=s*(x1-x0)/549*527/Y; v=st-si; w=v*hyp(k)*.985; ib=min(p[1] for p in I); f0=min(p[0] for p in I if abs(p[1]-ib)<1.5)-w-.06*v; top=f0+k*(Y-base)
    return [poly((x0,yd),(xl,yd),(xl,0),(xr,0),(xr,yd),(x1,yd),(x1,base),(st,base),(st,Y),(top,Y),(f0,base),(x0,base)),
            poly((f0+w,base),(f0+w+k*(yb-base),yb),(si,yb),(si,base))]
def ya(M,c):
    g=M.g(c); P=[xy(p) for p in g.contours[0].points if p.segmentType]; Y=max(p[1] for p in P); x1=max(p[0] for p in P); x0=min(p[0] for p in P)
    I=[xy(p) for p in g.contours[1].points if p.segmentType]; it=max(p[1] for p in I); ib=min(p[1] for p in I); v=x1-max(p[0] for p in I); xi=x1-v
    bl=min(p[0] for p in P if p[1]>.45*Y); il=min(p[0] for p in I); yb=sorted(p[1] for p in P if .1*Y<p[1]<.45*Y and abs(p[0]-xi)<1.6)[0]
    m=(Y+yb)/2; mi=(it+ib)/2; r=(Y-yb)/2; cx=min(bl+r*1.02,xi-4); ci=min(il+(it-ib)/2*1.05,xi-3)
    body=B((xi,0)).L((x1,0),(x1,Y),(cx,Y)).h((bl,m),.56).v((cx,yb),.56).L((xi,yb))
    inn=B((xi,it)).L((xi,ib),(ci,ib)).h((il,mi),.56).v((ci,it),.56)
    j=xi-.30*(xi-bl); f=x0-2; yj=yb+(ib-yb)*.5; k=0; w=v
    for _ in range(6): k=(j-w/2-(f+w/2)+w/2-w/2)/yj; w=v*hyp(k)*.96; k=(j-w-f)/yj
    return [body,inn,poly((f,0),(f+w,0),(j,yj),(j-w,yj))]
def ch(M,c):
    P=[xy(p) for p in M.g(c).contours[0].points if p.segmentType]; Y=max(p[1] for p in P); X=sorted(p[0] for p in P if abs(p[1]-Y)<1.6); x0,x0v,xr,x1=X; v=x1-xr
    h=M.h if Y<600 else M.h*1.05; low=min(p[1] for p in P if p[1]>.2*Y); by=low+.012*Y; bt=by+h
    r=min(.56*(xr-x0),.36*Y); ri=min(.50*(xr-x0v),.30*Y)
    b=B((xr,0)).L((x1,0),(x1,Y),(xr,Y),(xr,bt),(x0v+ri,bt)).h((x0v,bt+ri*1.02),.58).L((x0v,Y),(x0,Y),(x0,by+r*1.08)).v((x0+r,by),.58).L((xr,by)); return [b]
def che(M,c,base):
    """ҷ: the same ч with NavKhat's tail kept point for point."""
    old=M.g(c).contours[0]; P=[xy(p) for p in old.points if p.segmentType]; Y=max(p[1] for p in P); X=sorted(p[0] for p in P if abs(p[1]-Y)<1.6); xr,x1=X[2],X[3]
    b=ch(M,base)[0]; xm=max(p[0] for p in P); yd=min(p[1] for p in P); top=max(p[1] for p in P if abs(p[0]-xm)<1.6); xl=min(p[0] for p in P if abs(p[1]-yd)<1.6)
    dx=x1-max(p.x for p in M.g(base).contours[0].points)
    t=[(xl,0),(xl,yd),(xm,yd),(xm,top),(x1,top)]
    m=lambda p:(p[0]+dx,p[1]); q=B((xr,0)); q.L(*t)
    for g in b.s[1:]: q.s.append((g[0],*[m(p) for p in g[1:]]))
    return [q]
def Uc(M):
    P=[xy(p) for p in M.g('У').contours[0].points if p.segmentType]; Y=max(p[1] for p in P); l0,l1,r0,r1=sorted(p[0] for p in P if abs(p[1]-Y)<1.6)
    i=P.index((l0,Y)); j=P[(i+1)%len(P)] if P[(i+1)%len(P)][1]<.6*Y else P[i-1]
    sl=(j[0]-l0)/(Y-j[1]); sr=(r0-j[0])/(Y-j[1]); t=(r0-l1)/(sl+sr); z=r0-sr*Y
    return [poly((r1,Y),(r0,Y),(l1+sl*t,Y-t),(l1,Y),(l0,Y),j,(z,0),(z+r1-r0,0))]
def same(a,b):
    A,B_=[xy(p) for p in a.points],[xy(p) for p in b.points]
    if len(A)!=len(B_): return None
    d=(A[0][0]-B_[0][0],A[0][1]-B_[0][1]); return d if all(abs(p[0]-q[0]-d[0])<1.5 and abs(p[1]-q[1]-d[1])<1.5 for p,q in zip(A,B_)) else None
def build(dst,opt):
    src=TYPE/'release/sources'; fonts=[ufoLib2.Font.open(src/f'NavKhat-{s}.ufo',lazy=False) for s in STYLES]
    Ms=[Master(f) for f in fonts]; log={}
    def setg(name,all_): 
        for f,c in zip(fonts,write(all_)): f[name].contours=c
    new={}
    cm=Ms[0].cm; N=lambda c:cm[ord(c)]
    for name in ROUND:
        if name not in fonts[0]: continue
        if fonts[0][name].components: continue
        r=[]; k=set()
        for f in fonts:
            cs=[parse(c) for c in f[name].contours]; k.add(sum(cuts(b,O) for b in cs)); r.append(cs)
        log[name]=k
        if k=={0}: continue
        new[name]=r
    aa=[a_(M,O) for M in Ms]; new[N('а')]=aa; new['a']=deepcopy(aa)
    for c in 'уy': new[N(c)]=[y_(M,M.f[M.cm[ord('р')]].getBounds(M.f)[1],c) for M in Ms]
    for c,s in (('л',opt['l']),('Л',opt['l'])): new[N(c)]=[l_(M,c,s) for M in Ms]
    for c,s in (('д',opt['d']),('Д',opt['d'])): new[N(c)]=[d_(M,c,s) for M in Ms]
    for c in 'яЯ': new[N(c)]=[ya(M,c) for M in Ms]
    for c in 'чЧ': new[N(c)]=[ch(M,c) for M in Ms]
    for c,b in (('ҷ','ч'),('Ҷ','Ч')): new[N(c)]=[che(M,c,b) for M in Ms]
    new[N('У')]=[Uc(M) for M in Ms]
    new[N('ў')]=[y_(M,M.f[M.cm[ord('р')]].getBounds(M.f)[1],'ў')+[parse(c) for c in M.g('ў').contours[1:]] for M in Ms]
    # glyphs that hold their own copy of a redrawn letter, such as ӯ
    R=fonts[0]; olds={k:[deepcopy(f[k].contours) for f in fonts] for k in new}; copies=[]
    for g in R:
        if g.name in new or not g.contours: continue
        for k in new:
            n=len(olds[k][0]); 
            for i in range(len(g.contours)-n+1):
                if all(same(g.contours[i+j],olds[k][0][j]) for j in range(n)): copies.append((g.name,k,i,n))
    for k,v in new.items(): setg(k,v)
    for name,k,i,n in copies:
        for m,f in enumerate(fonts):
            d=(f[name].contours[i].points[0].x-olds[k][m][0].points[0].x,f[name].contours[i].points[0].y-olds[k][m][0].points[0].y); cs=deepcopy(f[k].contours)
            for c in cs:
                for p in c.points: p.x=round(p.x+d[0],1); p.y=round(p.y+d[1],1)
            f[name].contours=[*f[name].contours[:i],*cs,*f[name].contours[i+n:]]
    log.pop('',0); print({k:v for k,v in log.items() if v not in ({1},{2})}); print('copies',[(a,b) for a,b,_,_ in copies])
    return fonts,new,log
def pack(src,out):
    from fontTools.ttLib import TTFont
    out.mkdir(parents=True,exist_ok=True)
    for e in ('ttf','woff2'):
        f=TTFont(src/f'NavKhat.{e}',recalcTimestamp=False); n=f['name']
        for r in list(n.names):
            if r.nameID in (1,3,4,6,10,25): r.string=str(r).replace('NavKhat','Rost')
        n.setName('Version 0.100',5,3,1,1033); n.setName('0.100;NONE;Rost-Regular',3,3,1,1033)
        n.setName(str(n.getName(0,3,1,1033)).replace('(NavKhat modifications)','(NavKhat and Rost modifications)'),0,3,1,1033)
        f['head'].fontRevision=.1; f.save(out/f'Rost.{e}')
if __name__=='__main__':
    # build.py OUTPUT_FOLDER: redraw the NavKhat masters in a temporary copy, then use NavKhat's own build script.
    import shutil,subprocess
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as t:
        rel=Path(t)/'rel'; shutil.copytree(TYPE/'release',rel,ignore=shutil.ignore_patterns('__pycache__','documentation'))
        for s,f in zip(STYLES,build(None,dict(l=.10,d=.19))[0]): f.save(rel/'sources'/f'NavKhat-{s}.ufo',overwrite=True)
        p=rel/'sources/overlaps.txt'; p.write_text('\n'.join(sorted({*p.read_text().split(),'uni044F','uni042F'}))+'\n')
        subprocess.run([sys.executable,str(rel/'tools/build.py'),str(Path(t)/'out')],check=True); pack(Path(t)/'out',Path(sys.argv[1]))
