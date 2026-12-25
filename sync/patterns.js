import {perform} from './instruments.js'
import {corridor} from './gates.js'
export {corridor}
import {accentAt} from './accents.js'
import {riff,accent,echo} from './strings.js'
import {balance as cfg} from './difficulty.js'
const pi=Math.PI,tau=pi*2
const rose=0,amber=1,jade=2,lilac=3,ice=4,orb=5
export function position(t){
 return {x:280+108*Math.sin(t*1.02)*Math.sin(.42*t),y:140+17*Math.sin(t*1.77)}
}
function curtain(g,index){
 const row=index%16
 const f=g.difficulty.finale
 const center=corridor(g,Math.floor(index/16))+12*Math.sin(.8*row)
 for(let i=0;i<f.columns;i++)for(const s of [-1,1]){
   const x=center+s*(f.halfGap+f.spacing*i)
   if(x>6&&x<554)g.fire({x,y:49},pi/2,f.speed,i===0?amber:(i+row)%4<2?lilac:rose)
 }
}
function pulse(g,type,i,at){
 if(type==='bar'){
   g.bar=i;g.barAt=at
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
   if(type==='act'){g.act=i;g.actAt=at}
   if(type==='lane'&&(g.layer==='all'||g.layer==='kick')){g.laneAt=at;g.lane=i}
   if(type==='warning')g.warn=at
   if(type==='resolve'){
     g.resolving=true
     if(g.track==='stage'){
       // Transfer to non-interactive visuals before the collision step.
       const lights=g.bullets.items.slice(0,g.bullets.n).map(({x,y})=>({x,y}))
       g.mist={at,lights,actors:g.enemies.splice(0)}
       g.bullets.n=0
       for(let j=0;j<g.items.n;j++)g.items.items[j].tracking=true
     }
   }
   if(type==='drop'){g.dropAt=at;g.rest=false}
   return
 }
 if(layer==='bpm')return pulse(g,type,i,at)
 if(g.layer!=='all'&&layer!==g.layer)return
 if(type==='hat'){g.lastGlint=at;return}
 if(!g.boss)return perform(g,e)
 const d=g.difficulty,p=position(at)
 if(type==='wind'){g.windAt=at;g.wind=e.mark;return}
 if(type==='charge'){g.charge=at;g.chargeX=p.x;return}
 if(type==='aim'){
   g.aimAt=at;g.aimX=p.x;const lead=d.aimLead
   const target=Math.max(18,Math.min(542,g.player.x+lead*g.player.dx))
   g.angle=Math.atan2(g.player.y-p.y,target-p.x);return
 }
 if(g.rest||g.resolving||g.defeated)return
 if(type==='riff'){
   if(!g.recovering)riff(g,p,i)
   return
 }
 if(type==='echo'){echo(g,p,e.mark);return}
 if(type==='kick')g.lastKick=at
 g.originX=p.x
 if(type==='melody')g.pluck=at
 if(type==='snare')g.snap=at
 if(type==='sub')g.bass=at
 if(d.accompaniment&&(type==='kick'||type==='sub')){
   const mark=accentAt.get(e.at)
   if(mark)accent(g,p,mark,at)
 }
 if(g.recovering)return
 // A broken shield still answers the melody, but loses every secondary layer.
 if(g.broken&&type!=='kick'&&!(type==='melody'&&d.brokenPairs))return
 if(type==='cascade')return curtain(g,i)
 if(type==='kick'){
   const n=g.broken?d.broken:d.counts[g.part]
   const waves=g.act===1
   // Alternate the late rings between a spoke and a lane on the player's bearing.
   const weave=d.stagger&&(g.part===4||g.part===6)&&!g.broken
   const tilt=weave?Math.atan2(g.player.y-p.y,g.player.x-p.x)+d.stagger*(i%2)*tau/n:
     i*.37+(d.stagger*(i%2)*tau/n)
   for(let j=0;j<n;j++){
     const a=tilt+tau*j/n
     const bend=g.part===3&&!g.broken&&j%2?(j%4===1?.33:-.33):
         weave&&g.part===4&&j%3===1?d.lateBend*(j%2?1:-1):
         waves&&j%3===0?(j%2?-.29:.29):0
     const curve=waves&&!bend?(j%2?-.003:.003):0
     g.fire(p,a,cfg.kick.speed*(g.broken?.78:1),bend?ice:rose,curve,bend)
   }
   // The opening ring alternates with a second, slower, counter-rotating fan.
   if(g.act===0&&i%2===1){
     for(let j=-3;j<=3;j++)g.fire(p,pi/2+j*.22,1.62,lilac,-.004)
   }
   if(waves){
     for(const s of [-1,1])for(let j=0;j<4;j++)
       g.fire(p,pi/2+s*(.18+j*.14),2.26,s>0?jade:lilac,s*.006,0,-s*.011)
   }
   // A short, slower inner arc only at selected downbeats in the climax.
   if(!g.broken&&g.part>=4&&g.dropAt===at&&d.echo){
     for(let j=0;j<d.echo;j++)
       g.fire(p,pi/2+(j-(d.echo-1)/2)*.29, cfg.kick.speed*d.echoSpeed,lilac,(i%2?1:-1)*.003)
   }
 }else if(type==='snare'){
   const n=g.act>0?5:cfg.snare.counts[g.part]
   const aim=at-g.aimAt<.4?g.angle:Math.atan2(g.player.y-p.y,g.player.x-p.x)
   // Keep the telegraphed centre straight. Only the two outer shots peel
   // away in the late phrases, leaving the inner lanes open.
   for(let j=0;j<n;j++){
     const offset=j-(n-1)/2
     const edge=g.part>=3&&Math.abs(offset)===(n-1)/2
     g.fire(p,aim+offset*cfg.snare.spread,cfg.snare.speed,amber,edge?Math.sign(offset)*(d.fanCurve??0):0)
   }
 }else if(type==='sub'){
   for(const s of [-1,1])g.fire(p,pi/2+s*(.29+.095*Math.sin(at)+(d.subSpread*Math.cos(at*1.2))),cfg.sub.speed,orb,s*.00065)
 }else if(type==='melody'){
   const {speed,curve}=cfg.melody
   const weave=!g.broken&&g.part>=3&&g.part!==5
   const pairs=g.broken?d.brokenPairs:weave&&d.weavePairs?d.weavePairs:cfg.melody.pairs
   for(const s of [-1,1])for(let j=0;j<pairs;j++){
     const bend=curve*s*(i%2?1:-1)
     g.fire(p,pi/2+s*(.15+j*.16),(speed+j*.13)*(weave?d.curveSpeed:1),
       s===1?jade:lilac,bend,0,weave?-Math.sign(bend)*d.reverse:0)
   }
 }
}
