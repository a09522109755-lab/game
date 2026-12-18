import {balance as cfg} from './difficulty.js'
const pi=Math.PI,tau=pi*2
const rose=0,amber=1,jade=2,lilac=3,ice=4,orb=5
export function position(t){
 return {x:280+108*Math.sin(t*1.02)*Math.sin(.42*t),y:140+17*Math.sin(t*1.77)}
}
function lanterns(g,index,at){
 for(const side of [-1,1])
   g.enemies.push({x:280+side*180,y:-38,r:20,hp:22,kind:1,age:0,side,index,at,flash:0})
}
function curtain(g,row){
 const f=cfg.finale
 const center=280+f.sway*Math.sin(row*.46)
 for(let i=0;i<f.columns;i++)for(const s of [-1,1]){
   const x=center+s*(f.halfGap+f.spacing*i)
   if(x>6&&x<554)g.fire({x,y:49},pi/2,f.speed,i===0?amber:(i+row)%4<2?lilac:rose)
 }
}
function pulse(g,type,i,at){
 if(type==='bar'){
   g.bar=i;g.barAt=at
   if(!g.boss&&i%2===0&&at<55)lanterns(g,i,at)
   return
 }
 g.tick=i;g.beatAt=at
 if(!['all','bpm'].includes(g.layer))return
 if(type==='strong'){
   g.lastStrong=at
   // Only the explicit BPM diagnostic fires on grid beats.
   if(g.layer==='bpm'&&!g.rest&&!g.resolving&&!g.defeated){
     const p=g.boss||{x:280,y:96}
     for(let j=-1;j<=1;j++)g.fire(p,pi/2+j*.25,1.95,ice)
   }
 }else if(type==='weak'){
   for(let j=0;j<g.bullets.n;j++){
     const b=g.bullets.items[j]
     if(b.turn&&b.age>=44&&!b.turnAt)b.turnAt=b.age+19
   }
 }
}
export function cue(g,e){
 const {type,i,role,layer}=e,at=e.at+g.epoch
 if(role==='transition'){
   if(type==='section')g.enter(i)
   if(type==='rest')g.rest=true
   if(type==='return')g.rest=false
   if(type==='warning')g.warn=at
   if(type==='resolve')g.resolving=true
   if(type==='drop'){g.dropAt=at;g.rest=false}
   return
 }
 if(layer==='bpm')return pulse(g,type,i,at)
 if(g.layer!=='all'&&layer!==g.layer)return
 if(type==='hat'){g.lastGlint=at;return}
 const road=!g.boss
 const p=g.boss?position(at):{x:i%2?127:433,y:102}
 if(type==='charge'){g.charge=at;g.chargeX=p.x;return}
 if(type==='aim'){
   g.aimAt=at;g.aimX=p.x;g.angle=Math.atan2(g.player.y-p.y,g.player.x-p.x);return
 }
 if(g.rest||g.resolving||g.defeated)return
 if(type==='kick')g.lastKick=at
 g.originX=p.x
 if(type==='melody')g.pluck=at
 if(type==='snare')g.snap=at
 if(type==='sub')g.bass=at
 // Let the music continue after a break, with only a faint kick ring.
 if(g.broken&&type!=='kick')return
 if(type==='cascade')return curtain(g,i)
 if(type==='kick'){
   const n=g.broken?cfg.kick.brokenCount:road?12:cfg.kick.counts[g.part]
   const tilt=i*.37
   for(let j=0;j<n;j++){
     const a=tilt+tau*j/n
     const bend=g.part===3&&!g.broken&&j%2?(j%4===1?.33:-.33):0
     g.fire(p,a,cfg.kick.speed*(g.broken?.78:1),bend?ice:rose,0,bend)
   }
 }else if(type==='snare'){
   const n=road?3:cfg.snare.counts[g.part]
   const aim=at-g.aimAt<.4?g.angle:Math.atan2(g.player.y-p.y,g.player.x-p.x)
   for(let j=0;j<n;j++)
     g.fire(p,aim+(j-(n-1)/2)*cfg.snare.spread,cfg.snare.speed,amber)
 }else if(type==='sub'){
   for(const s of [-1,1])g.fire(p,pi/2+s*(.29+.095*Math.sin(at)),cfg.sub.speed,orb,s*.00065)
 }else if(type==='melody'){
   const {pairs,speed,curve}=cfg.melody
   for(const s of [-1,1])for(let j=0;j<pairs;j++){
     const bend=curve*s*(i%2?1:-1)
     g.fire(p,pi/2+s*(.15+j*.16),speed+j*.13,s===1?jade:lilac,bend)
   }
 }
}
