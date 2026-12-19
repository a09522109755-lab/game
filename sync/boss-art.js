import portrait from './portrait.png'
import pluck from './Pluck.png'
import drop from './Drop.png'
import defeat from './Defeat.png'
import battle from './shamisen-sprite.png'
import {motion,spriteSize} from './boss-motion.js'

// Full illustrations are confined to presentations. The practice override
// must not replace the battle sprite or invalidate its string anchors.
export const poses={portrait,idle:null,pluck,beat:null,drop,defeat}
let custom=false
const images={}
async function load(key,url){
 const im=new Image()
 im.src=url;await im.decode()
 images[key]=im
}
// Rasterize once at field resolution instead of filtering a large image
// for every flash and accent. Positions below use this centered 130 px grid.
const sprite=document.createElement('canvas')
sprite.width=sprite.height=spriteSize
// Cache a narrow rim behind dark hair and sleeves. Keep the original
// transparent pixels and the string anchors on the same 130 px grid.
const rim=document.createElement('canvas')
rim.width=rim.height=spriteSize+16
async function loadSprite(){
 const im=new Image();im.src=battle;await im.decode()
 const c=sprite.getContext('2d')
 c.imageSmoothingQuality='high'
 const draw=()=>{
   c.clearRect(0,0,spriteSize,spriteSize)
   c.drawImage(im,0,0,spriteSize,spriteSize)
   const r=rim.getContext('2d')
   r.clearRect(0,0,rim.width,rim.height)
   r.shadowBlur=4;r.shadowColor='#ffcf8f'
   r.drawImage(sprite,8,8)
   r.globalCompositeOperation='destination-out'
   r.shadowBlur=0;r.shadowColor='transparent'
   r.drawImage(sprite,8,8)
   r.globalCompositeOperation='source-over'
 }
 draw()
 sprite.addEventListener('contextrestored',draw)
 rim.addEventListener('contextrestored',draw)
}
export const ready=Promise.all([loadSprite(),
 ...Object.entries(poses).filter(([,url])=>url).map(([key,url])=>load(key,url))])
export async function usePortrait(file){
 if(!file)return
 const url=URL.createObjectURL(file)
 try{await load('portrait',url);custom=true}finally{URL.revokeObjectURL(url)}
}
export function drawPose(c,pose,x,y,w,t,impact=0){
 const im=custom?images.portrait:(images[pose]||images.portrait)
 c.save();c.translate(x,y+Math.sin(t*2)*w*.015);c.imageSmoothingEnabled=true
 c.rotate((pose==='defeat'?-.024:-.028)*impact)
 const scale=w/Math.max(im.naturalWidth,im.naturalHeight)
 const iw=im.naturalWidth*scale,ih=im.naturalHeight*scale
 if(pose==='drop')for(const s of [-1,1]){
   c.save();c.globalAlpha*=.22*impact;c.drawImage(im,-iw/2+s*w*.12*impact,-ih/2,iw,ih);c.restore()
 }
 c.drawImage(im,-iw/2,-ih/2,iw,ih)
 c.restore()
}
export function hasPortrait(){return !!images.portrait}

function aura(c,m){
 if(!m.bass&&!m.drop)return
 const r=72+13*(1-m.bass)
 const light=c.createRadialGradient(0,0,16,0,0,r)
 light.addColorStop(0,'#fc8a59');light.addColorStop(.62,'#af122d');light.addColorStop(1,'#6e061000')
 c.save()
 c.globalAlpha=Math.min(.88,m.bass*.78+m.drop*.66)
 c.fillStyle=light;c.fillRect(-r,-r,2*r,2*r)
 if(m.drop){
   c.globalAlpha=.78*m.drop;c.strokeStyle='#ffcb75';c.lineWidth=1.5
   c.rotate(1.7*(1-m.drop))
   for(let i=0;i<3;i++){
     c.rotate(2*Math.PI/3)
     c.beginPath();c.arc(0,0,63,0,1.38);c.stroke()
   }
 }
 c.restore()
}
function strings(c,m,t){
 // Bridge to headstock. Leave a gap around the fingers on the fretboard.
 c.save();c.globalAlpha=m.strike;c.lineWidth=.96
 c.shadowBlur=4;c.shadowColor='#ff344c'
 for(let i=-1;i<=1;i++){
   c.strokeStyle=i?'#ff9586':'#fff7d9'
   const o=i*1.12,swing=2.2*m.strike*Math.sin(t*69+i)
   c.beginPath();c.moveTo(-23+o,11+o)
   c.quadraticCurveTo(-3+swing+o,-10+swing+o,17+o,-32+o)
   c.moveTo(26+o,-42+o);c.lineTo(36+o,-55+o);c.stroke()
 }
 // The tip of the ivory bachi catches a short glint at the downstroke.
 c.translate(-19,5);c.strokeStyle='#fff1bf';c.lineWidth=1.4
 c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.moveTo(0,-6);c.lineTo(0,6);c.stroke()
 c.restore()
}
export function bossSprite(c,g,e){
 const m=motion(g),t=g.clock
 if(m.alpha>0){
   c.save()
   c.translate(Math.round(e.x)+m.x,Math.round(e.y)+m.y)
   aura(c,m)
   c.rotate(m.angle);c.imageSmoothingEnabled=false
   const half=spriteSize/2
   c.globalAlpha=m.alpha*.82
   c.drawImage(rim,-half-8,-half-8)
   c.globalAlpha=m.alpha
   c.drawImage(sprite,-half,-half)
   if(m.strike)strings(c,m,t)
   if(!g.defeated&&(m.kick||m.hit||m.drop||e.flash)){
     c.globalCompositeOperation='lighter'
     c.globalAlpha=Math.min(.55,m.hit*.55+m.kick*.27+m.drop*.18+(e.flash?.12:0))
     c.drawImage(sprite,-half,-half)
   }
   c.restore()
 }
 if(g.defeated){
   const dt=g.outro.elapsed,enter=1-Math.pow(1-Math.min(1,dt/.48),3)
   c.save();c.globalAlpha=enter*.38
   c.fillStyle='#09071b';c.fillRect(0,47,560,753)
   c.globalAlpha=enter*Math.min(1,Math.max(0,(g.outro.end-g.outro.at-dt)/1.3))
   drawPose(c,'defeat',e.x+(280-e.x)*enter,e.y+(320-e.y)*enter,125+319*enter,t,1-enter)
   c.restore()
 }
}
