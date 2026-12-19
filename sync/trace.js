// The "actual" field samples the real sound clock once per display update,
// even when several overdue events are dispatched in the same update.
export class Trace{
 constructor(){
   this.peak=0;this.recent=[];this.last=null;this.attack=null;this.total=0
   this.frames=new Uint32Array(60);this.rate=0;this.slot=0
 }
 begin(frame){
   this.slot=frame%60
   this.rate-=this.frames[this.slot];this.frames[this.slot]=0
 }
 shot(){
   this.frames[this.slot]++;this.rate++;this.total++
 }
 record(e,actual,n){
   const event={type:e.type,role:e.role,scheduled:e.at,actual,n}
   this.last=event
   if(e.type==='riff')return
   if(n>0)this.attack=event
   if(e.role!=='visual'||n>0){
     this.recent.unshift(event)
     if(this.recent.length>4)this.recent.pop()
   }
 }
}
