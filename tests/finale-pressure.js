// Compare nearby live hazards along an actual key recording, not a stationary
// target. Run from the game version which produced the recording.
import fs from 'node:fs'
import {distance} from '../src/battle.js'
import {balance} from '../sync/difficulty.js'
import {game,keys,start} from './finale.js'
import assert from 'node:assert/strict'

const dir=process.argv[2]??'test-results/fair/current'
const lines=['pilot,from,until,frames,avgLive,peakLive,avgWithin64,maxWithin64,minClearance,closestAt,x,y,fastFrames']
for(const file of fs.readdirSync(dir).filter(n=>/^([AB]\d+-\d+|victory)\.json$/.test(n))){
 const {pos,codes,track,path}=JSON.parse(fs.readFileSync(dir+'/'+file))
 const g=game(pos),rows=[]
 for(let i=0;i<(path??track).length;i++){
   const code=codes[Math.floor(i/6)]
   g.advance(start+(i+1)/60,keys(code))
   const p=g.player,[x,y]=(path??track)[i]
   assert.ok(g.life===5&&g.bombs===3&&Math.abs(p.x-x)<.001&&Math.abs(p.y-y)<.001)
   if(g.clock<182.15||g.defeated)continue
   if(!rows.length||[193.525,204.89,216.245,227.605,238.96,250.32].some(t=>g.clock>=t&&g.clock-1/60<t-1e-8))
     rows.push({from:g.clock,n:0,sum:0,peak:0,total:0,max:0,min:Infinity,fast:0})
   const row=rows.at(-1)
   row.until=g.clock;row.n++;if(!code[2])row.fast++
   row.sum+=g.bullets.n;row.peak=Math.max(row.peak,g.bullets.n)
   let near=0
   for(let j=0;j<g.bullets.n;j++){
     const b=g.bullets.items[j]
     if(b.age<=balance.harmlessFrames)continue
     const dx=b.x-p.x,dy=b.y-p.y
     if(dx*dx+dy*dy<=64**2)near++
     const margin=Math.sqrt(distance(dx,dy,p.dx-b.vx,p.dy-b.vy))-b.radius-g.hero.radius
     if(margin<row.min)Object.assign(row,{min:margin,t:g.clock,x,y})
   }
   row.total+=near;row.max=Math.max(row.max,near)
 }
 for(const s of rows)lines.push([file.slice(0,-5),s.from,s.until,s.n,s.sum/s.n,s.peak,s.total/s.n,s.max,s.min,s.t,s.x,s.y,s.fast]
   .map(v=>typeof v==='number'?+v.toFixed(3):v).join(','))
}
fs.writeFileSync(dir+'/pressure.csv',lines.join('\n')+'\n')
