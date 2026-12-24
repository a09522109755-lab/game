import {balance} from './difficulty.js'
const tau=Math.PI*2
function flash(c,x,y,r,alpha,color,w=1.5){
 if(alpha<=0)return
 c.globalAlpha=alpha
 c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
export function resonance(c,g){
 const t=g.clock,x=g.boss?.x??g.originX??280,y=g.boss?.y??102
 const kick=t-g.lastKick,snap=t-g.snap,bass=t-g.bass
 const note=t-g.pluck,hat=t-g.lastGlint,drop=t-g.dropAt
 const strong=t-g.lastStrong
 c.save()
 if(g.defeated){
   const dt=g.outro.elapsed
   for(let i=-1;i<=1;i++){
     c.globalAlpha=Math.max(0,1-dt/.86)
     c.fillStyle=i?'#fb5e76':'#ffe5b4'
     c.fillRect(0,y+18*i+dt*i*24,560,1.2)
   }
   for(let j=0;j<4;j++)flash(c,x,y,60+j*32+dt*69,Math.max(0,1-dt/2),'#ffe6b6')
   c.restore()
   return
 }
 // The road draws its wind-ups and responses at the moving instruments.
 if(g.boss){
   if(kick<.44){
     const s=kick/.44
     flash(c,x,y,40+s*133,.85*(1-s),'#ff957e',4-3*s)
     flash(c,x,y,35+s*112,.76*(1-s),'#ffe3ae')
   }
   if(snap<.24&&!g.broken){
     c.globalAlpha=1-snap/.24
     c.beginPath();c.moveTo(x,y)
     c.arc(x,y,66+snap*170,g.angle-.45,g.angle+.45)
     c.fillStyle='#ffcc7750';c.fill()
     c.strokeStyle='#ffd589';c.stroke()
   }
   if(bass<.8){
     for(let i=0;i<3;i++)flash(c,x,y,48+58*bass+i*12,.62*(1-bass/.8),'#ff6962',2)
   }
 }
 if(drop<.72){
   c.globalAlpha=.75*(1-drop/.72);c.fillStyle='#fed597'
   for(const side of [0,1])c.fillRect(side?556:0,48,4,752)
 }
 // Three strings respond to grid pulses. A pluck travels outward from the mask.
 for(let j=-1;j<=1;j++){
   c.globalAlpha=.21+.63*Math.max(0,1-note/.56)+.12*Math.max(0,1-strong/.25)
   c.beginPath()
   const vib=12*Math.exp(-note*4)+4*Math.exp(-strong*9)
   for(let u=0;u<=560;u+=4){
     const v=y+18*j+vib*Math.sin((u-x)*.065+j+note*46)*Math.sin(u*Math.PI/560)
     c.lineTo(u,v-17*Math.sin(u*Math.PI/560))
   }
   c.strokeStyle=j===1?'#d3a4ff':'#76ffdc';c.stroke()
 }
 if(hat<.12){
   c.globalAlpha=.85*(1-hat/.12);c.fillStyle='#fff7c5'
   for(let k=0;k<5;k++)for(const side of [-1,1])
     c.fillRect(280+side*(215+10*k),84+k*3,2,12-k*2)
 }
 if(g.part===5&&t-g.warn<2.84){
   for(let i=0;i<3;i++)flash(c,280,138,60+i*16,.4,'#ffbc84')
 }
 c.restore()
}
export function telegraph(c,g,circle){
 const t=g.clock,x=g.boss?.x??g.chargeX,y=g.boss?.y??102
 if(!g.broken&&t-g.charge<balance.sub.warning){
   const r=105-65*(t-g.charge)/balance.sub.warning
   circle(c,x,y,r,'#ff6e6e',2);circle(c,x,y,r+5,'#ffddb885')
 }
 if(!g.broken&&t-g.aimAt<balance.snare.warning){
   c.save();c.translate(g.boss?.x??g.aimX,y);c.rotate(g.angle)
   c.strokeStyle='#ffc35eb5';c.setLineDash([4,6])
   for(const side of [-1,1]){
     c.beginPath();c.moveTo(36,side*18);c.lineTo(145,side*73);c.stroke()
   }
   c.restore()
 }
}

// This response moves only the bamboo, never the field, bullets or hit point.
export function stageImpulse(c,g,t){
 if(!g.boss||g.defeated)return
 const age=t-g.accentAt,force=(g.accent?.tier||0)*.5
 const lead=g.windAt+(g.difficulty.accompaniment?.lead??0)-t
 const {x,y}=g.boss
 c.save()
 if(lead>0&&!g.broken){
   for(const sign of [-1,1]){
     c.strokeStyle=g.wind.tier===2?'#ffcb69':'#ffd2ee'
     c.lineWidth=1.8
     c.beginPath();c.arc(x,y,57+lead*124,sign*1.57-.85,sign*1.57+.85);c.stroke()
   }
 }
 if(age<.6){
   const power=force*(1-age/.6)
   c.globalAlpha=power*.16;c.fillStyle='#ac1452';c.fillRect(0,47,560,753)
   for(let i=0;i<3;i++)flash(c,x,y,42+age*(265+125*i),power*.72,i===1?'#ffe09b':'#ff6585',2)
 }
 c.restore()
}
