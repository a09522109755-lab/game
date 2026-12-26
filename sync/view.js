import {drawRush} from '../src/rush.js'
import {drawItems} from '../src/power-view.js'
import {sheets} from './instrument-assets.js'
import {loadSheets} from './instrument-art.js'
import {announce,actView,fallingLights,phaseInfo} from './finale-view.js'
import {resonance,telegraph,stageImpulse} from './resonance.js'
import {balance} from './difficulty.js'
import {createViews} from '../src/characters/views.js'
import {bossSprite,ready as artReady} from './boss-art.js'
import {ultimateView,ready as heroReady} from './ultimate-view.js'
import {drawArrival} from './arrival-view.js'
import {makeInstruments} from './instrument-view.js'
import grove from './bamboo.webp'

const W=560,H=800,tau=2*Math.PI
const load=url=>{const im=new Image();im.src=url;return im}
const bg=load(grove)
const roadArt={}
export const ready=Promise.all([artReady,heroReady,bg.decode(),loadSheets(sheets).then(s=>Object.assign(roadArt,s))])
function stamp(w,h,draw){
 const out=document.createElement('canvas')
 out.width=w;out.height=h
 const c=out.getContext('2d')
 c.translate(w/2,h/2);draw(c)
 return out
}
function glow(c,r,stops){
 const g=c.createRadialGradient(0,0,0,0,0,r)
 for(const [at,col] of stops)g.addColorStop(at,col)
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
}
function circle(c,x,y,r,stroke,width=1){
 c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
}
function sprite(c,im,x,y,w,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(im,-w/2,-w/2,w,w);c.restore()
}
const instrument=makeInstruments(stamp,roadArt)
const views=createViews({stamp,glow,circle,sprite,W,H})
const colors=['#ff2559','#ffa930','#18e5bd','#b46bff','#78d2ff','#ff3754','#ff5282','#61ddff','#af94ff']
const balls=colors.map((col,i)=>{
 const r=i===5?29:i===4?10:13
 return stamp(r*2,r*2,c=>{
   glow(c,r,[[0,'#fffde6'],[.19,'#fffbea'],[.34,col],[.48,col],[.52,'#ffffed'],[.58,'#1b082f'],[.64,col+'9a'],[1,col+'00']])
   if(i===5)circle(c,0,0,18,'#ffdf87',1.5)
 })
})
// Slim jewel notes leave negative space between adjacent string runs.
// Cache 24 bearings so a dense solo never needs hundreds of canvas rotations.
const notes=colors.slice(6).map(col=>Array.from({length:24},(_,j)=>stamp(20,20,c=>{
 c.rotate(j*tau/24)
 c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-1,-6.6,5,0)
 c.quadraticCurveTo(-1,6.6,-8,0);c.closePath()
 c.strokeStyle='#120a28';c.lineWidth=3;c.stroke()
 c.fillStyle=col;c.fill();c.strokeStyle=col;c.lineWidth=1.2;c.stroke()
 c.fillStyle='#fff6e7';c.beginPath();c.ellipse(.3,0,3.1,1.45,0,0,tau);c.fill()
})))
const gold=stamp(310,310,c=>glow(c,155,[[0,'#ff6949a8'],[.55,'#f94f4b42'],[1,'#fb284900']]))
const dark=stamp(W,H,c=>{
 c.imageSmoothingEnabled=true
 const g=c.createLinearGradient(0,-400,0,400)
 g.addColorStop(0,'#06051bc7');g.addColorStop(.32,'#09051d45');g.addColorStop(1,'#00101d33')
 c.fillStyle=g;c.fillRect(-280,-400,W,H)
})
function text(c,s,x,y,size,color='#fff0ca',align='center'){
 c.save();c.shadowColor='#09041b';c.shadowBlur=6;c.fillStyle=color
 c.font='bold '+size+'px "Noto Serif CJK TC","PMingLiU",serif'
 c.textAlign=align;c.fillText(s,x,y);c.restore()
}
function seal(c,e,t,pulse){
 c.save();c.translate(e.x,e.y);c.rotate(t*.2)
 c.globalAlpha=.65+.35*pulse
 c.drawImage(gold,-155,-155)
 const r=70+pulse*13
 circle(c,0,0,r,'#ffce78b0',1.2)
 circle(c,0,0,r-4,'#f99a8288')
 for(let i=0;i<12;i++){
   c.rotate(tau/12)
   c.beginPath();c.moveTo(0,-r-9);c.lineTo(-3,-r);c.lineTo(0,-r+10);c.lineTo(3,-r);c.closePath()
   c.fillStyle=i%3===0?'#ffe5a6':'#ff9577';c.fill()
   c.beginPath();c.ellipse(0,-r*.57,12,r*.4,0,0,tau);c.strokeStyle='#ffb9757d';c.stroke()
 }
 c.restore()
}
function ghostWarning(c,b){
 const a=Math.atan2(b.vy,b.vx)+b.turn
 c.save();c.translate(b.x,b.y);c.rotate(a)
 c.strokeStyle='#ffe59d';c.lineWidth=1.6
 c.beginPath();c.moveTo(9,-3);c.lineTo(15,0);c.lineTo(9,3);c.stroke();c.restore()
}
function drawNotes(c,g,behind){
 const boss=g.boss,split=boss&&!g.defeated&&g.player.y>290
 if(behind&&!split)return
 for(let i=0;i<g.bullets.n;i++){
   const b=g.bullets.items[i]
   // Preserve the face and fingerwork during a burst. When the player
   // approaches, the entire bullet field returns to the foreground.
   const near=!!split&&Math.abs(b.x-boss.x)<72&&Math.abs(b.y-boss.y)<72
   if(near!==behind)continue
   const im=b.c<6?balls[b.c]:notes[b.c-6][(24+Math.round(Math.atan2(b.vy,b.vx)*24/tau))%24]
   if(b.age<=balance.harmlessFrames){
     // Avoid an opaque stack of newborn orbs over the instrument.
     // All damaging bullets still render at full opacity above the boss.
     const atBoss=g.boss&&Math.hypot(b.x-g.boss.x,b.y-g.boss.y)<42
     c.globalAlpha=atBoss?.1+.86*(b.age/balance.harmlessFrames)**2:.28+b.age*.044
   }
   if(b.turnAt&&b.age<b.turnAt&&b.turnAt-b.age<=24)ghostWarning(c,b)
   c.drawImage(im,Math.round(b.x)-im.width/2,Math.round(b.y)-im.height/2)
   if(b.age<=balance.harmlessFrames)c.globalAlpha=1
 }
}
let image
export function draw(c,g){
 const view=views.get(g.hero.assets),p=g.player,t=g.clock+(g.arrival?.elapsed||0)
 if(!image&&bg.naturalWidth)image=stamp(560,824,z=>z.drawImage(bg,-280,-412,560,824))
 const pulse=Math.max(0,1-(t-g.lastKick)*3.8)**2
 const beat=Math.max(0,1-(t-g.lastStrong)*3.5)
 const hat=Math.max(0,1-(t-g.lastGlint)*9)
 c.save()
 c.imageSmoothingEnabled=false
 const age=t-g.accentAt
 const shock=!g.defeated&&age<.16&&g.accent?.tier===2?Math.sin(age*126)*2*(1-age/.16):0
 if(image)c.drawImage(image,0,Math.round(-12-10*Math.cos(t*.19)+shock))
 c.drawImage(dark,0,0)
 if(pulse>0||g.part===6){
   c.fillStyle='rgba(235,60,64,'+(.085*pulse+(g.part===6?.11:0))+')'
   c.fillRect(0,0,W,H)
 }
 for(let j=0;j<43;j++){
   const x=(91*j+25*Math.sin(t+j)+560)%560,y=(810+j*131-(t*(12+j%19))%810)%810
   c.fillStyle=j%3?'#ffde94':'#77ffe3'
   c.globalAlpha=.29+.2*Math.sin(t*3+j)+hat*.32
   c.fillRect(x,y,2,j%3?2:5)
 }
 c.globalAlpha=1
 if(g.arrival){
   view.body(c,g);drawArrival(c,g,balls,text);c.restore();return
 }
 if(g.boss&&!g.defeated){
   if(!g.broken)seal(c,g.boss,t,pulse)
   for(const x of [73,487]){
     const r=5+beat*4
     circle(c,x,96,r,'#83e7ed80',1.4)
     circle(c,x,96,r+3,'#b4efff45')
   }
 }
 if(g.mist){
   const age=t-g.mist.at
   c.save()
   c.globalAlpha=Math.max(0,1-age/1.45)
   c.translate(0,-age*24)
   if(age<1.45)for(const e of g.mist.actors)instrument(c,g,e)
   c.fillStyle='#d8fff5'
   if(age<1)for(const b of g.mist.lights)c.fillRect(b.x,b.y-age*42,2,5)
   c.restore()
   c.fillStyle='rgba(174,221,228,'+(.19*Math.sin(Math.min(1,age/3.5)*Math.PI))+')'
   c.fillRect(0,47,560,753)
 }
 stageImpulse(c,g,t)
 resonance(c,g)
 if(!g.defeated)telegraph(c,g,circle)
 view.projectiles(c,g)
 drawItems(c,g)
 drawRush(c,g)
 drawNotes(c,g,true)
 for(const e of g.enemies){
   if(e.kind===2){bossSprite(c,g,e);continue}
   instrument(c,g,e)
 }
 if(g.outro)fallingLights(c,g)
 view.body(c,g)
 for(let i=0;i<g.sparks.n;i++){
   const b=g.sparks.items[i];c.globalAlpha=1-b.age/24;c.fillStyle=colors[b.c];c.fillRect(b.x,b.y,2,4)
 }
 c.globalAlpha=1
 if(g.part===6&&!g.defeated)actView(c,g,text)
 if(g.boss&&g.part===5)announce(c,g,text)
 ultimateView(c,g,text)
 c.globalAlpha=1
 drawNotes(c,g,false)
 if(p.focus){
   circle(c,p.x,p.y,g.hero.graze,'#fff6be73')
   circle(c,p.x,p.y,4.5,'#10051d',5);circle(c,p.x,p.y,4,'white',2.7);circle(c,p.x,p.y,1.25,'#ff183c',2.5)
 }
 const start=g.song.parts[g.part],end=g.song.parts[g.part+1]?.[0]??g.song.duration
 c.fillStyle='#060c19db';c.fillRect(0,0,W,47)
 text(c,start[1],14,25,17,'#ffe1ac','left')
 if(g.boss){
   const e=g.boss
   const phase=g.act>=0?phaseInfo(g):null
   const seconds=phase?phase.left:end-t
   const status=g.defeated?'終式擊破  ✦  殘響':
     (phase?phase.name+'　':'')+(g.broken?'破防  ✦  ':e.hp+' / '+e.max+'　')+Math.max(0,seconds).toFixed(1)+' s'
   text(c,status,546,25,16,g.broken?'#89ffce':'#ffeeca','right')
   c.fillStyle='#50354b';c.fillRect(14,34,532,5)
   c.fillStyle=g.broken?'#8ee8c7':'#ff7890';c.fillRect(14,34,532*e.hp/e.max,5)
   if(!g.defeated)text(c,'▲',e.x,797,12,'#ffc582')
 }else text(c,'竹林道中　・　擊破 '+g.kills,546,25,16,'#9fefdc','right')
 if(g.defeated){
   text(c,'終 式 擊 破',280,581,31,'#ffda90')
   text(c,'✦　樂 章 落 幕　✦',280,619,17)
 }else if(g.part===6||t-g.warn<2.84){
   // The final act and its announcement are drawn behind the bullets.
 }else if(t-g.breakAt<1.25&&g.broken){
   c.globalAlpha=Math.min(1,(1.25-t+g.breakAt)*3)
   text(c,'擊 破　+ 6,000'+(g.earnedUltimate?'　◆ 必殺 +1':'')+(g.restored?'　♥ 生命 +1':''),280,250-(t-g.breakAt)*18,18,'#ffda80')
 }else if(g.mist){
   c.globalAlpha=Math.min(1,(t-g.mist.at)*3,Math.max(0,(60-t)*2))
   text(c,'霧　散',280,269,26,'#cbf9ed')
   text(c,'道中回收　P '+g.harvest.picked+(g.harvest.bonus?'　滿級加分 +'+g.harvest.bonus:''),280,310,17)
 }else if(g.upgrade>0){
   text(c,'火 力 提 升　Lv. '+g.level,280,240,20,'#92ffde')
 }else if(!g.boss&&t>=47.585&&t<48.75&&!g.effects.ultimate){
   text(c,'群 妖 合 奏',280,77,20,'#ffe8a5')
 }else if(t-start[0]<1.55&&!g.effects.ultimate){
   c.globalAlpha=Math.min(1,(1.55-t+start[0])*3)
   text(c,start[1],280,270,27)
 }
 c.restore()
}
