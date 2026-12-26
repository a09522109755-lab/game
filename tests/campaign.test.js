import test from 'node:test'
import assert from 'node:assert/strict'
import {play} from './balance.js'
import {choose} from './route.js'
import {Battle} from '../src/battle.js'
import {SyncBattle} from '../sync/battle.js'
import {finaleStart} from '../sync/timeline.js'
import {senka} from '../sync/ultimate.js'
import {save,load} from '../src/save.js'
import {checkpoint,clearShrine,enterGrove,finishCampaign} from '../campaign/run.js'

const shrine=play(1,'focus').g
const entry=checkpoint(shrine)
const resources=g=>[g.power,g.life,g.bombs,g.score,g.graze]
test('拒絕未完成、失敗或非神社的交接',()=>{
 const g=new Battle()
 assert.throws(()=>checkpoint(g))
 g.over=true
 assert.throws(()=>checkpoint(g))
 assert.throws(()=>checkpoint({...shrine,stage:{id:'sync'}}))
 assert.ok(Object.isFrozen(entry))
})
test('門檻兩側按原值計算，連戰入場保底不覆蓋較高資源',()=>{
 for(const [power,level] of [[0,1],[19,1],[20,2],[84,2],[85,3],[179,3],[180,4],[314,4],[315,5]]){
   for(const [life,bombs] of [[1,0],[2,1],[5,3]]){
     const start={...entry,power,life,bombs}
     const g=enterGrove(start)
     const expected=[power,Math.max(3,life),Math.max(2,bombs),entry.score,entry.graze]
     assert.deepEqual(resources(g),expected)
     assert.equal(g.level,level)
     assert.equal(g.hero.ultimate,senka)
     assert.ok(g.bomb())
     g.advance(.6)
     const retry=enterGrove(start)
     assert.deepEqual(resources(retry),expected)
     assert.ok(!retry.player.inv&&!retry.effects.ultimate&&!retry.time)
     assert.equal(retry.shots.n+retry.bullets.n+retry.items.n+retry.sparks.n+retry.enemies.length+retry.options.length,0)
   }
 }
})

function predict(g,casts=[]){
 let keys
 const parts=new Map()
 for(let f=0;f<60*300&&!g.over&&!g.defeated;f++){
   if(f%6===0)keys=choose(g)
   if(casts.includes(f/60))assert.ok(g.bomb())
   g.advance((f+1)/60,keys)
   if(g.boss&&!parts.has(g.part))parts.set(g.part,[g.clock,g.boss.max])
   if(g.track==='stage'&&g.clock>=60){g.advance(g.song.duration);g.complete()}
 }
 return [...parts.values()]
}
function journey(start,casts=[]){
 const stage=enterGrove(start)
 predict(stage)
 assert.ok(stage.arrival)
 assert.equal(finishCampaign(stage),undefined)
 assert.equal(stage.bullets.n+stage.shots.n+stage.enemies.length,0)
 const boss=new SyncBattle('boss',0,{carry:stage.arrival.carry})
 assert.deepEqual(resources(boss),resources(stage))
 const parts=predict(boss,casts)
 assert.equal(parts.length,7)
 assert.equal(parts[6][1],2660)
 assert.ok(Math.abs(parts[6][0]-finaleStart)<.02)
 assert.ok(boss.defeated&&!boss.over)
 boss.complete()
 assert.ok(!boss.over)
 boss.advance(boss.outro.end)
 boss.complete()
 assert.ok(boss.won&&boss.over&&!boss.survival&&!boss.training)
 console.log(JSON.stringify({start:resources(start),boss:resources(stage),final:resources(boss),
   casts,breaks:boss.breaks,defeat:boss.outro.at,end:boss.outro.end,peak:boss.trace.peak}))
 return boss
}
test('低、中、滿 Power 經竹林道中和七段，保留完整終式與尾聲',()=>{
 for(const [power,life,bombs] of [[0,5,0],[85,3,1],[315,5,3]])journey({...entry,power,life,bombs})
})
test('實際神社通關後只入帳一次，失敗重試不重付，連戰通關與單關紀錄分存',()=>{
 let stored
 globalThis.localStorage={getItem:()=>stored,setItem:(_,s)=>{stored=s}}
 assert.equal(clearShrine(shrine).saved,true)
 assert.equal(clearShrine(shrine).saved,undefined)
 assert.equal(save.coins,entry.coins)
 assert.equal(save.unlocked,2)
 const failure=enterGrove(entry)
 failure.advance(60,{shift:true})
 assert.ok(!failure.life&&!failure.won)
 assert.equal(finishCampaign(failure),true)
 assert.equal(finishCampaign(failure),undefined)
 assert.ok(!save.campaignClears)
 const win=journey(entry)
 assert.equal(finishCampaign(win),true)
 assert.equal(finishCampaign(win),undefined)
 const disk=load()
 assert.equal(disk.campaignBest,win.score)
 assert.equal(disk.campaignClears,1)
 assert.equal(disk.clears,1)
 assert.equal(disk.best,entry.score)
 assert.ok(failure.coins>0)
 assert.ok(win.coins>0)
 assert.equal(disk.coins,entry.coins+failure.coins+win.coins)
 assert.equal(win.purse.claimed.size,new Set([...failure.purse.pending,...win.purse.pending]).size)
 delete globalThis.localStorage
})

test('滿火力在終式使用三次 X 後仍須打完七段與落幕',()=>{
 const g=journey({...entry,power:315},[189.15,196.15,205.15])
 assert.ok(g.outro.at>205.15&&!g.effects.ultimate)
 assert.equal(g.bombs,entry.bombs+Math.floor(g.breaks/3)-3)
})

test('補命只在連戰低殘機第三及第六次破防，獨立版無補命',()=>{
 for(const campaign of [false,true]){
   const g=new SyncBattle('boss',0,{life:2,uses:0})
   g.campaign=campaign
   for(let part=0;part<6;part++){
     g.enter(part)
     g.hurt(g.boss,g.boss.hp)
     g.hurt(g.boss,g.boss.max)
     const supplies=Math.floor((part+1)/3)
     assert.equal(g.life,2+(campaign?supplies:0))
     assert.equal(g.bombs,supplies)
   }
 }
})
