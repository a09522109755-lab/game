"""Render both scores to gapless stereo Vorbis. Only needed when re-orchestrating."""
from ctypes import CDLL,c_void_p,c_int,c_float,c_char_p,c_double
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess, re, os
from pathlib import Path
from score import shrine,fox
lib=CDLL('libfluidsynth.so.3')
def fn(name,params,result=c_int):
    f=getattr(lib,name)
    f.argtypes=[c_void_p]+params
    f.restype=result
    return f
lib.new_fluid_settings.restype=c_void_p
settings=lib.new_fluid_settings()
sr=44100
fn('fluid_settings_setnum',[c_char_p,c_double])(settings,b'synth.sample-rate',sr)
fn('fluid_settings_setnum',[c_char_p,c_double])(settings,b'synth.gain',0.65)
sf=os.getenv('SOUNDFONT','/usr/share/sounds/sf2/TimGM6mb.sf2').encode()
on=fn('fluid_synth_noteon',[c_int]*3)
off=fn('fluid_synth_noteoff',[c_int]*2)
write=fn('fluid_synth_write_float',[c_int,c_void_p,c_int,c_int,c_void_p,c_int,c_int])
chords={'Dm':(50,53,57),'Bb':(46,50,53),'C':(48,52,55),'A':(45,49,52),
        'Am':(45,48,52),'Gm':(43,46,50),'F':(41,45,48),'Em':(40,43,47),
        'B':(47,51,54),'D':(50,54,57),'G':(43,47,50),'Bm':(47,50,54)}
def score(name,bars,bpm):
    boss=name in ('fox','moon')
    step=15/bpm
    size=round(len(bars)*16*step*sr)
    samples=lambda t:round(t*step*sr)
    rng=np.random.default_rng(77)
    synth=fn('new_fluid_synth',[],c_void_p)(settings)
    assert fn('fluid_synth_sfload',[c_char_p,c_int])(synth,sf,1)>=0
    for ch,(program,pan,volume) in enumerate([(0,42,119),(107,89,98),(48,66,70),(73,68,106),(56,56,83),(0,78,107)]):
        fn('fluid_synth_program_change',[c_int]*2)(synth,ch,program)
        for control,value in [(10,pan),(7,volume),(91,32),(93,14)]:
            fn('fluid_synth_cc',[c_int]*3)(synth,ch,control,value)
    events=[]
    parts=np.zeros((size,2),np.float32)
    def note(ch,n,start,length,vel):
        events.extend([(samples(start),vel,ch,n),(min(size,samples(start+length)),0,ch,n)])
    def add(start,a,pan=0):
        i=samples(start)%size
        a=np.array(a)[:,None]*[1-pan,1+pan]
        h=min(size-i,len(a))
        parts[i:i+h]+=a[:h]
        parts[:len(a)-h]+=a[h:]
    def clock(dur):return np.arange(round(sr*dur))/sr
    def lead(n,start,dur,vol):
        # Slight detune and delayed vibrato on a narrow pulse / saw hybrid.
        t=clock(dur+.15)
        freq=440*2**((n-69)/12)
        env=np.minimum(1,t/.018)*np.exp(-np.maximum(0,t-dur)*37)
        vib=np.sin(2*np.pi*5.45*t)*.24*np.clip((t-.1)*5,0,1)
        for d in [-1,1]:
            p=2*np.pi*(freq*(1+.0016*d)*t-.09*(1-np.exp(-t*75)))+vib
            wave=sum(np.sin(p*k)*a for k,a in enumerate([0,1,.36,.24,.07,.13,.045,.06,.02]) if k)
            add(start,env*vol*wave,d*.55)
    def bass(n,start,dur):
        t=clock(step*dur+.06)
        p=2*np.pi*440*2**((n-69)/12)*t
        wave=np.sin(p)+.44*np.sin(2*p)+.22*np.sin(3*p)+.18*np.exp(-20*t)*np.sin(5*p)
        add(start,.095*wave*np.minimum(1,t*260)*np.exp(-t*2-68*np.maximum(0,t-step*dur)))
    def kit(kind,start,level=1):
        t=clock(1.45 if kind=='crash' else .38)
        noise=rng.normal(size=len(t))
        if kind=='kick':
            v=.32*np.sin(2*np.pi*(48*t+3*(1-np.exp(-54*t))))*np.exp(-14*t)
        elif kind=='snare':
            v=.1*(sosfilt(butter(2,1300,fs=sr,btype='high',output='sos'),noise)*np.exp(-21*t)+1.1*np.sin(2*np.pi*188*t)*np.exp(-29*t))
        else:
            v=.042*sosfilt(butter(3,7100,fs=sr,btype='high',output='sos'),noise)*np.exp(-t*{'hat':53,'open':14,'crash':3.3}[kind])
        add(start,level*v, .25 if kind in ('hat','open') else -.2 if kind=='crash' else 0)
    for i,(chord,phrase) in enumerate(bars):
        bar=i*16
        intro=i<(4 if boss else 2)
        bridge=12<=i<20 if boss else 8<=i<12
        climax=20<=i<32 if boss else 12<=i<18
        outro=i>=(32 if boss else 18)
        soft=intro or outro or (bridge and i<(16 if boss else 10))
        if name=='moon':
            intro=bridge=outro=soft=False
            climax=True
        r,m,f=chords[chord]
        if name.startswith('rite'):
            # The same wedding motif passes between plucked strings, flute
            # and piano. No brass or high synth until the mask has fallen.
            tier=int(name[-1])
            for n in (r,f,m+12):
                note(2,n,bar,15.8,46+5*tier)
            for j,n in enumerate([r,f,r+12,m+12,f+12,m+12,r+12,f]):
                if j in ([0,3,6] if tier==1 else [0,2,3,5,6] if tier==2 else range(8)):
                    note(0,n,bar+2*j,3.85,78-j*3)
            for pos,n in [(0,r+12),(6,f+12),(12,m+12)]:
                note(1,n,bar+pos,2.9,62+4*tier)
            if tier>=2 or i%2==0:
                kit('kick',bar,.33+.09*tier)
                bass(r-12,bar,5)
            if tier==3:
                bass(f-12,bar+8,4)
                for j in [6,8,14]:kit('kick',bar+j,.6)
                for j in [4,12]:kit('snare',bar+j,.47)
                for j in [2,6,10,14]:kit('hat',bar+j,.42)
            pos=0
            for word in phrase.split():
                letter,acc,length=re.fullmatch(r'([A-Ga-g.])([+-]?)(\d+)',word).groups()
                length=int(length)
                if letter!='.':
                    n=60+'C D EF G A B'.index(letter.upper())+12*letter.islower()+(acc=='+')-(acc=='-')
                    note(1 if tier==1 else 3,n,bar+pos,length*.94,94)
                    if tier==3:note(5,n-12,bar+pos,length*.92,98)
                    if pos==0 or length>=5:note(5,n+12,bar+pos,4,68)
                pos+=length
            assert pos==16
            continue
        # Piano, koto and suspended string bed trade places across the sections.
        for j,n in enumerate([r,f,r+12,m+12,f+12,m+12,r+12,f]):
            if soft or j in (0,3,5,6):
                note(0,n,bar+2*j,3.65,85-j*3+(8 if soft else 0))
        if not intro and (i%2==0 or climax or bridge):
            for n in [f,r+12,m+12]:note(2,n,bar,15.7,64 if soft else 77)
        if i%4 in (1,3) and not outro:
            for j,n in enumerate([f+12,m+12,r+12,f+12]):
                note(1,n,bar+8+j*2,1.9,72-j*4)
        pos=0
        for word in phrase.split():
            letter,acc,length=re.fullmatch(r'([A-Ga-g.])([+-]?)(\d+)',word).groups()
            length=int(length)
            if letter!='.':
                n=60+'C D EF G A B'.index(letter.upper())+12*letter.islower()+(acc=='+')-(acc=='-')
                at=bar+pos
                velocity=94 if pos%4==0 else 84
                if intro or outro:
                    note(5,n,at,length*.96,velocity+12)
                    if pos%4==0:note(1,n+12,at,1.85,64)
                elif bridge:
                    note(3,n,at,length*.95,velocity+9)
                    note(5,n-12,at,length*.89,velocity)
                else:
                    lead(n,at,step*length*.85,.056 if climax else .05)
                    if climax:note(4,n-12,at,length*.91,velocity+10)
                    elif length>=3:note(5,n+12,at,length*.85,74)
            pos+=length
        assert pos==16,(phrase,pos)
        if soft:
            if i>0 and not outro:
                kit('kick',bar,.62)
                bass(r-12,bar,6)
        else:
            for j in ([0,6,8,11,14] if boss and climax else [0,6,8,14] if boss else [0,8,11]):
                kit('kick',bar+j)
            for j in [4,12]:kit('snare',bar+j)
            for j in range(0,16,2):
                kit('open' if j==14 else 'hat',bar+j,.7 if j%4 else .4)
            for j,n,length in [(0,r,3),(3,r+12,1),(6,f,2),(8,r,3),(12,r+12,1.5),(14,f,1.5)]:
                bass(n-12,bar+j,length-.18)
        if i in ([4,16,20,28] if boss else [2,10,12]):kit('crash',bar,1.55)
        if i in ([3,11,19,27] if boss else [1,7,11]):
            for j in [12,14,15]:kit('snare',bar+j,.48+.12*(j-12))
    # Warm up reverb with the previous loop. Wrap stereo delay returns as well.
    buf=np.zeros_like(parts)
    for cycle in range(2):
        pos=0
        for at,vel,ch,n in sorted(events)+[(size,0,0,0)]:
            if at>pos:
                ptr=buf.ctypes.data+8*pos
                write(synth,at-pos,ptr,0,2,ptr,1,2)
            pos=at
            if vel:on(synth,ch,n,vel)
            elif n:off(synth,ch,n)
    fn('delete_fluid_synth',[],None)(synth)
    rms=lambda x:np.mean(x*x)**.5
    print(name,'sample/synth RMS',rms(buf),rms(parts))
    track=parts+buf*(.066/rms(buf))
    if name.startswith('rite'):
        track=parts*.6+buf*([0,.064,.073,.084][tier]/rms(buf))
    mix=track+np.roll(track[:,::-1],samples(3),axis=0)*.135+np.roll(track,samples(6),axis=0)*.065
    mix=.86*np.tanh(mix*1.82)
    # Tiny ramps suppress edge clicks without adding silent padding.
    ramp=np.sin(np.linspace(0,np.pi/2,132))[:,None]**2
    mix[:132]*=ramp
    mix[-132:]*=ramp[::-1]
    target=Path(__file__).resolve().parents[1]/'assets'/(name+'.ogg')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libvorbis','-q:a','5',target],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
    score('shrine',shrine,168)
    score('fox',fox,180)
