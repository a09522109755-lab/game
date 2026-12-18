import url from '../../assets/unit0.png'

// Browser-only assets. Construct the stamps once, outside the render loop.
export function createMioView({stamp,glow,circle,sprite,W,H}){
  const girl=new Image()
  girl.src=url
  const bolts=['#fd9caf','#ff5586','#67eaff','#ffe37d','#b89bff'].map((col,i)=>stamp(16,48,c=>{
   let w=[4,3,2,5,4][i],h=i===2?22:15
   c.shadowBlur=4;c.shadowColor=col;c.fillStyle=col;c.beginPath()
   c.moveTo(0,-h);c.lineTo(w,-h+8);c.lineTo(0,h);c.lineTo(-w,-h+8);c.fill()
   c.fillStyle='white';c.fillRect(-1,-h+4,2,h)
  }))
  const cannon=stamp(36,36,c=>{
   glow(c,18,[[0,'#ffe8af'],[1,'#c355ff00']])
   c.fillStyle='#481d5c';c.strokeStyle='#ffe5a1';c.lineWidth=1.5
   c.beginPath();c.moveTo(0,-14);c.lineTo(8,2);c.lineTo(0,11);c.lineTo(-8,2);c.closePath();c.fill();c.stroke()
   c.fillStyle='#db92ff';c.fillRect(-3,-3,6,8)
   c.fillStyle='white';c.fillRect(-1,-6,2,9)
  })
  const charm=stamp(14,22,c=>{
   c.shadowColor='#ff6196';c.shadowBlur=4;c.fillStyle='#fff6d8';c.fillRect(-4,-8,8,16)
   c.fillStyle='#d42449';c.fillRect(-3,-7,6,3);c.fillRect(-1,-2,2,7);c.fillRect(-2,0,4,2)
  })

  function projectiles(c,g){
   if(!g.finish&&!g.over)for(let i=0;i<g.shots.n;i++){
     let b=g.shots.items[i]
     c.globalAlpha=b.c===3?.66:b.c===2?.46:.53
     if(Math.abs(b.vx)>1){
       c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vx,-b.vy))
       c.drawImage(bolts[b.c],-8,-24);c.restore()
     }else c.drawImage(bolts[b.c],b.x-8,b.y-24)
   }
   c.globalAlpha=1
  }
  function body(c,g){
    const {time:t,player:p}=g
   if(g.life){
     for(let s of g.options)c.drawImage(cannon,s.x-18,s.y-18)
     if(p.inv)c.globalAlpha=.42+Math.sin(t*.25)*.28
     sprite(c,girl,p.x,p.y+Math.sin(t*.12)*1.3,60,p.dx*.029)
     c.globalAlpha=1
     if(p.inv)circle(c,p.x,p.y,30,'#addfffaa',2)
     if(g.ring)circle(c,p.x,p.y,38-g.ring,'#ffe99399')
     for(let s of [-1,1])c.drawImage(charm,p.x+s*(p.focus?14:26)-7,p.y-11+Math.sin(t*.11)*3)
   }
  }
  function effects(c,g){
    const p=g.player
   const cast=g.effects.ultimate
   if(cast){
     const {remaining}=cast,{duration}=g.hero.ultimate
     c.globalAlpha=remaining/duration
     for(let i=0;i<4;i++)circle(c,p.x,p.y,((duration-remaining)*12+i*185)%760,'#ffe8b0',3)
     c.fillStyle='#fff8ea30';c.fillRect(0,0,W,H)
   }
  }
  return {projectiles,body,effects}
}
