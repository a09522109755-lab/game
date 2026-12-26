// Only bundled by Playwright in memory. Same 6-frame predictor as the existing
// balance tests, with damage enabled and the normal loot stream seeded.
import {Battle} from '../src/battle.js'
import {route,seeded} from './balance.js'
import {choose} from './route.js'
const step=Battle.prototype.step
let keys
window.entries=[]
window.phases=[]
window.sample=g=>({
 track:g.track||'shrine',power:g.power,level:g.level,life:g.life,x:g.bombs,
 coins:g.coins,score:g.score,graze:g.graze,kills:g.kills,skill:g.hero.ultimate.name||'炸彈',
 time:g.time,bullets:g.bullets.n,cast:!!g.effects.ultimate,part:g.part,breaks:g.breaks
})
Battle.prototype.step=function(input){
 if(this!==window.runFrame){
   window.runFrame=this
   if(!this.track)this.random=seeded(1)
   entries.push(sample(this))
 }
 if(this.track==='boss'&&phases.at(-1)?.part!==this.part)
   phases.push({...sample(this),audio:this.audioAt})
 // The separate retry scenario advances only the shrine faster.
 const steps=window.quick&&!this.track?10:1
 for(let i=0;i<steps&&!this.over;i++){
   if(this.time%6===0)keys=this.track?choose(this):route(this,'focus')
   step.call(this,window.manual&&this.track?input:keys)
 }
}
