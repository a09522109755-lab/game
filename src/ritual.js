// All timings use simulation frames. Nothing is scheduled on wall time.
export const releaseFrames=390
export const downbeat=300
export const returnFrame=releaseFrames-17
const unbound={x:280,y:125,motion:0,image:2,width:130,flash:0}
export const brideName='白無垢・狐嫁'
export const trueName='九尾狐・夕霧'
export function beginRelease(g,boss){
 const lights=[]
 for(let i=0;i<g.bullets.n;i++){
   const {x,y,c}=g.bullets.items[i]
   lights.push({x,y,c})
 }
 g.bullets.n=0
 g.reveal={frame:0,lights,x:boss.x,y:boss.y}
}
export function advanceRelease(g){
 const t=++g.reveal.frame
 if(t===1){g.shots.n=0;g.player.cd=0}
 if(t===downbeat)g.event('climax')
 if(t===returnFrame)Object.assign(g.enemies[0],unbound)
 if(t===releaseFrames){
   const boss=g.enemies[0]
   boss.age=g.stage.intro
   g.reveal=null
 }
}
