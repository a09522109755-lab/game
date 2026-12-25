import {shapeNames} from './accents.js'
import {layers} from './timeline.js'
const put=(key,value)=>{
 const el=document.getElementById(key)
 if(el.textContent!==value)el.textContent=value
}
const names={entry:'入場',bell:'鈴',wind:'舉撥',echo:'迴響',kick:'Kick',snare:'Snare',sub:'Sub',hat:'Hat',melody:'三味線',lane:'通道預警',act:'樂段',cascade:'終奏',bar:'小節',half:'半拍',weak:'弱拍',strong:'重拍',charge:'蓄力',aim:'瞄準',rest:'休止',return:'起奏',warning:'預警',section:'換段',drop:'Drop',resolve:'尾音'}
function line(e){
 return [names[e.type],e.scheduled.toFixed(3),'→',e.actual.toFixed(3)].join(' ')
}
const signal=document.getElementById('signal')
const cues={kick:['鼓擊　◯　輪舞','#ff8d94'],snare:['小鼓　✧　扇射','#ffd78a'],sub:['低鳴　●　大玉','#ff9871'],melody:['撥弦　〜　雙流','#87f4dc'],cascade:['終曲　◆　燈列','#e8b5ff']}
const grove={kick:['太鼓　◯　鼓輪','#ff9581'],sub:['太鼓　●　重音','#ff9078'],snare:['琵琶　✧　交弦','#ffd78a'],
 melody:['竹笛　〜　回流','#87f4dc'],bell:['神樂鈴　✧　連響','#dbb6ff']}
export function monitor(g,debug){
 const tr=g.trace,e=tr.attack
 const response=g.boss?cues:grove
 const age=e?g.audioAt-e.actual:Infinity
 const [caption,tint]=g.mist?['霧散　・　回收道具','#b3f4ec']:g.defeated?['終曲擊破　✦　殘響','#ffda80']:
   g.wind&&g.clock-g.windAt<g.difficulty.accompaniment.lead&&!g.broken?
     ['舉撥　・　'+shapeNames[g.wind.shape]+'將至','#ffcb87']:
   g.rest?[g.bullets.n?'休止　・　留意殘彈':'休止　・　調整站位','#adbfce']:
   g.recovering?['破防　・　喘息','#90f9ce']:
   g.broken?[g.difficulty.accompaniment?'破防　・　返奏':'破防　・　攻勢減弱','#90f9ce']:
   g.clock-g.accentAt<.7?[(g.accent.tier===2?'極拍':'強拍')+'　・　'+shapeNames[g.accent.shape],'#ffb078']:
   age<.65&&response[e.type]?response[e.type]:
   g.reprises?['重奏　× '+g.reprises+'　擊破終式','#ffc783']:
   g.part===6&&!g.survival?['終式　・　必須擊破','#ffc783']:['聽拍　・　蓄勢','#b3cecb']
 put('signal',caption)
 signal.style.color=tint
 signal.style.background=tint+(age<.16?'34':'10')
 if(!debug)return
 put('layerInfo',layers[g.layer]+'　'+(g.survival?'生存':'擊破')+'　'+(g.offset*1000).toFixed(0)+'ms')
 put('counts','敵彈 '+g.bullets.n+'　峰值 '+tr.peak+'\n近 1 秒新增 '+tr.rate+' 發')
 put('beatInfo','音訊 '+g.audioAt.toFixed(3)+' s\n'+(g.bar<0?'引子':'小節 '+(g.bar+1)+'　拍 '+(1+(g.tick%8)/2)))
 put('events',tr.recent.map(line).join('\n'))
 put('latest',tr.last?'最新 '+line(tr.last):'等待事件')
 put('debugLife','♥ '+g.life+'　◆ '+g.bombs+'　Lv.'+g.level+'　P '+g.power)
}
