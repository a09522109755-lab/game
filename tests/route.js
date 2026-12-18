import {Battle} from '../src/battle.js'
export function choose(g,focus=true,target=280){
 const p=g.player,e=g.enemies.find(e=>e.kind===2)
 let best=-Infinity,choice
 for(let x of [-1,0,1])for(let y of [0,1,-1]){
 let v=(focus?2.05:5.2)/(Math.hypot(x,y)||1),tx=p.x+x*v*18,ty=p.y+y*v*18
 if(tx<18||tx>542||ty<540||ty>765)continue
 let score=-Math.abs(tx-(e?.x||target))*.22-Math.abs(ty-665)*.17
 for(let i=0;i<g.bullets.n;i++){
  let b=g.bullets.items[i]
  if(Math.abs(b.y-p.y)>100||Math.abs(b.x-p.x)>100||p.inv>20)continue
  for(let t=2;t<=18;t+=2){
   let d=Math.hypot(p.x-b.x+(v*x-b.vx)*t,p.y-b.y+(v*y-b.vy)*t)
   score-=Math.max(0,16-d)**2/(t+2)
  }
 }
 if(score>best){best=score;choice={shift:focus,left:x<0,right:x>0,up:y<0,down:y>0}}
 }
 return choice
}
