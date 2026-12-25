import {powerCurves} from '../balance.js'

function positionOptions(g){
 const p=g.player
 if(g.level<4)return
 for(let i=0;i<(g.level===4?2:4);i++){
   let s=g.options[i],side=i%2?1:-1,outer=i>=2
   let x=p.x+side*(p.focus?(outer?31:19):(outer?67:43))
   let y=p.y+(outer?9:-13)+Math.sin(g.time*.09+i)*3
   if(!s){g.options.push({x,y});continue}
   s.x+=(x-s.x)*.24;s.y+=(y-s.y)*.24
 }
}

// Each cast owns its timer. The definition itself is shared across runs.
const ultimate={
 name:'炸彈',portrait:'mio',intro:42,duration:90,
 activate(g){
   g.clear()
   g.player.inv=135
   return {remaining:this.duration}
 },
 affect(g,e,cast){
   if(cast.remaining%6===0)g.hurt(e,3)
 },
 tick(g,cast){
   g.bullets.n=0
   return --cast.remaining>0
 }
}

export const mio={
 id:'mio',name:'花守 澪',assets:'mio',starter:true,
 fast:5.2,slow:2.05,radius:2.5,graze:20,hitInvincibility:150,
 lives:5,bombs:3,magnet:130,grazePoints:200,coinRate:1,
 shotInterval:5,shotRadius:5,damage:1,shotCapacity:192,
 thresholds:powerCurves.mio,
 modes:['自動散射','集中射擊'],
 powerHint:'靠近「P」吸收火力，四級起解鎖浮游砲。',
 story:{shrine:{beforeStage:'shrine-entry',beforeBoss:'yugiri-entry',
                afterBoss:'yugiri-exit',stageEnd:{win:'clear',loss:'defeat'}}},
 skill:null,ultimate,prepare:positionOptions,
 fire(g){
   const {x,y,focus}=g.player,shots=g.shots
   // Four primary shots. Each additional tier has a distinct silhouette.
   for(let side of [-1,1]){
     shots.add(x+side*6,y-12,0,-15,focus?2:0)
     shots.add(x+side*(focus?13:22),y-4,side*(focus?.08:3.3),-14,focus?2:1)
     if(g.level>=3)shots.add(x+side*(focus?18:25),y-10,side*(focus?-.14:5.6),-14,focus?2:1)
   }
   if(g.level>=2)shots.add(x,y-22,0,-17,3)
   for(let s of g.options){
     let side=Math.sign(s.x-x),vx=side*(focus?-.44:1.6)
     if(!focus){
       let best=Infinity
       for(let e of g.enemies){
         if(e.dead||e.y>=s.y)continue
         let dx=e.x-s.x,dy=s.y-e.y,d=dx*dx+dy*dy
         if(d<best){best=d;vx=Math.max(-9,Math.min(9,15*dx/dy))}
       }
     }
     shots.add(s.x,s.y-7,vx,-15,4)
   }
 }
}
