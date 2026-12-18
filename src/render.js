import {cutin,victory} from './cutins.js'
import {W,H} from './battle.js'
import {returnFrame,releaseFrames} from './ritual.js'
import {tau} from './patterns.js'
import bg from '../assets/shrine.webp'
import {createViews} from './characters/views.js'
import fox from '../assets/unbound.png'
import bride from '../assets/bride.png'
import {drawBride,reveal} from './ceremony.js'
import lamp from '../assets/unit2.png'
import spirit from '../assets/unit3.png'
import parasol from '../assets/spirit0.png'
import crane from '../assets/spirit1.png'
import oni from '../assets/spirit2.png'
const art=[bg,null,fox,lamp,spirit,parasol,crane,oni,bride].map(url=>{
 if(!url)return null
 const im=new Image()
 im.src=url
 return im
})
const colors=['#ff2260','#ffc038','#38eaff','#d083ff','#b6d4ee','#b51939','#dda849','#713699']
function stamp(w,h,paint){
 let s=document.createElement('canvas');s.width=w;s.height=h
 let c=s.getContext('2d');c.translate(w/2,h/2);paint(c);return s
}
function glow(c,r,list){
 let grad=c.createRadialGradient(0,0,0,0,0,r)
 list.forEach(([pos,col])=>grad.addColorStop(pos,col))
 c.fillStyle=grad;c.fillRect(-r,-r,r*2,r*2)
}
const orbs=colors.map((col,i)=>stamp(24,24,c=>glow(c,12,i>=5?
 [[0,'#fff6cf'],[.16,'#fff6cf'],[.29,col],[.44,col],[.49,'#fff6e6'],[.54,'#180921'],[.59,col+'9a'],[1,col+'00']]:
 [[0,'white'],[.22,'white'],[.41,col],[.46,'#fff'],[.51,col],[.57,'#1c0d30'],[.61,col+'76'],[1,col+'00']])))
const powerIcons=[0,1].map((v,i)=>stamp(38,38,c=>{
 let s=i?12:10
 c.shadowBlur=6;c.shadowColor='#ff6489'
 c.fillStyle='#450c2d';c.fillRect(-s-2,-s-2,2*s+4,2*s+4)
 c.fillStyle=i?'#ffcf68':'#fff3dc';c.fillRect(-s,-s,2*s,2*s)
 c.shadowBlur=0;c.fillStyle=i?'#a64218':'#bc1244';c.fillRect(2-s,2-s,2*s-4,2*s-4)
 c.fillStyle='white';c.textAlign='center';c.font='bold '+(s+5)+'px Georgia';c.fillText('P',0,5)
}))
const aura=stamp(180,180,c=>glow(c,90,[[0,'#ff897aaa'],[1,'#ad257500']]))
function circle(c,x,y,r,color,width=1){
 c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function label(c,str,x,y,size,col='#fff2d7',align='center'){
 c.save();c.textAlign=align;c.font='bold '+size+'px "Noto Serif CJK TC",serif'
 c.fillStyle=col;c.shadowColor='#090625';c.shadowBlur=6;c.fillText(str,x,y);c.restore()
}
let landscape
function scenery(c,t){
 if(!landscape&&art[0].naturalWidth){
   landscape=stamp(W,896,ctx=>{
     ctx.imageSmoothingEnabled=false
     ctx.drawImage(art[0],-280,-448,W,896)
     ctx.fillStyle='#08092060';ctx.fillRect(-280,-448,W,896)
   })
 }
 if(landscape)c.drawImage(landscape,0,Math.max(0,Math.round(96-t*.056)),W,H,0,0,W,H)
 for(let i=0;i<64;i++){
   let x=(i*317+40*Math.sin(t*.015+i))%W,y=(i*139+t*(.46+i%4*.36))%840-20
   c.fillStyle=i%3?'#ffabba90':'#ffda8fbb'
   c.beginPath();c.ellipse(x,y,1+i%4,1.45,i+t*.045,0,tau);c.fill()
 }
}
function sprite(c,img,x,y,w,tilt=0){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(tilt)
 c.drawImage(img,-w/2,-w/2,w,w);c.restore()
}
const views=createViews({stamp,glow,circle,sprite,W,H})
export function render(c,g){
 const view=views.get(g.hero.assets)
 let t=g.time,p=g.player
 c.save();c.imageSmoothingEnabled=false
 scenery(c,t)
 if(g.reveal&&g.reveal.frame<returnFrame){
   if(g.reveal.frame<58){
     view.body(c,g)
     view.projectiles(c,g)
   }
   reveal(c,g,orbs,art[8],art[2])
   c.restore()
   return
 }
 const last=g.enemies[0]?.phase===3
 if(last){
   c.fillStyle='#3708274d';c.fillRect(0,0,W,H)
   c.globalAlpha=.28+.12*Math.cos(t*.04)
   c.drawImage(aura,-220,-230,1000,660)
   c.globalAlpha=1
 }
 view.projectiles(c,g)
 let boss
 for(let e of g.enemies){
   if(e.role==='oni'){
     c.drawImage(aura,e.x-64,e.y-64,128,128)
     c.fillStyle='#2a1230';c.fillRect(e.x-28,e.y-46,56,4)
     c.fillStyle='#ffd080';c.fillRect(e.x-28,e.y-46,56*e.hp/e.max,3)
   }
   if(e.kind===2){
     boss=e
     if(!last){
       drawBride(c,e,art[e.image],t)
       continue
     }
     c.drawImage(aura,e.x-90,e.y-90)
     c.save();c.translate(e.x,e.y);c.rotate(t*.01)
     circle(c,0,0,61,'#ffe9a9aa');c.setLineDash([5,5]);circle(c,0,0,66,'#ff90ae',2);c.restore()
   }
   sprite(c,art[e.image],e.x,e.y,e.width,.045*Math.sin(t*.08))
   if(e.flash){c.globalAlpha=.45;c.globalCompositeOperation='lighter';sprite(c,art[e.image],e.x,e.y,e.width);c.globalCompositeOperation='source-over';c.globalAlpha=1}
 }
 if(!g.finish&&!g.over){
   for(let i=0;i<g.items.n;i++){
     let b=g.items.items[i]
     c.drawImage(powerIcons[b.c>=20?1:0],b.x-19,b.y-19)
   }
   if(g.upgrade){
     let age=84-g.upgrade
     c.globalAlpha=Math.min(.9,g.upgrade/20)
     if(age<32)circle(c,p.x,p.y,12+age*1.8,'#ffe4ad',2)
     label(c,'✦  火力提升   Lv. '+g.level+'  ✦',280,110-Math.min(age,30),21,'#ffe3a6')
     c.globalAlpha=1
   }
 }
 view.body(c,g)
 for(let i=0;i<g.sparks.n;i++){
   let b=g.sparks.items[i];c.globalAlpha=1-b.age/24;c.fillStyle=colors[b.c]
   c.fillRect(b.x,b.y,2,5)
 }
 view.effects?.(c,g)
 c.globalAlpha=1
 const start=g.stage.bossAt
 if(t<170||t>start-120&&t<start){
   c.globalAlpha=t<170?Math.min(1,t/30,(170-t)/50):Math.min(1,(t-start+120)/25,(start-t)/25)
   label(c,t<170?'S T A G E   0 1':'◆   強 敵 出 現   ◆',280,320,17,'#ffdc90')
   label(c,t<170?'黃 昏 神 社':g.stage.bossName,280,372,36)
   c.globalAlpha=1
 }
 for(let i=0;i<g.bullets.n;i++){
   let b=g.bullets.items[i]
   // Keep the boss silhouette visible as the spiral spawns. Never fade near the player.
   const fade=boss&&p.y>260&&b.age<23&&(b.x-boss.x)**2+(b.y-boss.y)**2<42**2
   if(b.delay&&b.age<b.delay&&b.age>b.delay-22)circle(c,b.x,b.y,8,'#ffe9a7ab')
   if(fade)c.globalAlpha=.2+.8*b.age/23
   c.drawImage(orbs[b.c],Math.round(b.x)-12,Math.round(b.y)-12)
   if(fade)c.globalAlpha=1
 }
 if(p.focus){
   circle(c,p.x,p.y,g.hero.graze,'#f6dcb480')
   const r=g.hero.radius
   circle(c,p.x,p.y,r+2,'#160723',5);circle(c,p.x,p.y,r+1.5,'white',3)
   circle(c,p.x,p.y,r*.52,'#ff143f',r)
 }
 if(boss){
   let e=boss
   c.fillStyle='#140b29c9';c.fillRect(0,0,W,47)
   label(c,(last?g.stage.trueName:g.stage.bossName)+'  '+'◆'.repeat(g.stage.spells.length-e.phase),14,25,16,'#ffdb95','left')
   label(c,g.stage.spells[e.phase].name,W-14,25,16,'#ffecf2','right')
   c.fillStyle='#725364';c.fillRect(14,34,W-28,5)
   c.fillStyle='#ff88ac';c.fillRect(14,34,(W-28)*e.hp/e.max,5)
   label(c,'▲',e.x,798,13,'#ffa7b3')
   if(!last)cutin(c,e,g.stage)
   else if(g.reveal){
     c.globalAlpha=(releaseFrames-g.reveal.frame)/(releaseFrames-returnFrame)
     c.fillStyle='#090817';c.fillRect(0,0,W,H)
   }
 }
 if(g.won&&g.finish)victory(c,g)
 c.restore()
}
