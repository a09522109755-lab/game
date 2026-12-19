// Every pose samples combat seconds. No timers survive pause, seek or a retry.
const decay=(age,duration)=>Math.max(0,1-age/duration)
export const spriteSize=130
export function motion(g){
 if(g.defeated){
   const dt=g.outro.elapsed
   return {pose:'bow',cloth:0,x:0,y:9*dt,alpha:decay(dt,.48),strike:0,kick:0,bass:0,drop:0,hit:0,impact:0}
 }
 const t=g.clock,age=t-g.pluck,hitAge=t-g.breakAt,accentAge=t-g.accentAt
 const kick=decay(t-g.lastKick,.21)**2
 const bass=decay(t-g.bass,.78),drop=decay(t-g.dropAt,.89)
 const hit=g.broken?decay(hitAge,.36):0
 const recoil=hit*Math.sin(hitAge*60)
 const impact=decay(accentAge,.52)*(g.accent?.tier??0)/2
 const raised=g.wind&&t-g.windAt<g.difficulty.accompaniment.lead
 const stroke=Math.min(age,t-g.lastKick,t-g.bass,accentAge)
 const strike=Math.max(decay(age,.39),impact,drop*.85,kick*.55)
 // The right hand lifts, crosses the three strings, then recovers. The
 // same instrument/left-hand axis is registered separately on each cel.
 let pose='idle'
 if(g.broken&&hitAge<.58)pose='bow'
 else if(raised)pose=g.wind.tier===2&&g.part>=5?'solo':'lift'
 else if(stroke<.20)pose='strike'
 else if(g.part===6)pose=stroke<.38?'idle':stroke<.58?'lift':'solo'
 else if(g.part===5)pose=t-g.warn<2.84?'lift':'bow'
 else if(g.part>=3||g.broken)pose=stroke<.46?'idle':'lift'
 else if(g.part===2&&t-g.snap<.46)pose='lift'
 else if(g.part===1&&t-g.bass<.78)pose='strike'
 return {
   pose,cloth:Math.floor(t*9)%16,
   x:Math.round(4*recoil-1.6*strike),
   y:Math.round(2*Math.sin(t*2.8)+4*kick+2*strike-3*drop+3*hit),
   alpha:1,strike,kick,bass,drop,hit,impact
 }
}
