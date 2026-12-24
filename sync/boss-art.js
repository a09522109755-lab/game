import portrait from './umbrella.png'
import pluck from './Pluck.png'
import drop from './Drop.png'
import defeat from './Defeat.png'
import performanceArt from './shamisen-performance.png'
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
// Register the bridge, two finger occlusion points and pegbox in the
// same 130px coordinates as the poses. The sprite sheet has uneven gutters.
const frames={
 idle:{box:[0,0,1254,1254],strings:[42,76,82,33,91,23,101,10],pick:[46,70]},
 lift:{box:[15,0,600,600],strings:[50,69,89,27,95,20,104,10],pick:[45,29]},
 strike:{box:[640,0,600,600],strings:[50,69,89,27,95,20,104,10],pick:[53,66]},
 solo:{box:[0,604,630,650],strings:[64,73,89,32,95,24,100,13],pick:[38,5]},
 bow:{box:[618,604,630,650],strings:[54,65,76,43,84,33,94,15]}
}
function sheet(size){
 const im=document.createElement('canvas')
 im.width=im.height=size
 return im
}
// Small cyclic sleeve and hem cels are cached at load. The hand, bridge,
// face and gripping fingers stay on rigid painted keyframes. The loose outer
// edges move with a delayed wave, pinned where each seam meets the body.
function cloth(base,phase){
 const img=sheet(spriteSize),c=img.getContext('2d')
 c.imageSmoothingEnabled=false
 const wave=phase*Math.PI/8
 c.drawImage(base,0,0,130,46,0,0,130,46)
 for(let y=46;y<130;y+=2){
   const hem=Math.max(0,Math.min(1,(y-86)/36))
   const sway=Math.round(hem*(2.6*Math.sin(wave-y*.091)+1.4*Math.sin(wave*2-y*.05)))
   const drape=Math.sin(Math.PI*Math.min(1,(y-46)/61))
   const left=Math.round(drape*2.7*Math.sin(wave-y*.065))
   const right=Math.round(drape*3.4*Math.sin(wave+.8-y*.07))
   c.drawImage(base,0,y,28,2,sway+left,y,28-left,2)
   c.drawImage(base,28,y,72,2,28+sway,y,72,2)
   c.drawImage(base,100,y,30,2,100+sway,y,30+right,2)
 }
 return img
}
async function loadSprite(){
 const atlas=new Image(),idle=new Image()
 atlas.src=performanceArt;idle.src=battle
 await Promise.all([atlas.decode(),idle.decode()])
 for(const [key,f] of Object.entries(frames)){
   const base=sheet(spriteSize),c=base.getContext('2d')
   c.imageSmoothingQuality='high'
   c.drawImage(key==='idle'?idle:atlas,...f.box,0,0,130,130)
   const rim=sheet(146),r=rim.getContext('2d')
   r.shadowColor='#ffb769';r.shadowBlur=5
   r.drawImage(base,8,8)
   // Keep the rim separate from the solid figure and moving fabric.
   r.globalCompositeOperation='destination-out';r.shadowColor='transparent'
   r.drawImage(base,8,8)
   f.rim=rim
   f.cels=Array.from({length:16},(_,phase)=>cloth(base,phase))
 }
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
export function arrivalPortrait(){return images.portrait}
export function drawArrivalIdle(c,{x,y}){
 const half=spriteSize/2
 c.drawImage(frames.idle.rim,x-half-8,y-half-8)
 c.drawImage(frames.idle.cels[0],x-half,y-half)
}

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
function strings(c,m,t,frame){
 const [x,y,u,v,a,b,d,e]=frame.strings
 c.save();c.translate(-65,-65)
 c.globalAlpha=m.strike;c.lineWidth=.88
 c.shadowBlur=3;c.shadowColor='#ff344c'
 for(let i=-1;i<=1;i++){
   c.strokeStyle=i?'#ff9586':'#fff7d9'
   const o=i*1.18,w=2.7*m.strike*Math.sin(t*73+i)
   c.beginPath();c.moveTo(x+o,y+o)
   c.quadraticCurveTo((x+u)/2+w+o,(y+v)/2+w+o,u+o,v+o)
   c.moveTo(a+o,b+o);c.lineTo(d+o,e+o);c.stroke()
 }
 if(frame.pick){
   c.translate(...frame.pick);c.strokeStyle='#fff1bf';c.lineWidth=1.4
   c.beginPath();c.moveTo(-5,0);c.lineTo(5,0);c.moveTo(0,-5);c.lineTo(0,5);c.stroke()
 }
 c.restore()
}
export function bossSprite(c,g,e){
 const m=motion(g),t=g.clock
 if(m.alpha>0){
   c.save()
   c.translate(Math.round(e.x)+m.x,Math.round(e.y)+m.y)
   aura(c,m)
   c.imageSmoothingEnabled=false
   const frame=frames[m.pose],sprite=frame.cels[m.cloth]
   if(m.impact>.45&&g.accent.tier===2){
     const trail=frames[g.part===6?'solo':'lift'].cels[m.cloth]
     c.globalAlpha=.32*m.impact
     c.drawImage(trail,-65-15*(1-m.impact),-72)
   }
   const half=spriteSize/2
   c.globalAlpha=m.alpha*.82
   c.drawImage(frame.rim,-half-8,-half-8)
   c.globalAlpha=m.alpha
   c.drawImage(sprite,-half,-half)
   if(m.strike)strings(c,m,t,frame)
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
