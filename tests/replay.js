// Test-only browser entry. Provides ordinary movement inputs and a repeatable loot stream.
import {route,seeded} from './balance.js'
import {Battle} from '../src/battle.js'
let key
const step=Battle.prototype.step
Battle.prototype.step=function(){
 if(this.time===0)this.random=seeded(1)
 if(this.time%6===0)key=route(this,'focus')
 step.call(this,key)
 window.runFrame=this
}
