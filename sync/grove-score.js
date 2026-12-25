// Stage only. Cue time stays in the original score. These selected treble
// responses are their own phrases; the raw Hat layer remains visual only.
export const chimes=[
 [8.010,8.485,8.825],[19.330,19.775],[26.415,26.775,27.125],
 [40.230,40.585],[51.260,51.600,51.950],[54.75,55.335,55.8]
]
const voice={kick:'drum',sub:'drum',melody:'flute',snare:'lute',bell:'bells'}
export function orchestrate(events){
 for(const [group,notes] of chimes.entries()){
   notes.forEach((at,i)=>events.push({at,type:'bell',role:'secondary',layer:'all',group,i}))
 }
 // Selected counterpoints in the last two phrases, outside the solo spacing.
 for(const [at,type,i] of [[48.8,'snare',20],[53.185,'kick',21],[55.095,'melody',22]]){
   events.push({at,type,i,role:'secondary',layer:type})
   if(type==='snare')events.push({at:at-.34,type:'aim',i,role:'visual',layer:type})
 }
 const attacks=events.filter(e=>voice[e.type]).sort((a,b)=>a.at-b.at)
 let lead=0
 for(const cue of attacks){
   const {at,type,i,group,layer}=cue
   const instrument=voice[type],small=type==='bell'
   const side=small?(group%2?-1:1):(++lead%2?-1:1)
   // A staggered chime procession occupies its own high register. Leave
   // the centre open on entry, then offer a moving target after the answer.
   const chorus=at>=47.585
   const wing=chorus||small||lead%3!==0
   const x=280+side*(small?211-72*i:wing?202-22*(lead%3):130)
   const y=small?101+16*(i%2):[160,185,196,145][lead%4]
   const seat={instrument,side,x,y,row:i,strike:at,action:type,chorus,wing,lead:wing?.9:1.23}
   cue.seat=seat
   events.push({at:at-seat.lead,type:'entry',role:'visual',layer,seat})
   if(type==='snare'||type==='sub'){
     const warning=events.find(e=>e.i===i&&e.type===(type==='snare'?'aim':'charge'))
     warning.seat=seat
   }
 }
}
