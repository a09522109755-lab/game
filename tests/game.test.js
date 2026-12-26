import {test} from 'node:test'
import assert from 'node:assert/strict'
import {downbeat,releaseFrames} from '../src/ritual.js'
import {Battle,Pool} from '../src/battle.js'
import {load,save,settle} from '../src/save.js'
import {play,seeded} from './balance.js'
import {rewards,phaseHP} from '../src/balance.js'
import {bossAt,intro,shrine,waves} from '../src/shrine.js'
import {spells,opening} from '../src/patterns.js'
import {choose} from './route.js'

test('diagonal speed and focused speed',()=>{
 for(let shift of [true,false]){
   let g=new Battle()
   g.step({right:true,up:true,shift})
   assert.ok(Math.abs(Math.hypot(g.player.dx,g.player.dy)-(shift?2.05:5.2))<1e-9)
 }
})
test('swept hit, tangent hit and near miss',()=>{
 for(let delta of [0,6.5,6.51,20,21]){
   let g=new Battle()
   g.bullets.add(240,674+delta,80,0,1);g.step()
   assert.equal(g.life,delta<=6.5?4:5)
   assert.equal(g.graze,delta>6.5&&delta<=20?1:0)
 }
})
test('one graze per bullet, bomb and invincibility',()=>{
 let g=new Battle()
 g.bullets.add(292,674,0,0,1)
 for(let i=0;i<10;i++)g.step()
 assert.equal(g.graze,1);assert.equal(g.score,200)
 g.bomb();g.bomb()
 assert.equal(g.bullets.n,0);assert.equal(g.bombs,2)
 g.bullets.add(280,674,0,0,1);g.step()
 assert.equal(g.life,5)
})
test('pool reset and capacity',()=>{
 let pool=new Pool(1)
 pool.add(1,2,3,4,1,.7);pool.items[0].grazed=true;pool.drop(0)
 pool.add(2,3,4,5,2);pool.add(0,0,0,0,0)
 assert.equal(pool.n,1);assert.equal(pool.items[0].turn,0);assert.equal(pool.items[0].grazed,false)
})
test('defeat returns a final state',()=>{
 let g=new Battle()
 for(let i=0;i<5000&&!g.over;i++)g.step({shift:true})
 assert.ok(g.over&&!g.won);assert.equal(g.life,0)
})
test('input-only clear all phases and persist rewards exactly once',()=>{
 let events=[],g=new Battle(e=>events.push(e),undefined,undefined,{random:seeded(1)}),k,peak=0
 for(let i=0;i<10000&&!g.over;i++){
   if(i%6===0)k=choose(g)
   g.step(k);peak=Math.max(g.bullets.n,peak)
 }
 assert.ok(g.over&&g.won);assert.equal(g.life,5)
 assert.equal(events.filter(x=>x==='change').length,3)
 assert.ok(peak<g.bullets.items.length)
 const db=new Map()
 globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 save.skills.attack=3;save.unlocked=2
 settle(g);settle(g)
 let d=load()
 assert.equal(d.coins,g.coins)
 assert.ok(d.coins>0&&d.coins<=228)
 assert.equal(d.best,g.score);assert.equal(d.clears,1)
 assert.equal(d.skills.attack,3);assert.equal(d.unlocked,2)
 console.log({frames:g.time,score:g.score,coins:d.coins,peak})
})

test('automatic fire ramps from four to eleven shots, with two distinct formations',()=>{
 for(let focus of [false,true]){
   let g=new Battle(),events=[]
   g.event=id=>events.push(id)
   for(let [index,n] of [4,5,7,9,11].entries()){
     const target=g.hero.thresholds[index]
     if(index)for(let i=g.power;i<target;i+=5)g.items.add(g.player.x,g.player.y,0,0,5)
     g.shots.n=0
     g.player.cd=0
     g.step({shift:focus})
     assert.equal(g.level,index+1)
     assert.equal(g.power,target)
     assert.equal(g.shots.n,n)
     assert.equal(g.options.length,Math.max(0,index-2)*2)
     assert.equal(g.shots.items[0].c,focus?2:0)
     const spread=Math.max(...g.shots.items.slice(0,n).map(b=>Math.abs(b.vx)))
     assert.ok(focus?spread<1:spread>3)
   }
   assert.equal(events.filter(x=>x==='upgrade').length,4)
   assert.equal(events.filter(x=>x==='shot').length,5)
   const old=g.options[0].x
   g.step({right:true,shift:focus})
   assert.ok(g.options[0].x>old&&g.options[0].x<old+g.hero.fast)
   assert.equal(g.upgrade,83)
 }
})
test('power comes only from collecting drops and cannot carry over',()=>{
 let g=new Battle()
 g.hurt({role:"oni",kind:5,hp:1,x:280,y:300},1)
 assert.equal(g.items.n,1);assert.equal(g.power,0)
 for(let i=0;i<120&&!g.power;i++)g.step()
 assert.equal(g.power,20);assert.equal(g.level,2)
 let other=new Battle()
 assert.equal(other.level,1);assert.equal(other.power,0)
 assert.ok(!Object.hasOwn(save,'power'))
})
test('no firing while finishing or after results',()=>{
 for(let won of [true,false]){
   let count=0,g=new Battle(id=>{if(id==='shot')count++})
   for(let i=0;i<12;i++)g.step()
   assert.equal(count,3)
   if(won)g.hurt({kind:2,phase:3,hp:1,age:intro+1,x:280,y:120},1)
   else {g.life=1;g.hit()}
   for(let i=0;i<160;i++)g.step()
   assert.equal(count,3);assert.ok(g.over)
 }
})
test('nonlinear growth and attainable but optional max power',()=>{
 const {thresholds}=new Battle().hero
 const gaps=thresholds.slice(1).map((t,i)=>t-thresholds[i])
 assert.ok(gaps.every((x,i)=>!i||x>gaps[i-1]))
 for(const mode of ['wide','focus']){
   const r=play(3,mode)
   assert.ok(r.levels[0]<bossAt/3)
   assert.ok(r.levels[1]>bossAt/3&&r.levels[1]<bossAt*2/3)
   assert.ok(r.levels[2]>bossAt*2/3)
   assert.ok(r.g.won)
   assert.equal(r.g.level,mode==='wide'?5:4)
 }
})
test('drop rates are separate from enemy movement and shots',()=>{
 for(const [role,{chance,value}] of Object.entries(rewards)){
   if(role==='spell')continue
   for(let roll of [chance-.01,.999]){
     const g=new Battle(undefined,undefined,undefined,{random:()=>roll})
     g.hurt({role,x:40,y:60,hp:1},1)
     assert.equal(g.items.n,Number(roll<chance))
     if(g.items.n)assert.equal(g.items.items[0].c,value)
   }
 }
})
test('all 59 scheduled enemies fire and leave, five archetypes',()=>{
 const g=new Battle(),counts={}
 let fired=new Set(),current
 g.emit=()=>fired.add(current)
 for(g.time=0;g.time<bossAt;g.time++){
   shrine.wave(g)
   for(const e of g.enemies){
     current=e
     if(!e.age)counts[e.role]=(counts[e.role]||0)+1
     shrine.move(g,e)
     assert.ok(Number.isFinite(e.x)&&Number.isFinite(e.y))
   }
   g.enemies=g.enemies.filter(e=>!e.dead)
 }
 assert.deepEqual(counts,{lamp:22,parasol:12,crane:18,mask:4,oni:3})
 assert.equal(fired.size,waves.reduce((s,w)=>s+w[2],0))
 assert.equal(g.enemies.length,0)
})
test('delayed acceleration uses a bounded ramp and pool entries reset',()=>{
 const g=new Battle()
 g.emit({x:30,y:50},0,1,0,0,5)
 const b=g.bullets.items[0]
 for(let t=0;t<4;t++)g.incoming()
 assert.equal(b.vx,1)
 for(let t=0;t<32;t++)g.incoming()
 assert.ok(b.vx>2&&b.vx<2.2)
 const v=b.vx;g.incoming();assert.equal(b.vx,v)
 g.clear();g.emit({x:30,y:50},0,1,0)
 assert.equal(b.delay,0)
})
test('four independent HP pools, protected intros and cleared transitions',()=>{
 const g=new Battle()
 g.time=bossAt;g.step()
 const e=g.enemies[0]
 for(let i=0;i<4;i++){
   assert.equal(e.phase,i);assert.equal(e.hp,phaseHP[i])
   g.hurt(e,5000);assert.equal(e.hp,phaseHP[i])
   if(i===3)for(let t=0;t<releaseFrames;t++)g.step()
   e.age=intro+1;g.emit(e,1,1,0)
   g.hurt(e,e.hp)
   assert.equal(g.bullets.n,0)
 }
 assert.ok(g.won);assert.equal(g.kills,1)
 assert.equal(g.items.n,3)
})
test('a real movement path through the entire dense curtain, no bombs',()=>{
 const g=new Battle()
 const e={x:280,y:125}
 for(let t=0;t<550;t++){
   if(t<320)spells[3].cast(g,e,t)
   const p=g.player
   const atRow=Math.min(310,Math.max(0,t-(p.y-48)/2.68))
   const dx=opening(atRow)-p.x
   p.dx=Math.min(g.hero.fast,Math.max(-g.hero.fast,dx))
   p.x+=p.dx
   g.incoming()
 }
 assert.equal(g.life,5)
})
test('story hooks suspend gameplay and only resume once, in order',()=>{
 const names=['beforeStage','beforeBoss','afterBoss','stageEnd'],seen=[]
 let resume
 const hooks=Object.fromEntries(names.map(n=>[n,(game,done)=>{seen.push(n);resume=done}]))
 const g=new Battle(undefined,undefined,undefined,{hooks,random:seeded(1)})
 let input
 for(let t=0;t<10000&&!g.over;t++){
   if(g.pending){
     const frame=g.time
     g.bomb();g.step({left:true})
     assert.equal(g.time,frame);assert.equal(g.bombs,3)
     resume();resume()
   }
   if(g.time%6===0)input=choose(g)
   g.step(input)
 }
 assert.ok(g.won&&g.over)
 assert.deepEqual(seen,names)
})
test('veil is never lifted early, release locks combat for exactly 6.5 seconds',()=>{
 const cues=[]
 const g=new Battle((id,phase)=>cues.push([id,phase,g.time]))
 g.time=bossAt;g.step()
 const e=g.enemies[0]
 for(let i=0;i<3;i++){
   assert.equal(e.image,8)
   assert.equal(e.phase,i)
   e.age=intro+1
   g.emit(e,.6,2,0)
   g.hurt(e,e.hp)
 }
 const start=g.time,score=g.score,items=g.items.n
 assert.equal(g.reveal.lights.length,1)
 assert.equal(releaseFrames,390)
 for(let i=0;i<releaseFrames;i++){
   assert.equal(g.reveal.frame,i)
   assert.equal(g.bullets.n,0)
   assert.equal(g.bomb(),false)
   g.hurt(e,100)
   g.step({up:true})
 }
 assert.equal(g.reveal,null);assert.equal(e.image,2)
 assert.equal(g.score,score);assert.equal(g.player.y,674)
 assert.equal(g.items.n,items)
 assert.equal(g.bombs,3);assert.equal(g.life,5)
 assert.equal(g.shots.n,0)
 assert.deepEqual(cues.filter(([id])=>id==='climax').map(a=>a[2]),[start+downbeat-1])
 g.step();assert.ok(g.shots.n&&g.bullets.n)
 assert.ok(g.bullets.items.slice(0,g.bullets.n).every(b=>[5,6,7].includes(b.c)))
})
