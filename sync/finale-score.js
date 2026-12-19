// Score times are measured on the source phrase, not extracted in real time.
// A replacement can supply its own downbeat, cuts, attacks, hats and loop point.
export const finaleStart=182.15
export const spell='絕弦「百鬼踏破・三千夜」'
export const acts=['爆發','激戰','決勝']
export const arrangement={
 // Optional embedded URLs. Null selects the existing unmodified boss MP3.
 music:null,tail:null,
 cuts:[126.750,138.125,149.490,160.845,172.205], // 32 beats per phrase
 loopPhrase:2,tailAt:183.55,tailLength:4.5,blend:.055,
 // Each opening is a Drop. Leave the ends of phrases free to dodge.
 notes:[
   ['kick',126.750,128.355,130.130,135.280,136.525],
   ['snare',127.470,131.730,134.570],
   ['sub',131.380],
   ['melody',134.740],
   ['kick',138.125,139.715,140.960,143.805,145.575],
   ['snare',141.670,145.925],
   ['melody',142.395],
   ['sub',146.640],
   ['kick',149.490,150.725,152.855,155.165,156.760,160.845,162.085,163.330,166.530,169.185,170.605],
   ['snare',151.090,157.290,161.560,167.955,170.070],
   ['melody',156.220,168.485],
   ['sub',155.595,166.950]
 ],
 rests:[[132,134.57],[136.8,138.125],[146.95,149.49],[157.6,160.845],[163.7,166.53],[170.98,172.205]],
 // A pulse of moving lantern gates. The first row on each attack is telegraphed.
 gates:[149.49,155.165,160.845,166.53],
 hats:null
}
const a=arrangement
export const atSource=t=>+(finaleStart+t-a.cuts[0]).toFixed(6)
export const boundaries=a.cuts.map(atSource)
export const loopAt=boundaries[a.loopPhrase],endAt=boundaries.at(-1)
export const cycle=+(endAt-loopAt).toFixed(6)
export function localTime(t){
 return t<endAt?t:loopAt+(t-endAt)%cycle
}
// Queue the resolving stroke on a beat with enough Web Audio scheduling lead.
export function cadence(t){
 const local=localTime(t+.09)
 const bar=Math.max(0,boundaries.findLastIndex(x=>x<=local))
 const beat=(boundaries[bar+1]-boundaries[bar])/32
 const off=(local-boundaries[bar])%beat
 return t+.09+beat-off
}
export function finaleScore(push,d,warning,hatTimes){
 const emit=(t,...args)=>push(atSource(t),...args)
 const transition=(t,name,i)=>emit(t,name,i,'transition','all')
 for(let j=0;j<4;j++){
   const t=a.cuts[j]
   transition(t,'act',Math.min(2,j))
   transition(t,'drop')
 }
 for(const [start,stop] of a.rests){
   transition(start,'rest')
   if(stop<a.cuts.at(-1))transition(stop,'return')
 }
 for(const [type,...times] of a.notes)times.forEach((t,i)=>{
   if(type==='sub'||type==='snare')emit(t-warning[type].warning,type==='sub'?'charge':'aim',i,'visual',type)
   emit(t,type,i,type==='snare'?'secondary':'primary',type)
 })
 a.gates.forEach((t,i)=>{
   // The warning for the first gate is also issued on a reprise.
   transition(t,'lane',i)
   for(let j=0;j<d.finale.rows;j++)
     emit(t+.64+j*d.finale.interval,'cascade',i*16+j,'secondary','kick')
 })
 let last=-Infinity
 for(const t of a.hats??hatTimes){
   if(t<a.cuts[0]||t>=a.cuts.at(-1)||t-last<.145)continue
   emit(t,'hat',0,'visual','hat');last=t
 }
}
