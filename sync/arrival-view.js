import {entrance,arrivalDuration} from './arrival.js'
import {plucks} from './arrival-sound.js'
import {arrivalPortrait,drawArrivalIdle} from './boss-art.js'
import {position} from './patterns.js'

function ease(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}

// The parasol already meets the top and right edges of the original artwork.
// Fit the entire frame once, including after a local portrait preview.
let source,plate
function portraitPlate(){
 const image=arrivalPortrait()
 if(source===image)return plate
 source=image
 plate=document.createElement('canvas')
 plate.width=560;plate.height=800
 const c=plate.getContext('2d')
 const scale=Math.min(560/image.naturalWidth,750/image.naturalHeight)
 const w=image.naturalWidth*scale,h=image.naturalHeight*scale
 c.imageSmoothingQuality='high'
 c.drawImage(image,(560-w)/2,0,w,h)
 const shade=c.createLinearGradient(0,Math.min(475,h*.7),0,h)
 shade.addColorStop(0,'#09081500')
 shade.addColorStop(.6,'#090815ba')
 shade.addColorStop(1,'#090815')
 c.fillStyle=shade;c.fillRect(0,0,560,800)
 return plate
}

export function drawArrival(c,g,balls,text){
 const {elapsed:t,lights}=g.arrival
 const leave=ease(t,plucks.at(-1),arrivalDuration-.15)
 c.save()
 c.fillStyle='#070918'
 c.globalAlpha=.78*ease(t,0,plucks[0])*(1-ease(t,5.7,arrivalDuration))
 c.fillRect(0,0,560,800)
 if(t<1.2)for(const [i,b] of lights.entries()){
   const ball=balls[b.c]
   c.globalAlpha=1-ease(t-(i%8)*.04,0,.8)
   c.drawImage(ball,b.x-ball.width/2,b.y-ball.height/2)
 }

 // Stay still during the plucks. The name follows the gaze, then recedes first.
 c.globalAlpha=ease(t,.65,plucks[1]+.45)*(1-leave)
 if(c.globalAlpha>0)c.drawImage(portraitPlate(),0,0)
 c.globalAlpha=ease(t,2.5,plucks[2]+.35)*(1-ease(t,5,5.85))
 c.fillStyle='#b6936d'
 c.fillRect(80,588,84,1);c.fillRect(396,588,84,1)
 text(c,'第 貳 關　◇　強 敵 登 場',280,594,15,'#e5bf91')
 text(c,entrance.name||entrance.title,280,652,40,'#ffefce')
 c.globalAlpha=.8*(1-ease(t,5.3,6))
 text(c,'Enter  ／  空白鍵　略過',280,762,15,'#e0c4a4')

 // The battle starts at position(0) on the next source. No new playback clock.
 c.globalAlpha=ease(t,6,arrivalDuration)
 if(c.globalAlpha>0)drawArrivalIdle(c,position(0))
 c.restore()
}
