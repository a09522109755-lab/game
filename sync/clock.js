// AudioBufferSourceNode cannot restart. Pause checkpoints the audible position,
// and resume creates a fresh one-shot source at the same sample offset.
export class Transport{
 constructor(context){
   this.ctx=context
   this.output=context.createGain()
   this.output.connect(context.destination)
   this.anchor=0;this.stopped=0;this.last=0
 }
 audibleTime(){
   const ac=this.ctx,t=ac.getOutputTimestamp?.()
   if(t?.performanceTime>0&&ac.state==='running'){
     const estimate=t.contextTime+(performance.now()-t.performanceTime)/1000
     if(estimate>=0&&Math.abs(ac.currentTime-estimate)<.6)
       return Math.min(ac.currentTime,estimate)
   }
   return ac.currentTime-(ac.outputLatency||0)-(ac.baseLatency||0)
 }
 get position(){
   if(!this.source)return this.stopped
   const elapsed=this.audibleTime()-this.anchor
   this.last=Math.min(this.buffer.duration,Math.max(this.last,this.stopped+elapsed))
   return this.last
 }
 play(buffer,at=0){
   this.pause()
   this.buffer=buffer
   this.last=this.stopped=at
   const source=this.ctx.createBufferSource()
   source.buffer=buffer;source.connect(this.output)
   this.anchor=this.ctx.currentTime+.045
   source.start(this.anchor,at)
   this.source=source
 }
 pause(){
   if(!this.source)return
   this.stopped=this.position
   this.source.stop();this.source.disconnect();this.source=null
 }
 resume(){this.play(this.buffer,this.stopped)}
}
