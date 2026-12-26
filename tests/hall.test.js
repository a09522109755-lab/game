import test from 'node:test'
import assert from 'node:assert/strict'
import {load,save,settle,purchase} from '../src/save.js'
import {Battle} from '../src/battle.js'
import {upgrades,reward} from '../src/progression.js'
import {windUp,rush} from '../src/rush.js'
import {SyncBattle} from '../sync/battle.js'
import {enterGrove,finishCampaign} from '../campaign/run.js'

const old={version:1,best:15470,coins:4230,clears:1,unlocked:2,campaignBest:300000,
 music:22,skills:{attack:10,coins:10,speed:10,graze:10}}
function reset(data=old){
 let disk=JSON.stringify(data)
 globalThis.localStorage={getItem:()=>disk,setItem:(_,s)=>disk=s}
 Object.assign(save,load())
}
const entry=()=>Object.freeze({id:'mio',power:180,life:2,bombs:1,score:45000,graze:112})

test('舊檔逐級購買，滿級、餘額、無效項目及寫入失敗不扣款',()=>{
 reset()
 assert.deepEqual(load().defeatedBosses,['yugiri'])
 for(const id of ['attack','coins','speed','graze','power','damage','__proto__'])assert.equal(purchase(id),'unknown')
 for(const u of upgrades){
   for(const [i,price] of u.prices.entries()){
     const before=save.coins
     assert.equal(purchase(u.id),'ok')
     const disk=load()
     assert.equal(disk.skills[u.id],i+1)
     assert.equal(disk.coins,before-price)
     assert.equal(disk.campaignBest,old.campaignBest)
     assert.equal(disk.music,22)
   }
   assert.equal(purchase(u.id),'max')
 }
 assert.equal(save.coins,0)
 reset({...old,coins:149})
 assert.equal(purchase('lives'),'poor')
 globalThis.localStorage.setItem=()=>{throw Error('Storage unavailable')}
 assert.equal(purchase('magnet'),'storage')
 assert.equal(save.coins,149)
 assert.equal(save.skills.magnet,0)
 assert.equal(load().coins,149)
})

test('四項只影響防禦及吸附，舊欄位不提高輸出、初始火力或金幣',()=>{
 const base=new Battle()
 for(const n of [0,1,5]){
   reset({...old,skills:{...old.skills,lives:n,bombs:n,magnet:n,guard:n}})
   const g=new Battle(undefined,undefined,undefined,{skills:save.skills})
   assert.deepEqual([g.life,g.bombs,g.power],[5+Math.min(n,3),3+Math.min(n,2),0])
   assert.equal(g.hero.damage,base.hero.damage)
   assert.equal(g.hero.shotInterval,base.hero.shotInterval)
   assert.equal(g.hero.grazePoints,base.hero.grazePoints)
   g.items.add(419,674,0,0,1);g.step()
   assert.equal(g.items.items[0].tracking,n>0)
   g.hit()
   assert.equal(g.player.inv,150+12*Math.min(n,3))
   const road=enterGrove(entry())
   assert.deepEqual([road.life,road.bombs,road.power],[3,2,180])
   assert.equal(road.hero.magnet,130+13*n)
   assert.equal(road.hero.hitInvincibility,g.hero.hitInvincibility)
   const fresh=new Battle()
   assert.deepEqual([fresh.life,fresh.bombs,fresh.hero.magnet],[5,3,130])
 }
})

test('獎勵互斥，僅實際擊殺入帳，戰敗保留，清關及擦彈無額外金幣',()=>{
 reset({...old,coins:0})
 const g=new Battle()
 for(const [attrs,amount] of [[{role:'lamp'},3],[{role:'parasol',rusher:true},8],[{role:'oni',rusher:true},15]]){
   const e={...attrs,x:10,y:20,hp:1,kind:1}
   const initial=g.coins
   g.hurt(e,1);g.hurt(e,1)
   assert.equal(g.coins-initial,amount)
 }
 assert.equal(reward({kind:2}),0)
 assert.equal(reward({seat:{},rusher:true}),8)
 g.graze=20000
 g.over=true
 assert.equal(settle(g),true)
 assert.equal(settle(g),undefined)
 assert.equal(load().coins,26)
 const clear=new Battle()
 clear.over=clear.won=true
 assert.ok(settle(clear))
 assert.equal(load().coins,26)
})

test('同一連戰重試只入帳未領取的拍點，過場與重複結算不重發',()=>{
 reset({...old,coins:0})
 const start=entry()
 function slay(g,at,rusher=false){
   const e={seat:{strike:at},kind:1,rusher,x:60,y:60,hp:2}
   g.hurt(e,3);g.hurt(e,3)
 }
 const a=enterGrove(start)
 slay(a,1.25);slay(a,20.615,true)
 assert.equal(a.coins,13)
 assert.equal(finishCampaign(a),undefined)
 assert.equal(load().coins,0)
 a.over=true;a.life=0
 assert.ok(finishCampaign(a))
 assert.equal(finishCampaign(a),undefined)
 const b=enterGrove(start)
 slay(b,1.25);slay(b,20.615,true);slay(b,4.4)
 assert.equal(b.coins,5)
 b.audioAt=b.song.duration;b.complete()
 assert.equal(finishCampaign(b),undefined)
 const carry=b.arrival.carry
 const boss=new SyncBattle('boss',0,{carry})
 assert.equal(boss.coins,5)
 boss.over=true;boss.life=0
 assert.ok(finishCampaign(boss))
 const copy=new SyncBattle('boss',0,{carry})
 copy.over=true;copy.life=0
 assert.equal(finishCampaign(copy),undefined)
 assert.equal(load().coins,18)
 const fresh=enterGrove(entry())
 slay(fresh,1.25)
 assert.equal(fresh.coins,5)
 for(const s of [new SyncBattle('stage'),new SyncBattle('stage',12),new SyncBattle('stage',0,{training:true})]){
   slay(s,1.25);s.over=true
   assert.equal(finishCampaign(s),undefined)
   assert.equal(settle(s),undefined)
   assert.equal(s.coins,0)
 }
 assert.equal(load().coins,18)
})

test('固定方向與完整預警，延遲 400 ms 後低速橫移可避，碰撞消失無賞金',()=>{
 for(const side of [-1,0,1]){
   const g=new Battle()
   g.hero.fire=()=>{}
   const e={rusher:true,age:0,kind:3,x:280,y:230,r:17,hp:14}
   g.enemies.push(e)
   windUp(g,e)
   for(let i=0;i<120;i++){
     g.step({shift:true,left:side<0&&i>=24,right:side>0&&i>=24})
     if(i<rush.windup)assert.equal(e.y,230)
     if(i===rush.windup)assert.equal(e.y,230+rush.speed)
     assert.equal(e.x,280)
   }
   assert.equal(g.life,side?5:4)
   assert.equal(g.coins,0)
   assert.equal(g.kills,0)
   if(!side)assert.ok(e.dead)
 }
})

test('兩個低頻太鼓先演奏再衝鋒，無同時衝鋒、無霧散獎勵',()=>{
 reset()
 const g=enterGrove(entry())
 g.hero.fire=()=>{}
 g.training=true
 const cues=[]
 for(let i=1;i<=3600;i++){
   g.advance(i/60)
   const active=g.enemies.filter(e=>e.dash)
   assert.ok(active.length<=1)
   if(active[0]?.dash.ticks===0){
     const e=active[0]
     assert.ok(e.played&&g.clock-e.seat.strike>=.65)
     cues.push(e.seat.strike)
   }
   if(g.clock>=56.52)assert.equal(g.enemies.length+g.bullets.n,0)
 }
 assert.deepEqual(cues,[20.615,43.585])
 assert.equal(g.trace.total,397)
 assert.equal(g.coins+g.kills,0)
})
