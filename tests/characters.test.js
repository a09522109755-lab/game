import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/battle.js'
import {mio,roster,selectCharacter,selectedHero} from '../src/character.js'
import {load,key,save,settle,write} from '../src/save.js'

// Local test overrides are never included in the playable roster.
const fixture=changes=>({...mio,id:'fixture',starter:false,...changes})
function storage(data){
 const entries=new Map([[key,JSON.stringify(data)]])
 globalThis.localStorage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)}
}

test('only Mio ships; legacy saves keep progress and credit shrine victory',()=>{
 assert.deepEqual(roster.map(h=>h.id),['mio'])
 storage({version:1,coins:72,best:9500,unlocked:2,clears:1,music:29,skills:{attack:3}})
 const profile=load()
 assert.equal(profile.coins,72)
 assert.equal(profile.best,9500)
 assert.equal(profile.unlocked,2)
 assert.equal(profile.music,29)
 assert.equal(profile.skills.attack,3)
 assert.equal(profile.skills.graze,0)
 assert.deepEqual(profile.defeatedBosses,['yugiri'])
 assert.deepEqual(profile.unlockedCharacters,['mio'])
 assert.equal(selectedHero(profile),mio)
 assert.equal(load([mio,fixture({unlock:{boss:'yugiri'}})]).unlockedCharacters.length,2)
})

test('locked and unknown selections fall back, boss or special conditions persist independently',()=>{
 const chars=[mio,fixture({unlock:{boss:'yugiri'}}),
   fixture({id:'condition',unlock:{when:(profile,g)=>g.graze>=10&&profile.best>=1000}})]
 storage({version:1,selectedCharacter:'fixture',skills:{speed:4}})
 Object.assign(save,load(chars))
 assert.equal(save.selectedCharacter,'mio')
 assert.ok(!selectCharacter(save,'fixture',chars))
 assert.ok(!selectCharacter(save,'missing',chars))
 const loss=new Battle()
 loss.over=true;loss.score=1050;loss.graze=10
 assert.ok(settle(loss,chars))
 assert.deepEqual(load(chars).unlockedCharacters,['mio','condition'])
 assert.ok(!selectCharacter(save,'fixture',chars))
 const win=new Battle()
 win.won=true;win.over=true
 assert.ok(settle(win,chars))
 settle(win,chars)
 assert.ok(selectCharacter(save,'fixture',chars));assert.ok(write())
 const restored=load(chars)
 assert.equal(selectedHero(restored,chars),chars[1])
 assert.deepEqual(restored.defeatedBosses,['yugiri'])
 assert.deepEqual(restored.unlockedCharacters,['mio','condition','fixture'])
 assert.equal(restored.skills.speed,4)
 assert.equal(restored.clears,1)
 assert.equal(load().selectedCharacter,'mio')
})

test('movement, collision, attack, Power and story are resolved per run',()=>{
 let scene
 const hero=fixture({
   fast:7,slow:1,radius:4,thresholds:[0,5,10],shotInterval:3,damage:6,
   prepare:null,story:{shrine:{beforeStage:'test-entry'}},
   fire(g){g.shots.add(g.player.x,g.player.y,0,-8,1)}
 })
 const g=new Battle(undefined,undefined,hero,{hooks:{
   beforeStage:(game,resume,id)=>{scene=id;resume()}
 }})
 g.items.add(280,674,0,0,10)
 g.step({right:true})
 assert.equal(scene,'test-entry')
 assert.equal(g.level,3);assert.equal(g.hero.maximum,10)
 assert.equal(g.player.x,287);assert.equal(g.shots.n,1)
 g.step({shift:true,left:true});assert.equal(g.player.x,286)
 g.step();assert.equal(g.shots.n,1)
 g.step();assert.equal(g.shots.n,2)
 const enemy={x:286,y:660,r:3,hp:10}
 g.enemies.push(enemy);g.updateShots()
 assert.equal(enemy.hp,4)
 g.bullets.add(293,674,0,0,0);g.incoming()
 assert.equal(g.life,4)
 assert.equal(new Battle().hero.maximum,315)
 assert.throws(()=>new Battle(undefined,undefined,fixture({thresholds:[0,10,10]})))
})

test('skill and ultimate state expire separately, without importing Mio effects',()=>{
 const hero=fixture({
   skill:{activate:()=>({left:2}),tick:(g,cast)=>--cast.left>0},
   ultimate:{activate:()=>({}),affect:(g,e)=>g.hurt(e,4)}
 })
 const g=new Battle(undefined,undefined,hero)
 const e={hp:10,x:60,y:30,age:0,r:1}
 g.enemies.push(e)
 assert.ok(g.skill());assert.ok(!g.skill());assert.equal(g.bombs,3)
 assert.ok(g.bomb());assert.equal(g.bombs,2);assert.equal(g.player.inv,0)
 g.step();assert.equal(e.hp,6)
 assert.equal(g.effects.ultimate,null);assert.equal(g.effects.skill.left,1)
 g.step();assert.equal(g.effects.skill,null)
 const other=new Battle()
 assert.equal(other.skill(),false)
 assert.ok(other.bomb());assert.equal(other.player.inv,135)
 assert.equal(other.effects.ultimate.remaining,90)
 assert.equal(g.effects.ultimate,null)
})

test('one set of permanent levels can modify independent character snapshots',()=>{
 const skills={lives:2,attack:1,speed:1,coins:3,graze:2,bombs:1,magnet:5}
 const growth={
   lives:(h,n)=>h.lives+=n,attack:(h,n)=>h.damage+=n,
   speed:(h,n)=>h.shotInterval-=n,
   graze:(h,n)=>h.grazePoints+=n,bombs:(h,n)=>h.bombs+=n,magnet:(h,n)=>h.magnet+=n
 }
 const alt=fixture({lives:3,damage:4})
 const a=new Battle(undefined,undefined,mio,{skills,growth})
 const b=new Battle(undefined,undefined,alt,{skills,growth})
 assert.deepEqual([a.life,b.life,a.hero.damage,b.hero.damage],[7,5,2,5])
 a.kills=1;assert.equal(a.coins,0)
 assert.equal(b.hero.shotInterval,4);assert.equal(b.hero.grazePoints,202)
 assert.equal(b.bombs,4);assert.equal(b.hero.magnet,135)
 skills.lives=0
 assert.equal(a.life,7);assert.equal(alt.damage,4)
 const normal=new Battle(undefined,undefined,mio,{skills})
 assert.equal(normal.hero.damage,1);assert.equal(normal.bombs,4);assert.equal(normal.hero.magnet,195)
})
