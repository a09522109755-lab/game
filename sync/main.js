import Phaser from 'phaser'
import {SyncBattle} from './battle.js'
import {arrange} from './finale-audio.js'
import {arrangement,finaleStart,acts,localTime,boundaries} from './finale-score.js'
import {Transport} from './clock.js'
import {monitor} from './monitor.js'
import {makeArrival} from './arrival-sound.js'
import {leaveArrival} from './arrival.js'
import {usePortrait} from './boss-art.js'
import {balance as cfg,presets,defaultPreset,practiceLimits} from './difficulty.js'
import {songs,layers} from './timeline.js'
import {draw,ready} from './view.js'
import stage from './audio/stage.mp3'
import boss from './audio/boss.mp3'

const $=id=>document.getElementById(id),panel=$('panel'),keys=new Set()
let audio,transport,run,state='home',generation=0,attempt,prior
let debug=false,arrivalBuffer,concert
$('shortHP').textContent=practiceLimits.shortHP+' HP'
for(const [key,item] of Object.entries(presets))$('preset').add(new Option(item.label,key))
$('portrait').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
   await usePortrait(file)
   $('artState').textContent='已載入本機立繪。重新整理網頁即可移除。'
 }catch{$('artState').textContent='無法讀取，請選擇 PNG、WebP 或 JPEG。'}
}
function practiceResources(){
 return presets[$('preset').value].resources
}
$('preset').onchange=()=>{
 const {lives,bombs}=practiceResources()
 $('lives').value=lives
 $('uses').value=bombs
}
function practice(){
 const n=(id,fallback)=>$(id).value===''?fallback:+$(id).value
 return {shortFinale:$('shortFinale').checked,layer:$('layer').value,survival:$('survival').checked,debug:$('debug').checked,
   life:n('lives',practiceResources().lives),uses:n('uses',practiceResources().bombs),power:n('initial',cfg.startPower),preset:$('preset').value}
}
function inspect(enabled){
 debug=enabled
 $('inspector').hidden=!debug;$('live').hidden=debug
 $('toggle').setAttribute('aria-pressed',String(debug))
 if(run)monitor(run,debug)
}
$('toggle').onclick=()=>inspect(!debug)
for(const [key,caption] of Object.entries(layers))$('layer').add(new Option(caption,key))
$('layer').onchange=()=>{if($('layer').value!=='all')$('debug').checked=true}
const cache=new Map(),files={stage,boss,phrase:arrangement.music,tail:arrangement.tail},settings={music:52,fx:28,offset:0}
try{
 const saved=JSON.parse(localStorage.getItem('tsukikage.sync31'))
 for(const k of Object.keys(settings))if(Number.isFinite(saved?.[k]))settings[k]=saved[k]
}catch{}
function apply(){
 if(audio)transport.output.gain.value=(run?.arrival?settings.fx:settings.music)/100
 $('vol').textContent=settings.music+'%'
 $('svol').textContent=settings.fx+'%'
 $('delta').textContent=(settings.offset>0?'+':'')+settings.offset+' ms'
}
for(const k of Object.keys(settings)){
 $(k).value=settings[k]
 $(k).oninput=()=>{
   settings[k]=+$(k).value;apply()
   try{localStorage.setItem('tsukikage.sync31',JSON.stringify(settings))}catch{}
 }
}
apply()
for(let i=0;i<36;i++){
 const el=document.createElement('i')
 el.style.cssText='left:'+((i*131)%93)+'%;top:'+((i*39)%99)+'%;animation-delay:-'+(i*.63)+'s'
 $('lights').append(el)
}
function unlock(){
 if(!audio){audio=new AudioContext();transport=new Transport(audio);apply()}
 return audio.resume()
}
async function decode(id){
 if(!cache.has(id)){
   const bytes=atob(files[id].split(',')[1])
   const data=new Uint8Array(bytes.length)
   for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i)
   cache.set(id,audio.decodeAudioData(data.buffer).catch(e=>{cache.delete(id);throw e}))
 }
 return cache.get(id)
}
async function audioFor(id){
 if(id==='stage')return decode(id)
 if(!concert){
   const [original,phrase,tail]=await Promise.all(['boss','phrase','tail'].map(k=>files[k]?decode(k):undefined))
   concert??=arrange(audio,original,phrase,tail)
   cache.delete('boss')
 }
 return concert.music
}
const fxMap={bomb:[180,.55,53],graze:[1570,.07,2170],hit:[330,.42,42],
 upgrade:[660,.32,1320],pop:[270,.14,65],victory:[440,.7,880],shot:[970,.048,420]}
let lastShot=-1
function effect(id){
 if(id==='bomb'&&run?.hero.ultimate.sound){
   run.hero.ultimate.sound.forEach((spec,i)=>tone(spec,i*.062))
   return
 }
 const spec=fxMap[id]
 if(!spec||!settings.fx)return
 tone(spec,0,id)
}
function tone(spec,delay,id){
 if(!settings.fx)return
 const [hz,d,end]=spec,t=audio.currentTime+delay
 if(id==='shot'){
   if(t-lastShot<.14)return
   lastShot=t
 }
 const osc=audio.createOscillator(),vol=audio.createGain()
 osc.type='triangle';osc.connect(vol);vol.connect(audio.destination)
 osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+d)
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(settings.fx*(id==='shot'?.0004:.005),t+.007)
 vol.gain.exponentialRampToValueAtTime(.00001,t+d)
 osc.start(t);osc.stop(t+d+.01)
}
const pad=n=>String(n).padStart(2,'0')
const stamp=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const time=t=>stamp(t)+'.'+pad(Math.floor(t*100+1e-6)%100)
function modal(mode,heading,report,buttons){
 state=mode;panel.dataset.mode=mode
 // Keyup is still delivered over a modal. Preserve held movement only on
 // a return to the same run; a lost window cannot guarantee a keyup.
 if(mode!=='paused'&&mode!=='edit')keys.clear()
 $('heading').textContent=heading;$('report').textContent=report
 $('editor').hidden=mode!=='edit'
 $('sound').hidden=!['edit','paused'].includes(mode)
 $('actions').replaceChildren()
 buttons.forEach(([title,fn],i)=>{
   const b=document.createElement('button')
   b.textContent=title;b.onclick=fn
   if(!i)b.className='primary'
   $('actions').append(b)
 })
 if(!panel.open)panel.showModal()
 $('actions').firstChild?.focus()
}
function home(){
 generation++;run?.endUltimate();transport?.pause();keys.clear();panel.close()
 $('menu').hidden=false;$('game').hidden=true;state='home';run=null
}
async function start(track,at=0,training=false,carry=null,opts={}){
 const token=++generation
 run?.endUltimate();transport?.pause()
 if(carry)state='loading'
 else modal('loading','載入樂曲','正在準備 '+songs[track].title,[['返回',home]])
 try{
   await unlock()
   const [buffer]=await Promise.all([audioFor(track),ready])
   if(token!==generation)return
   at=Math.min(Math.max(0,at),buffer.duration-.12)
   attempt={track,at,training,carry,opts}
   run=new SyncBattle(track,at,{...opts,carry,event:effect,offset:settings.offset/1000,training})
   $('skip').hidden=true;$('developer').disabled=false;$('toggle').disabled=false
   apply();inspect(opts.debug??false)
   $('menu').hidden=true;$('game').hidden=false;panel.close()
   $('track').textContent=run.song.title
   $('marks').replaceChildren(...run.song.parts.slice(1).map(([at])=>{
     const tick=document.createElement('i')
     tick.style.left=100*at/run.song.duration+'%'
     return tick
   }))
   $('mode').textContent=run.survival?'生 存 比 較':training?'無 傷 練 習':track==='boss'?'BOSS　／　付 喪 神':'STAGE　02　／　道 中'
   if(run.shortFinale)$('mode').textContent+='　 試打 '+practiceLimits.shortHP+' HP'
   $('field').querySelector('canvas')?.blur()
   if(!carry)keys.clear()
   state='playing';transport.play(buffer,at,track==='boss'&&!run.survival?concert.loopAt:null)
   hud(at)
   if(track==='stage'){
     arrivalBuffer??=makeArrival(audio)
     audioFor('boss').catch(()=>{})
   }
   if(document.hidden)pause()
 }catch(err){
   console.error(err)
   if(token===generation)modal('error','無法載入樂曲','請使用支援 Web Audio 和 MP3 的瀏覽器，並允許播放音訊。',[['返回',home]])
 }
}
function retryLabel(){
 return attempt.carry?'沿用進場資源重戰':attempt.at?'重試本段':run.boss?'重新挑戰 Boss':'重試道中'
}
function retry(){start(attempt.track,attempt.at,attempt.training,attempt.carry,attempt.opts)}
function resume(){
 if(!run||run.over&&!run.arrival)return
 unlock();panel.close();state=run.arrival?'arrival':'playing';transport.resume()
}
function pause(){
 if(state!=='playing'&&state!=='arrival')return
 transport.pause()
 const arriving=!!run.arrival
 modal('paused','暫停',(arriving?'登場演出':run.song.title)+'　'+time(transport.position),
   [['繼續遊戲',resume],[retryLabel(),retry],arriving?['略過登場',()=>{panel.close();state='arrival';skip()}]:['時間軸',editor],['返回標題',home]])
}
function skip(){
 if(state!=='arrival'||run.arrival.leaving)return
 transport.pause()
 const previous=run
 leaveArrival(run,carry=>{
   if(run===previous&&state==='arrival')start('boss',0,run.training,carry,{...attempt.opts,debug})
 })
}
$('skip').onclick=skip
function finish(){
 transport.pause()
 if(run.arrival){
   state='arrival';apply()
   $('skip').hidden=false;$('developer').disabled=true
   $('mode').textContent='強 敵 登 場'
   $('track').textContent='三味線付喪神'
   $('toggle').disabled=true
   $('signal').textContent='過場保護　／　必殺停用'
   $('signal').style.color='#ffdf93'
   $('skillTime').textContent=''
   put('section','');put('goal','');$('marks').replaceChildren()
   beatEls.forEach(el=>el.classList.remove('on'))
   transport.play(arrivalBuffer)
   return
 }
 effect(run.won?'victory':'hit')
 showResult()
}
function showResult(){
 const {carry,at}=attempt
 const title=run.won?(run.survival?'生存比較完成':'終曲落幕'):'挑戰失敗'
 const mode=run.training?'無傷練習':at?'分段挑戰':carry?'連續挑戰':run.boss?'Boss 練習':'竹林道中'
 const phase=run.song.parts[run.part][1]
 const lines=[mode+'　／　'+(run.won?'演奏完成':phase)+'　'+time(transport.position),
   '本局分數　'+run.score+'　　擦彈　'+run.graze]
 if(carry||!run.boss)lines.push('道中擊破　'+run.kills+' 體'+(carry?'　　道中分數　'+carry.score:''))
 if(run.boss){
   lines.push('擊破血條　'+run.breaks+' / 7　　擊破獎勵　'+run.breaks*cfg.breakScore)
   if(run.outro)lines.push('終式作戰　'+(run.outro.at-Math.max(finaleStart,run.startedAt)).toFixed(2)+' 秒'+
     (run.reprises?'　　重奏　'+run.reprises+' 次':''))
   else if(!run.won)lines.push(run.broken?'本段已破防':'本段剩餘　'+run.boss.hp+' / '+run.boss.max+' HP')
   if(!run.outro&&run.reprises)lines.push('終章重奏　'+run.reprises+' 次')
 }
 lines.push('剩餘生命　'+run.life+'　　必殺技　'+run.bombs+'　　火力　Lv.'+run.level)
 const again=carry||run.boss&&!at?['從道中重新挑戰',()=>start('stage')]:['從頭挑戰 Boss',()=>start('boss')]
 modal('result',title,lines.join('\n'),[[retryLabel(),retry],['時間軸',editor],again,['返回標題',home]])
}
function points(song){
 return song===songs.boss?[...song.parts.slice(0,6),...acts.map((a,i)=>[boundaries[i],a])]:song.parts
}
function updateSeek(t){
 const song=songs[$('which').value]
 t=Math.max(0,Math.min(song.duration-.15,t||0))
 $('seek').value=t
 if(document.activeElement!==$('seconds'))$('seconds').value=t.toFixed(3)
 $('target').textContent=time(t)
 Array.from($('parts').children).forEach((b,i)=>b.classList.toggle('on',i===points(song).findLastIndex(([at])=>at<=t)))
}
function chooseTrack(t){
 const song=songs[$('which').value]
 $('parts').replaceChildren()
 $('seconds').max=$('seek').max=(song.duration-.15).toFixed(2)
 for(const [at,title] of points(song)){
   const b=document.createElement('button')
   b.textContent=stamp(Math.round(at))+'　'+title;b.onclick=()=>updateSeek(at)
   $('parts').append(b)
 }
 updateSeek(t)
}
function editor(){
 if(run?.arrival)return
 prior=state
 if(state==='playing')transport.pause()
 modal('edit','音樂時間軸','',[
   ['跳至此處試玩',()=>start($('which').value,+$('seek').value,$('training').checked,null,practice())],
   ['返回',cancelEdit]])
 $('which').value=run?.track||'boss'
 $('training').checked=run?.training||false
 $('survival').checked=run?.survival||false
 $('layer').value=run?.layer||'all'
 const options=run?attempt.opts:{}
 $('preset').value=options.preset??defaultPreset
 $('shortFinale').checked=!!options.shortFinale
 $('lives').value=options.life??practiceResources().lives
 $('uses').value=options.uses??practiceResources().bombs
 $('initial').value=options.power??cfg.startPower
 $('debug').checked=run?debug:false
 chooseTrack(run?(run.boss?localTime(transport.position):transport.position):0)
}
function cancelEdit(){
 if(prior==='result')showResult()
 else if(run){
   run.offset=settings.offset/1000
   inspect($('debug').checked)
   if(prior==='playing')resume()
   else{state='playing';pause()}
 }else home()
}
$('which').onchange=()=>chooseTrack(0)
$('seconds').oninput=e=>updateSeek(+e.target.value)
$('seconds').onchange=e=>e.target.value=(+$('seek').value).toFixed(3)
$('seek').oninput=e=>updateSeek(+e.target.value)
$('boss').onclick=()=>start('boss')
$('finale').onclick=()=>start('boss',songs.boss.parts[5][0],false,null,{power:315})
$('stage').onclick=()=>start('stage')
$('pause').onclick=pause;$('lab').onclick=$('developer').onclick=editor
panel.oncancel=e=>{e.preventDefault();escape()}
function escape(){
 if(state==='edit')cancelEdit()
 else if(state==='paused')resume()
 else if(state==='playing'||state==='arrival')pause()
 else if(state!=='home')home()
}
const movement=code=>code.startsWith('Arrow')||code.startsWith('Shift')||/^Key[WASD]$/.test(code)
window.addEventListener('keydown',e=>{
 const code=e.code
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(state==='arrival'&&['Space','Enter','KeyZ'].includes(code)){e.preventDefault();if(!e.repeat)skip();return}
 if(code==='F2'&&state==='playing'){e.preventDefault();if(!e.repeat)inspect(!debug);return}
 if(code==='Escape'){e.preventDefault();if(!e.repeat)escape();return}
 if(code==='KeyT'&&['playing','home','paused'].includes(state)){
   e.preventDefault();if(!e.repeat)editor();return
 }
 if(e.repeat&&['Enter','Space','KeyZ'].includes(code)){
   e.preventDefault();return
 }
 if(state==='home'){
   const choices=[...$('menu').querySelectorAll('button')]
   const index=choices.indexOf(document.activeElement)
   if(code==='ArrowDown'||code==='ArrowUp'){
     e.preventDefault()
     const next=code==='ArrowDown'?index+1:index<0?-1:index-1
     choices[(next+choices.length)%choices.length].focus()
   }else if(code==='KeyZ'||code==='Enter'){
     e.preventDefault();(choices[index]??$('stage')).click()
   }
   return
 }
 if(state==='arrival'){
   if(code==='KeyX'){e.preventDefault();return}
   if(movement(code)){
     e.preventDefault();keys.add(code)
   }
   return
 }
 if(state!=='playing')return
 if(code.startsWith('Arrow')||['Space','Enter','Tab','KeyX'].includes(code))e.preventDefault()
 if(movement(code))keys.add(code)
 if(code==='KeyX'&&!e.repeat)run.bomb()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
function lostFocus(){keys.clear();pause()}
window.addEventListener('blur',lostFocus)
document.addEventListener('visibilitychange',()=>{if(document.hidden)lostFocus()})
const held=(a,b)=>keys.has(a)||keys.has(b)
function input(){
 return {left:held('KeyA','ArrowLeft'),right:held('KeyD','ArrowRight'),up:held('KeyW','ArrowUp'),
   down:held('KeyS','ArrowDown'),shift:held('ShiftLeft','ShiftRight')}
}
const put=(id,value)=>{const item=$(id);if(item.textContent!==String(value))item.textContent=value}
const beatEls=Array.from($('beats').children)
function progress(fraction){
 $('progress').style.transform='scaleX('+Math.min(1,fraction)+')'
}
function hud(t){
 const pos=run.boss?localTime(t):t
 put('timer',run.outro?'落幕　'+time(run.outro.elapsed)+' / '+time(run.outro.end-run.outro.at):
   time(pos)+(run.reprises?'　循環 × '+run.reprises:' / '+stamp(run.song.duration)))
 const release=run.outro
 if(release&&$('marks').childElementCount)$('marks').replaceChildren()
 const fraction=release?release.elapsed/(release.end-release.at):pos/run.song.duration
 progress(fraction)
 beatEls.forEach((el,j)=>el.classList.toggle('on',!release&&Math.floor(run.tick/2)%4===j))
 put('section',release?'':(run.part+1)+'/'+run.song.parts.length+' 段')
 put('bar',release?'尾聲　・　演奏結束':run.song.bpm+' BPM  ·  '+(run.bar<0?'序':('第 '+(run.bar+1)+' 小節')))
 put('score',String(run.score).padStart(9,'0'))
 put('life','♥'.repeat(run.life));put('bombs','◆'.repeat(run.bombs)||'—')
 put('graze',run.graze);put('targetLabel',run.boss?'破防次數':'擊破妖怪')
 put('breaks',run.boss?run.breaks:run.kills)
 const target=run.hero.thresholds[run.level]
 put('focus','Lv.'+run.level+'　'+run.hero.modes[+run.player.focus]+'　P '+run.power+(target?'/'+target:' MAX'))
 $('powerFill').style.width=(100*run.power/(target||run.power))+'%'
 const cast=run.effects.ultimate,skill=run.hero.ultimate
 const left=cast?skill.limit-cast.absorbed:0
 const status=cast?.age<skill.intro?'展開':left?'餘 '+left+' 枚':'攔截耗盡'
 put('skillTime',cast?skill.name+'　'+status+'　'+(cast.remaining/60).toFixed(1)+' s':'')
 $('skillTime').classList.toggle('spent',!!cast&&!left)
 const every=run.difficulty.resources.breakEvery
 const needed=every-run.breaks%every
 put('goal',release?'':!run.boss?'命中累積火力　・　資源帶入首領戰':
   run.part===6?(run.survival?'生存比較　・　撐到曲終':'擊破終式血條才能取勝'):
   needed<=6-run.part-(run.broken?1:0)?'再破防 '+needed+' 次　・　必殺技 ＋1':'保留必殺技迎戰終式')
 monitor(run,debug)
}
class Rhythm extends Phaser.Scene{
 create(){
   this.game.events.on('postrender',()=>{if(run)draw(this.game.context,run)})
 }
 update(){
   if(state==='arrival'){
     if(audio.state!=='running'){pause();return}
     if(run.arrival.leaving){run.arrival.resume?.();return}
     const t=run.arrival.elapsed=transport.position
     put('timer',time(t)+' / '+time(arrivalBuffer.duration))
     progress(t/arrivalBuffer.duration)
     put('bar','演出中　・　Enter 略過')
     if(t>=arrivalBuffer.duration-.0001)skip()
     return
   }
   if(state!=='playing')return
   if(audio.state!=='running'){pause();return}
   const t=transport.position
   run.advance(t,input())
   if(run.outro&&!transport.release){
     transport.closePhrase({buffer:concert.coda,at:run.outro.tail})
   }
   if(t>=transport.end-.0001&&!run.over)run.complete()
   hud(t)
   if(run.over)finish()
 }
}
new Phaser.Game({type:Phaser.CANVAS,width:560,height:800,parent:'field',scene:Rhythm,banner:false,
 input:{keyboard:false,mouse:false,touch:false},audio:{noAudio:true},render:{clearBeforeRender:false},fps:{target:60,smoothStep:false}})
