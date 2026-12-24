import {flank} from './gates.js'
// Lines of plectrum-shaped notes share the same bullet pool as the score.
// Colours 6/7 are the two strings, 8 marks a delayed change of bearing.
const tau=2*Math.PI,down=Math.PI/2
const sides=[-1,1]
function spiral(g,p,n,phase,speed,sign,color){
 for(let j=0;j<n;j++)
   g.fire(p,phase+tau*j/n,speed,color,sign*.0026)
}
function streams(g,p,k,n,width,rate,swing){
 for(const s of sides){
   const port={x:p.x+s*width,y:p.y+8}
   const angle=down+s*(swing*Math.sin(k*rate)-width*.0017)
   for(let j=0;j<n;j++)
     g.fire(port,angle+(j-(n-1)/2)*.36,1.74+.1*(j%3),s<0?6:7,s*.003,0,-s*.004)
 }
}
export function riff(g,p,k){
 const part=g.part
 if(g.broken){
   // A rocking duet replaces the centre spiral after a short recovery.
   if(k%3===2)return
   const count=part<2?2:part===4?5:4
   streams(g,p,k,count,54+14*Math.sin(.19*k),.22,.43)
   return
 }
 if(part===0){
   // One winding arpeggio, then the answer from the opposite end.
   spiral(g,p,6,k*.159,1.57,k%32<16?1:-1,6)
 }else if(part===1){
   streams(g,p,k,4,76,.21,.56)
 }else if(part===2){
   const dir=Math.floor(k/23)%2?-1:1
   spiral(g,p,10,dir*k*.103,1.8,dir,dir>0?7:6)
   if(k%2===0)spiral(g,p,5,-dir*k*.127,1.45,-dir,dir>0?6:7)
 }else if(part===3){
   streams(g,p,k,6,85+23*Math.cos(k*.17),.167,.73)
 }else if(part===4){
   // Trade eight-note runs between the pegbox, bridge and both sleeves.
   if(k%24<14){
     for(const s of sides)spiral(g,{x:p.x+s*32,y:p.y},7,s*k*.139,1.72+s*.16,s,s<0?6:7)
   }else streams(g,p,k,6,94,.29,.63)
 }else if(part===6){
   if(g.act===0){
     for(const s of sides)spiral(g,p,7,s*k*.135,1.81+s*.17,s,s<0?6:7)
   }else if(g.act===1){
     streams(g,p,k,5,86,.18,.54)
     spiral(g,p,5,k*.168,1.65,1,6)
   }else{
     // Flank the moving gold gates. Do not seal the announced opening.
     const f=g.difficulty.finale,lane=flank(g)
     const bend=g.reprises?f.reprise.flankAngle:.041
     // Answer the heavy downstroke with a half-beat of empty space.
     if(g.clock-g.accentAt<.38)return
     for(const s of sides){
       for(let j=0;j<6;j++){
         const x=lane+s*(f.halfGap+18+j*29+13*Math.sin(.25*k+j*.42))
         if(x<5||x>555)continue
         g.fire({x,y:56},down+s*(bend+bend*Math.sin(.23*k)),2.56,s<0?6:7)
       }
     }
     if(k%3!==0)spiral(g,p,9,-k*.166,1.87,-1,7)
   }
 }
}

// Leave a seam between groups of notes. It moves with the source, not the player.
function crown(g,p,n,speed,polarity,phase){
 for(let j=0;j<n;j++){
   const a=tau*(j+.5)/n
   // Omit the spokes whose curved path would reach the announced gate.
   if(g.act===2){
     const f=g.difficulty.finale,gate=280+f.sway*(g.lane%2?1:-1)
     const bearing=down+a+phase+polarity*.34-Math.atan2(650-p.y,gate-p.x)
     if(Math.cos(bearing)>Math.cos(.12))continue
   }
   g.fire(p,down+a+phase,speed,polarity>0?6:7,.0038*polarity)
 }
}
function petals(g,p,petals,steps,phase){
 for(let h=0;h<petals;h++)for(let j=0;j<steps;j++){
   const u=tau*j/steps
   const a=down+phase+tau*(h+.5)/petals+.205*Math.sin(u)
   g.fire(p,a,1.87+.59*Math.cos(u),j<steps/2?7:6,.0008)
 }
}
function trident(g,p,steps){
 for(let chord=-1;chord<=1;chord++){
   const angle=down+chord*.59
   for(const s of sides)for(let j=0;j<steps;j++)
     g.fire(p,angle+s*(.086+j*.024),1.47+j*.125,s<0?6:7,s*.0035,0,-s*.006)
 }
}
function wave(g,p,n){
 for(let j=0;j<n;j++){
   const a=tau*(j+.5)/n
   const sign=j%2?1:-1
   g.fire(p,down+a,1.67+.38*Math.cos(6*a),8,0,sign*.24)
 }
}
export function accent(g,p,mark,at){
 const {tier,shape}=mark
 g.accent=mark;g.accentAt=at
 if(!g.warming)g.hooks.voice?.({at,tier,shape,part:g.part,act:g.act})
 if(g.broken)return
 const big=tier===2
 if(shape==='wheels'||shape==='storm'){
   crown(g,p,big?36:24,2.3,1,.045)
   crown(g,p,big?28:18,1.56,-1,-.045)
 }
 if(shape==='bloom')petals(g,p,6,big?12:8,0)
 if(shape==='storm'){
   const gate=280+g.difficulty.finale.sway*(g.lane%2?1:-1)
   const gap=Math.atan2(650-p.y,gate-p.x)-down-.08
   petals(g,p,g.lane===0?5:7,10,gap)
 }
 if(shape==='breaker')wave(g,p,big?54:36)
 if(shape==='strings')trident(g,p,big?9:6)
}
export function echo(g,p,mark){
 if(g.broken)return
 if(mark.shape==='strings')wave(g,p,24)
 else if(mark.shape==='storm')trident(g,p,6)
 else crown(g,p,30,1.91,-1,.08)
}
