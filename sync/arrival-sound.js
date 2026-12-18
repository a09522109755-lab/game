// A short bachi strike, three detuned string resonances and a quiet bamboo echo.
// This buffer shares Transport's pause, resume and skip behavior with the music.
import {arrivalDuration} from './arrival.js'
export const plucks=[1.32,2.15,3.18,5.18]
export function makeArrival(ctx){
 const rate=ctx.sampleRate,buf=ctx.createBuffer(2,Math.round(rate*arrivalDuration),rate)
 const channels=[buf.getChannelData(0),buf.getChannelData(1)]
 let seed=935
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
 plucks.forEach((at,k)=>{
   const hz=[146.83,220,293.66,220][k]
   const amps=[.46,.27,.23,.11,.08,.05,.037,.028]
   const n=Math.min(Math.ceil(rate*2),Math.round((arrivalDuration-at)*rate))
   for(let i=0;i<n;i++){
     const t=i/rate,phase=2*Math.PI*hz*(t+.0009*(1-Math.exp(-55*t)))
     let v=noise()*.33*Math.exp(-165*t)
     for(let j=0;j<amps.length;j++)
       v+=amps[j]*Math.sin(phase*(j+1)*(1+.00032*j*j))*Math.exp(-t*(3.4+j*1.91))
     v*=Math.min(1,i/38,(n-i)/800)*.72
     for(let channel=0;channel<2;channel++){
       const data=channels[channel],idx=Math.round(at*rate)+i
       data[idx]+=v*(channel===k%2?.94:.76)
       const echo=idx+Math.floor(rate*(.134+.025*channel))
       if(echo<data.length)data[echo]+=v*.17*Math.min(1,(data.length-echo)/800)
     }
   }
 })
 return buf
}
