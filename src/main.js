import Phaser from 'phaser'
import {Battle,W,H} from './battle.js'
import {selectedHero} from './character.js'
import {render} from './render.js'
import {music,mix,unlock,sfx,holdCue} from './audio.js'
import {save,write,settle} from './save.js'
const $=id=>document.getElementById(id)
let run,state='home',held=new Set(),menu=[],cursor=0,acc=0
const flower='<svg class="flower" viewBox="-16 -16 32 32">'+Array.from({length:5},(_,i)=>'<path transform="rotate('+i*72+')" d="M0 -2Q-8 -8 -3 -15L0 -12L3 -15Q8 -8 0 -2"/>').join('')+'<circle r="1.4"/></svg>'
for(let i=0;i<30;i++){
 let p=document.createElement('i');p.className='petal'
 let w=.32+Math.random()*.88
 p.style.cssText='left:'+Math.random()*128+'%;width:'+w+'rem;height:'+w*.49+'rem;opacity:'+(.36+w*.45)+';animation-duration:'+(9+Math.random()*14)+'s;animation-delay:-'+Math.random()*23+'s'
 $('snow').append(p)
}
function select(i){
 cursor=(i+menu.length)%menu.length
 menu.forEach((b,j)=>b.classList.toggle('active',cursor===j))
}
function options(id,actions){
 let nav=$(id);nav.replaceChildren()
 menu=actions.map(([label,action],i)=>{
   let b=document.createElement('button');b.innerHTML=flower+label+'<span class="tip">◆</span>'
   b.onpointermove=()=>{if(cursor!==i){select(i);sfx('ui')}}
   b.onclick=()=>{unlock();sfx('ui');action()}
   nav.append(b);return b
 })
 select(0)
}
function mode(next){
 state=next;held.clear();acc=0
 let level=!!run,dialog=!['home','game'].includes(state)
 $('overlay').hidden=!dialog
 $('title').hidden=$('snow').hidden=document.querySelector('footer').hidden=level||dialog
 $('play').hidden=!level
 $('tools').hidden=dialog
}
function dialog(id,sub,name,body,actions){
 mode(id);$('heading').textContent=name;$('sub').textContent=sub
 $('content').innerHTML=body;options('choices',actions)
}
const rows=list=>list.map(([a,b])=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>').join('')
function home(){
 music();run=null;mode('home')
 options('home',[['開始遊戲',start],['操作說明',help],['遊戲設定',settings]])
}
function help(){
 const hero=selectedHero(save)
 dialog('help','HOW TO PLAY','操作說明',rows([['移動','W A S D　／　方向鍵'],[hero.modes[0],'進入戰鬥即開火'],['低速・'+hero.modes[1],'按住 Shift'],['炸彈・清除敵彈','X'],['暫停遊戲','Esc']])+'<p>'+hero.powerHint+'<br>按住 Shift 顯示判定點，每顆擦彈可得 '+hero.grazePoints+' 分。<br>跟隨下方箭頭瞄準狐嫁，擊破四式即可通關。</p>',[['返回標題',home]])
}
function updateSound(){
 $('waves').setAttribute('d',save.muted?'M16 10l5 5m0-5l-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')
 $('sound').title=save.muted?'開啟聲音':'靜音'
 $('sound').setAttribute('aria-label',$('sound').title)
 mix()
}
function store(){ $('notice').hidden=write();updateSound() }
$('sound').onclick=()=>{unlock();save.muted=!save.muted;store();sfx('ui')}
$('screen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('screen').hidden=true}
}
if(!document.fullscreenEnabled)$('screen').hidden=true
function settings(){
 const from=run?pause:home
 if(!run)music('shrine')
 dialog('settings','SOUND','遊戲設定',rows([['背景音樂','music'],['效果音量','sfx']].map(([label,k])=>[label,'<input aria-label="'+label+'" id="'+k+'" type="range" value="'+save[k]+'"><output>'+save[k]+'%</output>']))+'<p>調整滑桿會自動儲存並解除靜音</p>',[['返回',from]])
 for(let k of ['music','sfx']){
   $(k).oninput=e=>{
     save.muted=false;save[k]=+e.target.value;e.target.nextElementSibling.value=save[k]+'%';store()
   }
   $(k).onchange=()=>sfx('ui')
 }
}
function start(){
 run=new Battle((id,phase)=>{
   if(id==='boss')music(run.stage.bossMusic[0])
   if(id==='change'){
     if(run.reveal)return music('unseal')
     music(run.stage.bossMusic[phase])
   }
   if(id==='climax')return music(run.stage.bossMusic.at(-1))
   sfx(id)
 },undefined,selectedHero(save),{skills:save.skills})
 configureMeter(run.hero)
 music(run.stage.music);mode('game');stats()
}
function resume(){if(run.reveal)holdCue(false);mode('game')}
function pause(){
 if(run.reveal)holdCue(true)
 dialog('pause','PAUSE','暫停遊戲','',[['繼續遊戲',resume],['重新挑戰',start],['遊戲設定',settings],['返回標題',home]])
}
$('pause').onclick=pause
const points=n=>String(n).padStart(9,'0')
const fields=document.querySelectorAll('#stats strong')
let prev=''
function stats(){
 let g=run,key=[g.score,g.life,g.bombs,g.graze,g.power,g.player.focus,save.best].join()
 if(key===prev)return
 prev=key
 const {thresholds,maximum}=g.hero
 $('level').textContent='Lv. '+g.level
 $('value').textContent=g.power===maximum?g.power+'  MAX':g.power+' / '+thresholds[g.level]
 $('progress').style.width=(g.power/maximum*100)+'%'
 $('fire').textContent=g.hero.modes[Number(g.player.focus)]
 const values=[points(Math.max(g.score,save.best)),points(g.score),'♥'.repeat(g.life),'◆'.repeat(g.bombs)||'—',String(g.graze)]
 for(let i=0;i<values.length;i++){
   if(fields[i].textContent!==values[i])fields[i].textContent=values[i]
 }
}
function results(){
 music();let g=run
 $('notice').hidden=settle(g)
 if(!g.won)sfx('hit')
 dialog('end',g.won?'STAGE CLEAR':'GAME OVER',g.won?'神社異變平息':'挑戰失敗',rows([['本局分數',points(g.score)],['最高分數',points(save.best)],['擊破敵人',g.kills],['擦彈次數',g.graze],['獲得金幣','+'+g.coins+'　共 '+save.coins]]),[['重新挑戰',start],['返回標題',home]])
}
const keys=['KeyW','KeyA','KeyS','KeyD','KeyX','KeyZ','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Enter','Space']
window.addEventListener('keydown',e=>{
 let k=e.code
 if(!keys.includes(k)||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.target.type==='range'&&['ArrowLeft','ArrowRight'].includes(k))return
 e.preventDefault()
 if(e.repeat)return
 unlock()
 if(state==='game'){
   held.add(k)
   if(k==='Escape')pause()
   if(k==='KeyX'){run.bomb();stats()}
 }else if(k==='Escape'){
   if(state==='pause')resume()
   else if(state==='settings'&&run)pause()
   else home()
 }else if(['KeyZ','Enter','Space'].includes(k))menu[cursor].click()
 else if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k)){
   select(cursor+(['ArrowUp','KeyW'].includes(k)?-1:1));sfx('ui')
 }
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{held.clear();if(state==='game')pause()})
const has=(a,b)=>held.has(a)||held.has(b)
class Shooter extends Phaser.Scene{
 create(){
   this.game.events.on('postrender',()=>{
     if(run){
       render(this.game.context,run);this.last=run.time
     }
   })
 }
 update(_,dt){
   if(state!=='game')return
   let k={left:has('KeyA','ArrowLeft'),right:has('KeyD','ArrowRight'),up:has('KeyW','ArrowUp'),down:has('KeyS','ArrowDown'),shift:has('ShiftLeft','ShiftRight')}
   acc+=Math.min(dt,100)
   while(acc>=1000/60){run.step(k);acc-=1000/60}
   stats()
   if(run.over)results()
 }
}
function configureMeter({thresholds,maximum}){
 prev=''
 const meter=$('progress').parentNode
 meter.replaceChildren($('progress'))
 for(let mark of thresholds.slice(1,-1)){
 const tick=document.createElement('b')
 tick.style.left=mark/maximum*100+'%'
   meter.append(tick)
 }
}
home();updateSound()
new Phaser.Game({type:Phaser.CANVAS,width:W,height:H,parent:'field',scene:Shooter,banner:false,
 input:{keyboard:false,mouse:false,touch:false},audio:{noAudio:true},render:{clearBeforeRender:false},fps:{target:60,smoothStep:false}})
