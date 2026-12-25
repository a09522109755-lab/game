const powerIcons=[0,1].map((v,i)=>{
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=38
 const c=canvas.getContext('2d')
 c.translate(19,19)
 let s=i?12:10
 c.shadowBlur=6;c.shadowColor='#ff6489'
 c.fillStyle='#450c2d';c.fillRect(-s-2,-s-2,2*s+4,2*s+4)
 c.fillStyle=i?'#ffcf68':'#fff3dc';c.fillRect(-s,-s,2*s,2*s)
 c.shadowBlur=0;c.fillStyle=i?'#a64218':'#bc1244';c.fillRect(2-s,2-s,2*s-4,2*s-4)
 c.fillStyle='white';c.textAlign='center';c.font='bold '+(s+5)+'px Georgia';c.fillText('P',0,5)
 return canvas
})
export function drawItems(c,g){
 for(let i=0;i<g.items.n;i++){
   const b=g.items.items[i]
   c.drawImage(powerIcons[b.c>=20?1:0],Math.round(b.x)-19,Math.round(b.y)-19)
 }
}
