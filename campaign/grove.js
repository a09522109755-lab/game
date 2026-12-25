import {SyncBattle} from '../sync/battle.js'
import {Transport} from '../sync/clock.js'
import {playback} from '../sync/playback.js'
import {monitor} from '../sync/monitor.js'
import {makeArrival} from '../sync/arrival-sound.js'
import {leaveArrival} from '../sync/arrival.js'
import {ready,draw} from '../sync/view.js'
import {localTime} from '../sync/finale-score.js'
import {audioContext} from '../src/audio.js'
import {save} from '../src/save.js'
import {enterGrove} from './run.js'

const $=id=>document.getElementById(id)
const put=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
const pads=n=>String(n).padStart(2,'0')
const stamp=t=>pads(Math.floor(t/60))+':'+pads(Math.floor(t%60))
const level=()=>save.muted?0:save.sfx
let media
// Decoded buffers are shared across retries. No source or cursor is cached.
export async function prepare(){
 const audio=audioContext()
 media??=playback(audio,level)
 const [road]=await Promise.all([media.audioFor('stage'),media.audioFor('boss'),ready,audio.resume()])
 return {road,arrival:makeArrival(audio),concert:media.concert}
}

export class Grove{
 constructor(entry,buffers){
   this.entry=entry;this.buffers=buffers
   this.clock=new Transport(audioContext())
   this.options={event:id=>media.effect(id,this.run?.hero),offset:save.campaignOffset/1000}
   this.run=enterGrove(entry,this.options)
   this.mix()
   this.clock.play(buffers.road)
 }
 mix(){
   this.clock.output.gain.value=(this.run.arrival?level():save.muted?0:save.music)/100
 }
 pause(){this.clock.pause()}
 resume(){this.mix();this.clock.resume()}
 dispose(){
   this.pause()
   this.clock.output.disconnect()
   this.run.endUltimate()
 }
 skip(){
   const g=this.run
   if(!g.arrival||g.arrival.leaving)return
   this.pause()
   leaveArrival(g,carry=>{
     this.run=new SyncBattle('boss',0,{...this.options,carry})
     this.mix()
     const {music,loopAt}=this.buffers.concert
     this.clock.play(music,0,loopAt)
   })
 }
 advance(input){
   const g=this.run,t=this.clock.position
   if(g.arrival){
     if(g.arrival.leaving)g.arrival.resume?.()
     else if((g.arrival.elapsed=t)>=this.clock.end-.0001)this.skip()
     return
   }
   g.advance(t,input)
   if(g.outro&&!this.clock.release)
     this.clock.closePhrase({buffer:this.buffers.concert.coda,at:g.outro.tail})
   if(t>=this.clock.end-.0001&&!g.over)g.complete()
   if(g.arrival){
     this.mix()
     this.clock.play(this.buffers.arrival)
   }
 }
 render(context){draw(context,this.run)}
 hud(){
   const g=this.run,cast=g.effects.ultimate
   const t=g.arrival?g.arrival.elapsed:g.outro?g.outro.elapsed:g.boss?localTime(g.audioAt):g.audioAt
   const end=g.arrival?this.buffers.arrival.duration:g.outro?g.outro.end-g.outro.at:g.song.duration
   const phase=g.arrival?'強敵登場':g.outro?'終式落幕':(g.boss?'首領':'道中')+'　'+(g.part+1)+' / '+g.song.parts.length
   put('phrase',phase+'　　'+stamp(t)+(g.reprises&&!g.outro?'　× '+g.reprises:' / '+stamp(end)))
   $('elapsed').style.transform='scaleX('+Math.min(1,t/end)+')'
   if(g.arrival){
     put('signal','過場保護　・　Enter 略過')
     $('signal').style.color='#ffda80'
   }else monitor(g,false)
   const left=cast?g.hero.ultimate.limit-cast.absorbed:0
   put('effect',cast?(left?'餘 '+left+' 枚':'攔截耗盡')+'　'+(cast.remaining/60).toFixed(1)+' s':
     g.arrival?'必殺暫停':g.boss?'破防 '+g.breaks+' 次　・　'+(g.outro?'殘響':g.part===6?'擊破終式':'對準琴身'):'拾取 P　'+g.harvest.picked+(g.harvest.bonus?'　加分 +'+g.harvest.bonus:'　・　滿級後加分'))
 }
}
