// Only read simulation seconds. A paused frame and a seek to the same
// musical cue have the same pose, regardless of the display refresh rate.
const decay=(age,duration)=>Math.max(0,1-age/duration)
export const spriteSize=130
export function motion(g){
 if(g.defeated){
   const dt=g.outro.elapsed
   return {x:0,y:9*dt,angle:0,alpha:decay(dt,.48),strike:0,kick:0,bass:0,drop:0,hit:0}
 }
 const t=g.clock,age=t-g.pluck
 const strike=decay(age,.39),kick=decay(t-g.lastKick,.21)**2
 const bass=decay(t-g.bass,.78),drop=decay(t-g.dropAt,.89)
 const hit=g.broken?decay(t-g.breakAt,.36):0
 const recoil=hit*Math.sin((t-g.breakAt)*60)
 return {
   x:Math.round(3.5*recoil-1.6*strike),
   y:Math.round(2*Math.sin(t*2.8)+4*kick+2*strike-3*drop-2*hit),
   angle:.075*strike*Math.cos(age*14)-.045*kick+.036*recoil,
   alpha:1,strike,kick,bass,drop,hit
 }
}
