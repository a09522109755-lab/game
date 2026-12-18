"""Offline accent candidates. Run from project root. No recognition during play."""
import numpy as np
from pathlib import Path
import subprocess,json
from scipy.signal import find_peaks
base=Path(__file__).parent
maps={}
for name in ['stage','boss']:
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(base/'audio'/(name+'.mp3')),'-vn','-ac','1','-ar','24000','-f','f32le','-']),'<f4')
    win=np.lib.stride_tricks.sliding_window_view(np.pad(x,600),1200)[::120]
    z=np.abs(np.fft.rfft(win*np.hanning(1200)))
    def band(lo,hi):
        return np.linalg.norm(z[:,lo//20:hi//20],axis=1)
    def flux(lo,hi):
        return np.maximum(0,np.diff(np.log(1+z[:,lo//20:hi//20]),axis=0,prepend=0)).sum(axis=1)
    def peaks(y,q,space):
        return find_peaks(y,distance=space*200,height=np.percentile(y,q))[0]
    low=band(20,90)
    # Mid-bass transients are closer to the kick onset than sub peaks.
    kick=band(100,320)
    k=peaks(kick,94,.27)
    sub=peaks(low,90,2.35)
    sn=peaks(flux(1300,6200),96,.41)
    hat=peaks(flux(7000,11500),86,.115)
    def times(indices,shift=0):
        return [round(i/200-shift,3) for i in indices if i>shift*200]
    maps[name]={'kick':times(k,.015),'sub':times(sub,.085),'snare':times(sn),'hat':times(hat)}
    print(name,[(key,len(v)) for key,v in maps[name].items()])
    for key in ['kick','sub','snare']:print(key,maps[name][key][:23])
(base/'accents.json').write_text(json.dumps(maps,indent=1)+'\n')
