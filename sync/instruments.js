import {advanceRush,windUp} from '../src/rush.js'
// Musical enemies are regular kind 1 actors. Each run owns its actors, never
// the shared score. Bounds, shots, grazing, rewards and time use SyncBattle.
export const instruments={
 drum:{hp:24,r:22,spark:0},
 lute:{hp:20,r:19,spark:1},
 flute:{hp:18,r:18,spark:2},
 bells:{hp:9,r:14,spark:3}
}
const clamp=x=>Math.min(1,Math.max(0,x))
// Come in from the flanks, then pass across the player's line of fire.
function wingOffset(seat,approach){
 if(!seat.wing)return 100*approach**2
 // Position may be two simulation ticks old when the cue is dispatched.
 // Match slope at the join and stop at the instrument's emission point.
 const u=Math.min(1,approach/.60)
 return 175*approach*u*(2-u)
}
// Three bass replies finish before the next rest and the final ensemble.
const charges=new Set([17.33,37.99,43.585])
export function moveInstrument(g,e){
 if(e.dash)return advanceRush(e)
 const {x,y,side,strike,lead,instrument,action,row}=e.seat,t=g.clock-strike
 const bell=instrument==='bells'
 const approach=clamp(-t/lead)
 const entrance=wingOffset(e.seat,approach)
 const exit=clamp((t-.29)/(bell?1.8:2.53))
 // Ease in, hold for the strike, sweep through the firing lane and peel away.
 const arch=Math.sin(Math.PI*exit)
 if(action==='sub'){
   // Bass drums defend the wings. Following one is an optional Power trade.
   e.x=x+side*(entrance-48*arch+245*exit**3)
   e.y=y-(y+48)*approach**3+90*arch-290*exit**5
   if(e.played&&t>=.65&&t<.65+1/60)windUp(g,e)
   if(exit===1)e.dead=true
   return
 }
 const across=2*exit-1
 e.x=x+side*entrance-(x-280)*(1+.52*across+.48*across**3)
 e.y=y-(y+48)*approach**3+arch*(bell?200-74*row:132)-300*exit**7
 if(exit===1)e.dead=true
}
export function perform(g,event){
 const {seat,type,at,i}=event
 if(g.resolving)return
 if(type==='entry'){
   const e={seat,kind:1,age:0,flash:0,...instruments[seat.instrument]}
   if(seat.action==='sub'&&charges.has(seat.strike)){
     e.rusher=true
     e.hp=30
   }
   moveInstrument(g,e)
   g.enemies.push(e)
   return
 }
 const e=g.enemies.find(actor=>actor.seat===seat&&!actor.dead)
 if(!e||g.resolving)return
 if(type==='aim'){
   e.angle=Math.atan2(g.player.y-seat.y,g.player.x-seat.x)
   return
 }
 if(type==='charge'){e.charging=true;return}
 if(g.rest)return
 const late=g.part===3
 const {side,x,y}=seat,down=Math.PI/2
 // Emit at the exact scheduled pose, not at the preceding physics tick.
 e.played=true
 if(type==='kick'){
   g.lastKick=at
   const n=seat.chorus?18:at===g.dropAt?18:late?16:12
   for(let j=0;j<n;j++)g.fire(seat,down+Math.PI*2*(j+.5*(i%2))/n,2.04,0,seat.chorus?(i%2?1:-1)*.002:0)
 }else if(type==='sub'){
   g.bass=at
   const inward=side*.23
   for(const s of [-1,1])g.fire(seat,down+inward+s*.32,1.58,5,s*.00065)
   if(late)for(const s of [-1,1])g.fire(seat,down+inward+s*.58,2.12,0)
 }else if(type==='snare'){
   g.snap=at
   const aim=e.angle??Math.atan2(g.player.y-y,g.player.x-x)
   g.fire(seat,aim,2.56,1)
   for(const s of [-1,1]){
     g.fire(seat,aim+s*.26,2.27,1,-s*.0029)
     if(at>=22.92)g.fire(seat,aim+s*.42,2.11,3,-s*.0055)
   }
 }else if(type==='melody'){
   g.pluck=at
   const pairs=at<6?3:late?6:4
   for(const s of [-1,1])for(let j=0;j<pairs;j++){
     const bend=s*(i%2?1:-1)
     g.fire(seat,down+side*.21+s*(.12+j*.17),1.88+j*.105,s>0?2:3,bend*.006,0,-bend*.011)
   }
 }else if(type==='bell'){
   // Short un-aimed replies, never an automatic shot per high-frequency onset.
   for(const s of [-1,1])g.fire(seat,down+side*(.22-.11*i)+s*.135,2.54,4)
 }
}
