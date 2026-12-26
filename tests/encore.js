// Input-only comparison, no damage suppression or access to upcoming chart events.
import {save} from '../src/save.js'
import {Battle} from '../src/battle.js'
import {SyncBattle} from '../sync/battle.js'
import {checkpoint,enterGrove} from '../campaign/run.js'
import {seeded,route} from './balance.js'
import {choose} from './route.js'
import {observe} from './finale.js'
// Testing only. Use the same skill snapshot as the production lobby.
const build=process.argv[2]??'base'
const readLines=process.argv.includes('--read-lines')
// Optional reaction to the visible rails only. Keep the original routes
// as controls. Read delayed pixels, never cue times or an enemy's velocity.
function warning(g){
 const e=g.enemies.find(e=>e.dash&&e.dash.ticks<60)
 if(!e)return
 return [e.x,e.y,e.dash.x,e.dash.y].map(Math.round)
}
const presets={base:{},partial:{lives:1,bombs:1,guard:1,magnet:1},max:{lives:3,bombs:2,guard:3,magnet:5}}
if(!Object.hasOwn(presets,build))throw Error('expected base, partial or max')
Object.assign(save.skills,presets[build])
const round=n=>Math.round(n*100)/100
const stats=g=>[g.power,g.life,g.bombs,g.graze,g.score]
function drive(g,lag,mode='focus',use=true){
 const actors=new Set(),hit=[],cast=[],voices={},queue=[]
 let last,input,peak=0,latePeak=0,avoidUntil=0,escapeX=0
 const initial=stats(g)
 for(let f=0;f<60*300&&!g.over&&!g.defeated;f++){
   if(f%6===0){
     if(lag){
       // Last observed positions, extrapolated linearly. No turn/radius data.
       const frame=observe(g,last);last=frame
       queue.push({frame,line:readLines&&warning(g),target:g.enemies.find(e=>e.kind===2)?.x??280})
       input={shift:true}
       if(queue.length>lag/6){
         const {frame:{dots},target,line}=queue.shift()
         if(line){
           const [x,y,tx,ty]=line
           const lane=tx+(g.player.y-ty)*(tx-x)/(ty-y||1)
           if(avoidUntil<=f&&Math.abs(g.player.x-lane)<44){
             escapeX=lane+(lane>280?-76:76)
             avoidUntil=f+120
           }
         }
         let close=0
         for(const b of dots){
           b.x+=lag*b.vx;b.y+=lag*b.vy
           if(Math.hypot(b.x-g.player.x,b.y-g.player.y)<55)close++
         }
         const motion=choose({player:g.player,enemies:[],bullets:{n:dots.length,items:dots}},true,avoidUntil>f?escapeX:target)
         // Some routes miss one in every five steering updates; others
         // only move horizontally in response to nearby visible threats.
         if(mode==='lateral'){
           const p=g.player
           const left=dots.filter(b=>b.x<p.x&&Math.hypot(b.x-p.x,b.y-p.y)<55).length
           const dir=close?(left*2>=close?1:-1):Math.sign(target-p.x)
           input={shift:true,left:dir<0,right:dir>0}
         }else if(mode!=='hesitate'||f%30!==0)input=motion
         if(use&&close>=3&&!g.player.inv&&g.bomb())cast.push(round(f/60))
       }
     }else if(!g.track)input=route(g,mode)
     else input=choose(g,mode!=='wide',mode==='follow'?g.enemies.at(-1)?.x:280)
   }
   const life=g.life
   if(g.track)g.advance((f+1)/60,input)
   else g.step(input)
   if(g.life<life)hit.push(round(f/60))
   if(g.track==='stage'){
     for(const e of g.enemies)actors.add(e)
     if(f>=47.585*60)latePeak=Math.max(latePeak,g.bullets.n)
     if(g.clock>=60){g.advance(g.song.duration);g.complete()}
   }
   peak=Math.max(peak,g.bullets.n)
 }
 if(g.defeated){g.advance(g.outro.end);g.complete()}
 const metrics={coins:g.coins,initial,end:stats(g),hit,cast,peak,won:!!g.won}
 if(g.track==='stage'){
   let ages=0,played=0,late=0
   const ensemble={}
   for(const e of actors){
     ages+=e.age
     if(!e.played)continue
     played++
     const key=e.seat.instrument
     voices[key]=(voices[key]||0)+1
     if(e.seat.strike>=47.585){late++;ensemble[key]=(ensemble[key]||0)+1}
   }
   Object.assign(metrics,{actors:actors.size,sec:round(ages/actors.size/60),played,late,voices,ensemble,latePeak,kills:g.kills,items:g.harvest})
 }
 if(g.boss)Object.assign(metrics,{breaks:g.breaks,seconds:round(g.outro?.at??g.clock)})
 return metrics
}
if(build==='base')for(const mode of ['focus','wide','follow']){
 const row={mode,road:drive(new SyncBattle('stage',0,{power:315}),0,mode)}
 console.log(JSON.stringify(row))
}
for(const [seed,lag,mode,use] of [[1,0,'focus'],[5,0,'wide'],[1,12],[2,12],[3,18],[4,18],[6,24],[1,12,undefined,false],[7,12,'hesitate'],[8,18,'hesitate'],[9,12,'lateral']]){
 const g=new Battle(undefined,undefined,undefined,{random:seeded(seed),skills:save.skills})
 const row={seed,lag,mode,use,shrine:drive(g,lag,mode,use)}
 if(g.won){
   const road=enterGrove(checkpoint(g))
   const strategy=lag?mode:'focus'
   row.road=drive(road,lag,strategy,use)
   if(road.arrival)row.boss=drive(new SyncBattle('boss',0,{carry:road.arrival.carry}),lag,strategy,use)
 }
 console.log(JSON.stringify(row))
}

// Matched low-resource checkpoints. Carry real road results through arrival.
if(build==='base')for(const [power,life,bombs] of [[20,1,0],[85,2,1],[180,2,0],[250,1,0],[315,3,1],[315,5,3]]){
 for(const lag of [12,18]){
   const road=enterGrove({id:'mio',power,life,bombs,score:0,graze:0})
   const row={from:[power,life,bombs],lag,road:drive(road,lag)}
   if(road.arrival)row.boss=drive(new SyncBattle('boss',0,{carry:road.arrival.carry}),lag)
   console.log(JSON.stringify(row))
 }
}
