import portrait from './portrait.png'
import pluck from './Pluck.png'
import drop from './Drop.png'
import defeat from './Defeat.png'
export const poses={portrait,idle:null,pluck,beat:null,drop,defeat}
let custom=false
const images={}
async function load(key,url){
 const im=new Image()
 im.src=url;await im.decode()
 images[key]=im
}
export const ready=Promise.all(Object.entries(poses).filter(([,url])=>url).map(([key,url])=>load(key,url)))
export async function usePortrait(file){
 if(!file)return
 const url=URL.createObjectURL(file)
 try{await load('portrait',url);custom=true}finally{URL.revokeObjectURL(url)}
}
function line(c,x,y,u,v,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
// Non-character stand-in. Three strings, three pegs and a wide triangular bachi.
function instrument(c,vibration,t){
 c.save();c.rotate(.39)
 c.lineJoin='round'
 c.fillStyle='#40212b';c.strokeStyle='#dba462';c.lineWidth=1.4
 c.beginPath();c.roundRect(-23,10,46,42,10);c.fill();c.stroke()
 c.fillStyle='#ffe1b8';c.beginPath();c.roundRect(-20,12,40,36,9);c.fill()
 c.fillStyle='#b0363e';c.fillRect(-21,14,42,7)
 line(c,0,-54,0,19,'#d79e69',8);line(c,0,-54,0,19,'#331425',6)
 line(c,0,-65,0,-48,'#752334',11)
 for(let i=0;i<3;i++){
   const side=i%2?-1:1,y=-64+i*6
   line(c,0,y,side*13,y,'#f8c986',2)
   line(c,side*9,y,side*16,y,'#a87550',4)
 }
 line(c,-10,38,10,38,'#402335',2.8)
 line(c,-6,51,6,51,'#9c2731',6)
 for(let i=-1;i<=1;i++){
   const x=i*2.2
   c.beginPath();c.moveTo(x,-55)
   c.quadraticCurveTo(x+vibration*Math.sin(65*t+i)*4,0,x,38)
   c.lineTo(x,50);c.strokeStyle=i?'#fbd98c':'#fffcec';c.lineWidth=.85;c.stroke()
 }
 c.translate(20+vibration*4,26-vibration*6)
 c.rotate(.85+vibration*.38)
 c.fillStyle='#ffe8cd';c.strokeStyle='#925737';c.lineWidth=1
 c.beginPath();c.moveTo(-3,-19);c.lineTo(3,-19);c.lineTo(3,-2)
 c.lineTo(15,13);c.lineTo(-15,13);c.lineTo(-3,-2);c.closePath();c.fill();c.stroke()
 c.restore()
}
export function drawPose(c,pose,x,y,w,t,impact=0){
 const im=custom?images.portrait:(images[pose]||images.portrait||images.idle)
 c.save();c.translate(x,y+Math.sin(t*2)*w*.015);c.imageSmoothingEnabled=true
 if(pose==='defeat')c.rotate(-.024*impact)
 else c.rotate(-.028*impact)
 if(im){
   const scale=w/Math.max(im.naturalWidth,im.naturalHeight)
   const iw=im.naturalWidth*scale,ih=im.naturalHeight*scale
   if(pose==='drop')for(const s of [-1,1]){
     c.save();c.globalAlpha*=.22*impact;c.drawImage(im,-iw/2+s*w*.12*impact,-ih/2,iw,ih);c.restore()
   }
   c.drawImage(im,-iw/2,-ih/2,iw,ih)
 }else{
   c.scale(w/133,w/133)
   instrument(c,impact,t)
 }
 c.restore()
}
// Rendering follows the existing musical cues; no timers or combat state changes.
export function bossSprite(c,g,e,t){
 if(g.defeated){
   // Hold the last bow in the cleared field while the unedited coda rings out.
   const dt=g.outro.elapsed,enter=1-Math.pow(1-Math.min(1,dt/.48),3)
   c.save()
   c.globalAlpha=enter*.38
   c.fillStyle='#09071b';c.fillRect(0,47,560,753)
   c.globalAlpha=1-.75*Math.min(1,Math.max(0,(dt-3.1)/1.35))
   drawPose(c,'defeat',e.x+(280-e.x)*enter,e.y+(320-e.y)*enter,125+319*enter,t,1-enter)
   c.restore()
   return
 }
 const note=Math.max(0,1-(t-g.pluck)/.48)
 const beat=Math.max(0,1-(t-g.lastStrong)/.26)
 const drop=Math.max(0,1-(t-g.dropAt)/.82)
 const impact=Math.max(note,beat*.68,drop)
 const pose=drop?'drop':note?'pluck':g.part===6?(beat?'pluck':'drop'):beat?'beat':'idle'
 const w=125+impact*8
 c.save()
 drawPose(c,pose,e.x,e.y,w,t,impact)
 if(e.flash){
   c.globalCompositeOperation='lighter';c.globalAlpha=.23
   drawPose(c,pose,e.x,e.y,w,t,impact)
 }
 c.restore()
}
export function hasPortrait(){return !!(images.portrait||images.idle)}
