// Ten genuine losses from fixed inputs. Every run starts from the saved
// wallet and levels. No edits to health, fire, enemy lists or rewards.
import assert from 'node:assert/strict'
import {Battle} from '../src/battle.js'
import {load,save,settle,purchase} from '../src/save.js'
import {upgrades} from '../src/progression.js'
import {seeded} from './balance.js'
const fmt=n=>Math.round(n*10)/10
for(const mode of ['spread','focus','patrol']){
 let disk
 globalThis.localStorage={getItem:()=>disk,setItem:(_,s)=>disk=s}
 for(let i=1;i<=10;i++){
   Object.assign(save,load())
   const g=new Battle(undefined,undefined,undefined,{skills:save.skills,random:seeded(i)})
   const before=save.coins
   let first
   while(!g.over&&g.time<18000){
     const patrol=mode==='patrol'
     const left=Math.sin(g.time*Math.PI/125)<0
     g.step({shift:mode!=='spread',left:patrol&&left,right:patrol&&!left})
     if(before+g.coins>=80)first??=fmt(g.time/60)
   }
   assert.ok(g.over&&!g.won)
   assert.ok(settle(g))
   settle(g)
   assert.equal(load().coins,before+g.coins)
   // Illustrative buying strategy: purchase cheapest available levels.
   const bought=[]
   while(true){
     const next=upgrades.map(u=>[u.id,u.prices[save.skills[u.id]]])
       .filter(([,price])=>price<=save.coins).sort((a,b)=>a[1]-b[1])[0]
     if(!next)break
     assert.equal(purchase(next[0]),'ok')
     bought.push(next[0])
   }
   const levels=upgrades.map(u=>load().skills[u.id])
   console.log(JSON.stringify({mode,i,kills:g.kills,seconds:fmt(g.time/60),coins:g.coins,first,bought,levels,left:save.coins}))
 }
}
