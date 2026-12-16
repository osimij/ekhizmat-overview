"""The soundtrack. 6/8 at 0.2 s an eighth, the same clock as scenes.mjs, so every hit lands on a frame.
Everything is synthesised here: no samples, nothing to license."""
import numpy as np, os
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; DUR=67.2; TAIL=0.0; N=int((DUR+3)*SR); E=.2; BAR=1.2
rng=np.random.default_rng(46)
def bus(): return np.zeros((N,2))
dry,drums,verb,low=bus(),bus(),bus(),bus()
def put(b,x,t,g=1,pan=0.):
    i=int(round(t*SR))
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
    b[i:i+n,0]+=x[:n]*g*l*1.2; b[i:i+n,1]+=x[:n]*g*r*1.2
def T(d): return np.arange(int(d*SR))/SR
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
def noise(d): return rng.standard_normal(int(d*SR))
hz=lambda m: 440*2**((m-69)/12)
# ---- instruments
def dum(v=1):  # doira, centre of the skin
    t=T(.55); f=78+70*np.exp(-t*38); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5)+.35*np.sin(2*np.pi*np.cumsum(f*1.59)/SR)*np.exp(-t*17)
    k=filt(noise(.55),'lowpass',1400)*np.exp(-t*70)*.8
    return np.tanh((x+k)*1.5)*v
def tak(v=1):  # rim
    t=T(.22); x=sum(a*np.sin(2*np.pi*f*t+p)*np.exp(-t*d) for f,a,d,p in[(410,.6,38,0),(655,.5,44,1),(1010,.35,60,2)])
    return (x+filt(noise(.22),'bandpass',[1800,9000])*np.exp(-t*48)*1.5)*v*1.25
def jingle(v=1,d=.28): # the rings inside the frame
    t=T(d); x=sum(np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t*q) for f,q in[(5230,26),(6890,31),(8120,36),(9710,40),(11300,46)])
    return (x*.3+filt(noise(d),'highpass',6500)*np.exp(-t*30)*.75)*v
def pluck(m,d=1.6,v=1,br=.5): # rubab-like: string, skin belly, a little sympathetic ring
    f=hz(m); n=int(d*SR); p=SR/f+.125; L=int(p); fr=p-L; ex=filt(rng.uniform(-1,1,L+2),'lowpass',min(9000,1800+6500*br))
    pos=int(L*.17); ex=ex[:L+1]-np.roll(ex[:L+1],pos); y=np.zeros(n); y[:L+1]=ex; g=.5**(1/(f*(.46 if m<60 else .34)))
    for s in range(L+1,n,L-1):
        e=min(n,s+L-1); k=np.arange(s,e); a=y[k-L]*(1-fr)+y[k-L-1]*fr; b=y[k-L+1]*(1-fr)+y[k-L]*fr
        y[k]=g*(.5*a+.5*(.25*b+.75*a))
    t=T(d)[:n]; body=filt(y,'bandpass',[180,520])*.9+filt(y,'bandpass',[900,2600])*.5+y*.6
    at=filt(noise(.03),'bandpass',[700,5000])*np.linspace(1,0,int(.03*SR))**2; body[:len(at)]+=at*.3
    return body/np.max(np.abs(body))*v*np.minimum(1,(d-t)/.08)
def bass(m,d,v=1):
    t=T(d); f=hz(m); x=np.sin(2*np.pi*f*t)+.38*np.sin(4*np.pi*f*t)*np.exp(-t*5)+.16*np.sin(6*np.pi*f*t)*np.exp(-t*8)
    return np.tanh(x*1.3)*np.minimum(1,t/.006)*np.minimum(1,(d-t)/.05)*np.exp(-t*1.1)*v
def pad(ms,d,v=1,cut=1500):
    t=T(d); L=np.zeros(len(t)); R=np.zeros(len(t))
    for m in ms:
        for dt in(-.07,.0,.08):
            f=hz(m+dt); ph=rng.uniform(0,1); s=2*((f*t+ph)%1)-1
            L+=s*(1-dt*4); R+=s*(1+dt*4)
    env=np.minimum(1,t/.35)*np.minimum(1,(d-t)/.45); x=np.stack([L,R],1)
    return filt(filt(x,'lowpass',cut,2),'highpass',170)*env[:,None]*v/len(ms)/4.6
def padput(ms,t,d,v,cut=1500):
    x=pad(ms,d,v,cut); i=int(t*SR); n=min(len(x),N-i); dry[i:i+n]+=x[:n]; verb[i:i+n]+=x[:n]*.5
def key(v=1):
    t=T(.07); return (filt(noise(.07),'bandpass',[1100,5200])*np.exp(-t*130)+.6*np.sin(2*np.pi*(260+rng.uniform(-25,25))*t)*np.exp(-t*85)+.5*np.roll(filt(noise(.07),'bandpass',[2500,8000])*np.exp(-t*220),int(.018*SR)))*v
def whoosh(d,v=1,up=True,lo=300,hi=5000):
    x=noise(d); t=np.linspace(0,1,len(x)); out=np.zeros(len(x)); k=24; e=np.linspace(0,len(x),k+1).astype(int); w=np.hanning(2*(e[1]-e[0])+2)
    for i in range(k):
        c=lo*(hi/lo)**((i/k) if up else 1-i/k); a,b=max(0,e[i]-(e[1]-e[0])),min(len(x),e[i+1]+(e[1]-e[0])//2); s=filt(x[a:b],'bandpass',[c*.7,min(c*1.5,20000)]); out[a:b]+=s*np.hanning(b-a)
    return out*(t**2.2 if up else (1-t)**2)*v
def thud(v=1):
    t=T(1.6); f=40+75*np.exp(-t*16); return np.tanh(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*3.1)*1.8)*v
def tick(f=2400,v=1):
    t=T(.05); return (np.sin(2*np.pi*f*t)*np.exp(-t*110)+.4*filt(noise(.05),'highpass',4000)*np.exp(-t*240))*v
# ---- sound effects, scene by scene
for i,k in enumerate([.8,1.0,1.2,1.8,2.0,2.2,2.4,2.6,2.8,3.0]):
    if i==2:
        t=T(.34); put(dry,(np.sign(np.sin(2*np.pi*196*t))*.5+np.sin(2*np.pi*207*t))*np.exp(-t*13)*.5,k,.3)  # the gap: a flat, wrong note
    put(dry,key(),k,.5,rng.uniform(-.25,.25)); put(verb,key(),k,.06)
put(dry,key(),3.6,.3); put(dry,key(),4.2,.5)
put(dry,whoosh(.55,1,True,200,3500),4.25,.35)
put(low,thud(),4.8,.75); put(drums,dum(),4.8,1.); put(drums,jingle(1,.6),4.8,.8); put(verb,dum(),4.8,.35)
put(dry,whoosh(1.2,1,True,120,7000),6.0,.7)
for x in(7.2,8.4): put(low,thud(),x,.55)
put(dry,whoosh(.5,1,True),9.15,.35); put(low,thud(),9.75,.5)
for i in range(8):
    if i not in(1,4): put(dry,tick(1500+i*170),10.85+i*.04,.22,-.6+i*.17)
for k in range(6):
    a=13.2+k*BAR
    put(dry,whoosh(.42,1,False,300,4200),a,.34,[0,-.5,.5][k%3]); put(low,thud(),a+.6,.5); put(drums,tak(),a+.6,.55); put(drums,jingle(1,.5),a+.6,.7)
    put(verb,tak(),a+.6,.22)
for i in range(6): put(dry,tick(900*2**(i/6*1.2)),20.4+i*.05,.2,-.7+i*.28)
for i in range(38): # pen on paper, point by point
    put(dry,tick(3200+rng.uniform(-500,900),1),23.2+i*.053,.09,rng.uniform(-.5,.5))
put(dry,whoosh(.6,1,True,150,1800),25.2,.22); put(dry,whoosh(.6,1,False,150,1800),25.8,.2); put(dry,whoosh(.9,1,True,300,3000),26.5,.25)
put(dry,whoosh(.5,1,True,400,6000),28.3,.35)
for i in range(6): put(drums,dum(),28.8+i*E,.35+.11*i)
for a,u in((31.2,False),(31.8,True)): put(dry,whoosh(.4,1,u,250,2600),a,.35)
put(dry,whoosh(1.5,1,False,120,2400),33.6,.4); put(low,thud(),33.6,.6)
for a in(37.2,38.4,39.6,40.8): put(dry,whoosh(.5,1,True,200,3200),a-.12,.26); put(low,thud(),a,.35)
tt=0
for v in np.arange(0,865,13): # the counter: ticks follow its easing
    q=v/865; x=(q/8)**.25 if q<.5 else 1-((1-q)*2)**.25/2; put(dry,tick(1300+900*q),43.2+x*1.9,.13,.25)
put(low,thud(),45.1,.55); put(drums,tak(),45.1,.6)
put(dry,whoosh(2.1,1,False,140,5200),45.6,.4)
for a in(46.8,48.0): put(drums,jingle(1,.7),a,.8)
put(dry,whoosh(.6,1,False,200,2800),49.2,.35); put(dry,whoosh(1.7,1,False,150,4200),51.4,.42)
for a in(56.4,57.6,58.2,58.8): put(low,thud(),a,.62); put(drums,dum(),a,.7); put(drums,jingle(1,.6),a,.8)
for i in range(8): put(dry,key(),61.2+i*.1,.42,-.3+i*.08)
# ---- the tune: D Dorian leaning on the open fifth, 6/8
D,F_,G,A,C_=50,53,55,57,48
prog=[(D,[62,65,69]),(C_,[60,64,67]),(G-12,[59,62,67]),(D,[62,65,69])]
motA=[(0,74),(1,76),(2,77),(3,76),(4,74),(5,72)]
mel=[ # eight bars, (eighth, midi, accent)
 [(0,74,1),(2,77,.7),(3,76,.9),(5,74,.6)], [(0,72,1),(2,74,.7),(3,76,.9),(4,74,.5),(5,72,.6)],
 [(0,71,1),(2,74,.7),(3,79,1),(5,77,.6)], [(0,76,.9),(1,77,.5),(2,76,.6),(3,74,1)],
 [(0,81,1),(2,79,.7),(3,77,.9),(5,76,.6)], [(0,79,1),(2,77,.6),(3,76,.9),(4,74,.5),(5,72,.6)],
 [(0,74,1),(1,71,.5),(2,74,.6),(3,77,.9),(5,79,.7)], [(0,76,.8),(2,72,.6),(3,74,1)]]
def lute(m,t,v,pan=.12): x=pluck(m,1.5,1,.35+.4*v); put(dry,x,t,.62*v,pan); put(verb,x,t,.26*v,-pan)
def groove(b,lv): # one bar of doira
    s=b*BAR
    pat=[(0,'d',1),(2,'t',.55),(3,'d',.7),(4,'t',.5),(5,'t',.75)] if lv>1 else [(0,'d',.9),(3,'t',.6),(5,'t',.4)]
    for e,k,v in pat: put(drums,dum() if k=='d' else tak(),s+e*E+rng.uniform(-.003,.003),(.72 if k=='d' else .42)*v,0 if k=='d' else .25); put(verb,tak() if k=='t' else dum(),s+e*E,.05*v)
    if lv>1:
        for e in range(6): put(drums,jingle(),s+e*E+rng.uniform(-.003,.003),.5*(.9 if e%3==0 else .42),-.3)
    if lv>2:
        for e in(.5,2.5,4.5): put(drums,tak(),s+e*E,.13,.45)
# bar → (groove, bass, pad, melody)
def sec(a,b,g,bs,pd,ml,oct=0):
    for k in range(a,b):
        r,ch=prog[(k-a)%4]; s=k*BAR
        if g: groove(k,g)
        if bs: put(low,bass(r-12,.52),s,.5*bs); put(low,bass(r-12,.28),s+3*E,.36*bs); put(low,bass(r-5,.18),s+5*E,.3*bs)
        if pd: padput(ch,s,BAR+.4,pd,900+900*pd)
        if ml:
            for e,m,v in mel[(k-a)%8]: lute(m+oct,s+e*E,v*ml)
            for e in(1,4): lute(ch[0]-12+(12 if e==4 else 0),s+e*E,.35*ml,-.25)
padput([50,57,62],0.2,4.5,.42,600)                         # the empty page
for e,m in[(0,62),(1,69),(2,74),(3,77),(4,76),(5,74)]: lute(m,4.8+e*E,1.35)
sec(6,11,2,1,.5,0)                                      # new, eternal
for k,ms in enumerate([[74,81],[72,79],[74,71,77],[76,74,79,81],[77,76,74]]):
    for i,m in enumerate(ms): lute(m,(6+k)*BAR+i*(E if k>2 else 3*E),1-.1*i)
sec(11,17,2,1,.35,0)                                    # six letters: the scale climbs one step a letter
for k,m in enumerate([62,65,67,69,72,74]):
    s=(11+k)*BAR; lute(m,s,.8); lute(m+7,s+3*E,1.); lute(m+12,s+3*E,.9,-.2); lute(m+7,s+5*E,.45)
sec(17,19,3,1,.6,1)
sec(19,24,1,.6,.55,0)                                   # drawing: the room goes quiet
for k in range(5):
    for e,m in[(0,62),(1,69),(2,74),(3,76),(4,69),(5,74)]: lute(m-(2 if k in(1,)else 0)+(0 if k<4 else 3),(19+k)*BAR+e*E,.45+.05*k,.3 if e%2 else -.3)
sec(24,28,3,1.1,.6,1)                                   # weight, width
sec(28,31,2,.9,.95,.8,0)                                # mountains, wide and high
sec(31,36,3,1.1,.6,1)                                   # three languages
for i in range(12): put(drums,tak(),43.2+i*E,.16+.03*i,.2); put(drums,dum(),43.2+i*E*1.0,.12+.025*i)
padput([62,65,69,72],43.2,2.3,.5,1100)
sec(38,41,2,.8,.9,.7,12-12)
sec(41,47,3,1.15,.7,1)
for k,(r,ch) in enumerate([(D,[62,65,69]),(C_,[60,64,67])]): padput(ch,56.4+k*BAR,1.4,.7,2000); put(low,bass(r-12,1.),56.4+k*BAR,.6)
for t_,ms in((56.4,[62,69,74,77]),(57.6,[60,67,72,76]),(58.2,[59,67,74,79])):
    for i,m in enumerate(ms): lute(m,t_+i*.018,1)
for e in range(12): put(drums,tak(),56.4+e*E,.18,.3); put(drums,jingle(),56.4+e*E,.3,-.3)
sec(49,51,3,1.15,.9,1)
# coda: the opening phrase comes home
for e,m in[(0,62),(1,69),(2,74),(3,77),(4,76),(5,74)]: lute(m,62.4+e*E,.8)
for e,m in[(0,72),(2,74),(3,69)]: lute(m,63.6+e*E,.7)
for i,m in enumerate([50,57,62,69,74]): lute(m,64.8+i*.03,.9)
padput([50,57,62,65,69],62.2,4.6,.6,1200); put(low,bass(38,1.6),62.4,.5); put(low,thud(),64.8,.4); put(drums,dum(),64.8,.5); put(drums,jingle(1,.7),64.8,.6)
# ---- room and mix
n=int(2.1*SR); t=np.arange(n)/SR; ir=rng.standard_normal((n,2))*np.exp(-t*3.2)[:,None]; ir=filt(filt(ir,'lowpass',6000),'highpass',250); ir[:int(.012*SR)]*=.2; ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(verb[:,c],ir[:,c])[:N] for c in(0,1)],1)
mix=filt(dry,'highpass',70)+drums*.8+low*.62+wet*.9
mix+=.5*filt(mix,'highpass',3500)  # a little air
mix=filt(mix,'highpass',28); pk=np.max(np.abs(mix)); ref=np.percentile(np.abs(mix),99.7); mix=np.tanh(mix/ref*.8)*.9
mix=mix[:int(DUR*SR)]; f=int(1.6*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]**1.4
here=os.path.dirname(os.path.abspath(__file__)); wavfile.write(here+'/build/raw.wav',SR,(mix*.9).astype(np.float32)); print('peak',np.abs(mix).max())
