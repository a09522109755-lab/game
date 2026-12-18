import {bridePortrait} from './ceremony.js'
import {intro} from './shrine.js'
const numerals=['壹','貳','參','終']
function title(c,text,x,y,size,color,align='center'){
 c.textAlign=align
 c.font='bold '+size+'px "Noto Serif CJK TC","PMingLiU",serif'
 c.shadowColor='#100617';c.shadowBlur=6
 c.fillStyle=color;c.fillText(text,x,y)
 c.shadowBlur=0
}
export function cutin(c,boss,stage){
 const age=boss.age
 if(age>=intro)return
 if(boss.phase===stage.spells.length-1)return
 const travel=Math.pow(Math.max(0,1-age/24),3)
 const retreat=Math.pow(Math.max(0,1-(intro-age)/20),2)
 c.save()
 c.globalAlpha=Math.min(1,age/10,(intro-age)/16)
 c.translate(0,85)
 c.transform(1,-.07,0,1,0,48)
 c.beginPath();c.rect(0,0,560,286);c.clip()
 const grad=c.createLinearGradient(0,0,560,120)
 grad.addColorStop(0,['#63728c','#4d668c','#751634'][boss.phase])
 grad.addColorStop(.62,'#251d34')
 grad.addColorStop(1,'#160d26')
 c.fillStyle=grad;c.fillRect(0,0,560,286)
 c.fillStyle='#ffdea531'
 for(let i=0;i<16;i++)c.fillRect((age*5+178*i)%860-300,(i*47)%286,210,1)
 c.save()
 c.transform(1,.07,0,1,-49-290*travel-100*retreat+age*.12,-4)
 c.imageSmoothingEnabled=true
 bridePortrait(c,boss.phase)
 c.restore()
 c.fillStyle='#ffd795';c.fillRect(0,2,560,2);c.fillRect(0,282,560,2)
 c.translate(300*travel+100*retreat,0)
 title(c,stage.bossName,530,87,20,'#ffe4ad','right')
 title(c,'◆  '+numerals[boss.phase]+' 之 式  ◆',530,125,15,'#ffafab','right')
 title(c,stage.spells[boss.phase].name,540,174,27,'#fff6df','right')
 c.fillStyle='#ecbf79';c.fillRect(295,192,233,1)
 c.restore()
}
export function victory(c,g){
 const t=155-g.finish
 c.save()
 c.globalAlpha=Math.min(1,t/22,g.finish/18)
 for(let i=0;i<108;i++){
   const a=i*2.4,r=(t*(1.8+i%6*.54)+i%7*10)%405
   const x=280+r*Math.cos(a),y=335+.93*r*Math.sin(a)+.3*t
   c.fillStyle=i%3?'#ffda8ad6':'#ffadcdde'
   c.beginPath();c.ellipse(x,y,1.8,4+i%3,t*.08+a,0,Math.PI*2);c.fill()
 }
 const grad=c.createLinearGradient(0,240,0,465)
 grad.addColorStop(0,'#1a062800');grad.addColorStop(.5,'#230f33ea');grad.addColorStop(1,'#1a062800')
 c.fillStyle=grad;c.fillRect(0,240,560,225)
 c.translate(0,Math.max(0,24-t))
 c.fillStyle='#ffdb95'
 for(let side of [-1,1]){
   const length=Math.min(1,t/35)*112
   c.fillRect(side===1?397:163-length,349,length,1)
   title(c,'✦',280+side*(117+length),354,15,'#ffe8aa')
 }
 title(c,'✦   S T A G E    C L E A R   ✦',280,307,16,'#ffdf98')
 title(c,'異 變 平 息',280,368,43,'#fff6d9')
 title(c,'黃昏神社　・　四式突破',280,413,18,'#ffcbcc')
 c.restore()
}
