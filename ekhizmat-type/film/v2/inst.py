"""Instruments for the film, built from how the real ones work. No samples."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter, iirpeak
SR=48000; rng=np.random.default_rng(1129)
T=lambda d: np.arange(int(d*SR))/SR
hz=lambda m: 440*2**((m-69)/12)
def flt(x,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
nz=lambda d: rng.standard_normal(int(d*SR))
def modes(f,d,a,dur,ph=None):
    t=T(dur); out=np.zeros(len(t))
    for i,(fi,di,ai) in enumerate(zip(f,d,a)):
        if fi<SR*.45: out+=ai*np.sin(2*np.pi*fi*t+(0 if ph is None else ph[i]))*np.exp(-t/di)
    return out
# The rubab's carved mulberry body and skin belly, as an impulse response
def body_ir():
    f=np.array([98,172,231,318,402,497,611,742,905,1130,1385,1690,2080,2560,3150,3900]); q=np.array([.030,.046,.038,.034,.026,.022,.018,.015,.012,.010,.008,.0065,.005,.004,.003,.0025])
    a=np.array([.5,1.,.85,.9,.62,.7,.5,.46,.40,.36,.3,.24,.19,.14,.10,.07]); h=modes(f,q,a,.22,rng.uniform(0,6.28,16)); h[0]+=1.6; return h/np.sqrt((h**2).sum())
BODY=body_ir()
def string(m,dur=3.,vel=.8,pos=.14,soft=.0,bend=0.,vib=0.,mute=1.):
    """A gut string by modal synthesis: stiffness, plectrum position, two polarisations, pitch that settles as it rings."""
    f0=hz(m); t=T(dur); n=int(min(46,15000/f0)); out=np.zeros(len(t)); B=.00013*(f0/220)**.8
    settle=2**((.16*vel*np.exp(-t*16)+bend*np.exp(-t*5.5)+vib*.16*np.sin(2*np.pi*5.3*t+1)*np.clip(t*2.4-.35,0,1))/12); ph=2*np.pi*np.cumsum(f0*settle)/SR
    bright=(4200+9000*vel)*(1-.6*soft)
    for k in range(1,n+1):
        fk=k*np.sqrt(1+B*k*k); amp=np.sin(np.pi*k*pos)/k**(.86+.5*soft)*np.exp(-(f0*k/bright)**1.25); dec=mute*(1.55*(220/f0)**.42)/(1+.05*k**1.25+(f0*k/7600)**2)
        out+=amp*(np.sin(ph*fk+rng.uniform(0,.5))*np.exp(-t/dec)+.45*np.sin(ph*fk*(1+.00055)+rng.uniform(0,6))*np.exp(-t/(dec*1.9)))
    pl=int(.011*SR); click=flt(nz(.05),'bandpass',[1200,7500])*np.exp(-T(.05)*230)*.55*vel*(1-soft); out[:len(click)]+=click; out*=1-np.exp(-t*(2600 if not soft else 420))
    w=fftconvolve(out,BODY)[:len(t)]*.75+out*.2; w*=np.minimum(1,(dur-t)/.12); return w/np.abs(w).max()*vel
SYM=[38,45,50,52,53,55,57,60,62,64,65,69]   # sympathetic strings under the melody
def halo(x,amt=.05):
    out=np.zeros(len(x))
    for m in SYM:
        b,a=iirpeak(hz(m),900,fs=SR); out+=lfilter(b,a,x)
        b,a=iirpeak(hz(m)*2.0008,1100,fs=SR); out+=.5*lfilter(b,a,x)
    return out*amt
def doira(kind,vel=.8):
    """A 45 cm frame drum: membrane modes, air, finger, and the rings along the rim."""
    R=np.array([1,1.594,2.136,2.296,2.653,2.918,3.156,3.501,3.600,4.06,4.6,5.13]); v=vel*rng.uniform(.93,1.07)
    if kind=='dum':
        f=81*rng.uniform(.992,1.008); t=T(1.1); g=f*(1+.34*v*np.exp(-t*30)); ph=2*np.pi*np.cumsum(g)/SR; x=np.sin(ph)*np.exp(-t*5.4)*1.25
        for r,a,d in zip(R[1:],[.55,.34,.28,.2,.16,.12,.1,.08,.06,.05,.04],[10,14,17,20,25,29,34,38,44,50,58]): x+=a*np.sin(ph*r+rng.uniform(0,6))*np.exp(-t*d)
        p=flt(nz(1.1),'lowpass',900)*np.exp(-t*62)*1.1+flt(nz(1.1),'bandpass',[400,4200])*np.exp(-t*120)*.95; y=np.tanh((x+p)*.95)
    elif kind=='tak':
        f=212*rng.uniform(.985,1.015); t=T(.5); y=modes(f*R,1/np.array([22,25,27,30,33,37,42,46,52,60,70,82]),np.array([.3,.5,.62,.6,.55,.5,.42,.36,.3,.24,.2,.15]),.5,rng.uniform(0,6,12))+flt(nz(.5),'bandpass',[1100,7000])*np.exp(-t*105)*1.9
    else:
        f=330*rng.uniform(.97,1.03); t=T(.18); y=modes(f*R[:7],1/np.array([48,55,60,66,72,80,90]),np.array([.2,.3,.3,.25,.2,.15,.1]),.18,rng.uniform(0,6,7))*.7+flt(nz(.18),'bandpass',[1500,6500])*np.exp(-t*170)*1.5
    t=T(.42); r=np.zeros(len(t))
    for _ in range(9): # each ring answers a touch later than the skin
        k=int(rng.uniform(.002,.034)*SR); f=rng.uniform(3100,7200); q=modes([f,f*1.47,f*2.09],[.03,.022,.014],[1,.6,.3],.42-k/SR); r[k:k+len(q)]+=q*rng.uniform(.3,1)
    r=flt(r,'lowpass',10500)*.085*v*(1.5 if kind=='dum' else 1.); n=max(len(y),len(r)); o=np.zeros(n); o[:len(y)]+=y/np.abs(y).max()*v; o[:len(r)]+=r; return o
def bowed(m,d,v=.5,vib=.25,m0=None,bright=1.5):
    """Ghijak: bowed spike fiddle, breathy, with a slow vibrato and a slide in."""
    t=T(d); g=m+(0 if m0 is None else (m0-m)*np.exp(-t*9)); cents=vib*np.sin(2*np.pi*5.1*t+.6*np.sin(2*np.pi*.7*t))*np.clip(t*1.6-.3,0,1)+.05*np.interp(t,np.linspace(0,d,int(d*9)+2),rng.standard_normal(int(d*9)+2)); f=hz(g+cents); ph=2*np.pi*np.cumsum(f)/SR; x=np.zeros(len(t)); env=np.minimum(1,t/.22)**1.3*np.minimum(1,(d-t)/.35)
    for k in range(1,26): x+=np.sin(ph*k+rng.uniform(0,.3))/k**(1.05)*np.exp(-(hz(m)*k/(2600*bright))**1.5)
    br=flt(nz(d),'bandpass',[500,3600])*.10; x=x*(1+.10*np.interp(t,np.linspace(0,d,int(d*14)+2),rng.standard_normal(int(d*14)+2)))+br; y=x*.35
    for fc,q,a in((290,5,1.),(520,6,.9),(980,7,.75),(1650,8,.45),(2700,8,.22)): b,A=iirpeak(fc,q,fs=SR); y+=a*lfilter(b,A,x)*1.6
    return y/np.abs(y).max()*env*v
def sub(m,d,v=.6,drop=0): t=T(d); f=hz(m)*(1+drop*np.exp(-t*14)); x=np.sin(2*np.pi*np.cumsum(f)/SR); x=np.tanh(x*1.35)+.10*np.sin(4*np.pi*np.cumsum(f)/SR)*np.exp(-t*5); return x*np.minimum(1,t/.008)*np.minimum(1,(d-t)/.16)*v
def room(sec,lo,hi,pre,seed):
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; h=r.standard_normal((n,2)); out=np.zeros((n,2))
    for a,b,k in((hi and 180,700,1.),(700,2200,1.25),(2200,5200,2.1),(5200,9500,3.6)): out+=flt(h,'bandpass',[a,b])*np.exp(-t*(6.9/sec)*k)[:,None]
    for _ in range(14): # first reflections off near walls
        k=int(r.uniform(.006,.055)*SR); out[k]+=r.uniform(-1,1,2)*2.4
    p=int(pre*SR); out=np.vstack([np.zeros((p,2)),out]); return out/np.sqrt((out**2).sum(0))
