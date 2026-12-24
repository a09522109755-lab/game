import mio from '../assets/title.webp'

const portrait=new Image();portrait.src=mio
export const ready=portrait.decode()
const portraits={mio:portrait}
const tau=Math.PI*2
function petal(c,x,y,rotation,size){
 c.save();c.translate(x,y);c.rotate(rotation);c.scale(size,size)
 c.fillStyle='#ffbace';c.strokeStyle='#ff729b';c.lineWidth=.7
 c.beginPath();c.moveTo(0,7);c.bezierCurveTo(-6,0,-5,-5,-2,-7)
 c.lineTo(0,-5);c.lineTo(2,-7);c.bezierCurveTo(5,-5,6,0,0,7)
 c.fill();c.stroke();c.restore()
}
function banner(c,g,cast,profile,text){
 const age=cast.age/profile.intro
 const slide= Math.max(0,1-age/.29)**3-Math.max(0,(age-.70)/.30)**3
 c.save()
 c.globalAlpha=.98*Math.min(1,(cast.age+1)/6,(profile.intro-cast.age)/8)
 c.translate(slide*590,g.player.y>381?135:545)
 c.transform(1,-.105,0,1,0,0)
 c.beginPath();c.rect(0,0,560,151);c.clip()
 c.fillStyle='#28152e';c.fillRect(0,0,560,151)
 const im=portraits[profile.portrait]
 if(im){
   c.imageSmoothingEnabled=true
   c.drawImage(im,790,72,860,470,-29+age*20,-42,455,249)
 }
 const shade=c.createLinearGradient(115,0,550,0)
 shade.addColorStop(0,'#24082e00');shade.addColorStop(.51,'#44132cf7');shade.addColorStop(1,'#190e25')
 c.fillStyle=shade;c.fillRect(0,0,560,151)
 for(let i=0;i<14;i++)petal(c,(113*i+cast.age*3)%560,i*37%151,i+age,.35+i%2*.23)
 c.fillStyle='#ffdfa9';c.fillRect(0,1,560,2);c.fillRect(0,147,560,2)
 text(c,g.hero.name+'　・　必 殺',537,55,16,'#ffc899','right')
 text(c,profile.name,538,104,29,'#fff6dd','right')
 c.restore()
}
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
