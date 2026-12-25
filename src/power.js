import {rewards} from './balance.js'
export function drop(g,e,role=e.role){
 const reward=rewards[role]
 if(reward&&g.power<g.hero.maximum&&g.random()<reward.chance){
   g.items.add(e.x,Math.max(12,e.y),0,-1.6,reward.value)
 }
}
function collect(g,b){
 const {thresholds,maximum}=g.hero
 if(g.harvest){
   g.harvest.picked+=b.c
   const extra=Math.max(0,g.power+b.c-maximum)
   if(extra){
     g.score+=extra*g.harvest.value
     g.harvest.bonus+=extra*g.harvest.value
     if(g.power===maximum){g.burst(b,1,6);g.event('pickup');return}
   }
 }else if(g.power===maximum)return
 g.power=Math.min(maximum,g.power+b.c)
 g.burst(b,1,6)
 if(g.power<thresholds[g.level])g.event('pickup')
 while(g.level<thresholds.length&&g.power>=thresholds[g.level]){
   g.level++
   g.upgrade=84
   g.burst(g.player,1,24)
   g.event('upgrade')
 }
}
export function moveItems(g){
 const p=g.player,items=g.items
 if(g.upgrade)g.upgrade--
 for(let i=items.n-1;i>=0;i--){
   const b=items.items[i],dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)
   if(d<22){
     collect(g,b);items.drop(i)
     if(!g.harvest&&g.power===g.hero.maximum){
       for(let j=0;j<items.n;j++)g.burst(items.items[j],1,4)
       items.n=0
       break
     }
     continue
   }
   if(d<g.hero.magnet||b.tracking){
     b.tracking=true
     b.x+=dx/d*9;b.y+=dy/d*9
   }else{
     b.x+=Math.sign(dx)*.32; b.vy=Math.min(3.6,b.vy+.14);b.y+=b.vy
     if(b.y>820)items.drop(i)
   }
 }
}
