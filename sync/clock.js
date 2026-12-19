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
   this.last=Math.min(this.end,Math.max(this.last,this.stopped+elapsed))
   return this.last
 }
 // Keep a monotonic audible position. Only the source offset wraps.
 play(buffer,at=0,loopAt=null,release=null){
   this.pause()
   this.buffer=buffer;this.loopAt=loopAt
   this.end=loopAt===null?buffer.duration:Infinity
   this.release=null
   this.last=this.stopped=at
   this.anchor=this.ctx.currentTime+.045
   const source=this.ctx.createBufferSource()
   this.voice=this.ctx.createGain()
   source.buffer=buffer;source.connect(this.voice);this.voice.connect(this.output)
   let offset=at
   if(loopAt!==null){
     source.loop=true;source.loopStart=loopAt;source.loopEnd=buffer.duration
     if(at>=buffer.duration)offset=loopAt+(at-buffer.duration)%(buffer.duration-loopAt)
   }
   this.source=source
   if(!release||at<release.at+release.fade)source.start(this.anchor,offset)
   if(release)this.closePhrase(release)
 }
 // A second, short-lived voice shares the clock and volume. Schedule in
 // AudioContext time, including the overlap if resuming in a crossfade.
 closePhrase({buffer,at,fade=.045}){
   if(this.release)return
   this.release={buffer,at,fade}
   this.end=at+buffer.duration
   const when=this.anchor+Math.max(0,at-this.stopped)
   const skip=Math.max(0,this.stopped-at)
   const mix=Math.min(1,skip/fade)
   const voice=this.ctx.createGain()
   const tail=this.ctx.createBufferSource()
   tail.buffer=buffer;tail.connect(voice);voice.connect(this.output)
   this.tail=tail
   const until=when+Math.max(0,fade-skip)
   this.voice.gain.setValueAtTime(1-mix,when)
   voice.gain.setValueAtTime(mix,when)
   if(mix<1){
     this.voice.gain.linearRampToValueAtTime(0,until)
     voice.gain.linearRampToValueAtTime(1,until)
     this.source.stop(until)
   }
   if(skip<buffer.duration)tail.start(when,skip)
 }
 pause(){
   if(!this.source)return
   this.stopped=this.position
   for(const source of [this.source,this.tail]){
     if(!source)continue
     // Disconnect immediately, including voices scheduled in the future.
     if(source!==this.source||!this.release||this.stopped<this.release.at+this.release.fade)
       source.stop()
     source.disconnect()
   }
   this.tail=this.source=null
 }
 resume(){this.play(this.buffer,this.stopped,this.loopAt,this.release)}
}
