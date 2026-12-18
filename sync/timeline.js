// All offsets are seconds from decoded sample zero. The first bars breathe a little.
import accents from './accents.json' with {type:'json'}
export const songs={
 stage:{title:'In-Scale Tsugaru',duration:60.0135,bpm:171.53,
   anchors:[[0,.545],[32,11.735],[64,22.920],[96,34.12],[160,56.51]],
   parts:[[0,'竹影初動'],[11.735,'津輕連打'],[22.92,'燈籠列陣'],[34.12,'千鳥穿林'],[56.51,'霧散']]},
 boss:{title:'Ritual of the In Scale',duration:189.6135,bpm:168.98,
   anchors:[[0,1.820],[32,13.135],[64,24.495],[128,47.22],[192,69.95],[288,104.04],[352,126.75],[448,160.845],[508,182.15]],
   // Start, title, HP. Defeating this layer suppresses secondary volleys until the next phrase.
   parts:[[0,'序奏・弦月',480],[13.135,'低鳴・地脈',470],[24.495,'雷鼓・雙輪',1920],
          [69.95,'流轉・折竹',1350],[104.04,'重奏・百鬼',3000],[175.05,'靜寂・殘響',260],[182.15,'終曲・萬燈歸夜',330]]}
}
export function beatTime(song,beat){
 let [n,t]=song.anchors[0]
 for(const [end,at] of song.anchors.slice(1)){
   if(beat<=end)return t+(beat-n)*(at-t)/(end-n)
   n=end;t=at
 }
 return t+(beat-n)*60/song.bpm
}
export function section(song,time){
 return song.parts.findLastIndex(([at])=>at<=time)
}
export function chartFor(id){
 const song=songs[id],boss=id==='boss',events=[]
 const push=(at,type,i=0)=>events.push({at,type,i})
 song.parts.forEach(([at],i)=>push(at,'section',i))
 // A bar contains four quarter notes. Independent hooks can coincide.
 for(let h=0;;h++){
   const t=beatTime(song,h/2)
   if(t>=song.duration)break
   if(h%8===0)push(t,'bar',h/8)
   push(t,h%2?'half':h%4?'weak':'strong',h)
 }
 for(const [kind,list] of Object.entries(accents[id])){
   let previous=-10
   list.forEach((time,i)=>{
     // Keep the background on the original accents; thin the damaging layer.
     const at=boss&&kind==='kick'&&time===182.165?182.15:time
     if(kind==='kick')push(at,'pulse',i)
     if(kind==='hat')push(at,'glint',i)
     const spacing={sub:2,kick:1.07,snare:1.32,hat:.15}[kind]
     if(at-previous>=spacing-.018){push(at,kind,i);previous=at}
   })
 }
 if(boss){
   // Marked melody, breaks, warning and coda are independent of the percussion grid.
   ;[1.820,3.225,4.645,6.060,7.475,8.890,10.825,12.425].forEach((t,i)=>push(t,'pluck',i))
   ;[47.22,81.30,126.75,149.49,160.845].forEach(t=>push(t,'accent'))
   for(const at of [175.585,176.475,177.185])push(at,'echo')
   push(179.31,'warning')
   push(182.15,'final')
   push(187.98,'resolve')
 }else push(59.15,'resolve')
 if(boss){
   for(const e of events.slice()){
     const part=section(song,e.at)
     if(e.type==='sub'&&part>0&&part<5)push(e.at-.52,'charge')
     if(e.type==='snare'&&e.at>14&&part<5)push(e.at-.32,'aim')
   }
 }
 return events.sort((a,b)=>a.at-b.at)
}
export const charts={stage:chartFor('stage'),boss:chartFor('boss')}
// Cursor advances once per cue. Never poll for equality with a frame timestamp.
export class Cursor{
 constructor(list,start=0){
   this.list=list;this.index=list.findIndex(e=>e.at>=start)
   if(this.index<0)this.index=list.length
 }
 drain(to,send){
   while(this.index<this.list.length&&this.list[this.index].at<=to+1e-8)
     send(this.list[this.index++])
 }
}
