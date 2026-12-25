import {save} from './save.js'
import {Soundtrack} from './music.js'
let ac,bgm,fx,player,last=0
export function mix(){
 if(!ac)return
 bgm.gain.value=save.muted?0:save.music/100
 fx.gain.value=save.muted?0:save.sfx/100
}
export function unlock(){
 if(!ac){
   ac=new AudioContext()
   bgm=ac.createGain();fx=ac.createGain()
   bgm.connect(ac.destination);fx.connect(ac.destination);player=new Soundtrack(ac,bgm);mix()
 }
 if(ac.state==='suspended')ac.resume()
}
function tone(out,t,f,len,amp,type='sine',end=0){
 let o=ac.createOscillator(),v=ac.createGain()
 o.type=type;o.frequency.value=f
 if(end){o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len)}
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(amp,t+.005)
 v.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(v);v.connect(out);o.start(t);o.stop(t+len+.01)
}
export function holdCue(paused){player?.hold(paused)}
export function music(id){player?.play(id)}
const sounds={pickup:[990,.15,.11,1320],shot:[1120,.062,.023,430],pop:[230,.23,.19,42],hit:[380,.51,.31,35],bomb:[70,1,.34,900],graze:[1700,.13,.07,2600],ui:[750,.14,.14,1120]}
const motifs={
 warning:[165,247,330],boss:[659,988],
 change:[494,659,988],
 victory:[294,370,440,587,740,880,1175]
}
export function sfx(id){
 if(!ac)return
 if(motifs[id]){
   const stride=id==='warning'?.29:id==='victory'?.14:.085
   for(const [i,f] of motifs[id].entries()){
     const t=ac.currentTime+i*stride
     tone(fx,t,f,.62,.21,'triangle')
     tone(fx,t,f*2,.5,.06)
   }
   return
 }
 if(id==='upgrade'){
   for(const [i,hz] of [587,880,1175,1760].entries())
     tone(fx,ac.currentTime+i*.067,hz,.39,.16,'sine')
   return
 }
 if(!sounds[id])return
 let t=ac.currentTime
 if(id==='graze'||id==='shot'){if(t-last<.045)return;last=t}
 let [f,len,amp,end]=sounds[id]
 tone(fx,t,f,len,amp,'triangle',end)
}

// Integrated playback reuses the context unlocked by the title gesture.
export function audioContext(){return ac}
