"""Render only the two forms of the shrine boss, leaving the stage untouched."""
from render import score,fox,sr
from pathlib import Path
import numpy as np
import subprocess
from scipy.signal import butter,sosfilt

procession=[
 ('Em','B4 .2 e2 f2 e2 B4'), ('F','c6 A2 F4 .4'),
 ('Em','G4 B2 e2 f4 e4'), ('B','d+6 .2 B4 .4'),
 ('Am','A4 c2 e2 a4 g2 e2'), ('Em','e6 B2 G4 .4'),
 ('F','F4 A2 c2 e2 f2 e4'), ('B','d+6 B2 F+4 .4')]
reflection=[
 ('Em','e4 B2 e2 f2 e2 B2 G2'),('C','c4 e2 g2 e6 .2'),
 ('Am','a3 g1 e2 c2 A4 c2 e2'),('B','f+6 d+2 B6 .2'),
 ('Em','e4 g2 f+2 e4 B2 G2'),('C','G2 c2 e4 g4 e2 c2'),
 ('F','f3 e1 c2 A2 F2 A2 c2 f2'),('B','d+6 B2 F+2 A2 B4')]
score('rite1',procession,108)
score('rite2',reflection,128)
score('rite3',fox[4:12]+fox[16:20],152)
score('moon',fox[20:32],180)

# 5 seconds of diegetic sound, then the battle loop takes over on the downbeat.
rng=np.random.default_rng(37)
buf=np.zeros((5*sr,2))
def hit(at,sound,pan=0):
    i=round(at*sr)
    tail=buf[i:i+len(sound)]
    tail+=sound[:len(tail),None]*[1-pan,1+pan]
t=np.arange(3*sr)/sr
for at,f,pan in [(.27,989,-.25),(.8,1319,.3),(2.48,659,0)]:
    bell=sum(v*np.sin(2*np.pi*f*k*t)*np.exp(-t*(1.7+k*.5)) for k,v in [(1,.095),(2.08,.044),(2.74,.024),(4.16,.016)])
    hit(at,bell*np.minimum(1,t*330),pan)
    hit(at+.29,bell*.21,-pan)
for at in [1.67,1.72,1.88,1.91,2.05]:
    tick=sosfilt(butter(2,[1350,9500],fs=sr,btype='bandpass',output='sos'),rng.normal(size=t.size))
    hit(at,(tick+.33*np.sin(2*np.pi*rng.uniform(2200,3900)*t))*np.exp(-t*75)*(.22 if at==1.88 else .065),rng.uniform(-.35,.35))
hit(1.88,.19*np.sin(2*np.pi*(52*t+3*(1-np.exp(-40*t))))*np.exp(-t*5))
for i,f in enumerate([164.81,246.94,329.63,493.88]):
    hit(3.08+i*.17,.036*np.sin(2*np.pi*f*t)*np.minimum(1,t*1.4),.22*(-1)**i)
hit(3.5,sosfilt(butter(2,2900,fs=sr,output='sos'),rng.normal(size=t.size))*.12*np.minimum(1,t/1.55)**3)
buf[-1500:]*=np.linspace(1,0,1500)[:,None]
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libvorbis','-q:a','5',Path(__file__).resolve().parents[1]/'assets'/'unseal.ogg'],input=buf.astype('<f4').tobytes(),check=True)
