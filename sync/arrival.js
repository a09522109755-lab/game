export const arrivalDuration=6.4
export const entrance={title:'三味線付喪神',name:''}
export function capture(g){
 const {life,bombs,power,score,chargeDamage,kills,graze,hero}=g
 const {x,y,focus}=g.player
 return {campaign:g.campaign,purse:g.purse,life,bombs,power,score,chargeDamage,kills,graze,hero,player:{x,y,focus},
   options:g.options.map(o=>({...o}))}
}
export function beginArrival(g){
 const lights=g.bullets.items.slice(0,g.bullets.n).map(({x,y,c})=>({x,y,c}))
 g.enemies.length=g.bullets.n=g.shots.n=g.sparks.n=0
 g.arrival={elapsed:0,lights,carry:capture(g),leaving:false}
}
// Existing story hooks may hold the silent last frame until continueScene runs.
export function leaveArrival(g,continueScene){
 const a=g.arrival
 if(!a||a.leaving)return
 a.leaving=true
 if(g.cue('beforeBoss'))continueScene(a.carry)
 else a.resume=()=>{if(!g.pending&&a.resume){a.resume=null;continueScene(a.carry)}}
}
