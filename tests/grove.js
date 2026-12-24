// Compare a full surviving orchestra, normal attacks and the actual handoff.
// The stress row disables *player* fire only. Never use it as a gameplay win.
import assert from 'node:assert/strict'
import {SyncBattle} from '../sync/battle.js'
import {choose} from './route.js'
import {observe,steer,keys,starts} from './finale.js'
import {score} from '../sync/score.js'
const round=x=>Math.round(100*x)/100

function road(mode,pos=starts[0],replay){
 const stress=mode==='stress'
 const g=new SyncBattle('stage',0,{training:stress})
 if(stress)g.hero.fire=()=>{}
 const [x,y]=pos
 Object.assign(g.player,{x,y})
 const queue=[],trace=[],codes=[],hits=[],fired=[],seen=new Set()
 const parts=g.song.parts.map(([at])=>({at,n:0,sum:0,low:0,peak:0,added:0,near:0}))
 const record=g.trace.record.bind(g.trace)
 g.trace.record=(event,actual,n)=>{
   record(event,actual,n)
   if(n){
     assert.ok(!score.stage.rests.some(([a,b])=>event.at>=a&&event.at<b))
     assert.ok(!['hat','bpm'].includes(event.layer))
     fired.push([event.at,event.type,n])
   }
 }
 let input,peak=0,maxEnemies=0
 while(!g.over&&g.time<Math.floor(g.song.duration*60)){
   if(g.time%6===0){
     if(mode==='B'){
       queue.push(observe(g,queue.at(-1)))
       const code=replay?replay[g.time/6]:queue.length>2?steer(g,queue.shift(),null):[0,0,1]
       codes.push(code);input=keys(code)
     }else if(mode==='sweep'||mode==='spread'){
       const target=Math.floor(g.clock/4)%2?415:145
       input=choose(g,mode==='sweep',target)
     }else input=mode==='legacy'?choose(g):{shift:true}
   }
   const life=g.life,before=g.trace.total
   g.advance((g.time+1)/60,input)
   if(g.life<life)hits.push(round(g.clock))
   const m=parts[g.part],b=g.bullets
   g.enemies.forEach(e=>seen.add(e))
   maxEnemies=Math.max(maxEnemies,g.enemies.length)
   m.n++;m.sum+=b.n;m.peak=Math.max(m.peak,b.n);m.added+=g.trace.total-before
   let near=0
   for(let i=0;i<b.n;i++){
     const dot=b.items[i]
     if(dot.y>495)m.low++
     if(Math.hypot(dot.x-g.player.x,dot.y-g.player.y)<88)near++
   }
   m.near=Math.max(m.near,near)
   peak=Math.max(peak,b.n)
   if(g.time%6===0)trace.push([round(g.player.x),round(g.player.y),b.n])
 }
 g.advance(g.song.duration,input);g.complete()
 const {life,bombs,power,kills,graze}=g
 if(life){
   const next=new SyncBattle('boss',0,{carry:g.arrival.carry})
   for(const k of ['life','bombs','power','kills','score','graze','chargeDamage'])assert.equal(next[k],g[k])
 }
 const summary={mode,pos,life,bombs,power,kills,graze,hits,added:g.trace.total,peak,volleys:fired.length,
   mean:round(parts.reduce((sum,m)=>sum+m.sum,0)/g.time)}
 return {summary,spawned:seen.size,maxEnemies,fired,parts:parts.filter(m=>m.n).map(m=>({
   at:m.at,added:m.added,rate:round(60*m.added/m.n),mean:round(m.sum/m.n),peak:m.peak,low:round(m.low/m.n),near:m.near
 })),trace,codes}
}
const runs=['stress','legacy','idle','sweep','spread'].map(mode=>road(mode))
const routes=starts.map(pos=>{
 const run=road('B',pos)
 assert.deepEqual(road('B',pos,run.codes),run)
 return run
})
console.log(JSON.stringify({runs,routes}))
