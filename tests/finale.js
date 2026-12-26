// Terminal spell audit. Replay only ordinary key states in the shipped simulation.
import {SyncBattle} from '../sync/battle.js'
import {distance} from '../src/battle.js'
import {finaleStart,endAt,cycle,loopAt,arrangement,atSource} from '../sync/finale-score.js'
import {balance} from '../sync/difficulty.js'
import {corridor} from '../sync/patterns.js'
import {choose} from './route.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'

export const starts=[[280,674],[70,674],[490,674],[190,610],[370,610],[280,752],[140,720],[420,720]]
export const start=179,stop=endAt+cycle
const r=n=>+n.toFixed(3)
export function game([x,y]){
 const g=new SyncBattle('boss',start)
 // Drop practice protection before any input, including the previous phrase's tail.
 Object.assign(g.player,{x,y,inv:0})
 assert.ok(g.bullets.n>0)
 return g
}
export function keys(code){
 const [x,y,shift]=code
 return {right:x>0,left:x<0,up:y<0,down:y>0,shift:!!shift}
}
const moves=[]
for(const shift of [1,0])for(const x of [0,-1,1])for(const y of [0,-1,1]){
 if(x||y||shift)moves.push([x,y,shift])
}
// B: delayed tracking of on-screen centroids only. No type-specific future
// turns, spawn times, chart, ground truth velocities or unseen projectiles.
export function observe(g,last){
 const dots=[],seen=new Map()
 for(let i=0;i<g.bullets.n;i++){
   const b=g.bullets.items[i]
   if(b.x<0||b.x>560||b.y<47||b.y>800)continue
   const prior=last?.seen.get(b)
   const x=Math.round(b.x),y=Math.round(b.y)
   seen.set(b,{x,y,age:b.age})
   if(prior&&b.age===prior.age+6)
     dots.push({x,y,vx:(x-prior.x)/6,vy:(y-prior.y)/6,radius:b.radius})
 }
 // Track the visible charging actor just like a large moving projectile.
 // No access to locked coordinates, launch tick or future approach speed.
 for(const e of g.enemies){
   if(!e.dash||e.x<0||e.x>560||e.y<47||e.y>800)continue
   const prior=last?.seen.get(e)
   const x=Math.round(e.x),y=Math.round(e.y)
   seen.set(e,{x,y,age:e.age})
   if(prior&&e.age===prior.age+6)
     dots.push({x,y,vx:(x-prior.x)/6,vy:(y-prior.y)/6,radius:e.r*.74})
 }
 const gate=g.clock>=g.laneAt&&g.clock-g.laneAt<1.62?corridor(g,g.lane):null
 return {dots,seen,gate}
}
// A: local trajectory search for a witness, not a proof of impossibility.
// Reuse production incoming on an isolated projectile pool. No changes to the run.
function predict(g){
 const items=[]
 for(let i=0;i<g.bullets.n;i++){
   const b=g.bullets.items[i]
   if(Math.abs(b.x-g.player.x)<245&&Math.abs(b.y-g.player.y)<245)items.push({...b})
 }
 const bullets={items,n:items.length,drop(i){items[i]=items[--this.n]}}
 const field={bullets,player:{x:-1000,y:-1000,dx:0,dy:0},hero:g.hero}
 return ()=>{
   g.incoming.call(field)
   return bullets
 }
}
// Plan 100 ms key holds. Prune similar positions, never interpolate player
// shortcuts. Every accepted witness must subsequently pass a full key replay.
export function steer(g,delayed,gate){
 const {player:p,hero}=g
 const exact=delayed?null:predict(g)
 const depth=delayed?6:13,width=delayed?8:14
 const options=moves.map(code=>{
   const [x,y,focus]=code,v=6*(focus?hero.slow:hero.fast)/(Math.hypot(x,y)||1)
   return {code,dx:x*v,dy:y*v,cost:(!focus?2.4:0)+((x||y) ? .35 : 0)}
 })
 let paths=[{x:p.x,y:p.y,cost:0}],result=[0,0,1]
 for(let k=1;k<=depth;k++){
   let pool
   if(exact)for(let j=0;j<6;j++)pool=exact()
   const dots=exact?pool.items:delayed.dots
   const size=exact?pool.n:dots.length
   const bands=Array.from({length:14},()=>[])
   for(let i=0;i<size;i++){
     const b=dots[i]
     if(exact&&b.age<=balance.harmlessFrames)continue
     const x=b.x+(exact?0:12+6*k)*b.vx,y=b.y+(exact?0:12+6*k)*b.vy
     if(y<400||y>830||Math.abs(x-p.x)>45+k*32)continue
     const ball={x,y,u:6*b.vx,v:6*b.vy,r:b.radius+hero.radius}
     for(let j=Math.max(0,Math.floor((x-76)/40));j<=Math.min(13,Math.floor((x+76)/40));j++)bands[j].push(ball)
   }
   const bins=new Map()
   for(const prev of paths){
     const near=bands[Math.floor(prev.x/40)]
     next:for(const {code,dx,dy,cost} of options){
       const x=prev.x+dx,y=prev.y+dy
       if(x<16||x>544||y<495||y>770)continue
       let risk=0
       for(const b of near){
         if(Math.abs(x-b.x)>71||Math.abs(y-b.y)>71)continue
         const d=distance(x-b.x,y-b.y,b.u-dx,b.v-dy)
         if(d<=b.r*b.r)continue next
         if(d<(b.r+9)**2)risk+=.42*(b.r+9-Math.sqrt(d))**2
       }
       const drift=Math.abs(y-660)*.045+Math.abs(x-(gate??280))*(gate ? .075 : .018)
       const score=prev.cost+(cost+drift+risk)/(1+k*.12)
       const bin=Math.floor(x/12)*80+Math.floor(y/12)
       if(!bins.has(bin)||bins.get(bin).cost>score)
         bins.set(bin,{x,y,cost:score,first:prev.first??code})
     }
   }
   if(!bins.size)break
   paths=[...bins.values()].sort((a,b)=>a.cost-b.cost).slice(0,width)
   result=paths[0].first
 }
 return result
}
export function run(pos,mode,replay,limit=stop){
 const g=game(pos),queue=[],codes=[],track=[]
 let code,gate,until=0,life=g.life
 while(g.clock<limit&&!g.defeated&&g.life===life){
   const f=g.time-start*60
   if(f%6===0){
     if(replay)code=replay[f/6]
     else if(mode==='legacy'){
       const k=choose(g)??{}
       code=[+!!k.right-+!!k.left,+!!k.down-+!!k.up,1]
     }else if(mode==='B'){
       queue.push(observe(g,queue.at(-1)))
       const frame=queue.length>2?queue.shift():null
       if(frame?.gate){gate=frame.gate;until=f+224}
       code=frame?steer(g,frame,f<until?gate:null):[0,0,1]
     }else code=steer(g,null,g.clock-g.laneAt<5?corridor(g,g.lane):null)
     codes.push(code)
   }
   assert.ok(!g.training&&!g.player.inv&&!g.guarded&&g.bombs===3)
   g.advance((g.time+1)/60,keys(code))
   const {x,y}=g.player
   track.push([r(x),r(y),g.bullets.n,g.boss.hp])
 }
 const clear=g.clock>=stop&&g.life===life&&!g.defeated
 return {pos,mode,clear,until:r(g.clock),reason:g.life<life?'hit':g.defeated?(g.clock>=stop?'victory':'early KO'):'covered',end:track.at(-1),codes,track}
}
// Repeat the exact input recording with a constant key delay. Counts are a
// sensitivity measurement, not additional successes for A or B.
export function tolerance(pos,codes){
 const out=[]
 for(const lag of [1,2,3,6]){
   const g=game(pos)
   while(g.clock<stop&&g.life===5&&!g.defeated){
     const i=Math.floor((g.time-start*60-lag)/6)
     g.advance((g.time+1)/60,i<0?{shift:true}:keys(codes[i]))
   }
   out.push(g.clock>=stop&&!g.defeated&&g.life===5?'ok':r(g.clock))
 }
 return out
}

const beats=[finaleStart,193.525,loopAt,216.245,endAt,216.245+cycle]
const gates=arrangement.gates.map(atSource)
// Passive counterfactual probe, never used to certify a route. Same fixed
// target and no shots as measure.js. Track provenance across pool reuse.
export function audit(pos){
 const g=game(pos)
 g.hero.fire=()=>{}
 // A static aiming target, not a player: integrate EVERY bullet even when
 // a dot crosses the sampled point (incoming would return early on hit).
 const incoming=g.incoming.bind(g)
 g.incoming=()=>{
   const target=g.player
   g.player={x:-1000,y:-1000,dx:0,dy:0}
   incoming()
   g.player=target
 }
 const fire=g.fire.bind(g),dispatch=g.dispatch
 let event
 g.dispatch=e=>{event=e;dispatch(e)}
 g.fire=(...args)=>{
   fire(...args)
   const b=g.bullets.items[g.bullets.n-1]
   b.origin=event.type;b.at=event.at+g.epoch
 }
 const data=beats.map(at=>({at,frames:0,peak:0,sum:0,near:0,maxNear:0,old:0,shots:0}))
 const lanes=[...gates,...gates.map(t=>t+cycle)].map((at,i)=>({at:r(at),x:corridor(g,i),min:Infinity,blocked:0,frames:0}))
 let worst=null
 while(g.clock<stop){
   const before=g.trace.total
   g.advance((g.time+1)/60)
   const t=g.clock,s=data.findLast(s=>s.at<=t)
   if(!s)continue
   s.shots+=g.trace.total-before;s.frames++;s.peak=Math.max(s.peak,g.bullets.n);s.sum+=g.bullets.n
   const lane=lanes.find(l=>t>=l.at+4.1&&t<=l.at+4.95)
   const blocks=[],sources={}
   let near=0,old=0
   for(let i=0;i<g.bullets.n;i++){
     const b=g.bullets.items[i]
     if(b.age<=balance.harmlessFrames)continue
     if((b.x-pos[0])**2+(b.y-pos[1])**2<=64**2){
       near++
       if(b.at<s.at)old++
     }
     if(!lane)continue
     const dy=b.y-674,rr=b.radius+g.hero.radius
     if(Math.abs(dy)>rr||Math.abs(b.x-lane.x)>50+rr)continue
     const half=Math.sqrt(rr*rr-dy*dy)
     blocks.push([b.x-half,b.x+half])
     const key=(b.at<lane.at?'old-':'')+b.origin
     sources[key]=(sources[key]??0)+1
   }
   s.near+=near;s.maxNear=Math.max(s.maxNear,near);s.old+=old
   if(lane){
     let left=lane.x-50,width=0,blocked=false
     for(const [a,b] of blocks.sort((a,b)=>a[0]-b[0])){
       if(a<=lane.x&&b>=lane.x)blocked=true
       width=Math.max(width,a-left);left=Math.max(b,left)
     }
     width=Math.max(width,lane.x+50-left)
     lane.frames++;lane.blocked+=+blocked;lane.min=Math.min(lane.min,r(width))
     if(!worst||width<worst.width)worst={t:r(t),width:r(width),x:lane.x,sources}
     if(lane.min===r(width)){lane.t=r(t);lane.sources=sources}
   }
 }
 return {pos,worst,lanes,data:data.map(s=>({at:r(s.at),avg:r(s.sum/s.frames),peak:s.peak,shots:s.shots,
   near:r(s.near/s.frames),max:s.maxNear,residual:r(s.old/s.frames)}))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir=process.argv[2]??'test-results/fair/current'
 fs.mkdirSync(dir,{recursive:true})
 const save=(name,v)=>fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(v))
 const probes=starts.map(audit)
 save('probes',probes)
 console.log(probes[0])
 const rows=[]
 for(const mode of ['legacy','A','B'])for(const pos of starts){
   const out=run(pos,mode)
   const {codes,track,...row}=out
   if(out.clear){
     assert.deepEqual(run(pos,mode,codes),out)
     save(mode+pos[0]+'-'+pos[1],out)
     if(mode==='B')row.lag=tolerance(pos,codes)
   }
   rows.push(row)
   console.log(mode,...pos,row.reason,row.until,row.end)
 }
 save('routes',rows)
 if(process.argv.includes('--victory')){
   const win=run(starts[0],'B',null,360)
   console.log('extended centre',win.reason,win.until,win.end)
   if(win.reason==='victory'){
     assert.deepEqual(run(win.pos,'B',win.codes,360),win)
     save('victory',{mode:'B 完整擊破',pos:win.pos,codes:win.codes,length:win.track.length,path:win.track.map(([x,y])=>[x,y])})
   }
 }
}
