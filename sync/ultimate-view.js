import {banner,petal} from '../src/skill-banner.js'
export {ready} from '../src/skill-banner.js'
const tau=Math.PI*2
function barrier(c,g,cast,profile){
 const p=g.player,t=g.clock
 c.save()
 const r=profile.range
 c.translate(p.x,p.y)
 c.globalAlpha=Math.min(1,cast.remaining/18)
 c.beginPath();c.arc(0,0,r,0,tau)
 c.fillStyle='#ff709813';c.fill()
 c.strokeStyle='#ffa5c5bc';c.lineWidth=1.5;c.stroke()
 for(let j=0;j<5;j++){
   c.rotate(tau/5)
   c.strokeStyle='#ffbad650';c.beginPath();c.ellipse(0,-r*.53,r*.3,r*.46,0,0,tau);c.stroke()
 }
 for(let i=0;i<profile.limit-cast.absorbed;i++){
   const a=i*tau/profile.limit+t*.94
   petal(c,r*Math.cos(a),r*Math.sin(a),a+t,.85)
 }
 c.restore()
}
function sakura(c,g,cast,profile){
 // Reflected petals can still be flying after the last interception.
 if(cast.absorbed<profile.limit)barrier(c,g,cast,profile)
 for(let i=0;i<cast.petals.n;i++){
   const b=cast.petals.items[i]
   const a=Math.atan2(b.vy,b.vx)+Math.PI/2
   c.save();c.globalAlpha=.38
   petal(c,b.x-b.vx,b.y-b.vy,a,.88)
   c.restore();petal(c,b.x,b.y,a,1.22)
 }
}
const banners={sakura:banner},fx={sakura}
export function ultimateView(c,g,text){
 const cast=g.effects.ultimate,profile=g.hero.ultimate
 if(!cast)return
 if(cast.age<profile.intro)banners[profile.cutin]?.(c,g,cast,profile,text)
 else fx[profile.vfx]?.(c,g,cast,profile)
}
