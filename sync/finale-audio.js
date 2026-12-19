import {arrangement,finaleStart,endAt,loopAt} from './finale-score.js'

// Assemble playback buffers only. Inputs are never edited, resampled or written.
// Both the entry and the repeat approach an intact attack via its pre-roll.
export function arrange(ctx,original,phrase=original,tail=original,plan=arrangement){
 const rate=original.sampleRate,n=t=>Math.round(t*rate)
 const start=n(finaleStart),length=n(endAt),loop=n(loopAt),fade=n(plan.blend)
 const first=n(plan.cuts[0]),tailStart=n(plan.tailAt)
 if(phrase.sampleRate!==rate||tail.sampleRate!==rate||
    first<0||first+length-start>phrase.length||start>original.length||
    tailStart<0||tailStart+n(plan.tailLength)>tail.length)throw Error('終曲音檔與譜面長度不符')
 const music=ctx.createBuffer(original.numberOfChannels,length,rate)
 const coda=ctx.createBuffer(tail.numberOfChannels,n(plan.tailLength),rate)
 for(let ch=0;ch<music.numberOfChannels;ch++){
   const dest=music.getChannelData(ch)
   const src=phrase.getChannelData(ch%phrase.numberOfChannels)
   dest.set(original.getChannelData(ch).subarray(0,start))
   dest.set(src.subarray(first,first+length-start),start)
   for(const [end,to] of [[start,first],[length,first+loop-start]]){
     for(let k=fade;k>0;k--){
       const v=.5+.5*Math.cos(Math.PI*k/fade)
       dest[end-k]=dest[end-k]*(1-v)+(src[to-k]??0)*v
     }
   }
 }
 for(let ch=0;ch<coda.numberOfChannels;ch++){
   const dst=coda.getChannelData(ch)
   dst.set(tail.getChannelData(ch).subarray(tailStart,tailStart+dst.length))
   for(let i=1;i<=n(.18);i++)dst[dst.length-i]*=i/n(.18)
 }
 return {music,coda,loopAt:loop/rate}
}
