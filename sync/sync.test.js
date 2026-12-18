import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SyncBattle} from './battle.js'
import {Transport} from './clock.js'
import {charts,Cursor,beatTime,songs} from './timeline.js'
import {balance} from './difficulty.js'
import {score} from './score.js'
import {choose} from '../tests/route.js'

test('bar anchors and authored events survive dropped display frames exactly once',()=>{
 assert.equal(beatTime(songs.boss,64),24.495)
 assert.equal(beatTime(songs.stage,96),34.12)
 assert.equal(beatTime(songs.boss,508),182.15)
 for(const [id,list] of Object.entries(charts)){
   const out=[],cursor=new Cursor(list)
   for(let i=0;i<=songs[id].duration+1;i+=.37){
     cursor.drain(i,e=>out.push(e));cursor.drain(i,e=>out.push(e))
   }
   assert.deepEqual(out,list)
   assert.ok(list.every((e,i)=>!i||e.at>=list[i-1].at))
   for(const type of ['bar','strong','weak','half','kick','snare','sub','hat'])
     assert.ok(list.some(e=>e.type===type))
 }
})
test('output clock, pause, resume and seek create no parallel voices',()=>{
 const nodes=[]
 const ctx={currentTime:0,outputLatency:.1,baseLatency:0,state:'running',
   createGain:()=>({connect(){}}),
   createBufferSource:()=>({connect(){},start(at,pos){nodes.push([at,pos])},stop(){this.stopped=true},disconnect(){}})}
 const clock=new Transport(ctx),buf={duration:190}
 clock.play(buf,24)
 ctx.currentTime=3.145
 assert.ok(Math.abs(clock.position-27)<1e-6)
 const old=clock.source
 clock.pause();ctx.currentTime+=12
 assert.ok(old.stopped)
 assert.ok(Math.abs(clock.position-27)<1e-6)
 clock.resume()
 assert.equal(nodes[1][1],clock.stopped)
 ctx.currentTime+=2.145
 assert.ok(Math.abs(clock.position-29)<1e-6)
 const before=clock.source
 clock.play(buf,0)
 assert.ok(before.stopped)
 assert.equal(clock.position,0)
 ctx.currentTime+=200
 assert.equal(clock.position,190)
})
test('all seven seek points rebuild the phrase without free rewards',()=>{
 for(const [i,[t]] of songs.boss.parts.entries()){
   const g=new SyncBattle('boss',t+.1)
   assert.equal(g.part,i)
   assert.equal(g.score,0);assert.equal(g.breaks,0)
   assert.equal(g.boss.hp,g.boss.max)
   assert.equal(g.shots.n,0)
   assert.equal(g.life,7)
 }
 const g=new SyncBattle('boss',122)
 assert.ok(g.bullets.n>0)
 const replay=new SyncBattle('boss',122)
 assert.deepEqual(g.bullets,replay.bullets)
})
test('correction advances and delays cues in audio time; stationary audio freezes gameplay',()=>{
 for(const offset of [-.2,0,.2]){
   const g=new SyncBattle('boss',12,{offset})
   g.advance(13.11-offset)
   assert.equal(g.part,0)
   g.advance(13.16-offset)
   assert.equal(g.part,1)
   const state=[g.time,g.score,g.bullets.n,g.player.y,g.shots.n]
   g.advance(13.16-offset,{up:true})
   assert.deepEqual([g.time,g.score,g.bullets.n,g.player.y,g.shots.n],state)
 }
})
test('huge damage earns a single break per phrase and cannot skip the finale',()=>{
 const g=new SyncBattle('boss',0,{training:true})
 const phases=[]
 for(let i=1;i<=11376;i++){
   g.advance(i/60)
   if(g.part!==phases.at(-1))phases.push(g.part)
   g.hurt(g.boss,1e6)
   assert.equal(g.broken,true)
   assert.equal(g.breaks,g.part+1)
   assert.equal(g.over,undefined)
   if(i===185*60)assert.ok(g.defeated&&g.bullets.n===0)
 }
 assert.deepEqual(phases,[0,1,2,3,4,5,6])
 assert.equal(g.bombs,7);assert.equal(g.breaks,7)
 g.complete();assert.ok(!g.won)
 g.advance(g.song.duration)
 g.complete()
 assert.ok(g.won)
})
test('breaking a shield relieves pressure without suppressing core patterns',()=>{
 const high=new SyncBattle('boss',40),low=new SyncBattle('boss',40)
 high.hurt(high.boss,10000)
 high.advance(41.5);low.advance(41.5)
 assert.ok(high.score>low.score)
 assert.ok(high.bullets.n<low.bullets.n)
 assert.ok(high.bullets.n>0)
})
test('energy balls use larger hit radius, previews cannot hit, bombs clear',()=>{
 for(const c of [0,5]){
   const g=new SyncBattle('boss')
   g.fire({x:290,y:674},0,0,c)
   for(let i=0;i<15;i++)g.incoming()
   assert.equal(g.life,7)
   g.incoming()
   assert.equal(g.life,c===5?6:7)
   assert.equal(g.graze,c===5?0:1)
   assert.ok(g.bomb())
   assert.equal(g.bullets.n,0)
 }
})
test('death stops further damage and scoring',()=>{
 const g=new SyncBattle('boss')
 g.life=1;g.fire({x:g.player.x,y:g.player.y},0,0,0)
 g.advance(.4,{shift:true})
 assert.ok(g.over&&!g.won)
 const score=g.score
 g.complete();g.advance(190)
 assert.equal(g.score,score);assert.ok(!g.won)
})
test('normal inputs can navigate both full charts without bombs or training',()=>{
 for(const id of ['stage','boss']){
   const g=new SyncBattle(id)
   let peak=0
   for(let frame=0;frame<g.song.duration*60;frame+=6){
     g.advance(Math.min(g.song.duration,(frame+6)/60),choose(g))
     peak=Math.max(peak,g.bullets.n)
   }
   assert.ok(g.life>0)
   assert.ok(peak<g.bullets.items.length)
   assert.equal(g.part,g.song.parts.length-1)
   assert.ok(g.resolving)
   if(id==='boss')assert.ok(g.defeated)
   if(g.boss)assert.ok(g.breaks>1)
   else assert.ok(g.kills>10)
   g.complete()
   console.log(id,{peak,life:g.life,graze:g.graze,score:g.score,breaks:g.breaks,kills:g.kills})
   assert.ok(g.won)
 }
})
test('default finale replays intact tail and preserves remaining HP, score and inventory',()=>{
 const g=new SyncBattle('boss',189,{training:true})
 g.hurt(g.boss,70)
 g.advance(g.song.duration)
 const hp=g.boss.hp,score=g.score
 assert.ok(hp>0)
 assert.equal(g.complete(),182.15)
 assert.ok(!g.over&&!g.won)
 g.advance(182.25)
 assert.equal(g.boss.hp,hp);assert.equal(g.score,score)
 assert.equal(g.part,6);assert.equal(g.reprises,1)
 assert.equal(g.bombs,4);assert.equal(g.breaks,0)
 assert.ok(g.bullets.n>=22)
 g.hurt(g.boss,hp)
 assert.ok(g.defeated&&!g.over);assert.equal(g.bomb(),false)
 g.advance(g.song.duration)
 g.complete()
 assert.ok(g.won)
 assert.equal(g.shots.n,0)
})
test('multiple encores neither refill the last HP nor duplicate break rewards',()=>{
 const g=new SyncBattle('boss',189,{training:true,offset:-.25})
 g.hero.fire=()=>{}
 for(let i=0;i<3;i++){
   g.advance(g.song.duration);g.complete()
   assert.equal(g.reprises,i+1)
   assert.ok(!g.won);assert.equal(g.boss.hp,balance.hp[6])
 }
 g.advance(183);g.hurt(g.boss,500);g.hurt(g.boss,500)
 assert.equal(g.breaks,1)
 g.advance(g.song.duration);g.complete()
 assert.ok(g.won)
})
test('survival is opt-in and completes without damaging the final bar',()=>{
 const g=new SyncBattle('boss',189,{survival:true})
 g.advance(g.song.duration);g.complete()
 assert.ok(g.won&&g.boss.hp>0);assert.equal(g.reprises,0)
})
test('onset priority reserves drops, silence and visual-only markers',()=>{
 for(const [id,chart] of Object.entries(charts)){
   const hits=chart.filter(e=>['primary','secondary'].includes(e.role))
   for(const e of hits){
     assert.ok(!['bpm','hat'].includes(e.layer))
     assert.ok(!score[id].rests.some(([a,b])=>e.at>=a&&e.at<b))
   }
   for(const t of score[id].drops)
     assert.ok(hits.some(e=>e.role==='primary'&&e.at===t))
   const primary=hits.filter(e=>e.role==='primary'&&e.at<182)
   for(let i=1;i<primary.length;i++)assert.ok(primary[i].at-primary[i-1].at>=balance.minPrimaryGap)
 }
})
test('layer isolation and default beats are non-damaging, optional grid test fires',()=>{
 for(const layer of ['kick','snare','sub','melody','hat','bpm','all']){
   const g=new SyncBattle('boss',0,{training:true,layer})
   const events=new Set()
   const drain=g.dispatch
   g.dispatch=e=>{
     const before=g.trace.total
     drain(e)
     if(g.trace.total>before)events.add(e.type)
   }
   g.advance(45)
   if(layer==='hat')assert.equal(events.size,0)
   else if(layer==='all')assert.deepEqual(events,new Set(['kick','sub','snare','melody']))
   else assert.deepEqual([...events],[layer==='bpm'?'strong':layer])
 }
})
test('trace samples real dispatch time and a rolling second, not ideal chart time',()=>{
 const g=new SyncBattle('boss',24,{layer:'kick'})
 g.advance(24.57)
 const e=g.trace.attack
 assert.equal(e.scheduled,24.495);assert.equal(e.actual,24.57)
 assert.equal(e.n,16);assert.equal(g.trace.rate,16);assert.equal(g.trace.peak,16)
 g.advance(25.56);assert.equal(g.trace.rate,0)
 assert.ok(g.bullets.n>0)
})
test('damage grows local Power. A break reduces new shots and keeps live ones',()=>{
 const base=new SyncBattle('boss',105),strong=new SyncBattle('boss',105)
 const before=strong.bullets.n
 strong.hurt(strong.boss,strong.boss.hp)
 assert.equal(strong.bullets.n,before);assert.ok(before>0)
 assert.ok(strong.level>base.level)
 base.advance(114);strong.advance(114)
 assert.ok(strong.trace.total<base.trace.total/2)
 assert.equal(new SyncBattle('boss').level,2)
})
test('stress run without breaks keeps the finale passable without pruning the pool',()=>{
 const g=new SyncBattle('boss',0,{training:true})
 g.hero.fire=()=>{}
 let clears=0
 g.clear=()=>{clears++}
 g.advance(g.song.duration)
 assert.equal(clears,0)
 assert.ok(g.trace.peak>=150&&g.trace.peak<260)
 console.log('no-break stress',{peak:g.trace.peak,total:g.trace.total})
})
test('a fixed level comparison shows earned Power suppressing later fire',()=>{
 function route(frozen){
   const g=new SyncBattle('boss',0,{training:true})
   if(frozen)g.gain=()=>{}
   let suite=0
   for(let f=0;f<g.song.duration*60;f+=6){
     const count=g.trace.total
     g.advance(Math.min(g.song.duration,(f+6)/60),choose(g))
     if(g.part===4)suite+=g.trace.total-count
   }
   return {level:g.level,suite,breaks:g.breaks,shots:g.trace.total}
 }
 const normal=route(false),locked=route(true)
 assert.ok(normal.level>locked.level&&normal.breaks>locked.breaks)
 assert.ok(normal.suite<locked.suite)
 console.log({normal,locked})
})
