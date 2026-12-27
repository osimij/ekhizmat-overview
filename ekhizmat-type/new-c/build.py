"""The new C: our own О, opened on the right by a level slot. Same drawing for Latin C c and Cyrillic С с (Ҫ ҫ and accents follow)."""
import sys,shutil,subprocess,tempfile
from pathlib import Path
from copy import deepcopy
import ufoLib2,numpy as np
from fontTools.cu2qu import curves_to_quadratic
from ufoLib2.objects import Contour,Point
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE.parent/'narm'))
from draw import STYLES,xy
REL=HERE.parent/'release'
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
def flat(ct,n=24):
    P=ct.points; N=len(P); on=[i for i,p in enumerate(P) if p.segmentType]; out=[]
    for a,c in zip(on,on[1:]+[on[0]+N]):
        o=[np.array((P[i%N].x,P[i%N].y),float) for i in range(a+1,c)]; s=np.array((P[a].x,P[a].y),float); e=np.array((P[c%N].x,P[c%N].y),float)
        for i,q in enumerate(o):
            z=e if i==len(o)-1 else (q+o[i+1])/2; t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append((1-t)**2*s+2*t*(1-t)*q+t*t*z); s=z
    return np.vstack(out)
def bez(p,t): t=np.asarray(t)[:,None]; a,b,c,d=map(np.array,p); return (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
def quad(cx,cy,sx,sy,k1,k2): # from the top or bottom extreme to the side extreme
    return [(cx,cy+sy),(cx+k1*sx,cy+sy),(cx+sx,cy+k2*sy),(cx+sx,cy)]
def fit(pts,cx,cy,sx,sy):
    m=((pts[:,0]-cx)*np.sign(sx)>=0)&((pts[:,1]-cy)*np.sign(sy)>=0); q=pts[m]
    f=lambda k:(lambda c:np.sum(np.min(np.hypot(q[:,None,0]-c[None,:,0],q[:,None,1]-c[None,:,1]),1)**2))(bez(quad(cx,cy,sx,sy,*k),np.linspace(0,1,160)))
    k=[.56,.56]; e=f(k); d=.06
    while d>.001:
        for i,z in ((0,d),(0,-d),(1,d),(1,-d)):
            n=list(k); n[i]+=z; v=f(n)
            if v<e: k,e=n,v; break
        else: d/=2
    return tuple(k)
def cut(p,y): # keep the part of a quadrant from its extreme down to height y
    ts=np.linspace(0,1,4001); t=ts[np.argmin(abs(bez(p,ts)[:,1]-y))]; a,b,c,d=map(np.array,p); L=lambda u,v:u+(v-u)*t
    ab,bc,cd=L(a,b),L(b,c),L(c,d); x,z=L(ab,bc),L(bc,cd); return [tuple(a),tuple(ab),tuple(x),tuple(L(x,z))]
def C(f,o,old,gap,o_):
    out,inn=[flat(c) for c in f[o].contours]; X0,Y0=out.min(0); X1,Y1=out.max(0); x0,y0=inn.min(0); x1,y1=inn.max(0)
    H=Y1-Y0; cx=(X0+X1)/2; my=(Y0+Y1)/2; s=x0-X0; ix=x0+(cx-x0)*1.0; iy=(y0+y1)/2
    q=lambda P,a,b,sx,sy:(lambda k:quad(a,b,sx,sy,*k))(fit(P,a,b,sx,sy))
    c=my+.004*H; yt,yb=c+gap*H/2,c-gap*H/2; a=(X1-cx)
    TL,BL=q(out,cx,my,X0-cx,Y1-my),q(out,cx,my,X0-cx,Y0-my); TR,BR=cut(q(out,cx,my,a,Y1-my),yt),cut(q(out,cx,my,a*1.012,Y0-my),yb)
    il,ib=q(inn,ix,iy,x0-ix,y1-iy),q(inn,ix,iy,x0-ix,y0-iy); r=o_['round']; w=s*o_['end']
    def side(top,xe):  # inner arm that lands exactly one stem inside the cut
        sy=(y1 if top else y0)-iy; y=yt if top else yb; lo,hi=.2*a,1.6*a
        for _ in range(40):
            m=(lo+hi)/2; p=cut(quad(ix,iy,m,sy,r,o_['hook']),y); lo,hi=(m,hi) if p[-1][0]<xe-w else (lo,m)
        return p
    it,ibr=side(True,TR[-1][0]),side(False,BR[-1][0]); d=lambda p:(p[1],p[2],p[3]); u=lambda p:(p[2],p[1],p[0])
    b=B((cx,Y0)); b.C(*d(BR)).L(ibr[-1]).C(*u(ibr)).C(*d(ib)).C(*u(il)).C(*d(it)).L(TR[-1]).C(*u(TR)).C(*d(TL)).C(*u(BL)); return b,dict(w=BR[-1][0]-X0,h=H,stem=s,end=TR[-1][0]-it[-1][0])
def gaps(st,lc): return ({'L':.385,'R':.375,'E':.30} if lc else {'L':.39,'R':.38,'E':.33})['L' if 'Light' in st else 'E' if 'ExtraBold' in st else 'R']
def build(opt):
    fonts=[ufoLib2.Font.open(REL/f'sources/NavKhat-{s}.ufo',lazy=False) for s in STYLES]; rep=[]
    old={n:[(f[n].width,f[n].getBounds(f)) for f in fonts] for n in ('C','c','uni0421','uni0441')}
    for n,o in (('C','O'),('c','o'),('uni0421','uni041E'),('uni0441','uni043E')):
        r=[C(f,o,n,gaps(s,o in('o','uni043E')),opt) for f,s in zip(fonts,STYLES)]
        for i,(f,ct,(_,m)) in enumerate(zip(fonts,write([[x[0]] for x in r]),r)):
            f[n].contours=ct; w,b0=old[n][i]; b=f[n].getBounds(f); dx=b0[0]-b[0]
            for p in ct[0].points: p.x=round(p.x+dx,1)
            f[n].width=round(b[2]+dx+(w-b0[2])); rep.append((n,STYLES[i],w,f[n].width,round(m['w']/m['h'],3),round(m['end']/m['stem'],2)))
    for n,q in (('uni04AA','C'),('uni04AB','c')):   # Ҫ ҫ: the same C with its tail
        for i,f in enumerate(fonts):
            P=[p for p in f[n].contours[0].points if p.segmentType]; lo=min(p.y for p in P); xs=[p.x for p in P if abs(p.y-lo)<1.5]; d=(f[q].width-old[q][i][0])/2
            c=deepcopy(f[q].contours[0]); t=Contour(); top=old[q][i][1][1]+20; t.points=[Point(round(x+d,1),y,'line') for x,y in ((min(xs),lo),(max(xs),lo),(max(xs),top),(min(xs),top))]
            f[n].contours=[c,t]; f[n].width=f[q].width
    for f,i in zip(fonts,range(9)):       # accents stay centred
        for g in f:
            for q in ('C','c'):
                if any(c.baseGlyph==q for c in g.components):
                    d=f[q].width-old[q][i][0]; g.width=f[q].width
                    for c in g.components:
                        if c.baseGlyph!=q: t=list(c.transformation); t[4]=round(t[4]+d/2); c.transformation=type(c.transformation)(*t)
    return fonts,rep
if __name__=='__main__':
    out=Path(sys.argv[1] if len(sys.argv)>1 else HERE); out.mkdir(exist_ok=True); tmp=Path(tempfile.mkdtemp()); rel=tmp/'release'
    shutil.copytree(REL,rel,ignore=shutil.ignore_patterns('__pycache__','documentation'))
    fonts,_=build(dict(end=1.0,round=.56,hook=.74))
    for s,f in zip(STYLES,fonts): f.save(rel/'sources'/f'NavKhat-{s}.ufo',overwrite=True)
    p=rel/'sources/overlaps.txt'; p.write_text('\n'.join(sorted({*p.read_text().split(),'uni04AA','uni04AB'}))+'\n')
    subprocess.run([sys.executable,str(rel/'tools/build.py'),str(tmp/'out')],check=True)
    for e in ('ttf','woff2'): shutil.copy(tmp/'out'/f'NavKhat.{e}',out/f'NavKhat-new-C.{e}')
