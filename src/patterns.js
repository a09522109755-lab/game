import {phaseHP} from './balance.js'
export const tau=Math.PI*2
const aim=(g,e)=>Math.atan2(g.player.y-e.y,g.player.x-e.x)
export function ring(g,e,n,a,v,c,turn=0,delay=0){
 for(let i=0;i<n;i++)g.emit(e,a+i*tau/n,v,c,turn,delay)
}
export function fan(g,e,n=5,v=2.7){
 const a=aim(g,e)
 for(let i=0;i<n;i++)g.emit(e,a+(i-(n-1)/2)*.19,v,1)
}
export function opening(t){
 return 280+96*Math.sin(t*tau/320)
}
export function doubleX(e,side){
 return e.x+side*(86+Math.sin(e.age*.025)*23)
}
export const spells=[
 {name:'祝詞「白絹結界」',hp:phaseHP[0],cast(g,e,t){
   // Counter-rotating layers, followed by a quiet beat to reposition.
   if(t%9===0&&t%252<198){
     ring(g,e,8,t*.009,1.91,4)
     ring(g,e,8,-t*.009+.32,1.64,5)
   }
   if(t%252===213)ring(g,e,20,t*.01,1.15,3,0,58)
 }},
 {name:'幻燈「鏡中花嫁」',hp:phaseHP[1],cast(g,e,t){
   if(t%124===0){
     for(let i=0;i<80;i++){
       let a=i*tau/80
       g.emit(e,a+t*.003,1.94+.65*Math.cos(5*a),i%16<8?0:3)
     }
   }
   if(t%124===62)for(const side of [-1,1]){
     ring(g,{x:doubleX(e,side),y:e.y},11,-side*t*.006,1.25,2,side*.5,78)
   }
 }},
 {name:'封紋「碎玉之誓」',hp:phaseHP[2],cast(g,e,t){
   if(t%12===0&&t%288<180){
     for(let s of [-1,1]){
       const source={x:280+s*151,y:e.y}
       for(let j=-2;j<=2;j++){
         const angle=Math.PI/2+s*(.28+.46*Math.sin(t*.031)+j*.32)
         g.emit(source,angle,2.16,s>0?2:3)
       }
     }
   }
   if(t%288===196){
     fan(g,e,5,2.6)
     for(let i=-4;i<=4;i++)g.emit(e,Math.PI/2+i*.26,1.18,0,0,68)
   }
 }},
 {name:'終符「九尾渡月」',hp:phaseHP[3],cast(g,e,t){
   // Two mirrored wings curl away from the golden seam. The trailing
   // rings hesitate, then change bearing and accelerate in opposite arcs.
   const beat=t%480
   if(beat<320&&beat%10===0){
     const center=opening(beat)
     for(let i=0;i<19;i++){
       const offset=62+18*i+7*Math.sin(beat*.058-i*.48)
       if(offset>192&&offset<236)continue
       for(const side of [-1,1]){
         const x=center+side*offset
         if(x<4||x>556)continue
         const color=i===0||i===8?6:Math.cos(i*.52+beat*.071)>0?5:7
         g.emit({x,y:48},Math.PI/2,2.68,color)
       }
     }
   }
   if(beat===360||beat===403){
     for(const s of [-1,1])ring(g,e,14,s*.09,1.85,s===1?6:7,s*.28,52)
   }
 }}]
