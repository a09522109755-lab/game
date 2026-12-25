// All offsets are seconds from decoded sample zero. The first bars breathe a little.
import {orchestrate} from './grove-score.js'
import accents from './accents.json' with {type:'json'}
import {balance,presets,defaultPreset} from './difficulty.js'
import {overlay} from './accents.js'
import {score} from './score.js'
import {finaleStart,spell,boundaries,endAt,loopAt,finaleScore} from './finale-score.js'
export {finaleStart}
export const songs={
 stage:{title:'In-Scale Tsugaru',duration:60.0135,bpm:171.53,
   anchors:[[0,.545],[32,11.735],[64,22.920],[96,34.12],[160,56.51]],
   parts:[[0,'竹影初動'],[11.735,'津輕連打'],[22.92,'弦鈴相答'],[34.12,'千鳥穿林'],[56.51,'霧散']]},
 boss:{title:'Ritual of the In Scale',duration:endAt,bpm:168.98,
   anchors:[[0,1.820],[32,13.135],[64,24.495],[128,47.22],[192,69.95],[288,104.04],[352,126.75],[448,160.845],...boundaries.map((t,i)=>[508+i*32,t])],
   // Start, title, HP. Defeating this layer suppresses secondary volleys until the next phrase.
   parts:[[0,'序奏・弦月'],[13.135,'低鳴・地脈'],[24.495,'雷鼓・雙輪'],
          [69.95,'流轉・折竹'],[104.04,'重奏・百鬼'],[175.05,'靜寂・殘響'],[finaleStart,spell]].map((part,i)=>[...part,balance.hp[i]])}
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
export const layers={all:'完整編排',base:'基礎層・連奏',kick:'Kick・環',snare:'Snare・扇',sub:'Sub・大玉',hat:'Hi-hat・光點',melody:'三味線・曲線',bpm:'BPM・測試彈'}
export const priority={transition:0,primary:1,secondary:2,base:3,visual:4}
export function chartFor(id,preset=presets[defaultPreset]){
 const song=songs[id],sheet=score[id],events=[]
 const push=(at,type,i=0,role='visual',layer='bpm')=>events.push({at,type,i,role,layer})
 const transition=(at,type,i)=>push(at,type,i,'transition','all')
 song.parts.forEach(([at],i)=>transition(at,'section',i))
 sheet.rests.forEach(([at,end])=>{if(id==='boss'&&at>=finaleStart)return;transition(at,'rest');transition(end,'return')})
 for(let h=0;;h++){
   const t=beatTime(song,h/2)
   if(t>=song.duration)break
   if(h%8===0)push(t,'bar',h/8)
   push(t,h%2?'half':h%4?'weak':'strong',h)
 }
 // Only the glints read raw candidates. The curated list owns all damage.
 let last=-Infinity
 for(const t of accents[id].hat){
   if(id==='boss'&&t>=finaleStart)break
   if(t-last<.145)continue
   push(t,'hat',0,'visual','hat')
   last=t
 }
 const attacks=['kick','sub','melody','snare'].flatMap(type=>
   sheet[type].map((at,i)=>({at,type,i,drop:sheet.drops.includes(at)})))
 attacks.sort((a,b)=>a.at-b.at)
 // Reserve downbeats before choosing other primaries, then fit responses in gaps.
 const selected=[]
 for(const tier of [0,1,2]){
   for(const a of attacks){
     const {at,type,i,drop}=a
     if(id==='boss'&&at>=finaleStart)continue
     if((drop?0:type==='snare'?2:1)!==tier)continue
     if(sheet.rests.some(([from,to])=>at>=from&&at<to))continue
     const gap=tier===2?balance.minResponseGap:balance.minPrimaryGap
     if(selected.some(t=>Math.abs(t-at)<gap))continue
     selected.push(at)
     if(drop)transition(at,'drop')
     if(type==='sub'||type==='snare')
       push(at-balance[type].warning,type==='sub'?'charge':'aim',i,'visual',type)
     push(at,type,i,tier===2?'secondary':'primary',type)
   }
 }
 if(id==='boss'){
   transition(179.31,'warning')
   finaleScore(push,preset,balance,accents.boss.hat)
   if(preset.accompaniment)overlay(events,song.parts,song.duration,preset.accompaniment,loopAt)
 }else{
   orchestrate(events)
   transition(song.parts.at(-1)[0],'resolve')
 }
 return events.sort((a,b)=>a.at-b.at||priority[a.role]-priority[b.role])
}
const bossCharts=new Map(Object.values(presets).map(p=>[p,chartFor('boss',p)]))
export const charts={stage:chartFor('stage'),boss:bossCharts.get(presets[defaultPreset])}
export const eventsFor=(track,preset)=>track==='boss'?bossCharts.get(preset):charts.stage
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
