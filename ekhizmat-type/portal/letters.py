"""Three alphabets. Shared logic, but each design has its own construction for the letters that carry identity."""
import math
from types import SimpleNamespace as NS
from pen import Sk, Gl, _x
DESIGNS={
 # Devon: the chancery. Closed forms, level cuts, pointed Л and Д.
 'Devon': dict(term='h',k=.62,c=.88,fl=0,n=.965,o=.955,xh=524,cap=700,asc=742,sb=1.0,apex='point',tail='straight',dot='sq',M='base',join='soft',kk='point'),
 # Sutun: the column. Stems widen at head and foot, classical widths.
 'Sutun': dict(term='f',k=.552,c=.76,fl=.125,n=.975,o=1.035,xh=502,cap=700,asc=745,sb=1.0,apex='slant',tail='curve',dot='round',M='splay',join='soft',kk='point'),
 # Qonun: the law. Open forms, upright cuts, wedge joins.
 'Qonun': dict(term='v',k=.565,c=.88,fl=0,n=1.0,o=1.02,xh=524,cap=698,asc=745,sb=1.0,apex='leg',tail='curve',dot='sq',M='mid',join='wedge',kk='bar'),
}
class Font:
    def __init__(s,name,w):
        s.D=D=NS(**DESIGNS[name]); s.w=w; g=(w-400)/400; s.g_=g; Sk.K=D.k
        s.q=.96-.07*max(g,0); t=86+72*g; h=t*D.c-(16*g if g>0 else 6*g); s.desc=-188; s.C=D.cap; s.A=D.asc
        s.lo=NS(up=0,Y=D.xh,t=t,h=h,n=D.n*(428+62*g),o=D.o*(508+54*g),ov=10,s=(70-13*g)*D.sb,r=(43-10*g)*D.sb,d=(17-6*g),tl=146)
        s.up=NS(up=1,Y=D.cap,t=t*1.07,h=h*1.05,n=D.n*(538+56*g),o=D.o*(652+56*g),ov=11,s=(78-14*g)*D.sb,r=(47-10*g)*D.sb,d=(17-6*g),tl=150)
        s.out={}; s.build()
    def G(s): return Gl(s.D.fl)
    # ----- curves -----
    def arm(s,K,cx,yc,xr,sy,ry,ap=None,tk=1):
        """End of an open curve, drawn from its tip to the top or bottom of the letter."""
        D=s.D; sx=1 if xr>cx else -1; dx=abs(xr-cx); t=K.t*tk; h=K.h
        if D.term=='h':
            return Sk(xr,yc-sy*ry*(ap or .60),t*.98).v(cx,yc,h),None
        if D.term=='v':
            a=math.radians(27); x=xr-sx*.05*dx; y=yc-sy*ry*(ap or .27)
            return Sk(x,y,h*1.13).C(x-sx*math.cos(a)*.34*dx,y+sy*math.sin(a)*.34*dx,cx+sx*.40*dx,yc,cx,yc,h),'v'
        a=math.radians(56); x=xr-sx*.03*dx; y=yc-sy*ry*(ap or .44)
        return Sk(x,y,t*1.13).C(x-sx*math.cos(a)*.42*dx,y+sy*math.sin(a)*.42*dx,cx+sx*.50*dx,yc,cx,yc,h),None
    def cee(s,K,g,x0,x1,flip=False,e=False):
        tb=K.t*1.05; h=K.h; top=K.Y+K.ov-h/2; bot=-K.ov+h/2; cx=(x0+x1)/2+(0 if s.D.term=='h' else .02*(x1-x0)); my=K.Y/2; ry=my
        xl=x0+tb/2; xr=x1-tb/2
        if flip: xl,xr=xr,xl; cx=x0+x1-cx
        b,cb=s.arm(K,cx,bot,xr,-1,ry,ap=(.50-.05*max(0,s.g_) if s.D.term=='h' and e else None))
        if e:
            yb=.475*K.Y; a=Sk(xr,yb-h/2,tb*.97).L(xr,yb+h*.6,tb*.97).v((x0+x1)/2,top,h); ca=None
            g.bar(min(xl,xr),max(xl,xr),yb-h/2,h*.94)
        else: a,ca=s.arm(K,cx,top,xr,1,ry)
        mid=a.h(xl,my,tb) if not e else a.h(xl,my,tb)
        g.sk(mid.v(cx,bot,h)+b.rev(),ca,cb); return g
    def wbowl(s,K,g,x0,x1,yb,yt,tk,side):
        """Qonun: the free side of the bowl leaves the stem as a sharp rising wedge."""
        h=K.h; tb=K.t*tk; xr=x1-tb/2; m=(yt+yb)/2; H=yt-yb; cx=x0+(xr-x0)*.52; d=cx-x0; f=(lambda y:y) if side=='top' else (lambda y:yb+yt-y)
        a=Sk(x0,f(yt-h/2-.27*H),K.t*.40).C(x0+.40*d,f(yt-h/2-.10*H),cx-.34*d,f(yt-h/2),cx,f(yt-h/2),h).h(xr,m,tb).v(cx,f(yb+h/2),h).L(x0,f(yb+h/2),h)
        g.sk(a); return g
    def bowl(s,K,g,x0,x1,yb,yt,tk=1.03,q=1.0,wedge=None):
        """A half round closed against a stem at x0 (centre line of the stem)."""
        if s.D.join=='wedge' and wedge: return s.wbowl(K,g,x0,x1,yb,yt,tk,wedge)
        h=K.h; tb=K.t*tk; xr=x1-tb/2; rx=min((yt-yb-h)/2*q,x1-tb/2-x0-K.t*.35); xm=xr-rx; m=(yt+yb)/2
        g.sk(Sk(x0,yt-h/2,h).L(xm,yt-h/2,h).h(xr,m,tb).v(xm,yb+h/2,h).L(x0,yb+h/2,h)); return g
    def rbowl(s,K,g,xs,x1,flip=False,Y=None):
        """The round of р, b, d, q. xs is the centre of the stem, x1 the outer edge."""
        Y=Y or K.Y; sg=-1 if flip else 1; tb=K.t*1.04; h=K.h; top=Y+K.ov-h/2; bot=-K.ov+h/2; xr=x1-sg*tb/2; cx=xs+(xr-xs)*.53; d=cx-xs
        j=K.t*(.42 if s.D.join=='wedge' else .60)
        if s.D.join=='wedge': y=.60; c=(xs+.42*d,Y*.60+.24*Y+.02*Y); e=(cx-.36*d,top)
        else: y=.66; c=(xs+.12*d,Y*.86); e=(cx-.55*d,top)
        a=Sk(xs,Y*y,j).C(*c,*e,cx,top,h); a=a.h(xr,Y/2,tb).v(cx,bot,h).C(e[0],Y-e[1],c[0],Y-c[1],xs,Y*(1-y),j)
        g.sk(a); return g
    def foot(s,K,g,xa,xb,y1=None):
        """The square Tajik tail: a short shelf, then a drop."""
        t=K.t*.94; g.bar(xa,xb,0,K.h*.96); g.poly((xb-t,-K.tl),(xb,-K.tl),(xb,K.h*.9),(xb-t,K.h*.9)); return g
    def set(s,ch,g,w): g.w=w; s.out[ch]=g; return g
    # ----- shapes shared by capitals and small letters -----
    def case(s,K,L):
        D=s.D; Y,t,h,n,o=K.Y,K.t,K.h,K.n,K.o; S=K.s; R=S+n; up=K.up; G=s.G; put=lambda c,g,w:s.set(L(c),g,w)
        midH=.505*Y-h/2+(.01*Y)
        g=G().stem(S,0,Y,t).stem(R-t,0,Y,t).bar(S+t/2,R-t/2,midH,h); put('н',g,R+S)
        def pi(w=n,f=(1,0)):
            return G().stem(S,0,Y,t,(1,0)).stem(S+w-t,0,Y,t,(1,0)).bar(S,S+w,Y-h,h)
        put('п',pi(),R+S)
        def ii():
            ln=math.hypot(n-t,Y); dw=t*.92*ln/Y
            return G().stem(S,0,Y,t).stem(R-t,0,Y,t).poly((S+t*.1,0),(S+t*.1+dw,0),(R-t*.1,Y),(R-t*.1-dw,Y))
        put('и',ii(),R+S); s.IW=R+S
        for c in 'йӣ': 
            g=ii(); top=Y+(92 if not up else 78)
            if c=='й': s.breve(g,(S+R)/2,top,n*.30,h)
            else: s.macron(g,(S+R)/2,top,n*.66,h)
            put(c,g,R+S)
        # ц ш щ
        e=t*.62
        def shell(xs,x1):
            g=G()
            for x in xs: g.stem(x,0,Y,t,(0,1))
            return g.bar(xs[0],x1,0,h)
        g=shell([S,R-t],R+e); s.foot(K,g,R-t,R+e); put('ц',g,R+e+S*.45)
        nw=n*1.46; m=S+nw/2-t/2
        g=shell([S,m,S+nw-t],S+nw); put('ш',g,nw+2*S)
        g=shell([S,m,S+nw-t],S+nw+e); s.foot(K,g,S+nw-t,S+nw+e); put('щ',g,nw+S+e+S*.45)
        # г т е(cap)
        gw=n*(.76 if up else .74)
        g=G().stem(S,0,Y,t,(1,0)).bar(S,S+gw,Y-h,h,(0,1)); put('г',g,S+gw+K.d)
        b=t*.62; g=G().stem(S+b,0,Y,t,(1,0)).bar(S+b,S+b+gw,Y-h,h,(0,1)).bar(S-t*.1,S+b+t+gw*.42,Y*.47-h/2,h*.94,(1,1)); put('ғ',g,S+b+gw+K.d)
        tw=n*(1.0 if up else .94); g=G().bar(K.d+6,K.d+6+tw,Y-h,h,(1,1)).stem(K.d+6+tw/2-t/2,0,Y,t,(1,0)); put('т',g,tw+2*K.d+12)
        # в б ь ъ ы я р
        cl=.92 if D.term=='f' and up else 1; vw=n*cl*(1.0 if up else .97); md=Y*.525
        g=G().stem(S,0,Y,t,(0,0)); xs=S+t/2; s.bowl(K,g,xs,S+vw*.93,md-h/2,Y); s.bowl(K,g,xs,S+vw,0,md+h/2); put('в',g,S+vw+K.r)
        bw=n*cl*(1.0 if up else .94); by=Y*.575
        g=G().stem(S,0,Y,t,(0,1)); s.bowl(K,g,xs,S+bw,0,by*(1.04 if D.join=='wedge' else 1),wedge='top'); put('ь',g,S+bw+K.r)
        f=n*.30; g=G().stem(S*.3+f,0,Y,t,(0,0)).bar(S*.3,S*.3+f+t/2,Y-h,h,(1,0)); s.bowl(K,g,S*.3+f+t/2,S*.3+f+bw,0,by*(1.04 if D.join=='wedge' else 1),wedge='top'); put('ъ',g,S*.3+f+bw+K.r)
        g=G().stem(S,0,Y,t,(0,1)); s.bowl(K,g,xs,S+bw*.94,0,by*(1.04 if D.join=='wedge' else 1),wedge='top'); x=S+bw*.94+S*.95; g.stem(x,0,Y,t); put('ы',g,x+t+S)
        yw=n*(1.0 if up else .98); yb=Y*(.40 if up else .385)
        g=G().stem(S,0,Y,t,(1,0)); s.bowl(K,g,xs,S+yw,yb,Y); lw=yw+2*S*0
        # leg of я: straight, from the bowl to the foot
        g.diag(S+yw-t*.40+ (0 if up else -2),0,S+yw*.47,yb+h*.5,t*s.q,(1,0)); W=S+yw+K.d+4; g.map(lambda p:(W-p[0],p[1])); put('я',g,W)
        # о ю с э
        g=G().ring(K.r,K.r+o,-K.ov,Y+K.ov,t*1.05,h,D.k); put('о',g,o+2*K.r)
        ow=o*.88; x=S+t+n*.20; g=G().stem(S,0,Y,t).bar(S+t/2,x+t*.6,midH,h).ring(x,x+ow,-K.ov,Y+K.ov,t*1.05,h,D.k); put('ю',g,x+ow+K.r)
        cw=o*.925; g=G(); s.cee(K,g,K.r,K.r+cw); put('с',g,cw+K.r+K.d+6)
        g=G(); s.cee(K,g,K.d+8,K.d+8+cw,True); g.bar(K.d+8+cw*.33,K.d+8+cw-t*.6,midH,h,(1,0)); put('э',g,cw+K.r+K.d+8)
        # з
        zw=n*(.96 if up else .91); g=G(); s.ze(K,g,K.d+8,K.d+8+zw,Y); put('з',g,zw+K.d+8+K.r)
        # к қ ж
        kw=n*(1.03 if up else 1.0)
        g=G().stem(S,0,Y,t); xe=s.kay(K,g,S+t,S+kw,1); put('к',g,S+kw+K.d-6)
        g=G().stem(S,0,Y,t); s.kay(K,g,S+t,S+kw,1); s.foot(K,g,S+kw-t*1.12,S+kw+t*.34); put('қ',g,S+kw+t*.34+K.d+2)
        jw=kw-t; x0=K.d-4; g=G().stem(x0+jw,0,Y,t); s.kay(K,g,x0+jw+t,x0+jw+t+jw,1); s.kay(K,g,x0+jw,x0,-1); put('ж',g,2*jw+t+2*x0)
        # х ҳ
        xw=n*(1.13 if up else 1.10); x0=K.d; dw=t*1.0*math.hypot(xw*.8,Y)/Y
        def ex(): return G().diag(x0+dw/2,0,x0+xw-dw/2-.03*xw,Y,t*s.q*.98).diag(x0+xw-dw/2,0,x0+dw/2+.03*xw,Y,t*s.q)
        put('х',ex(),xw+2*x0); g=ex(); s.foot(K,g,x0+xw-dw*.95,x0+xw+t*.40); put('ҳ',g,x0+xw+t*.40+K.d+2)
        # ч ҷ
        chw=n*(.98 if up else .95)
        def che():
            g=G(); xr=S*.86+chw-t/2; xl=S*.86+t/2; yb=Y*(.40 if up else .385)+h/2-h*.5
            g.stem(xr-t/2,0,Y,t)
            if D.join=='wedge':
                cx=xl+(xr-xl)*.46; g.sk(Sk(xl,Y,t).L(xl,yb+Y*.30,t).v(cx,yb,h,.62).C(cx+(xr-xl)*.22,yb,xr-(xr-xl)*.16,yb+Y*.055,xr,yb+Y*.135,h*.62))
            elif D.term=='h':
                r=min((xr-xl)*.62,Y*.33); g.sk(Sk(xl,Y,t).L(xl,yb+r*.92,t).v(xl+r,yb,h).L(xr,yb,h))
            else:
                cx=xl+(xr-xl)*.52; g.sk(Sk(xl,Y,t*1.1).L(xl,yb+Y*.27,t).v(cx,yb,h).C(cx+(xr-xl)*.2,yb,xr-(xr-xl)*.2,yb+Y*.02,xr,yb+Y*.05,h*.86))
            return g,S*.86+chw
        g,x=che(); put('ч',g,x+S); g,x=che(); s.foot(K,g,x-t,x+t*.62); put('ҷ',g,x+t*.62+S*.45)
        # л д
        for c in 'лд':
            g=G(); base=h if c=='д' else 0
            if D.apex=='point':
                w=n*((1.18 if up else 1.13) if c=='л' else (1.22 if up else 1.20)); L0=K.d if c=='л' else S*.45; cx=L0+w/2; ln=math.hypot(w/2,Y); dw=t*ln/Y; ap=dw*.43
                in_=(0 if c=='л' else t*.36)
                g.diag(L0+in_+dw/2,base*.5,cx-dw/2+ap,Y,t*s.q*.97); g.diag(L0+w-in_-dw/2,base*.5,cx+dw/2-ap,Y,t*s.q)
                if c=='л': R1=L0+w+K.d
                else:
                    g.bar(L0-t*.10,L0+w+t*.10,0,h); tf=t*.92
                    for x in (L0-t*.10,L0+w+t*.10-tf): g.poly((x,-K.tl*.86),(x+tf,-K.tl*.86),(x+tf,h*.9),(x,h*.9))
                    R1=L0+w+S*.45
            else:
                w=n*(((1.14 if up else 1.15) if D.apex=='slant' else (1.05 if up else 1.04)) if c=='л' else (1.13 if up else 1.12)); L0=(K.d+2) if c=='л' else S*.42; ins=0 if c=='л' else t*.34; xr=L0+w-ins-(0)
                xt=L0+ins+w*((.36 if c=='л' else .27) if D.apex=='slant' else .24)
                g.stem(xr-t,base*.4,Y,t,(1 if c=='л' else 0,0)).bar(xt,xr,Y-h,h)
                if D.apex=='slant':
                    dw=t*1.05; g.diag(L0+ins+dw/2+(0 if c=='л' else t*.2),base*.4,xt+dw*.47,Y,t*s.q,(1 if c=='л' else 0,0))
                else:
                    xx=xt+t*.5
                    if c=='л': g.sk(Sk(xx,Y,t*.98).L(xx,Y*.60,t*.98).C(xx,Y*.22,xx-w*.05,h*.5,L0-2,h*.5,h),'h','v')
                    else: g.sk(Sk(xx,Y,t*s.q).L(xx,Y*.70,t*s.q).C(xx,Y*.42,xx-w*.05,Y*.22,L0+ins+t*.62,h*.4,t*s.q),'h','h')
                if c=='л': R1=L0+w+S
                else:
                    e=t*.30; g.bar(L0,xr+e,0,h); tf=t*.92
                    for x in (L0,xr+e-tf): g.poly((x,-K.tl*.86),(x+tf,-K.tl*.86),(x+tf,h*.9),(x,h*.9))
                    R1=xr+e+S*.42
            put(c,g,R1)
        # м
        mw=n*(1.24 if up else 1.22); 
        if D.M=='splay':
            x0=K.d+14; p=mw*.09; dw=t*1.06; cx=x0+mw/2+p/2; W=mw+p
            g=G().diag(x0+t/2,0,x0+p+t/2,Y,t*.98,(1,0)).diag(x0+W-t/2,0,x0+W-p-t/2,Y,t*.98,(1,0))
            v=x0+W/2; dd=t*.92*math.hypot(W/2-p,Y)/Y
            g.poly((x0+p,Y),(x0+p+dd,Y),(v+dd*.42,0),(v-dd*.42,0)).poly((x0+W-p,Y),(x0+W-p-dd,Y),(v-dd*.42,0),(v+dd*.42,0)); put('м',g,W+2*x0)
        else:
            yv=0 if D.M=='base' else Y*.22; v=S+mw/2; dd=t*.90*math.hypot(mw/2,Y-yv)/(Y-yv)
            g=G().stem(S,0,Y,t).stem(S+mw-t,0,Y,t).poly((S+t*.05,Y),(S+t*.05+dd,Y),(v+dd*.46,yv),(v-dd*.46,yv)).poly((S+mw-t*.05,Y),(S+mw-t*.05-dd,Y),(v-dd*.46,yv),(v+dd*.46,yv)); put('м',g,mw+2*S)
    def kay(s,K,g,xs,xe,sg):
        """The two arms of к and ж, from the stem edge xs out to xe."""
        Y,t,h=K.Y,K.t,K.h; D=s.D; w=abs(xe-xs); dw=t*1.12; e=xe-sg*dw/2
        if D.kk=='bar':
            j=xs+sg*w*.17; yc=Y*.51
            g.bar(min(xs-sg*t*.3,j+sg*t*.35),max(xs-sg*t*.3,j+sg*t*.35),yc-h/2,h)
            g.diag(e,0,j+sg*t*.32,yc+h*.35,t*s.q,(1,0)); g.diag(j+sg*t*.32,yc-h*.35,e-sg*w*.03,Y,t*s.q*.97,(0,1))
        else:
            y=Y*(.40 if D.term=='h' else .44); 
            g.diag(xs-sg*t*.15,y,e-sg*w*.02,Y,t*s.q*.97,(0,1))
            # the leg grows out of the arm
            f=.30 if D.term=='h' else .16; ax=(xs-sg*t*.15)+(e-sg*w*.02-(xs-sg*t*.15))*f; ay=y+(Y-y)*f
            g.diag(e,0,ax,ay+t*.12,t*s.q,(1,0))
        return xe
    def ze(s,K,g,x0,x1,Y):
        t,h=K.t*1.02,K.h; top=Y+K.ov-h/2; bot=-K.ov+h/2; md=Y*.525; w=x1-x0; tm=h*.94
        r1=x1-w*.045-t/2; r2=x1-t/2; cx=x0+w*.47; ry=Y/2
        u,cu=s.arm(K,cx,top,x0+t/2+w*.03,1,ry,ap={'h':.50,'v':.25,'f':.40}[s.D.term]); l,cl=s.arm(K,cx,bot,x0+t/2,-1,ry,ap={'h':.52,'v':.26,'f':.42}[s.D.term])
        g.sk(u.h(r1,(top+md)/2,t).v(cx+w*.06,md,tm).L(x0+w*.36,md,tm),cu,None)
        g.sk(Sk(x0+w*.36,md,tm).L(cx+w*.06,md,tm).h(r2,(bot+md)/2,t).v(cx,bot,h)+l.rev(),None,cl)
    def macron(s,g,cx,y,w,h): g.bar(cx-w/2,cx+w/2,y,h*.92,(1,1))
    def breve(s,g,cx,y,w,h):
        q=h*.82; g.sk(Sk(cx-w*.62,y+q*1.75,q*1.02).v(cx,y+q*.45,q*.95).h(cx+w*.62,y+q*1.75,q*1.02))
    def dots(s,g,cx,y,t,gap):
        for sg in (-1,1): s.dot(g,cx+sg*gap,y,t*1.06)
    def dot(s,g,cx,y,d):
        if s.D.dot=='sq': g.poly((cx-d/2,y),(cx+d/2,y),(cx+d/2,y+d),(cx-d/2,y+d))
        else:
            d*=1.10; k=.5523; b=(d*.5); r=Sk(cx,y+d*.75,b).h(cx-d/4,y+d/2,b,k).v(cx,y+d/4,b,k).h(cx+d/4,y+d/2,b,k).v(cx,y+d*.75,b,k)
            o=max(r.outline(True),key=lambda c:abs(sum(1 for _ in c)) and (max(q[-1][0] for q in c)-min(q[-1][0] for q in c))); g.add(o)
    def build(s):
        s.case(s.lo,lambda c:c); s.case(s.up,lambda c:c.upper()); s.small(); s.caps(); s.latin(); s.figures(); s.points()
    # ----- small letters with their own shape -----
    def small(s):
        K,D=s.lo,s.D; Y,t,h,n,o,S,ov=K.Y,K.t,K.h,K.n,K.o,K.s,K.ov; put=s.set; top=Y+ov-h/2; bot=-ov+h/2
        # а
        aw=n*(1.0 if D.term!='f' else .97); x0=K.r*.92; R=x0+aw; xs=R-t/2; tb=t*1.0; g=s.G(); cx=x0+aw*.49
        a,ca=s.arm(K,cx,top,x0+t/2+aw*.045,1,Y/2,ap={'h':.52,'v':.25,'f':.42}[D.term])
        a=a.h(xs,Y*.655,t)
        if D.term=='v':     # a small tail, so а never reads as о
            a=a.L(xs,Y*.20,t).v(xs+t*1.02,h*.5,h,.60); g.sk(a,ca,'v'); W=R+t*.52+K.d+8
        else:
            a=a.L(xs,0,t); g.sk(a,ca); W=R+S*.94
            if D.fl: g.stem(R-t,0,Y*.5,t,(1,0))
        yb=Y*.575; ym=(yb-h/2+h*.45+bot)/2; xl=x0+tb/2; cb=x0+aw*.42
        if D.join=='wedge': b=Sk(xs,yb+h*.10,h*.92).C(xs-aw*.20,yb+h*.02,cb+aw*.10,yb-h*.30,cb,yb-h*.36,h*.96)
        elif D.term=='h': b=Sk(xs,yb-h*.2,h).L(cb+aw*.10,yb-h*.2,h)
        else: b=Sk(xs,yb+h*.05,h).C(xs-aw*.18,yb-h*.10,cb+aw*.12,yb-h*.25,cb,yb-h*.32,h)
        X,Yb,_=b.p[-1]; b=b.h(xl,(Yb+bot)/2,tb).v(cb-aw*.02,bot,h).C(cb+aw*.20,bot,xs-aw*.10,bot+Y*.055,xs,bot+Y*.17,t*(.44 if D.join=='wedge' else .58))
        g.sk(b); put('а',g,W)
        # б
        bo=o*.985; g=s.G().ring(K.r,K.r+bo,-ov,Y*1.0,t*1.04,h,D.k); xl=K.r+t*.52; A=s.A
        ye=A-h/2
        if D.term=='h': k=Sk(xl,Y*.44,t*1.03).L(xl,Y*.60,t*1.0).C(xl,Y*1.08,xl+bo*.16,ye-Y*.03,xl+bo*.46,ye-Y*.012,h).L(K.r+bo*.90,ye,h); c='v'
        elif D.term=='v': k=Sk(xl,Y*.44,t*1.03).L(xl,Y*.60,t*1.0).C(xl,Y*1.12,xl+bo*.22,Y*1.24,K.r+bo*.88,ye,h*1.10); c='v'
        else: k=Sk(xl,Y*.44,t*1.03).L(xl,Y*.60,t*1.0).C(xl,Y*1.10,xl+bo*.20,Y*1.27,K.r+bo*.86,ye,h*1.22); c=None
        g.sk(k,None,c); put('б',g,bo+2*K.r)
        # е ё
        ew=o*.955
        for c in 'её':
            g=s.G(); s.cee(K,g,K.r,K.r+ew,e=True)
            if c=='ё': s.dots(g,K.r+ew/2,Y+88,t,ew*.215)
            put(c,g,ew+K.r+K.r*.8)
        # р
        bw=o*.475+n*.5; g=s.G().stem(S,s.desc,Y,t); s.rbowl(K,g,S+t/2,S+bw); put('р',g,S+bw+K.r); s.bw=bw
        # у ӯ
        for c in 'уӯ':
            g=s.why(K,s.desc); 
            if c=='ӯ': s.macron(g,g.top,Y+92,n*.64,h)
            put(c,g,g.w)
        # ф
        fw=o*1.32; x=K.r; g=s.G().ring(x,x+fw,-ov,Y+ov,t*1.03,h,D.k*.99).stem(x+fw/2-t/2,s.desc,s.A,t); put('ф',g,fw+2*x)
    def why(s,K,low):
        D=s.D; Y,t,h=K.Y,K.t,K.h; w=K.n*(1.08 if K.up else 1.09); x0=K.d; g=s.G(); yj=Y*.05 if not K.up else Y*.27
        dw=t*1.06*math.hypot(w/2,Y-yj)/(Y-yj); cx=x0+w*.505; xr=x0+w-dw/2
        g.diag(cx,yj,x0+dw/2,Y,t*s.q,(0,1))
        m=(Y-yj)/(xr-cx)
        if D.tail=='straight':
            xb=xr-(Y-low)/m; g.diag(xb,low,xr,Y,t*s.q,(1,1)); lo=xb-dw/2
        else:
            ys=yj-(0 if K.up else Y*.07); xq=xr-(Y-ys)/m; yb=low+h/2; hh=(ys-yb)
            xe=x0+w*(.10 if K.up else .13); xe=min(xe,xq-w*.26)
            k=Sk(xr,Y,t*s.q).L(xq,ys,t*s.q).C(xq-hh/m*.70,ys-hh*.70,xq-hh/m*.75-w*.04,yb,xe,yb+(0 if D.term=='v' else 2),h*(1.04 if D.term=='v' else 1.16)); g.sk(k,'h','v'); lo=xe
        dx=max(0,K.d-lo) if K.up else 0
        if dx: g.map(lambda p:(p[0]+dx,p[1]))
        g.top=x0+w/2+dx; g.w=w+2*x0+dx; return g
    def caps(s):
        K,D=s.up,s.D; Y,t,h,n,o,S,ov=K.Y,K.t,K.h,K.n,K.o,K.s,K.ov; put=s.set
        aw=n*1.20; x0=K.d; dw=t*math.hypot(aw/2,Y)/Y; ap=dw*.43; cx=x0+aw/2
        g=s.G().diag(x0+dw/2,0,cx-dw/2+ap,Y,t*s.q*.97,(1,0)).diag(x0+aw-dw/2,0,cx+dw/2-ap,Y,t*s.q,(1,0)); yb=Y*(.20 if D.term!='f' else .25); i=yb/Y*aw/2+dw*.5; g.bar(x0+i,x0+aw-i,yb,h*.96); put('А',g,aw+2*x0)
        bw=n*1.0; g=s.G().stem(S,0,Y,t,(0,1)).bar(S,S+bw*.93,Y-h,h,(0,1)); s.bowl(K,g,S+t/2,S+bw,0,Y*.60,wedge='top'); put('Б',g,S+bw+K.r)
        ew=n*(.78 if D.term=='f' else .86)
        for c in 'ЕЁ':
            g=s.G().stem(S,0,Y,t,(0,0)).bar(S,S+ew,Y-h,h,(0,1)).bar(S,S+ew*1.01,0,h,(0,1)).bar(S+t/2,S+ew*.93,Y*.505-h/2,h*.96,(0,1))
            if c=='Ё': s.dots(g,S+ew*.52,Y+78,t,ew*.24)
            put(c,g,S+ew+K.d+14)
        g=s.G().stem(S,0,Y,t,(1,0)); s.bowl(K,g,S+t/2,S+n*.99,Y*.36,Y,wedge='bot'); put('Р',g,S+n*.99+K.r*.8)
        for c in 'УӮ':
            g=s.why(K,0)
            if c=='Ӯ': s.macron(g,g.top,Y+78,n*.60,h)
            put(c,g,g.w)
        fw=o*1.16; x=K.r; g=s.G().ring(x,x+fw,Y*.115,Y*.885,t*1.03,h,D.k*.99).stem(x+fw/2-t/2,-14,Y+14,t); put('Ф',g,fw+2*x)
    # ----- Latin -----
    def latin(s):
        for a,b in zip('aeopcyxABEKMHOPCTX','аеорсухАВЕКМНОРСТХ'): g=s.out[b]; s.set(a,g,g.w)
        s.out['ë']=s.out['ё']
        K,D=s.lo,s.D; Y,t,h,n,o,S,ov,A,bw,desc=K.Y,K.t,K.h,K.n,K.o,K.s,K.ov,s.A,s.bw,s.desc; put=s.set; top=Y+ov-h/2; xs=S+t/2; nw=n*.985
        g=s.G().stem(S,0,A,t); s.rbowl(K,g,xs,S+bw); put('b',g,S+bw+K.r)
        W=S+bw+K.r; xr=W-S; 
        g=s.G().stem(xr-t,0,A,t); s.rbowl(K,g,xr-t/2,K.r,True); put('d',g,W)
        g=s.G().stem(xr-t,desc,Y,t); s.rbowl(K,g,xr-t/2,K.r,True); put('q',g,W)
        def hook(g,x,xl):
            b=desc+h/2-6; g.sk(Sk(x,Y*.5,t).L(x,-20,t).v((x+xl)/2+4,b,h).C((x+xl)/2-40,b,xl+30,b+4,xl,b+h*.35,h*1.05),None,'v')
        g=s.G().stem(xr-t,0,Y,t,(0,1)); s.rbowl(K,g,xr-t/2,K.r,True); hook(g,xr-t/2,K.r+t*.5); put('g',g,W)
        j=t*(.42 if D.join=='wedge' else .58)
        def arch(g,x,x1):
            xe=x1-t/2; cx=x+(xe-x)*.56; d=cx-x
            c=(x+.42*d,Y*.86) if D.join=='wedge' else (x+.10*d,Y*.86)
            g.sk(Sk(x,Y*(.58 if D.join=='wedge' else .64),j).C(*c,cx-(.34 if D.join=='wedge' else .55)*d,top,cx,top,h).h(xe,Y*.62,t).L(xe,0,t))
            if D.fl: g.stem(x1-t,0,Y*.5,t,(1,0))
        g=s.G().stem(S,0,Y,t); arch(g,xs,S+nw); put('n',g,nw+2*S*.97); g=s.G().stem(S,0,A,t); arch(g,xs,S+nw); put('h',g,nw+2*S*.97)
        g=s.G().stem(S,0,Y,t); m=nw*.92; arch(g,xs,S+m); arch(g,S+m-t/2,S+2*m-t); put('m',g,2*m-t+2*S*.97)
        W=s.out['n'].w; g=s.G().stem(S,0,Y,t); arch(g,xs,S+nw); g.map(lambda p:(W-p[0],Y-p[1])); put('u',g,W)
        g=s.G().stem(S,0,Y,t); rw=n*.68; xe=S+rw
        if D.term=='h': g.sk(Sk(xs,Y*.60,j).C(xs+8,Y*.84,xe-rw*.42,top,xe,top,h),None,'v')
        else: g.sk(Sk(xs,Y*.56,j).C(xs+rw*.22,Y*.84,xe-rw*.36,top,xe,top-3,h*1.05),None,'v' if D.term=='v' else None)
        put('r',g,xe+K.d)
        # i j l t f
        for c in 'iїі':
            g=s.G().stem(S,0,Y,t)
            if c=='ї': s.dots(g,xs,Y+88,t,t*1.05)
            else: s.dot(g,xs,Y+88,t*1.12)
            put(c,g,t+2*S)
        g=s.G().sk(Sk(xs+20,Y,t).L(xs+20,-10,t).v(xs-t*.95,desc+h/2,h),None,'v'); s.dot(g,xs+20,Y+88,t*1.12); put('j',g,t+20+2*S)
        g=s.G().sk(Sk(xs,A,t).L(xs,Y*.24,t).v(xs+t*1.25,h/2,h,.62),None,'v'); put('l',g,S+t*1.75+K.d+6)
        tw=n*.68; x=K.d+tw*.24; g=s.G().bar(K.d,K.d+tw,Y-h,h,(1,1)).sk(Sk(x+t/2,Y+Y*.27,t).L(x+t/2,Y*.27,t).v(x+t/2+tw*.50,h/2-ov*.4,h,.62),None,'v'); put('t',g,tw+2*K.d+4)
        g=s.G().bar(K.d,K.d+tw,Y-h,h,(1,1)).sk(Sk(x+t/2,0,t).L(x+t/2,A-Y*.27,t).v(x+t/2+tw*.58,A-h/2,h,.62),None,'v'); put('f',g,tw+K.d+6)
        # k s v w z
        g=s.G().stem(S,0,A,t); s.kay(K,g,S+t,S+n*.98,1); put('k',g,S+n*.98+K.d-6)
        for c,K in (('s',s.lo),('S',s.up)):
            sw=K.n*(.90 if K.up else .86); x0=K.d+12; g=s.G(); s.ess(K,g,x0,x0+sw); put(c,g,sw+2*x0)
        for c,K in (('v',s.lo),('V',s.up)):
            w=K.n*(1.14 if K.up else 1.02); x0=K.d; dw=K.t*math.hypot(w/2,K.Y)/K.Y; q=dw/2-K.t*.55
            put(c,s.G().diag(x0+w/2-q,0,x0+dw/2,K.Y,K.t*.99,(0,1)).diag(x0+w/2+q,0,x0+w-dw/2,K.Y,K.t*.97,(0,1)),w+2*x0)
        for c,K in (('w',s.lo),('W',s.up)):
            w=K.n*(.86 if K.up else .80); x0=K.d; dw=K.t*math.hypot(w/2,K.Y)/K.Y; q=dw/2-K.t*.55; g=s.G(); w2=w-K.t*.5
            for x in (x0,x0+w2): g.diag(x+w/2-q,0,x+dw/2,K.Y,K.t*.95,(0,1)).diag(x+w/2+q,0,x+w-dw/2,K.Y,K.t*.93,(0,1))
            put(c,g,w2+w+2*x0)
        for c,K in (('z',s.lo),('Z',s.up)):
            w=K.n*(.98 if K.up else .90); x0=K.d+10; hh=K.h; dw=K.t*1.35; g=s.G().bar(x0,x0+w,0,hh,(0,1)).bar(x0,x0+w,K.Y-hh,hh,(1,0)).poly((x0,hh*.5),(x0+dw,hh*.5),(x0+w,K.Y-hh*.5),(x0+w-dw,K.Y-hh*.5)); put(c,g,w+2*x0)
        K=s.up; Y,t,h,n,o,S,ov=K.Y,K.t,K.h,K.n,K.o,K.s,K.ov; xs=S+t/2
        g=s.G().stem(S,0,Y,t); s.bowl(K,g,xs,S+n*1.12,0,Y,1.05,.98); put('D',g,S+n*1.12+K.r)
        g=s.G().stem(S,0,Y,t,(1,0)).bar(S,S+n*.82,Y-h,h,(0,1)).bar(S,S+n*.77,Y*.475-h/2,h,(0,1)); put('F',g,S+n*.82+K.d+4)
        g=s.G(); w=o*.965; x1=K.r+w; tb=t*1.05; mid=Sk(0,0,0)
        a,ca=s.arm(K,K.r+w*.51,Y+ov-h/2,x1-tb/2,1,Y/2); a=a.h(K.r+tb/2,Y/2,tb).v(K.r+w*.51,-ov+h/2,h).h(x1-t/2,Y*.30,t).L(x1-t/2,Y*.475,t); g.sk(a,ca).bar(K.r+w*.54,x1,Y*.475-h/2,h,(1,0)); put('G',g,x1+S*.85)
        put('I',s.G().stem(S,0,Y,t),t+2*S)
        jw=n*.80; xr=K.d+6+jw-t/2; g=s.G().stem(xr-t/2,Y*.4,Y,t,(0,1)).sk(Sk(xr,Y*.5,t).L(xr,Y*.29,t).v(K.d+6+jw*.46,-ov+h/2,h).h(K.d+6+t/2,Y*.25,t*.97)); put('J',g,jw+K.d+6+S)
        put('L',s.G().stem(S,0,Y,t,(0,1)).bar(S,S+n*.80,0,h,(0,1)),S+n*.80+K.d)
        dw=t*1.02*math.hypot(n-t,Y)/Y; put('N',s.G().stem(S,0,Y,t).stem(S+n-t,0,Y,t).poly((S+t*.05,Y),(S+t*.05+dw,Y),(S+n-t*.05,0),(S+n-t*.05-dw,0)),n+2*S)
        g=s.G().ring(K.r,K.r+o,-ov,Y+ov,t*1.05,h,s.D.k).diag(K.r+o*.95,-Y*.05,K.r+o*.62,Y*.24,t*.95); put('Q',g,o+2*K.r)
        g=s.G().stem(S,0,Y,t); s.bowl(K,g,xs,S+n*.97,Y*.40,Y); g.diag(S+n*1.0-t*.45,0,S+n*.50,Y*.40+h*.5,t,(1,0)); put('R',g,S+n*1.0+K.d+4)
        g=s.G().stem(S,Y*.3,Y,t,(0,1)).stem(S+n-t,Y*.3,Y,t,(0,1)).sk(Sk(xs,Y*.35,t).L(xs,Y*.31,t).v(S+n/2,-ov+h/2,h).h(S+n-t/2,Y*.31,t).L(S+n-t/2,Y*.35,t)); put('U',g,n+2*S)
        w=n*1.10; x0=K.d; ym=Y*.40; dw=t*math.hypot(w/2,Y-ym)/(Y-ym); put('Y',s.G().stem(x0+w/2-t/2,0,ym+h*.6,t,(1,0)).diag(x0+w/2-dw*.0,ym,x0+dw/2,Y,t*.98,(0,1)).diag(x0+w/2,ym,x0+w-dw/2,Y,t*.98,(0,1)),w+2*x0)
    def ess(s,K,g,x0,x1):
        t,h,Y=K.t,K.h,K.Y; w=x1-x0; top=Y+K.ov-h/2; bot=-K.ov+h/2; cx=x0+w*.5; tt=t*1.02
        u,cu=s.arm(K,cx,top,x1-t/2-w*.03,1,Y/2,ap={'h':.46,'v':.24,'f':.38}[s.D.term]); l,cl=s.arm(K,cx,bot,x0+t/2,-1,Y/2,ap={'h':.48,'v':.25,'f':.40}[s.D.term])
        xl=x0+tt/2+w*.02; xr=x1-tt/2; yu=Y*.735; yl=Y*.262; my=Y*.505; q=h*1.10
        k=u.h(xl,yu,tt*.97).C(xl,yu-Y*.135,cx-w*.17,my+Y*.045,cx,my,q).C(cx+w*.17,my-Y*.045,xr,yl+Y*.140,xr,yl,tt).v(cx,bot,h)+l.rev()
        g.sk(k,cu,cl)
    # ----- figures: one width, so columns line up -----
    def figures(s):
        K0=s.up; D=s.D; K=NS(**{**vars(K0),'t':K0.t*.97,'h':K0.h*.97}); Y,t,h,ov=K.Y,K.t,K.h,K.ov; g_=s.g_; W=600+26*g_; w=W-2*(52-6*g_); x0=(W-w)/2; x1=x0+w; top=Y+ov-h/2; bot=-ov+h/2; put=lambda c,g:s.set(c,g,W); cx=W/2
        put('0',s.G().ring(x0,x1,-ov,Y+ov,t*1.03,h,D.k*1.02))
        g=s.G(); xx=cx+t*.62; g.stem(xx-t/2,0,Y,t,(1,0))
        g.poly((xx-t*.4,Y),(xx-t*.4,Y-h*1.28),(xx-w*.44,Y-h*1.28-Y*.115),(xx-w*.44,Y-Y*.115)) if D.term!='f' else g.diag(xx-w*.40,Y*.775,xx-t*.1,Y-h*.3,h*1.0,(0,0))
        if D.term=='v': g.bar(cx-w*.40,cx+w*.46,0,h)
        put('1',g)
        a,ca=s.arm(K,cx-w*.01,top,x0+t/2+w*.03,1,Y/2,ap={'h':.50,'v':.27,'f':.42}[D.term]); xr=x1-t/2-w*.03
        g=s.G().sk(a.h(xr,Y*.70,t).C(xr,Y*.53,cx+w*.20,Y*.42,x0+t*.72+w*.02,h*.45,t*1.0),ca,'h').bar(x0+w*.02,x1,0,h,(0,1)); put('2',g)
        g=s.G(); s.ze(K,g,x0,x1-w*.01,Y); put('3',g)
        xs=x0+w*.70; yb=Y*.225; dw=t*1.18; g=s.G().stem(xs-t/2,0,Y,t,(1,0)).bar(x0-6,x1+8,yb-h*.1,h).poly((x0-6,yb+h*.4),(x0-6+dw*.98,yb+h*.4),(xs+t*.40,Y),(xs+t*.40-dw,Y)) ; put('4',g)
        l,cl=s.arm(K,cx-w*.02,bot,x0+t/2,-1,Y/2,ap={'h':.50,'v':.26,'f':.40}[D.term]); yt=Y*.625-h/2; x5=x0+w*.10
        g=s.G().bar(x5,x1-w*.06,Y-h,h,(0,1)).poly((x5,Y-h*.2),(x5+t*.96,Y-h*.2),(x5+t*.86,yt-h*.35),(x5-t*.04,yt-h*.35))
        g.sk(Sk(x5+t*.40,yt-h*.02,h*.86).C(x5+t*.9,yt+Y*.025,cx-w*.10,yt+Y*.035,cx+w*.01,yt+Y*.035,h).h(x1-t/2,(yt+bot)/2+8,t*1.02).v(cx-w*.02,bot,h)+l.rev(),None,cl); put('5',g)
        six=s.G().ring(x0,x1,-ov,Y*.625,t*1.02,h,D.k); xl=x0+t*.51
        if D.term=='h': six.sk(Sk(xl,Y*.30,t).L(xl,Y*.40,t).C(xl,Y*.78,cx-w*.24,top,cx+w*.06,top,h).h(x1-t/2-w*.05,Y*.80,t*.96))
        else:
            b,cb=s.arm(K,cx+w*.07,top,x1-t/2-w*.02,1,Y/2,ap={'v':.24,'f':.36}[D.term]); six.sk(Sk(xl,Y*.30,t).L(xl,Y*.38,t).C(xl,Y*.76,cx-w*.22,top,cx+w*.07,top,h)+b.rev(),None,cb)
        put('6',six); n9=s.G().use(six); n9.map(lambda p:(W-p[0],Y-p[1])); put('9',n9)
        dw=t*1.12; g=s.G().bar(x0+w*.01,x1-w*.01,Y-h,h,(1,0)).diag(x0+w*.33,0,x1-w*.01-dw/2,Y-h*.4,t*1.0,(1,0)); put('7',g)
        g=s.G().ring(x0+w*.055,x1-w*.055,Y*.535-h/2,Y+ov,t*.98,h*.96,D.k).ring(x0,x1,-ov,Y*.535+h/2,t*1.02,h,D.k); put('8',g)
    def points(s):
        K,D=s.lo,s.D; Y,t,h,d,C=K.Y,K.t,K.h,K.d,s.C; put=s.set; q=t*1.14; S=K.s*.80
        def dot(*ys):
            g=s.G()
            for y in ys: s.dot(g,S+q/2,y,q)
            return g
        def com(g,y=0,x=None):
            x=S if x is None else x; return g.poly((x+q*.06,y+q),(x+q,y+q),(x+q,y+q*.12),(x+q*.52,y-q*.92),(x-q*.02,y-q*.92),(x+q*.34,y),(x+q*.06,y))
        w=q+2*S; put('.',dot(0),w); put(':',dot(0,Y-q),w); put('·',dot(C*.5-q/2),w); put('…',s.G().use(dot(0)).use(dot(0),w*.98).use(dot(0),w*1.96),w*2.96)
        put(',',com(s.G()),w); put(';',com(dot(Y-q)),w); put('’',com(s.G(),C-q),w); g=s.G(); com(g,C-q); com(g,C-q,S+q*1.55); put('”',g,w+q*1.55)
        g=s.G().use(com(s.G(),C-q)); g.map(lambda p:(w-p[0],2*C-q*1.92-p[1]+q*.0)); put('‘',g,w); g2=s.G(); com(g2,C-q); com(g2,C-q,S+q*1.55); W=w+q*1.55; g2.map(lambda p:(W-p[0],2*C-q*1.92-p[1])); put('“',g2,W); g=s.G(); com(g); com(g,0,S+q*1.55); put('„',g,W)
        put("'",s.G().stem(S,C-Y*.40,C,t*.9),t*.9+2*S); put('"',s.G().stem(S,C-Y*.40,C,t*.9).stem(S+t*1.75,C-Y*.40,C,t*.9),t*2.65+2*S)
        g=s.G().stem(S+q*.07,C*.30,C,t,(0,1)); s.dot(g,S+q/2,0,q); put('!',g,w)
        U=NS(**{**vars(s.up),'t':t*1.02,'h':h*1.0}); qw=K.n*.92; x0=K.d+6; a,ca=s.arm(U,x0+qw*.48,C+10-h/2,x0+t/2+4,1,C/2,ap={'h':.46,'v':.25,'f':.38}[D.term]); cx=x0+qw*.48
        g=s.G().sk(a.h(x0+qw-t/2,C*.72,t).C(x0+qw-t/2,C*.54,cx+t*.02,C*.52,cx+t*.02,C*.36,t).L(cx+t*.02,C*.30,t),ca); s.dot(g,cx+t*.02,0,q); put('?',g,qw+2*x0)
        for c,l in (('-',300),('‑',300),('–',500),('—',800),('−',470)): put(c,s.G().bar(S*.8,S*.8+l,Y*.50-h/2,h,(1,1)),l+S*1.6)
        def chev(g,x,sg):
            a=Y*.17; b=Y*.86; m=(a+b)/2; e=150; X=(x,x+e) if sg<0 else (x+e,x)
            return g.diag(X[1],a,X[0],m+h*.12,h*.98).diag(X[0],m-h*.12,X[1],b,h*.98)
        ct=h*1.2; put('«',chev(chev(s.G(),S+20,-1),S+20+ct*1.9,-1),2*S+190+ct*2.0); g=chev(chev(s.G(),S+20,-1),S+20+ct*1.9,-1); W=2*S+190+ct*2.0; g.map(lambda p:(W-p[0],p[1])); put('»',g,W)
        put('‹',chev(s.G(),S+20,-1),2*S+190); g=chev(s.G(),S+20,-1); W1=2*S+190; g.map(lambda p:(W1-p[0],p[1])); put('›',g,W1)
        pw=t+132; g=s.G().sk(Sk(S+pw-t*.35,C+60,t*.86).C(S+t*.10,C*.80,S+t*.10,C*.08,S+pw-t*.35,-120,t*.86),'h','h'); put('(',g,pw+S+d); g=s.G().use(g); W2=pw+S+d; g.map(lambda p:(W2-p[0],p[1])); put(')',g,W2)
        put('[',s.G().stem(S,-120,C+60,t*.92,(0,0)).bar(S,S+190,C+60-h,h).bar(S,S+190,-120,h),S+190+d+10); g=s.G().use(s.out['[']); W3=S+190+d+10; g.map(lambda p:(W3-p[0],p[1])); put(']',g,W3)
        put('/',s.G().diag(d+t*.6,-90,d+300,C+50,t*.90),d*2+300+t*.6); put('|',s.G().stem(S,-150,C+100,t*.8,(0,0)),t*.8+2*S)
        pl=400; m=C*.45; x=S*.9; put('+',s.G().bar(x,x+pl,m-h/2,h).stem(x+pl/2-h/2,m-pl/2,m+pl/2,h,(0,0)),pl+2*x); put('=',s.G().bar(x,x+pl,m+pl*.16-h/2,h).bar(x,x+pl,m-pl*.16-h/2,h),pl+2*x); put('_',s.G().bar(0,500,-150,h),500)
        zt=t*.80; zh=h*.82; zw=250+30*s.g_; zz=lambda g,x,y,H:g.ring(x,x+zw,y,y+H,zt,zh,D.k); x=K.r; pcw=2*zw+190
        g=s.G(); zz(g,x,C*.50,C*.51); zz(g,x+pcw-zw,-8,C*.51); g.diag(x+pcw*.26,0,x+pcw*.74,C,zt); put('%',g,pcw+2*x)
        N=s.out['N']; g=s.G().use(N); x=N.w-s.up.s+t*.55; zz(g,x,C-C*.50,C*.50); g.bar(x,x+zw,C*.31,h*.86); put('№',g,x+zw+K.r)
        put('°',s.G().ring(K.r,K.r+230,C-220,C+10,zt*.9,zh*.9,D.k),230+2*K.r)
        put('*',s.G().diag(S+100,C-260,S+100,C,h*.8).diag(S+212-15,C-195,S+3,C-65,h*.8).diag(S+3,C-195,S+197,C-65,h*.8),200+2*S)
