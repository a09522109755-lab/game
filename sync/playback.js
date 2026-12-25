import {arrange} from './finale-audio.js'
import {arrangement} from './finale-score.js'
import stage from './audio/stage.mp3'
import boss from './audio/boss.mp3'

const files={stage,boss,phrase:arrangement.music,tail:arrangement.tail}
export function playback(audio,level){
 const cache=new Map()
 let concert
 async function decode(id){
  if(!cache.has(id)){
    const bytes=atob(files[id].split(',')[1])
    const data=new Uint8Array(bytes.length)
    for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i)
    cache.set(id,audio.decodeAudioData(data.buffer).catch(e=>{cache.delete(id);throw e}))
  }
  return cache.get(id)
 }
 async function audioFor(id){
  if(id==='stage')return decode(id)
  if(!concert){
    const [original,phrase,tail]=await Promise.all(['boss','phrase','tail'].map(k=>files[k]?decode(k):undefined))
    concert??=arrange(audio,original,phrase,tail)
    cache.delete('boss')
  }
  return concert.music
 }
 const fxMap={pickup:[990,.15,1320],bomb:[180,.55,53],graze:[1570,.07,2170],hit:[330,.42,42],
  upgrade:[660,.32,1320],pop:[270,.14,65],victory:[440,.7,880],shot:[970,.048,420]}
 let lastShot=-1
 function effect(id,hero){
  if(id==='bomb'&&hero.ultimate.sound){
    hero.ultimate.sound.forEach((spec,i)=>tone(spec,i*.062))
    return
  }
  const spec=fxMap[id]
  if(!spec||!level())return
  tone(spec,0,id)
 }
 function tone(spec,delay,id){
  if(!level())return
  const [hz,d,end]=spec,t=audio.currentTime+delay
  if(id==='shot'){
    if(t-lastShot<.14)return
    lastShot=t
  }
  const osc=audio.createOscillator(),vol=audio.createGain()
  osc.type='triangle';osc.connect(vol);vol.connect(audio.destination)
  osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+d)
  vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(level()*(id==='shot'?.0004:.005),t+.007)
  vol.gain.exponentialRampToValueAtTime(.00001,t+d)
  osc.start(t);osc.stop(t+d+.01)
 }
 return {audioFor,effect,get concert(){return concert}}
}
