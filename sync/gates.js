import {arrangement} from './finale-score.js'

const {gates,cuts}=arrangement
const spans=gates.map((t,i)=>(gates[i+1]??cuts.at(-1))-t)
export function corridor(g,i){
 return 280+g.difficulty.finale.sway*(i%2?1:-1)
}

// The flanks take about four seconds to reach the lower field. Hand the
// seam to the next gate in the last phrase beats, before its first row.
export function flank(g){
 const f=g.difficulty.finale
 // Diagnostic solo layers and seek warm-up can start without a lane cue.
 if(!g.reprises||g.lane==null)return corridor(g,g.lane)
 const left=g.laneAt+spans[g.lane]-g.clock
 const u=Math.max(0,Math.min(1,(f.reprise.slide-left)/f.reprise.slide))
 return corridor(g,g.lane)+(g.lane%2?-2:2)*f.sway*u*u*(3-2*u)
}

// Reserve a crossing at the gold rows, not a permanent vertical safe column.
// Project the spoke's 60 Hz arc at launch. Rotation stops after frame 121.
// Only the initial bearing changes. No tracking, removal or damage exemption.
export function bearing(g,p,angle,speed,curve,reverse){
 const f=g.difficulty.finale
 if(!f.reprise||g.lane==null||p.y<80||Math.sin(angle)<.45)return angle
 const height=670-p.y
 let x=0,y=0,a=angle,steps=0
 if(curve||reverse){
   for(let age=1;age<=121;age++){
     a+=reverse&&age>65?reverse:curve
     x+=speed*Math.cos(a);y+=speed*Math.sin(a)
   }
   steps=121
 }
 if(Math.sin(a)<.45)return angle
 const flight=(height-y)/(speed*Math.sin(a))
 if(flight+steps>=465)return angle
 const dt=g.clock-g.laneAt+(flight+steps)/60
 const next=dt>=spans[g.lane]
 const offset=next?dt-spans[g.lane]:dt
 const first=.64+(670-49)/(60*f.speed)
 if(offset<first-.38||offset>first+(f.rows-1)*f.interval+.38)return angle
 const center=corridor(g,g.lane+Number(next))
 const dx=x+flight*speed*Math.cos(a)
 const delta=p.x+dx-center
 if(Math.abs(delta)>=f.halfGap)return angle
 const shift=Math.sign(delta||1)*f.reprise.crossing*(1-Math.abs(delta)/f.halfGap)
 return angle+Math.atan2(height,dx+shift)-Math.atan2(height,dx)
}
