import {balance} from './difficulty.js'
import {mio} from '../src/characters/mio.js'
import {Pool,distance} from '../src/battle.js'

// One profile per playable character. Battle.activate owns consumption and locking.
// Timings are simulated frames, never browser timers.
export const senka={
 name:'花符・千櫻結界',portrait:'mio',cutin:'sakura',vfx:'sakura',uses:balance.bombs,
 intro:42,duration:300,protection:48,range:89,limit:16,damage:4,speed:10,
 sound:[[659,.35,880],[988,.39,1175],[1319,.58,1760]],
 activate(g){
   g.clear()
   return {age:0,remaining:this.duration,absorbed:0,petals:new Pool(this.limit)}
 },
 guard(cast){return cast.age<this.protection},
 intercept(g,cast){
   const p=g.player,b=g.bullets
   for(let i=b.n-1;i>=0&&cast.absorbed<this.limit;i--){
     const shot=b.items[i]
     if(distance(shot.x-p.x,shot.y-p.y,shot.vx,shot.vy)>(this.range+shot.radius)**2)continue
     const side=shot.x<p.x?-1:1
     cast.petals.add(shot.x,shot.y,side*4,-4,0)
     g.burst(shot,3,3)
     b.drop(i);cast.absorbed++
   }
 },
 tick(g,cast){
   if(cast.age++<this.intro)return true
   this.intercept(g,cast)
   const petals=cast.petals
   for(let i=petals.n-1;i>=0;i--){
     const b=petals.items[i]
     let target=null,dist=Infinity
     for(const e of g.enemies){
       if(e.dead)continue
       const d=Math.hypot(e.x-b.x,e.y-b.y)
       if(d<dist){dist=d;target=e}
     }
     b.age++
     if(target){
       if(dist<=target.r+this.speed){
         petals.drop(i);g.burst(b,3,4);g.hurt(target,this.damage,'petal')
         if(g.defeated)return false
         continue
       }
       const speed=this.speed/dist
       b.vx+=((target.x-b.x)*speed-b.vx)*.3
       b.vy+=((target.y-b.y)*speed-b.vy)*.3
     }
     b.x+=b.vx;b.y+=b.vy
     if(b.age>=96||b.y< -60)petals.drop(i)
   }
   if(--cast.remaining>0)return true
   this.end(g,cast)
   return false
 },
 end(g,cast){cast.petals.n=0;cast.remaining=0}
}
// The shrine continues using the original character definition.
export const syncMio={...mio,ultimate:senka}
