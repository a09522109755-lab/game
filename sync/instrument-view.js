import {drawSheet} from "./instrument-art.js"
// Fallback illustrations for missing or invalid sheets.
// Paint the lacquer, masks and metal once at battle scale. Pivot the playing
// parts independently of the body. Coordinates are local to the instrument.
const ink='#210f29',rice='#fff4d3',gold='#ffc264',red='#c72948',aqua='#8cffe2'
const tau=2*Math.PI
function paint(c,path,fill,edge=ink,w=1.6){
 if(fill){c.fillStyle=fill;c.fill(path)}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(path)}
}
function shape(c,d,...style){paint(c,new Path2D(d),...style)}
function oval(c,x,y,w,h,...style){
 const p=new Path2D()
 p.ellipse(x,y,w,h,0,0,tau)
 paint(c,p,...style)
}
function line(c,d,color,w=1){shape(c,d,null,color,w)}
function shade(c,y,h,...colors){
 const fill=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((v,i)=>fill.addColorStop(i/(colors.length-1),v))
 return fill
}
function both(c,draw){
 for(const s of [-1,1]){c.save();c.scale(s,1);draw(s);c.restore()}
}
function eyes(c,color){
 both(c,()=>{
   shape(c,'M1 1 Q6 1 12 -4 Q10 6 4 5Z',ink,ink)
   shape(c,'M3 2 L10 -1 Q8 6 3 2',color,null)
   line(c,'M3 -1 L11 -6',ink,1.5)
 })
}
function drum(c){
 // Twisted cord, studded rim, two horns and a vermilion oni face.
 both(c,()=>{
   shape(c,'M12 -16 Q19 -21 18 -34 Q29 -23 20 -11Z',shade(c,-34,20,rice,gold,'#a24c26'))
   shape(c,'M17 -9 Q29 -22 32 -12 L27 -9 L34 -7 L22 1 L30 9 L21 13',red)
 })
 oval(c,0,2,25,24,shade(c,-20,48,'#fb7460','#8d1228','#420d30'),ink,2.5)
 oval(c,0,-1,23,22,'#492034',gold,1.3)
 for(let j=0;j<18;j++)oval(c,21*Math.sin(j*tau/18),20*Math.cos(j*tau/18)-1,1.25,1.3,rice,null)
 oval(c,0,-1,18.5,17.7,shade(c,-20,37,rice,'#ffdb91','#c8693f'),ink,1)
 shape(c,'M-16 -6 L-13 -14 L-6 -10 L0 -14 L6 -10 L13 -14 L16 -6 L13 7 L6 13 L-6 13 L-13 7Z',shade(c,-13,26,'#ff6943',red,'#6c173c'),'#752138')
 line(c,'M-12 -10 L0 -4 L12 -10 M0 -10 L0 -4',gold,1.8)
 c.translate(0,-2);eyes(c,'#fff698')
 shape(c,'M-10 7 Q0 11 10 7 L5 13 L-5 13Z',ink,null)
 both(c,()=>shape(c,'M5 9 L9 7 L7 13Z',rice,null))
}
function lute(c){
 // Pear-shaped four string biwa with a single watching eye.
 c.rotate(.45)
 shape(c,'M-5 -19 L-6 -38 L-11 -42 L-5 -46 L6 -42 L5 -17 Q9 -8 18 2 C36 32 -36 34 -18 2 Q-9 -8 -5 -19Z',
   shade(c,-42,69,'#ef9966','#6f2840','#ffb64f','#752536'),ink,2.6)
 shape(c,'M-4 -16 L-4 -39 L4 -39 L4 -16 L16 3 C30 29 -30 29 -16 3Z',
   shade(c,-22,42,'#38162d','#bd4e30','#6c1830'),gold,1.5)
 both(c,()=>{
   for(const y of [-39,-33])oval(c,8,y,4,2.4,gold)
   line(c,'M13 1 Q22 12 11 15 M9 -2 L14 -4',gold,1.8)
   shape(c,'M6 -35 Q21 -41 18 -26 L11 -30 Q21 -16 25 -24 Q23 -10 11 -19 L6 -29Z',red)
 })
 for(let y=-28;y<=-10;y+=6)line(c,'M-5 '+y+'h10',rice,1.5)
 shape(c,'M-10 14 H10 L7 18 H-7Z',ink,gold,1)
 for(const x of [-3,-1,1,3])line(c,'M'+x+' -37 L'+x*1.55+' 15','#ffeaad',.8)
 shape(c,'M-13 3 Q0 -13 13 3 Q0 18 -13 3',rice,ink,2)
 oval(c,0,3,5.6,6.7,'#fe623c',ink,1.2)
 oval(c,0,3,2,5,ink,null)
 oval(c,-2,0,1.8,1.8,rice,null)
}
function flute(c){
 // Fox mask, split green hood and two long paper streamers.
 both(c,()=>{
   shape(c,'M4 4 Q26 1 25 17 L19 14 L24 28 L7 21 L0 31 L-1 8Z',shade(c,4,26,'#6ecfb5','#165060','#172749'))
   line(c,'M19 15 L20 23 L10 19 L3 23',aqua,1.2)
   shape(c,'M2 -15 Q19 -15 20 -31 Q23 -12 16 -6 L24 1 L14 9 L5 5Z','#207a73')
 })
 shape(c,'M-14 -4 L-17 -25 L-6 -17 Q0 -19 6 -17 L17 -25 L14 -4 Q11 5 0 9 Q-11 5 -14 -4Z',
   shade(c,-24,33,'#9cd5df',rice,'#c5add4'),ink,2)
 both(c,()=>{
   shape(c,'M9 -15 L14 -20 L13 -10Z M8 0 L15 -5 L10 2Z',red,null)
 })
 shape(c,'M0 -16 L3 -10 L0 -7 L-3 -10Z',red,null)
 c.translate(0,-6);eyes(c,aqua)
 oval(c,0,9,2,1.2,ink,null)
}
function bells(c){
 shape(c,'M-3 -6 L-22 -18 L-18 -2 L-7 2 L-14 20 L-4 17 L0 7 L8 23 L14 14 L8 1 L20 -3 L22 -17Z',
   shade(c,-18,38,'#ef99f1','#973a9f','#532465'))
 line(c,'M-18 -13 L-14 -6 L0 -2 L16 -7 L19 -13 M-10 15 L-5 12 M7 13 L11 16','#ffd5ee',1.3)
 shape(c,'M-2 -19 H2 V16 H-2Z',red,gold,1)
 for(let tier=0;tier<3;tier++){
   const y=tier*10-14
   line(c,'M'+(-tier*7)+' '+y+'h'+tier*14,ink,4)
   for(let j=-tier;j<=tier;j+=2){
     const x=j*7
     oval(c,x,y,6,6.4,shade(c,y-7,14,rice,gold,'#aa592a'),ink,1.6)
     line(c,'M'+(x-5)+' '+(y+1)+'h10m-5 0v5',ink,1.6)
     oval(c,x-2,y-3,1.6,1,rice,null)
   }
 }
}
function pipe(c){
 shape(c,'M-34 -4 H34 V4 H-34Z',shade(c,-4,8,rice,'#c6dc65','#456148'))
 for(const x of [-31,-24,24,31])line(c,'M'+x+' -4v8',red,3)
 for(let j=-3;j<=3;j++)oval(c,6*j,0,1.8,1.6,ink,null)
 both(c,()=>oval(c,19,-1,4,5,rice))
}
function stick(c){
 shape(c,'M-2 3 L-4 -23 L-2 -26 H2 L4 -23 L2 3Z',shade(c,-26,26,rice,gold,'#944532'))
 line(c,'M-3 -18h6 M-3 -14h6',red,2)
 oval(c,0,0,5,6,'#fa5542')
}
function pick(c){
 shape(c,'M-6 -2 L11 -12 L17 -3 L15 12 L-6 3Z',shade(c,-12,24,rice,gold,'#bb473d'))
 line(c,'M9 -8 L13 -2 L12 8',red,2)
 oval(c,-5,1,5,5,red)
}
function tassel(c){
 shape(c,'M0 0 L6 15 L2 13 L0 19 L-5 15Z',red)
 line(c,'M-1 5 L0 14','#ff9758',1.5)
 oval(c,0,0,3.5,3.5,gold)
}
const clamp=x=>Math.max(0,Math.min(1,x))
// One transparent frame per musician. Offsets put the instrument near the
// emission point. All motion uses the score clock, including after a seek.
// Display pixels including the transparent margin. Offsets are local to
// the mirrored pose. Warning rings and bullet origins stay at the actor.
const framing={
 flute:{width:76,x:0,y:1},
 drum:{width:82,x:-5,y:1},
 lute:{width:74,x:1,y:0},
 bells:{width:56,x:1,y:-2}
}
function spirit(c,id,sheet,t,played,flash,wave,lift,hit){
 c.save()
 c.imageSmoothingEnabled=true
 if(sheet.frames===1){
   const {width,x,y}=framing[id]
   if(id==='flute'){
     c.translate(-2*hit,wave*1.5-4*lift-2*hit)
     c.rotate(.052*wave+.105*lift-.09*hit)
   }else if(id==='drum'){
     c.translate(0,-wave-5*lift+3*hit)
     c.rotate(.018*wave-.052*lift+.065*hit)
     c.scale(1+.035*hit,1-.045*hit)
   }else if(id==='lute'){
     c.rotate(.04*wave-.15*lift+.17*hit)
     c.translate(3*hit,-2*lift)
   }else{
     // Swing from the bow and let the bells recoil on the offbeat.
     c.translate(0,-13-3*lift)
     c.rotate(.1*wave-.23*lift+.34*hit)
     c.translate(0,13)
   }
   c.translate(x,y)
   c.scale(width/100,width/100)
 }
 drawSheet(c,sheet,t,played,flash)
 if(hit&&sheet.frames===1){
   // Local coordinates on the pixel sheet, in hundredths of a frame.
   c.globalAlpha*=hit
   if(id==='drum'){
     oval(c,19,-3,11+7*(1-hit),14+8*(1-hit),null,'#ffedab',2)
   }else if(id==='flute'){
     line(c,'M-26 8 Q-34 14 -43 11 M-26 11 Q-34 17 -40 16',aqua,1.7)
   }else if(id==='lute'){
     for(const x of [-2,0,2]){
       c.save();c.translate(x,0)
       line(c,'M22 -24 Q'+(8+4*Math.sin(100*t))+' -7 -5 10',rice,1.3)
       c.restore()
     }
   }else{
     line(c,'M-25 1 Q-28 13 -17 19 M15 1 Q18 12 11 19',gold,2.6)
   }
 }
 c.restore()
}
export function makeInstruments(stamp,art){
 const atlas={}
 for(const [id,draw] of Object.entries({drum,lute,flute,bells,pipe,stick,pick,tassel}))
   atlas[id]=stamp(100,100,c=>{c.lineJoin='round';draw(c)})
 return function render(c,g,e){
   const {strike,instrument,side,action}=e.seat,t=g.clock-strike
   const lift=clamp(1+t/.52)*clamp(-t/.09),hit=e.played?clamp(1-t/.38)**2:0
   const wave=Math.sin(5*t+side),sway=wave*.18
   const part=(name,x=0,y=0,a=0)=>{
     c.save();c.translate(x,y);c.rotate(a)
     c.drawImage(atlas[name],-50,-50)
     c.restore()
   }
   c.save();c.translate(Math.round(e.x),Math.round(e.y))
   function warning(){
     if(t>=0||t<=-.54)return
     const col=action==='sub'?'#ff8075':instrument==='flute'?aqua:instrument==='bells'?'#ffbcff':gold
     const r=(instrument==='bells'?22:35)-16*t
     oval(c,0,0,r,r,null,col+'99',1.4)
     if(e.charging)oval(c,0,0,r+8-74*t,r+8-74*t,null,'#ff7566',1.8)
     if(e.angle!=null){
       c.save();c.rotate(e.angle);c.setLineDash([5,6])
       line(c,'M38 -10 L155 -40 M38 10 L155 40 M45 0 H180',gold,1.4);c.restore()
     }
   }
   if(hit){
     oval(c,0,0,34+58*(1-hit),34+58*(1-hit),null,
       instrument==='drum'?'#ff957e':rice,hit*3)
   }
   c.save()
   c.translate(e.flash?2:0,wave*2+hit*3)
   c.scale(-side,1)
   function pose(){
     const sheet=art[instrument]
     if(sheet)return spirit(c,instrument,sheet,t,e.played,e.flash,wave,lift,hit)
     if(instrument==='drum'){
       part('tassel',0,23,sway)
       part('drum',0,0,sway*.2)
       both(c,()=>part('stick',27,12,-.33+lift*.88-hit*.97))
     }else if(instrument==='lute'){
       part('tassel',-10,19,sway)
       part('lute',0,0,sway*.38)
       part('pick',-22+hit*13,-7-lift*11+hit*21,.4+lift*.27-hit*.76)
     }else if(instrument==='flute'){
       part('flute',0,-lift*3,sway*.44)
       part('tassel',28,6-lift*5,sway-.14)
       part('pipe',0,9-lift*6-hit*4,-.15+sway*.22-hit*.1)
     }else{
       part('tassel',0,13,-sway+hit*.64)
       part('bells',0,-lift*6,sway-lift*.45+hit*.94)
     }
   }
   pose()
   const accent=e.flash ? .42 : art[instrument]?.frames===1 ? .1*lift : 0
   if(accent){c.globalAlpha=accent;c.globalCompositeOperation='lighter';pose()}
   c.restore()
   // Keep the original warning visible over transparent ribbons. Its centre
   // is independent of the mirroring, recoil and sway above.
   warning()
   c.restore()
 }
}
