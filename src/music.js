import shrine from '../assets/shrine.ogg'
import rite1 from '../assets/rite1.ogg'
import rite2 from '../assets/rite2.ogg'
import rite3 from '../assets/rite3.ogg'
import moon from '../assets/moon.ogg'
import unseal from '../assets/unseal.ogg' 

// The offline build embeds these files. A URL may also be supplied to play().
export const tracks={shrine,rite1,rite2,rite3,unseal,moon}
function embedded(url){
 const raw=url.slice(url.indexOf(',')+1)
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(raw).buffer
 return Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer
}
export class Soundtrack{
 constructor(context,output){
   this.ac=context
   this.output=output
   this.cache=new Map()
   this.request=0
 }
 load(url){
   if(!this.cache.has(url)){
     const data=url.startsWith('data:')?
       Promise.resolve(embedded(url)):
       fetch(url).then(r=>{if(!r.ok)throw Error(r.statusText);return r.arrayBuffer()})
     this.cache.set(url,data.then(buf=>this.ac.decodeAudioData(buf)).catch(err=>{
       this.cache.delete(url);throw err
     }))
   }
   return this.cache.get(url)
 }
 hold(paused){
   this.paused=paused
   if(this.current)this.current.node.playbackRate.value=paused?0:1
 }
 fade(duration=.36){
   if(!this.current)return
   const {node,volume}=this.current,t=this.ac.currentTime
   volume.gain.cancelScheduledValues(t)
   volume.gain.setTargetAtTime(0,t,duration/5)
   node.stop(t+duration)
   this.current=null
 }
 async play(id){
   this.paused=false
   const request=++this.request
   if(!id){this.fade();return}
   try{
     const buffer=await this.load(tracks[id]||id)
     if(request!==this.request)return
     this.fade(id==='unseal'?1.35:.36)
     const node=this.ac.createBufferSource(),volume=this.ac.createGain(),t=this.ac.currentTime
     node.buffer=buffer
     node.loop=id!=='unseal'
     node.playbackRate.value=this.paused?0:1
     node.connect(volume);volume.connect(this.output)
     volume.gain.setValueAtTime(0,t)
     volume.gain.linearRampToValueAtTime(.84,t+(id==='moon'?.008:.09))
     node.onended=()=>{node.disconnect();volume.disconnect()}
     node.start(t)
     this.current={node,volume}
     const next={shrine:[rite1],rite1:[rite2],rite2:[rite3],rite3:[unseal,moon]}
     for(const url of next[id]||[])this.load(url).catch(()=>{})
   }catch(error){
     if(request===this.request){this.fade();console.warn('音樂載入失敗',error)}
   }
 }
}
