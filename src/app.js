import {lobby} from './lobby.js'
import Phaser from 'phaser'
import {Battle,W,H} from './battle.js'
import {selectedHero} from './character.js'
import {render} from './render.js'
import {music,mix,unlock,sfx,holdCue,audioContext} from './audio.js'
import {save,write,settle} from './save.js'
export function launch(series=null){
let grove,entry,buffers,loading,elapsed=0,requested=false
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
 state=next;acc=0
 if(!series||!['pause','settings','game'].includes(next))held.clear()
 document.body.dataset.scene=state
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
 stopGrove();music();run=null;mode('home')
 lobby({series,options,select,dialog,home,start,help,settings})
}
function help(){
 const hero=selectedHero(save)
 dialog('help','HOW TO PLAY','操作說明',rows([['移動','W A S D　／　方向鍵'],[hero.modes[0],'進入戰鬥即開火'],['低速・'+hero.modes[1],'按住 Shift'],['炸彈・清除敵彈','X'],['暫停遊戲','Esc']])+'<p>'+hero.powerHint+'<br>衝鋒前會亮起橙色軌道，橫向離開即可。<br>擊殺普通、樂器、衝鋒、精英小怪分得 3、5、8、15 金幣。<br>戰敗可保留金幣，中途放棄則不結算本關。<br>'+(series?'火力原值帶入竹林，入場至少 3 命、2 次 X。<br>第二關按 X 展開千櫻結界，攔截用盡請立即閃避。':'跟隨下方箭頭瞄準狐嫁，擊破四式即可通關。')+'</p>',[['返回大廳',home]])
}
function updateSound(){
 $('waves').setAttribute('d',save.muted?'M16 10l5 5m0-5l-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')
 $('sound').title=save.muted?'開啟聲音':'靜音'
 $('sound').setAttribute('aria-label',$('sound').title)
 mix();grove?.mix()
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
 if(series){
   $('content').insertAdjacentHTML('beforeend',rows([['竹林校正','<input type="range" id="offset" min="-300" max="300" step="5" aria-label="竹林校正"><output></output>']]))
   const slider=$('offset')
   slider.value=save.campaignOffset
   slider.nextElementSibling.value=slider.value+' ms'
   slider.oninput=()=>{
     save.campaignOffset=+slider.value
     slider.nextElementSibling.value=slider.value+' ms'
     if(grove){grove.options.offset=run.offset=save.campaignOffset/1000}
     store()
   }
 }
 for(let k of ['music','sfx']){
   $(k).oninput=e=>{
     save.muted=false;save[k]=+e.target.value;e.target.nextElementSibling.value=save[k]+'%';store()
   }
   $(k).onchange=()=>sfx('ui')
 }
}
function stopGrove(){
 grove?.dispose()
 grove=entry=buffers=loading=null
 if(series)$('skip').hidden=true
 document.body.classList.remove('bamboo')
}
function start(){
 stopGrove();held.clear()
 if(series){
   $('stage').textContent='STAGE　01'
   $('stageName').textContent='黃昏神社'
   $('ability').textContent='炸彈'
   $('skill').textContent='炸彈'
 }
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
function resume(){
 if(grove)grove.resume()
 else if(series||run.reveal)holdCue(false)
 mode('game')
}
function pause(){
 if(state==='crossing'){
   dialog('hold','PAUSE','暫停過場','',[['繼續',interlude],['返回大廳',home]])
   return
 }
 if(grove)grove.pause()
 else if(series||run.reveal)holdCue(true)
 dialog('pause','PAUSE','暫停遊戲','',[['繼續遊戲',resume],
   grove?['重試第二關',enter]:['重新挑戰',start],['遊戲設定',settings],['返回大廳',home]])
}
$('pause').onclick=pause
const points=n=>String(n).padStart(9,'0')
const fields=document.querySelectorAll('#stats strong')
let prev=''
function best(){return series?save.campaignBest||0:save.best}
function stats(){
 if(grove){
   grove.hud()
   $('skip').hidden=!run.arrival
 }
 let g=run,key=[g.score,g.life,g.bombs,g.graze,g.power,g.player.focus,g.coins,save.best].join()
 if(key===prev)return
 prev=key
 $('loot').textContent=g.coins
 const {thresholds,maximum}=g.hero
 $('level').textContent='Lv. '+g.level
 $('value').textContent=g.power===maximum?g.power+'  MAX':g.power+' / '+thresholds[g.level]
 $('progress').style.width=(g.power/maximum*100)+'%'
 $('fire').textContent=g.hero.modes[Number(g.player.focus)]
 const values=[points(Math.max(g.score,best())),points(g.score),'♥'.repeat(g.life),'◆'.repeat(g.bombs)||'—',String(g.graze)]
 for(let i=0;i<values.length;i++){
   if(fields[i].textContent!==values[i])fields[i].textContent=values[i]
 }
}
function interlude(){
 const supply=series.provisions(entry)
 const note=supply.life!==entry.life||supply.bombs!==entry.bombs?
   '竹林補給後　生命 '+supply.life+' ／ 必殺 '+supply.bombs:'生命與必殺次數原值繼承'
 dialog('crossing','STAGE  01    ✦    CLEAR','黃昏神社',
   rows([['累計分數',points(entry.score)],['擊破　／　擦彈',entry.kills+'　／　'+entry.graze],
     ['火力　Lv. '+run.level,'Power　'+entry.power],['生命　／　必殺技',entry.life+'　／　'+entry.bombs],
     ['神社金幣','＋'+entry.coins]])+
   '<p>Power 原值繼承　・　X 千櫻結界<br>'+note+'</p><div class="count"><i></i></div>',
   [['前往竹林',()=>{requested=true}]])
 if(!buffers&&!loading){
   const ticket=loading=series.prepare()
   ticket.then(data=>{if(ticket===loading)buffers=data}).catch(()=>{
     if(ticket!==loading)return
     loading=null
     dialog('audioError','STAGE 02','竹林音訊載入失敗','',[['重新載入',interlude],['返回大廳',home]])
   })
 }
}
function enter(){
 grove?.dispose()
 held.clear()
 grove=new series.Grove(entry,buffers)
 run=grove.run
 document.body.classList.add('bamboo')
 $('stage').textContent='STAGE　02'
 $('stageName').textContent='迷霧竹林'
 $('ability').textContent='必殺技'
 $('skill').textContent='千櫻結界'
 configureMeter(run.hero)
 mode('game');stats()
 if(document.hidden)pause()
}
function finalResult(){
 grove.pause()
 $('notice').hidden=series.finishCampaign(run)
 sfx(run.won?'victory':'hit')
 const result=rows([['黃昏神社',points(entry.score)],['迷霧竹林',points(run.score-entry.score)],
   ['連戰總分',points(run.score)],['連戰最高',points(best())],
   ['擊破　／　擦彈',(entry.kills+run.kills)+'　／　'+run.graze],
   ['生命　／　必殺技',run.life+'　／　'+run.bombs],
   ['最終火力','Lv. '+run.level+'　P '+run.power],
   ['竹林金幣','＋'+run.coins+'　持有 '+save.coins]])
 const report=run.won?'終式擊破　・　破防 '+run.breaks+' 次':'止於 '+run.song.parts[run.part][1]+'　・　重試不重發已領金幣'
 dialog('end',run.won?'ALL CLEAR':'GAME OVER',run.won?'兩關通關':'挑戰失敗',
   result+'<p>'+report+'</p>',[run.won?['再次連戰',start]:['重試第二關',enter],['返回大廳',home]])
}
function results(){
 if(grove)return finalResult()
 music();let g=run
 if(series&&g.won){
   const clear=series.clearShrine(g)
   entry=clear.entry;$('notice').hidden=clear.saved
   requested=false;elapsed=0
   interlude()
   return
 }
 if(series)save.campaignBest=Math.max(best(),g.score)
 $('notice').hidden=settle(g)
 if(!g.won)sfx('hit')
 dialog('end',g.won?'STAGE CLEAR':'GAME OVER',g.won?'神社異變平息':'挑戰失敗',rows([['本局分數',points(g.score)],['最高分數',points(best())],['擊破敵人',g.kills],['擦彈次數',g.graze],['獲得金幣','+'+g.coins+'　共 '+save.coins]]),[['重新挑戰',start],['返回大廳',home]])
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
   if(grove&&run.arrival&&['Space','Enter','KeyZ'].includes(k)){grove.skip();run=grove.run;return}
   held.add(k)
   if(k==='Escape')pause()
   if(k==='KeyX'){run.bomb();stats()}
 }else if(state==='home'&&['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(k)){
   select(cursor<2?2:0);sfx('ui')
 }else if(k==='Escape'){
   if(state==='hold')interlude()
   else if(state==='crossing')pause()
   else if(state==='pause')resume()
   else if(state==='settings'&&run)pause()
   else home()
 }else if(['KeyZ','Enter','Space'].includes(k))menu[cursor].click()
 else if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k)){
   select(cursor+(['ArrowUp','KeyW'].includes(k)?-1:1));sfx('ui')
 }
})
window.addEventListener('keyup',e=>held.delete(e.code))
function loseFocus(){
 held.clear()
 if(state==='game'||state==='crossing')pause()
}
window.addEventListener('blur',loseFocus)
if(series)document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()})
const has=(a,b)=>held.has(a)||held.has(b)
class Shooter extends Phaser.Scene{
 create(){
   this.game.events.on('postrender',()=>{
     if(run){
       if(grove)grove.render(this.game.context)
       else render(this.game.context,run)
     }
   })
 }
 update(_,dt){
   if(state==='crossing'){
     elapsed+=Math.min(dt,100)
     $('content').querySelector('.count i').style.transform='scaleX('+Math.min(1,elapsed/5200)+')'
     if(buffers&&elapsed>=450&&(requested||elapsed>=5200))enter()
     return
   }
   if(state!=='game')return
   let k={left:has('KeyA','ArrowLeft'),right:has('KeyD','ArrowRight'),up:has('KeyW','ArrowUp'),down:has('KeyS','ArrowDown'),shift:has('ShiftLeft','ShiftRight')}
   if(grove){
     if(audioContext().state!=='running'){pause();return}
     grove.advance(k)
     run=grove.run
     stats()
     if(run.over&&!run.arrival)results()
     return
   }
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
if(series)$('skip').onclick=()=>{if(state==='game'&&grove){grove.skip();run=grove.run}}
home();updateSound()
new Phaser.Game({type:Phaser.CANVAS,width:W,height:H,parent:'field',scene:Shooter,banner:false,
 input:{keyboard:false,mouse:false,touch:false},audio:{noAudio:true},render:{clearBeforeRender:false},fps:{target:60,smoothStep:false}})
}
