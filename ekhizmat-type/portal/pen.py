"""Drawing tools. Every letter is a centre line with a thickness at each point, or a straight stroke.
No outline is read from any font."""
import math
def _n(v): l=math.hypot(*v) or 1; return (v[0]/l,v[1]/l)
def _x(p,d,q,e):
    c=d[0]*e[1]-d[1]*e[0]
    if abs(c)<.05: return None
    t=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/c; return (p[0]+t*d[0],p[1]+t*d[1])
class Sk:
    K=.56
    def __init__(s,x,y,t): s.p=[(x,y,t)]; s.g=[]
    def L(s,x,y,t=None): s.g.append(None); s.p.append((x,y,t or s.p[-1][2])); return s
    def C(s,a,b,c,d,x,y,t): s.g.append(((a,b),(c,d))); s.p.append((x,y,t)); return s
    def h(s,x,y,t,k=None,k2=None):          # leaves level, arrives upright
        k=k or s.K; X,Y,_=s.p[-1]; return s.C(X+k*(x-X),Y,x,y-(k2 or k)*(y-Y),x,y,t)
    def v(s,x,y,t,k=None,k2=None):          # leaves upright, arrives level
        k=k or s.K; X,Y,_=s.p[-1]; return s.C(X,Y+k*(y-Y),x-(k2 or k)*(x-X),y,x,y,t)
    def rev(s): r=Sk(0,0,0); r.p=s.p[::-1]; r.g=[None if g is None else (g[1],g[0]) for g in s.g[::-1]]; return r
    def __add__(s,o): r=Sk(0,0,0); r.p=s.p+o.p[1:]; r.g=s.g+o.g; return r
    def outline(s,close=False,c0=None,c1=None):
        n=len(s.p); T=[]
        for i in range(n):
            v=[]
            for j,end in ((i-1,1),(i,0)):
                if close: j%=n-1
                if not 0<=j<len(s.g): continue
                a,b=s.p[j][:2],s.p[(j+1)][:2]; g=s.g[j]
                q=[a,*(g or ()),b]; d=(q[-1][0]-q[-2][0],q[-1][1]-q[-2][1]) if end else (q[1][0]-q[0][0],q[1][1]-q[0][1]); v.append(_n(d))
            if close and i==n-1: v=[T[0]]
            T.append(_n((sum(a for a,_ in v),sum(b for _,b in v))))
        sides=[]
        for sg in (1,-1):
            q=[]
            for (x,y,t),(a,b) in zip(s.p,T): q.append((x-sg*b*t/2,y+sg*a*t/2))
            for i,c in ((0,c0),(n-1,c1)):
                if c and not close:
                    e={'h':(1,0),'v':(0,1)}.get(c,c); r=_x(q[i],T[i],s.p[i][:2],e)
                    if r: q[i]=r
            out=[('M',q[0])]
            for i,g in enumerate(s.g):
                if g is None: out.append(('L',q[i+1])); continue
                a,b=s.p[i][:2],s.p[i+1][:2]; I=_x(a,T[i],b,T[i+1]); J=_x(q[i],T[i],q[i+1],T[i+1])
                l0=math.dist(a,g[0]); l1=math.dist(b,g[1])
                if I and J and math.dist(I,a)>1 and math.dist(I,b)>1 and (J[0]-q[i][0])*T[i][0]+(J[1]-q[i][1])*T[i][1]>0:
                    k0=l0/math.dist(I,a); k1=l1/math.dist(I,b); m0=k0*math.dist(J,q[i]); m1=k1*math.dist(J,q[i+1])
                    r=math.dist(q[i],q[i+1])/(math.dist(a,b) or 1)
                    if not (.4<m0/(l0*r)<2.2 and .4<m1/(l1*r)<2.2): m0,m1=l0*r,l1*r
                else:
                    r=math.dist(q[i],q[i+1])/(math.dist(a,b) or 1); m0,m1=l0*r,l1*r
                out.append(('C',(q[i][0]+T[i][0]*m0,q[i][1]+T[i][1]*m0),(q[i+1][0]-T[i+1][0]*m1,q[i+1][1]-T[i+1][1]*m1),q[i+1]))
            sides.append(out)
        if close: return sides
        return [sides[0]+[('L',sides[1][-1][-1])]+back(sides[1])]
def back(o):
    r=[]
    for i in range(len(o)-1,0,-1):
        e=o[i-1][-1]; r.append(('L',e) if o[i][0]=='L' else ('C',o[i][2],o[i][1],e))
    return r
def area(c):
    p=[q for s in c for q in s[1:]]; return sum(p[i-1][0]*p[i][1]-p[i-1][1]*p[i][0] for i in range(len(p)))/2
def flip(c): return [('M',c[-1][-1])]+back(c)
def turn(c,ccw):
    if c[-1][0]=='L' and math.dist(c[-1][1],c[0][1])<.01: c=c[:-1]
    if (area(c)>0)!=ccw:
        c=flip(c)
    return c
class Gl:
    """One glyph. Flare widens the free ends of straight strokes, like the foot and head of a column."""
    def __init__(s,fl=0): s.c=[]; s.w=0; s.fl=fl; s.m=[]
    def add(s,c,solid=True): s.c.append((solid,c)); return s
    def poly(s,*p): return s.add([('M',p[0])]+[('L',q) for q in p[1:]])
    def stem(s,x,y0,y1,t,f=(1,1)):
        a,b=s.fl*t*f[0],s.fl*t*f[1]; h=y1-y0
        return s.add([('M',(x-a,y0)),('L',(x+t+a,y0)),('C',(x+t,y0+.34*h),(x+t,y1-.34*h),(x+t+b,y1)),('L',(x-b,y1)),('C',(x,y1-.34*h),(x,y0+.34*h),(x-a,y0))])
    def bar(s,x0,x1,y,h,f=(0,0)):
        a,b=s.fl*h*f[0]*.22,s.fl*h*f[1]*.22; w=x1-x0
        return s.add([('M',(x0,y-a)),('C',(x0+.34*w,y),(x1-.34*w,y),(x1,y-b)),('L',(x1,y+h+b)),('C',(x1-.34*w,y+h),(x0+.34*w,y+h),(x0,y+h+a)),('L',(x0,y-a))])
    def diag(s,x0,y0,x1,y1,t,f=(1,1),t1=None):
        """x0 and x1 are the centres of the level cuts at y0 and y1; t is the true thickness."""
        l=math.dist((x0,y0),(x1,y1)); k=l/abs(y1-y0); a=t*k/2; b=(t1 or t)*k/2; m=(a+b)/2
        A,B=a*(1+2*s.fl*f[0]),b*(1+2*s.fl*f[1]); ux,uy=x1-x0,y1-y0
        P=lambda u,o:(x0+ux*u+o,y0+uy*u)
        return s.add([('M',P(0,-A)),('L',P(0,A)),('C',P(.34,a+(b-a)*.34),P(.66,a+(b-a)*.66),P(1,B)),('L',P(1,-B)),('C',P(.66,-a-(b-a)*.66),P(.34,-a-(b-a)*.34),P(0,-A))])
    def sk(s,k,c0=None,c1=None): return s.add(k.outline(False,c0,c1)[0])
    def ring(s,x0,x1,y0,y1,t,h,k):
        cx,cy=(x0+x1)/2,(y0+y1)/2; a=t/2; b=h/2
        r=Sk(cx,y1-b,h).h(x0+a,cy,t,k).v(cx,y0+b,h,k).h(x1-a,cy,t,k).v(cx,y1-b,h,k)
        i,o=r.outline(True); i,o=sorted((i,o),key=lambda c:abs(area(c))); s.add(o); s.add(i,False); return s
    def map(s,f):
        s.c=[(k,[(q[0],*[f(p) for p in q[1:]]) for q in c]) for k,c in s.c]; return s
    def use(s,o,dx=0,dy=0):
        s.c+=[(k,[(q[0],*[(p[0]+dx,p[1]+dy) for p in q[1:]]) for q in c]) for k,c in o.c]; return s
    def final(s): return [turn(c,k) for k,c in s.c]
