"""After Hours, 112 BPM in F# minor. Create synchronized, loopable stereo stems."""
import numpy as np
from scipy.signal import butter,sosfilt
from subprocess import run
rate=44100
beat=60/112
N=round(rate*beat*64)
pi=np.pi
rng=np.random.default_rng(884)
def hz(note):return 440*2**((note-69)/12)
def filt(a,cut,mode='low'):return sosfilt(butter(2,cut,btype=mode,fs=rate,output='sos'),a)
def tline(dur):return np.arange(round(dur*rate))/rate
def add(at,a,level,pan=0):
 start=round(at*rate*beat)%N
 end=min(N,start+len(a))
 for c,g in enumerate((1-pan,1+pan)):
  buf[c,start:end]+=a[:end-start]*level*g
  if start+len(a)>N:buf[c,:start+len(a)-N]+=a[end-start:]*level*g
def voice(at,n,dur,level,kind,pan=0):
 t=tline(dur*beat);p=2*pi*hz(n)*t
 env=np.minimum(1,(t[-1]-t)*14)
 if kind=='pad':
  sig=sum((np.sin(k*p)+.38*np.sin(k*p*2)+.19*np.sin(k*p*3)) for k in [.996,1.003,1.001])/3
  env*=np.minimum(1,t*3)*(.76+.17*np.sin(t*3))
 if kind=='bass':
  sig=np.tanh(np.sin(p)*1.36+.52*np.sin(2*p)+.28*np.sin(3.005*p)+.18*np.sin(5*p))
  env*=np.exp(-2.8*t)*np.minimum(1,t*180)
 if kind=='lead':
  sig=.62*np.sin(p+.87*np.sin(2*p)*np.exp(-t*7))+.23*np.sin(.995*p)+.22*np.sin(p*1.006)+.17*np.sin(2*p)
  env*=np.exp(-2.86*t)*np.minimum(1,t*69)
 add(at,sig*env,level,pan)
def write(name):
 x=buf.copy()
 for delay in range(1,6):
  x[:]+=np.roll(buf[::-1] if delay%2 else buf,round(.75*delay*beat*rate),axis=1)*.32**delay
 x=np.tanh(x*1.16)
 print(name,x.max(),x.std(),flush=True)
 run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','pipe:','-codec:a','libvorbis','-q:a','5','public/'+name+'.ogg'],input=x.T.astype('<f4').tobytes(),check=True)
buf=np.zeros((2,N))
chords=[[54,57,61,68],[50,57,61,66],[45,52,59,61],[52,56,59,66]]
melody=[73,76,80,76,73,71,69,68,66,69,73,76,73,71,68,64]
for bar in range(16):
 chord=chords[(bar//2)%4];at=bar*4
 for k,n in enumerate(chord):voice(at+.018*k,n,4.44,.114,'pad',[-.49,.22,-.23,.53][k])
 for k in range(8):
  if k in [1,3,4,7]:voice(at+k/2,chord[[0,2,1,3][(k+bar)%4]]+12,.84,.078,'lead',.4*(-1)**k)
 if bar%4!=3:
  for k,i in enumerate([0,1.5,2.25,3.5]):voice(at+i,melody[(bar*4+k)%16]+(12 if bar>=8 else 0),1.61,.14,'lead',-.12)
# Gently duck chords on each downbeat.
buf*=1-.42*np.exp(-np.mod(np.arange(N)/rate,beat)*9)
write('after-hours')
buf[:]=0
for bar in range(16):
 at=bar*4;root=[30,26,33,28][(bar//2)%4]
 for k in range(4):
  t=tline(.41)
  kick=np.sin(2*pi*(46*t+2.54*(1-np.exp(-47*t))))*np.exp(-10*t)
  add(at+k,np.tanh(kick*1.8),.55)
  if k%2:
   t=tline(.36);noise=rng.normal(size=len(t))
   snap=filt(filt(noise,820,'high'),9000)
   add(at+k,snap*np.exp(-16*t)+np.sin(t*1140)*np.exp(-39*t),.23)
   add(at+k+.032,snap*np.exp(-31*t),.13,.44)
  for off in [0,.5,.76]:
   t=tline(.17)
   add(at+k+off,filt(rng.normal(size=len(t)),8150,'high')*np.exp(-t*(22 if off==.5 else 77)),.082 if off==.5 else .039,.32 if off else -.23)
  voice(at+k+.455,root+([0,0,12,7][k] if bar%2 else 0),.49,.34,'bass',0)
  if k%2:voice(at+k+.22,root+12,.25,.22,'bass',0)
write('overdrive')
