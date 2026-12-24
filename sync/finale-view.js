import {drawPose} from './boss-art.js'
import {spell,acts,finaleStart,boundaries} from './finale-score.js'
import {corridor} from './gates.js'
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=v=>1-(1-clamp(v))**3
const tau=Math.PI*2

// The old quiet passage is long enough to reveal the card before the downbeat.
export function announce(c,g,text){
 const left=finaleStart-g.clock,elapsed=2.84-left
 if(left<=0||elapsed<0||g.effects.ultimate?.age<g.hero.ultimate.intro)return
 const u=ease(elapsed/.46),fade=clamp(left/.38)
 const slot=g.player.y>380?154:525
 c.save()
 c.globalAlpha=u*fade
 c.translate(0,slot)
 const bg=c.createLinearGradient(0,-100,0,146)
 bg.addColorStop(0,'#10061900');bg.addColorStop(.34,'#14091afb')
 bg.addColorStop(.76,'#340d20f4');bg.addColorStop(1,'#0d061300')
 c.fillStyle=bg;c.fillRect(0,-100,560,246)
 for(let i=0;i<3;i++){
   c.strokeStyle=i===1?'#fbd7a1':'#ac364d';c.lineWidth=1
   c.beginPath();c.moveTo(0,104+i*6);c.lineTo(560,56+i*6);c.stroke()
 }
 c.translate(-155*(1-u),0)
 drawPose(c,'drop',104,53,275,g.clock,.24)
 c.translate(295*(1-u),0)
 text(c,'終 式    ◇    三 味 線 付 喪 神',364,-6,15,'#ffb985')
 text(c,spell,364,41,29,'#ffeed4')
 const beats=Math.ceil(left/.71)
 for(let k=0;k<4;k++){
   c.fillStyle=k<beats?'#ffe39f':'#6c3945'
   c.beginPath();c.arc(331+22*k,99,3.2,0,tau);c.fill()
 }
 c.restore()
}

export function actView(c,g,text){
 const dt=g.clock-g.actAt
 if(dt<1.4&&!g.effects.ultimate){
   c.save();c.globalAlpha=clamp((1.4-dt)*3)
   text(c,['壹　 爆 發','貳　 激 戰','參　 決 勝'][g.act],280,259,22,'#ffe1a6')
   c.restore()
 }
 const age=g.clock-g.laneAt
 if(g.difficulty.finale.reprise&&age>=.64)guide(c,g,age)
 if(age<0||age>1.62)return
 const x=corridor(g,g.lane),gap=g.difficulty.finale.halfGap
 c.save();c.translate(x,49)
 c.globalAlpha=clamp((1.62-age)*1.4)
 const v=c.createLinearGradient(0,0,0,168)
 v.addColorStop(0,'#ffe2a23d');v.addColorStop(1,'#ffdca000')
 c.fillStyle=v;c.fillRect(-gap,0,gap*2,168)
 c.lineWidth=2;c.strokeStyle='#ffdc90';c.shadowColor='#130916';c.shadowBlur=4
 for(const s of [-1,1]){
   c.beginPath();c.moveTo(s*gap,0);c.lineTo(s*gap,38);c.lineTo(s*(gap-9),30);c.stroke()
 }
 c.restore()
}
// Connect the gold edge notes, rather than painting the interior as safe.
// Dashes show the direction of notes about to cross at the player's height.
// Only project straight flight after all curvature and acceleration have ended.
function guide(c,g,age){
 const f=g.difficulty.finale,center=corridor(g,g.lane)
 const head=49+(age-.64)*60*f.speed
 const tail=head-(f.rows-1)*f.interval*60*f.speed
 if(tail>800)return
 c.save()
 c.strokeStyle='#ffdc90ad';c.lineWidth=1.6
 for(const side of [-1,1]){
   c.beginPath()
   for(let i=0;i<f.rows;i++){
     const y=head-i*f.interval*60*f.speed
     if(y<49)break
     c.lineTo(center+side*f.halfGap+12*Math.sin(.8*i),y)
   }
   c.stroke()
 }
 const y=g.player.y
 if(head+60*f.speed>=y&&tail<=y+40){
   c.setLineDash([5,4])
   c.strokeStyle='#fff3bf';c.lineWidth=1.6
   c.beginPath()
   for(let i=0;i<g.bullets.n;i++){
     const b=g.bullets.items[i]
     if(b.age<122||b.vy<=0||b.y>y)continue
     const ticks=(y-b.y)/b.vy
     if(ticks>48||Math.abs(b.x+ticks*b.vx-center)>f.halfGap-8)continue
     if(head+ticks*f.speed<y-24||tail+ticks*f.speed>y+24)continue
     const length=Math.min(21,ticks)
     if(length<6)continue
     c.moveTo(b.x+4*b.vx,b.y+4*b.vy)
     c.lineTo(b.x+length*b.vx,b.y+length*b.vy)
   }
   c.stroke()
 }
 c.restore()
}
export function phaseInfo(g){
 const next=g.act===2?boundaries.at(-1):boundaries[g.act+1]
 return {name:acts[g.act],left:Math.max(0,next+g.epoch-g.clock)}
}

export function fallingLights(c,g){
 const {elapsed,lights}=g.outro
 if(elapsed>1.68)return
 c.save()
 for(let j=0;j<lights.length;j++){
   const b=lights[j],age=Math.max(0,elapsed-(j%9)*.035),p=clamp(age/1.32)
   c.globalAlpha=1-p
   c.fillStyle=['#ffb3a9','#ffe28c','#94fff4','#e4beff','#dff4ff','#ffc27e','#ff9bb9','#8ce7ff','#caaaff'][b.c]
   const x=b.x+Math.sin(j*2.4+p*3)*19*p,y=b.y-p*(50+j%57)
   const r=(b.c===5?13:5)*(1-ease(age/.55))+1.2
   c.beginPath();c.arc(x,y,r,0,tau);c.fill()
   c.fillStyle='#fff6da'
   c.fillRect(x-.55,y-6*p,1.1,13*p)
 }
 c.restore()
}
