import {advanceRush,windUp} from './rush.js'
import {beginRelease,advanceRelease,brideName,trueName} from './ritual.js'
import {fan,ring,spells} from './patterns.js'
import {health} from './balance.js'
import {drop} from './power.js'

export const bossAt=3429
export const intro=108
// Sprite, displayed width and collision radius for each archetype.
export const forms=[
 ['lamp',3,54,17],['mask',4,58,20],['boss',8,86,33],
 ['parasol',5,56,17],['crane',6,55,15],['oni',7,86,27]
]
function spawn(g,kind,side,index){
 const [role,image,width,r]=forms[kind]
 const rusher=role==='parasol'&&index===1
 const hp=kind===2?spells[0].hp:rusher?health.rushParasol:health[role]
 g.enemies.push({kind,role,image,width,r,side,index,rusher,hp,max:hp,age:0,x:280,y:-52,flash:0,phase:0})
}
// Frame, type, count, spacing, entry side. Zero alternates mirrored pairs.
export const waves=[
 [85,0,5,36,1], [330,0,5,36,-1],
 [555,3,4,42,0], [725,4,4,36,-1],
 [940,1,2,0,0], [1020,0,4,44,1],
 [1280,5,1,0,-1], [1400,4,4,52,0],
 [1660,3,4,36,0], [1790,0,4,42,-1],
 [2020,4,6,32,0], [2170,1,2,0,0],
 [2350,5,1,0,1], [2460,0,4,40,1],
 [2670,3,4,34,0], [2820,4,4,45,0],
 [2970,5,1,0,-1]
]
const arrivals=new Map()
for(let [start,kind,count,interval,side] of waves){
 for(let i=0;i<count;i++){
   const frame=start+i*interval
   if(!arrivals.has(frame))arrivals.set(frame,[])
   arrivals.get(frame).push([kind,side||(i%2?1:-1),i])
 }
}
export const shrine={
 id:'shrine',bossId:'yugiri',title:'黃昏神社',music:'shrine',bossMusic:['rite1','rite2','rite3','moon'],
 bossName:brideName,trueName,spells,bossAt,intro,advanceRelease,
 wave(g){
   const list=arrivals.get(g.time)
   if(list)for(let args of list)spawn(g,...args)
   if(g.time===bossAt-120)g.event('warning')
   if(g.time===bossAt){spawn(g,2,1,0);g.event('boss')}
 },
 move(g,e){
   let t=e.age++,s=e.side
   if(e.dash)return advanceRush(e)
   switch(e.role){
   case 'lamp':
     e.x=280+s*(-215+t*1.48)
     e.y=-28+t*1.42+73*Math.sin(t*.017)
     if(t===80||t===142||t===204){
       for(let dx of [-11,11])g.emit({x:e.x+dx,y:e.y},Math.PI/2,2.25,2)
     }
     if(t>365)e.dead=true
     break
   case 'parasol':
     e.x=280+s*(188-128*Math.sin(t*.012))
     e.y=-30+Math.min(110,t)*1.68+Math.max(0,t-178)*2.2+e.index*19
     if(t===72||t===165)fan(g,e,3,2.5)
     if(t===171)windUp(g,e)
     if(t>283)e.dead=true
     break
   case 'crane':
     e.x=280+s*(305-t*4.65)
     e.y=75+Math.sin(t*.023)*125+e.index%3*36
     if(t===36||t===82)for(let j=-1;j<=1;j++)g.emit(e,Math.PI/2+j*.26,2.18,3)
     if(t>132)e.dead=true
     break
   case 'mask':
     e.x=280+s*(137+42*Math.sin(t*.021))
     e.y=-35+Math.min(t,90)*1.95+Math.max(0,t-300)*2.1
     if(t>=90&&t<=300&&t%72===18)ring(g,e,16,s*t*.008,1.75,s>0?2:3)
     if(t>395)e.dead=true
     break
   case 'oni':
     e.x=280+s*124*Math.cos(t*.014)
     e.y=-50+Math.min(t,80)*2.32+Math.sin(t*.033)*25-Math.max(t-314,0)*3
     if(t>=70&&t<320){
       if(t%96===70)ring(g,e,18,t*.014,1.25,0,0,65)
       if(t%96===18)fan(g,e,5,2.4)
     }
     if(t>=395)e.dead=true
     break
   case 'boss':
     e.motion=(e.motion||0)+1
     const amplitude=[6,31,48,60][e.phase]
     e.x=280+Math.sin(e.motion*.011)*amplitude*Math.min(1,t/95)
     e.y=125+Math.sin(e.motion*.021)*[2,6,9,17][e.phase]-(e.phase?0:185*Math.max(0,1-t/85)**2)
     if(t>=intro)spells[e.phase].cast(g,e,t-intro)
   }
 },
 next(g,e){
   if(e.kind!==2||e.phase===spells.length-1)return false
   e.hp=e.max=spells[++e.phase].hp
   e.age=0
   if(e.phase===3)beginRelease(g,e)
   else g.clear()
   drop(g,e,'spell')
   g.event('change',e.phase)
   return true
 }
}
