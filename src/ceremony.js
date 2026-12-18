import veilUrl from '../assets/veil.webp'
import trueUrl from '../assets/yugiri.webp'
import {doubleX,tau} from './patterns.js'
import {downbeat,returnFrame} from './ritual.js'
const veil=new Image(),portrait=new Image()
veil.src=veilUrl;portrait.src=trueUrl
const smooth=(a,b,t)=>{
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
function wash(c,color,alpha){
 c.save();c.globalAlpha*=alpha;c.fillStyle=color;c.fillRect(0,0,560,800);c.restore()
}
function halo(c,x,y,r,col){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
}
// Fracture runs from the brow through the eye and forks at the cheek.
const seam=[[0,-50],[-6,-34],[5,-23],[1,-14],[13,-4],[6,3],[11,13],[2,23],[3,34],[-4,40],[0,50]]
function cracks(c,amount,width=1){
 c.save()
 c.strokeStyle='#47162a';c.lineWidth=width;c.lineJoin='round'
 for(const points of [seam,[[1,-14],[-9,-8],[-14,-10],[-25,0],[-37,-5]],[[11,13],[17,8],[24,10],[31,5]]]){
   const count=(points.length-1)*amount
   c.beginPath();c.moveTo(...points[0])
   for(let i=0;i<count;i++){
     const [x,y]=points[i],[u,v]=points[i+1],f=Math.min(1,count-i)
     c.lineTo(x+(u-x)*f,y+(v-y)*f)
   }
   c.stroke()
 }
 c.restore()
}
export function bridePortrait(c,phase){
 if(!veil.naturalWidth)return
 c.drawImage(veil,0,0,353,353)
 if(phase===2){
   c.save();c.translate(176,164);c.scale(1.04,1.04);cracks(c,.27,1.25);c.restore()
 }
}
function flame(c,x,y,t,scale){
 c.save();c.translate(x,y);c.scale(scale,scale)
 halo(c,0,0,23,'#80ccff80')
 const bend=7*Math.sin(t*.09)
 c.fillStyle='#7dcbf5a0';c.beginPath()
 c.moveTo(bend,-23);c.bezierCurveTo(bend+3,-12,12,-5,6,4)
 c.bezierCurveTo(0,13,-12,4,-6,-6);c.quadraticCurveTo(-2,-11,bend,-23);c.fill()
 c.fillStyle='#e6faff';c.beginPath();c.moveTo(0,-9)
 c.bezierCurveTo(10,9,-9,9,0,-9);c.fill()
 c.restore()
}
export function drawBride(c,e,img,t){
 const x=Math.round(e.x),y=Math.round(e.y),power=1-e.hp/e.max
 c.save()
 if(e.phase>0){
   const rise=smooth(40,230,e.age)
   for(const s of [-1,1]){
     const ghost=doubleX(e,s)
     if(e.phase===1){
       c.globalAlpha=rise*(.16+.11*Math.cos((e.age-170)*tau/124))
       c.drawImage(img,Math.round(ghost)-43,y-64,86,129)
     }
     c.globalAlpha=rise*.8
     flame(c,e.phase===1?ghost:x+s*151,y+Math.sin(t*.04+s)*7,t,1.03)
     for(let i=0;i<=e.phase;i++){
       c.globalAlpha=.84*smooth(0,1,rise*(e.phase+1)-i)
       flame(c,x+s*(47+13*i+6*Math.sin(t*.027+i)),y+37-i*23+9*Math.cos(t*.048+s+i),t+i*10,.65)
     }
   }
 }
 c.globalAlpha=1
 if(e.phase===2){
   halo(c,x,y,98,'#a92152aa')
   c.strokeStyle='#e9a6bb60';c.lineWidth=1
   c.beginPath();c.ellipse(x,y,88+power*16,33+6*Math.sin(t*.04),.19*Math.sin(t*.018),0,tau);c.stroke()
 }
 // The hood stays still. The free hem and the sleeve hems lag the breeze.
 c.translate(x,y-64)
 c.drawImage(img,0,0,132,60,-43,0,86,39)
 for(let i=60;i<198;i+=3){
   const drift=(i-60)/138*(Math.sin(t*.037-i*.045)*2.4+Math.sin(t*.021)*1.8)
   const sy=Math.round(i*129/198),ey=Math.round((i+3)*129/198)
   c.drawImage(img,0,i,132,3,Math.round(-43+drift),sy,86,ey-sy)
 }
 if(e.phase===2){
   c.translate(0,27)
   c.scale(.21,.21)
   cracks(c,.27+.73*power,4.4)
 }
 c.restore()
}
function moon(c,t){
 c.save();c.globalAlpha*=smooth(145,223,t)
 const y=328-30*smooth(172,298,t)
 halo(c,280,y,400,'#afd7ffcd')
 const grad=c.createLinearGradient(0,y-204,0,y+204)
 grad.addColorStop(0,'#fffbdf');grad.addColorStop(1,'#9896b9')
 c.fillStyle=grad;c.beginPath();c.arc(280,y,204,0,tau);c.fill();c.clip()
 for(let i=0;i<52;i++){
   const a=i*2.39996,d=Math.sqrt(i/52)*206
   halo(c,280+Math.sin(a)*d,y+Math.cos(a)*d,24+(i*37)%75,'#6f779a25')
 }
 c.restore()
}
function tails(c,t){
 c.save()
 c.translate(280,424)
 const spread=smooth(153,234,t)
 for(let j=4;j>=0;j--){
   for(const side of j?[1,-1]:[1]){
     c.save()
     const turn=side*(j*.385*spread+.018*Math.sin(t*.036+j))
     c.rotate(turn)
     const len=(355-26*j)*smooth(151+j*4,211+j*5,t)
     const sway=side*(16+Math.sin(t*.048+j)*9)
     c.beginPath();c.moveTo(-13,9)
     c.bezierCurveTo(22,-len*.29,-110,-len*.73,sway,-len)
     c.bezierCurveTo(sway-23,-len*.76,96,-len*.73,30,-len*.29)
     c.quadraticCurveTo(11,-len*.15,14,6);c.closePath()
     c.fillStyle='#100c22';c.fill()
     c.strokeStyle='rgba(255,218,158,'+(.1+.75*smooth(206,250,t))+')';c.lineWidth=1.5;c.stroke()
     c.restore()
   }
 }
 c.restore()
}
function fracture(c,t){
 const split=smooth(111,153,t)
 c.save()
 c.translate(280,326+split*77)
 c.globalAlpha*=smooth(28,66,t)*(1-smooth(116,155,t))
 for(const sign of [-1,1]){
   c.save();c.translate(sign*34*split,0);c.rotate(sign*split*.16)
   c.beginPath();c.moveTo(0,-400)
   for(let [x,y] of seam)c.lineTo(x*1.54,y*1.54)
   c.lineTo(0,400);c.lineTo(sign*350,400);c.lineTo(sign*350,-400);c.closePath()
   c.clip()
   c.drawImage(veil,-252,-235,504,504)
   c.scale(1.54,1.54);cracks(c,.68+.32*smooth(66,112,t),1.65)
   c.restore()
 }
 const shadow=c.createLinearGradient(0,26,0,269)
 shadow.addColorStop(0,'#09081700');shadow.addColorStop(1,'#090817')
 c.fillStyle=shadow;c.fillRect(-280,26,560,322)
 c.restore()
}
function caption(c,str,y,size,color){
 c.font='bold '+size+'px "Noto Serif CJK TC",serif'
 c.textAlign='center';c.fillStyle=color;c.shadowColor='#060414';c.shadowBlur=10
 c.fillText(str,280,y);c.shadowBlur=0
}
export function reveal(c,g,orbs,bride,fox){
 const {frame:t,lights,x,y}=g.reveal
 c.save();c.imageSmoothingEnabled=true
 if(t<64){
   c.globalAlpha=1-smooth(14,62,t)
   c.drawImage(bride,x-43,y-64,86,129)
 }
 c.globalAlpha=1
 wash(c,'#090817',smooth(0,58,t))
 if(t<73)for(let i=0;i<lights.length;i++){
   const b=lights[i],age=Math.max(0,t-i%17)
   c.globalAlpha=1-smooth(0,25,age)
   c.drawImage(orbs[b.c],b.x-12,b.y-12)
   c.globalAlpha=smooth(0,15,age)*(1-smooth(20,55,age))
   c.fillStyle='#ffebbc';c.fillRect(b.x+9*Math.sin(age*.05+i),b.y-age*.91,2,4)
 }
 c.globalAlpha=1
 if(t<156&&veil.naturalWidth)fracture(c,t)
 if(t>=145){
   moon(c,t)
   if(t>153&&t<300){
     c.globalAlpha=1-smooth(236,289,t)
     tails(c,t)
     c.globalAlpha*=smooth(209,244,t)
     c.drawImage(fox,174,291,212,212)
   }
   c.globalAlpha=1
   wash(c,'#e8f3ff',.24*smooth(224,248,t)*(1-smooth(248,275,t)))
 }
 if(t>=246&&portrait.naturalWidth){
   const amount=smooth(246,285,t)
   c.globalAlpha=amount
   c.drawImage(portrait,0,97+23*(1-amount),560,560)
   const shade=c.createLinearGradient(0,434,0,675)
   shade.addColorStop(0,'#0d071b00');shade.addColorStop(1,'#0d071b')
   c.fillStyle=shade;c.fillRect(0,434,560,241)
   c.fillStyle='#0d071b';c.fillRect(0,675,560,125)
   c.globalAlpha=smooth(271,297,t)
   caption(c,'九 尾 狐　・　夕 霧',564,24,'#ffdea8')
   c.globalAlpha=smooth(downbeat,downbeat+15,t)
   const len=183*c.globalAlpha
   c.fillStyle='#b78b58';c.fillRect(280-len,590,2*len,1)
   caption(c,g.stage.spells.at(-1).name,650,40,'#fff0d1')
 }
 c.globalAlpha=1
 wash(c,'#090817',smooth(returnFrame-22,returnFrame,t))
 c.restore()
}
