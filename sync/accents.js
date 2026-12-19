// Hand-authored on the audible 3.3E score, seconds from sample zero.
// The last four phrases use the extended clock, not the original file offset.
// Any unlisted kick is an ordinary ring. Weak grid beats still only turn shots.
export const accents=[
 // [time, intensity, attack]  1 = phrase, 2 = extreme
 [13.135,1,'strings'],[24.495,1,'wheels'],[28.585,1,'strings'],
 [47.22,2,'bloom'],[58.62,1,'wheels'],[75.63,1,'strings'],
 [81.31,2,'breaker'],[104.04,2,'strings'],[115.385,1,'breaker'],
 [126.75,2,'bloom'],[138.125,1,'strings'],[149.49,1,'wheels'],
 [160.845,2,'breaker'],[170.605,1,'bloom'],
 [182.15,2,'wheels'],[190.68,1,'bloom'],[193.525,2,'strings'],
 [199.205,1,'breaker'],[204.89,2,'storm'],[210.565,1,'strings'],
 [216.245,2,'storm'],[221.93,1,'bloom'],[226.005,1,'breaker']
].map(([at,tier,shape])=>({at,tier,shape}))
export const accentAt=new Map(accents.map(a=>[a.at,a]))
export const shapeNames={wheels:'逆輪',bloom:'狂花',breaker:'折浪',strings:'三弦',storm:'亂撥'}

// Overlay is compiled into the existing Cursor; no timeouts or separate timer.
// The tail of every rest stays silent, including on a seek or loop reprise.
export function overlay(events,parts,end,d,loopAt){
 const attacks=events.filter(e=>e.type==='kick'||e.type==='sub')
 const quiet=events.filter(e=>['rest','return','drop'].includes(e.type)).sort((a,b)=>a.at-b.at)
 const silent=t=>quiet.findLast(e=>e.at<=t)?.type==='rest'
 for(const e of attacks){
   const mark=accentAt.get(e.at)
   if(!mark)continue
   const cue={i:e.i,layer:e.layer,mark}
   events.push({...cue,at:e.at-d.lead,type:'wind',role:'visual'})
   if(e.at===loopAt)events.push({...cue,at:end-d.lead,type:'wind',role:'visual'})
   const echo=+(e.at+d.echoDelay).toFixed(4)
   if(mark.tier===2&&echo<end&&!silent(echo))
     events.push({...cue,at:echo,type:'echo',role:'secondary'})
 }
 for(let part=0;part<parts.length;part++){
   const from=parts[part][0],to=parts[part+1]?.[0]??end
   const period=d.interval[part]
   if(!period)continue
   for(let i=0; ;i++){
     const at=+(from+.13+i*period/60).toFixed(5)
     if(at>=to)break
     if(silent(at)||accents.some(a=>Math.abs(at-a.at)<.105))continue
     events.push({at,type:'riff',i,role:'base',layer:'base'})
   }
 }
}
