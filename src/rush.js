// Clocked by the same 60 Hz physics as ordinary movement. Lock once, while
// the player can still read the exact line. No retarget on launch.
export const rush={windup:60,speed:8.5,minDistance:170}
export function windUp(g,e){
 if(!e.rusher||g.resolving||g.rest||g.enemies.some(a=>!a.dead&&a.dash))return
 const dx=g.player.x-e.x,dy=g.player.y-e.y,d=Math.hypot(dx,dy)
 if(d<rush.minDistance)return
 e.dash={ticks:0,x:g.player.x,y:g.player.y,ux:dx/d,uy:dy/d}
}
export function advanceRush(e){
 if(++e.dash.ticks<=rush.windup)return
 e.x+=rush.speed*e.dash.ux
 e.y+=rush.speed*e.dash.uy
 if(e.x< -48||e.x>608||e.y< -48||e.y>848)e.dead=true
}

// Render below projectiles. The two rails mark contact width, the open
// diamond is the original target, the shrinking arc counts down to launch.
export function drawRush(c,g){
 for(const e of g.enemies){
   if(!e.dash)continue
   const {ticks,x,y,ux,uy}=e.dash
   c.save()
   c.translate(e.x,e.y)
   c.rotate(Math.atan2(uy,ux))
   const w=e.r*.74+g.hero.radius
   if(ticks<=rush.windup){
     const progress=ticks/rush.windup
     c.fillStyle='rgba(240,65,55,'+(.09+.08*progress)+')'
     c.fillRect(0,-w,1000,2*w)
     c.lineWidth=1.4;c.strokeStyle='#ff9869d9'
     c.setLineDash([10,8]);c.lineDashOffset=-ticks
     for(const s of [-1,1]){
       c.beginPath();c.moveTo(0,w*s);c.lineTo(1000,w*s);c.stroke()
     }
     c.setLineDash([])
     c.strokeStyle='#fff2a7';c.lineWidth=2.5
     c.beginPath();c.arc(0,0,36,-Math.PI/2,Math.PI*(1.5-2*progress));c.stroke()
     c.beginPath()
     for(const offset of [46,56]){
       c.moveTo(offset,-8);c.lineTo(offset+6,0);c.lineTo(offset,8)
     }
     c.stroke()
     c.restore();c.save();c.translate(x,y);c.rotate(Math.PI/4)
     c.lineWidth=2;c.strokeStyle='#ffb584';c.strokeRect(-10,-10,20,20)
   }else{
     const trail=c.createLinearGradient(-85,0,0,0)
     trail.addColorStop(0,'#fa4b3600');trail.addColorStop(1,'#ffc875bb')
     c.fillStyle=trail;c.fillRect(-85,-w,85,2*w)
   }
   c.restore()
 }
}
