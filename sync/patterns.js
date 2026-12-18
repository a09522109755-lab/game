const pi=Math.PI,tau=2*pi
const ink={rose:0,amber:1,jade:2,lilac:3,ice:4,orb:5}
const {rose,amber,jade,lilac,ice,orb}=ink
export function position(t){
 return {x:280+108*Math.sin(t*1.02)*Math.sin(.42*t),y:140+17*Math.sin(t*1.77)}
}
function flower(g,p,count,a,speed,col,curve=0){
 for(let i=0;i<count;i++){
   const r=a+tau*i/count
   g.fire(p,r,speed*(1+.16*Math.cos(6*r-a*5)),col,curve)
 }
}
function fan(g,p,count,speed,angle,step,col,turn=0){
 for(let j=0;j<count;j++)g.fire(p,angle+(j-(count-1)/2)*step,speed,col,0,turn)
}
function lanterns(g,index,at){
 for(const side of [-1,1]){
   g.enemies.push({x:280+side*180,y:-38,r:20,hp:22,kind:1,age:0,side,index,at,flash:0})
 }
}
function road(g,type,i,at){
 if(type==='bar'&&i%2===0&&at<55)lanterns(g,i,at)
 const p=g.enemies.filter(e=>e.y>60&&e.y<315&&!e.dead)
 for(const e of p){
   if(type==='strong'&&i%8===4)fan(g,e,4,2.25,pi/2+e.side*.16,.23,jade)
   if(type==='kick')flower(g,e,11,i*.12,1.95,rose)
   if(type==='snare'&&g.part>=2&&e.side===(i%2?1:-1))
     fan(g,e,3,2.45,Math.atan2(g.player.y-e.y,g.player.x-e.x),.21,amber)
 }
 if(type==='sub'&&g.part<4){
   const x=i%2?116:444
   g.fire({x,y:58},pi/2+(i%2?-.14:.14),1.95,orb)
 }
}
function curtain(g,h){
 // A sinusoidal opening bounded by gold beads, with two smaller outer gaps.
 const center=280+64*Math.sin(h*.26)
 for(let i=0;i<14;i++){
   if(i===6||i===7)continue
   for(const s of [-1,1]){
     const x=center+s*(68+19*i)
     if(x>5&&x<555)g.fire({x,y:49},pi/2,3.55,!i?amber:(i+h)%4<2?lilac:rose)
   }
 }
}
export function cue(g,{type,i,at}){
 if(type==='section'){g.enter(i);return}
 if(type==='resolve'){g.clear();g.resolving=true;return}
 if(g.resolving)return
 if(type==='pulse'||type==='accent'){g.lastKick=at;return}
 if(type==='glint'){g.lastGlint=at;return}
 if(type==='bar'){g.bar=i;g.barAt=at}
 if(['strong','weak','half'].includes(type)){
   g.tick=i;g.beatAt=at
   if(type==='strong')g.lastStrong=at
 }
 if(g.track==='stage')return road(g,type,i,at)
 const part=g.part,p=position(at),s=i%2?1:-1
 const extra=!g.broken
 if(type==='warning'){g.warn=at;return}
 if(type==='charge'){g.charge=at;return}
 if(type==='aim'&&extra){
   g.aimAt=at
   g.angle=Math.atan2(g.player.y-p.y,g.player.x-p.x)
   return
 }
 if(part===5){
   if(type==='echo')flower(g,p,10,at,1.82,jade,.003)
   return
 }
 if(part===6){
   if(type==='final'){
     g.lastKick=at
     flower(g,p,36,0,2.55,amber,.003)
     for(const side of [-1,1])g.fire(p,pi/2+side*.47,2.4,orb)
   }
   if(['strong','weak','half'].includes(type)&&at<185.36)curtain(g,i-1016)
   return
 }
 if(type==='pluck'){
   for(const side of [-1,1])for(let k=0;k<5;k++)
     g.fire(p,pi/2+side*(.08+k*.205),1.95+.16*k,side>0?jade:lilac,side*.004*Math.sin(at))
   return
 }
 if(!part)return
 const suite=Math.floor((at-104.04)/11.36)%3
 if(type==='sub'){
   for(const side of [-1,1]){
     const a=.22+.19*Math.sin(at*.7)
     g.fire(p,pi/2+side*a,1.97,orb,side*.0012)
   }
   return
 }
 if(type==='kick'){
   const count=part===1?16:part===3?20:part===4?32:26
   flower(g,p,count,at*.36,2.14,part===3?lilac:rose,part===3?s*.006:0)
   if(part===4&&suite===2&&extra)flower(g,p,18,-at*.47,1.76,ice,-.004)
 }
 if(type==='snare'&&extra&&at>14){
   const aim=at-g.aimAt<.34?g.angle:Math.atan2(g.player.y-p.y,g.player.x-p.x)
   fan(g,p,part===1?5:7,2.65,aim,.155,amber)
 }
 if(type==='hat'&&part>=2&&part!==3&&g.tick%16<6){
   for(const side of [-1,1]){
     const x=280+side*207
     g.fire({x,y:96},pi/2+side*(.49+.16*Math.sin(4*at)),3.76,ice)
   }
 }
 if(part===1&&type==='strong')flower(g,p,12,at*.49,1.94,jade,.003)
 if(part===2&&type==='weak'){
   const side=i%4===2?1:-1
   fan(g,{x:280+side*175,y:90},5,2.95,pi/2+side*.44,.15,jade)
 }
 if(part===3||part===4){
   if(type==='strong'&&(part===3||suite!==2)){
     for(const side of [-1,1]){
       for(let j=0;j<5;j++){
         const a=pi/2+side*(.09+j*.19+.18*Math.sin(at*2))
         g.fire(p,a,2.1+.1*j,side===1?jade:lilac,side*.008*Math.sin(at*.7))
       }
     }
   }
   if(type==='bar'&&(part===3||suite===1)){
     for(let j=0;j<18;j++){
       const side=j%2?1:-1
       g.fire(p,j*tau/18+at*.6,1.55,ice,0,side*.42)
     }
   }
   if(part===4&&suite===0&&type==='half'&&i%4===1){
     for(const side of [-1,1]){
       fan(g,{x:280+side*167,y:85},4,2.57,pi/2+side*(.29+.19*Math.cos(at*3)),.16,lilac)
     }
   }
 }
}
