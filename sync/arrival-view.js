import {entrance,arrivalDuration} from './arrival.js'
import {plucks} from './arrival-sound.js'
import {drawPose,hasPortrait} from './boss-art.js'
const tau=Math.PI*2
function ease(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
export function drawArrival(c,g,balls,text){
 const a=g.arrival,t=a.elapsed
 const lit=ease(t,1.05,3.4),leave=ease(t,5.3,arrivalDuration),visible=1-leave
 const hit=Math.max(0,...plucks.map(at=>t>=at?1-(t-at)*2.1:0))
 c.save()
 c.fillStyle='rgba(3,7,24,'+(.74*ease(t,0,1.6)*visible)+')';c.fillRect(0,0,560,800)
 if(t<1.6)for(const [i,b] of a.lights.entries()){
   const age=Math.max(0,t-(i%8)*.045),ball=balls[b.c]
   c.globalAlpha=1-ease(age,0,.5)
   c.drawImage(ball,b.x-ball.width/2,b.y-ball.height/2)
   c.globalAlpha=ease(age,0,.35)*(1-ease(age,.4,1.2))
   c.fillStyle='#ffcf95';c.fillRect(b.x+11*Math.sin(age*4+i),b.y-age*65,2,5)
 }
 c.globalAlpha=lit*visible
 const grad=c.createRadialGradient(280,300,30,280,300,340)
 grad.addColorStop(0,'#d3fff9');grad.addColorStop(.58,'#78cbcb33');grad.addColorStop(1,'#9b9bee00')
 c.fillStyle=grad;c.fillRect(0,0,560,660)
 c.strokeStyle='#efc588';c.lineWidth=1.4
 for(const r of [187,195,201+hit*22]){
   c.beginPath();c.arc(280,304,r+10*(1-lit),0,tau);c.stroke()
 }
 for(let i=0;i<72;i++){
   const a=i*2.4+t*.09,r=78+i*3.3
   c.fillStyle=i%3?'#f4deb4':'#f78985'
   c.fillRect(280+Math.sin(a)*r,308+Math.cos(a)*r-15*t,1+i%3,3)
 }
 c.globalAlpha=ease(t,.96,1.45)*visible
 for(let j=-1;j<=1;j++){
   c.beginPath()
   for(let u=0;u<=560;u+=3)
     c.lineTo(u,315+j*21-(u-280)*.36+hit*24*Math.sin(u*.034+t*31+j)*Math.sin(u*Math.PI/560))
   c.strokeStyle=j===0?'#fff3cd':'#d86165';c.lineWidth=j===0?1:2;c.stroke()
 }
 c.globalAlpha=ease(t,1.5,2.72)
 const size=hasPortrait()?465:344
 drawPose(c,'portrait',280,310+30*(1-lit)-170*leave-39*visible,size-(size-125)*leave,t,hit)
 c.globalAlpha=ease(t,2.55,3.35)*visible
 const bg=c.createLinearGradient(0,446,0,686)
 bg.addColorStop(0,'#06081700');bg.addColorStop(.52,'#08091ddd');bg.addColorStop(1,'#08091d00')
 c.fillStyle=bg;c.fillRect(0,446,560,240)
 text(c,'第 貳 關　◇　強 敵 登 場',280,527,17,'#ffca92')
 text(c,entrance.name||entrance.title,280,585,39)
 c.fillStyle='#e3b876';c.fillRect(101,607,358,1)
 c.globalAlpha=visible*.85
 text(c,'Enter  ／  空白鍵　略過',280,762,15,'#f0d6ab')
 c.restore()
}
