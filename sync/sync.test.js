import {accents} from './accents.js'
import {motion,spriteSize} from './boss-motion.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SyncBattle} from './battle.js'
import {Transport} from './clock.js'
import {charts,Cursor,beatTime,songs} from './timeline.js'
import {balance,presets} from './difficulty.js'
import {arrange} from './finale-audio.js'
import {arrangement,finaleStart,atSource,loopAt,endAt,cycle,localTime} from './finale-score.js'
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
   assert.equal(g.life,5)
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
 for(let i=1;i<=185*60;i++){
   g.advance(i/60)
   if(g.part!==phases.at(-1))phases.push(g.part)
   g.hurt(g.boss,1e6)
   assert.equal(g.broken,true)
   assert.equal(g.breaks,g.part+1)
   assert.equal(g.over,undefined)
   if(i===185*60)assert.ok(g.defeated&&g.bullets.n===0)
 }
 assert.deepEqual(phases,[0,1,2,3,4,5,6])
 assert.equal(g.bombs,5);assert.equal(g.breaks,7)
 g.complete();assert.ok(!g.won)
 g.advance(g.outro.end)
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
   assert.equal(g.life,5)
   g.incoming()
   assert.equal(g.life,c===5?4:5)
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
   if(id==='boss'){
     assert.ok(g.defeated)
     if(g.audioAt<g.outro.end)g.advance(g.outro.end)
   }
   if(g.boss)assert.ok(g.breaks>1)
   else assert.ok(g.kills>10)
   g.complete()
   console.log(id,{peak,life:g.life,graze:g.graze,score:g.score,breaks:g.breaks,kills:g.kills})
   assert.ok(g.won)
 }
})
test('three reprises retain HP and inventory without replaying the coda or attacks from act one',()=>{
 for(const offset of [-.25,0,.3]){
   const g=new SyncBattle('boss',endAt-.8,{training:true,offset})
   g.hero.fire=()=>{}
   g.hurt(g.boss,70)
   const hp=g.boss.hp,charges=g.bombs
   const played=[],dispatch=g.dispatch
   g.dispatch=e=>{if(e.type==='act')played.push(e.i);dispatch(e)}
   for(let i=0;i<3;i++){
     const edge=endAt+i*cycle
     g.advance(edge+.31);g.complete()
     assert.equal(g.reprises,i+1)
     assert.ok(!g.won&&!g.over&&!g.defeated)
     assert.equal(g.boss.hp,hp);assert.equal(g.bombs,charges)
     assert.equal(g.breaks,0);assert.equal(g.act,2)
     assert.ok(g.bullets.n>0)
   }
   assert.ok(played.length>=5&&played.every(n=>n===2))
   const at=g.audioAt
   g.hurt(g.boss,hp);g.hurt(g.boss,999)
   assert.equal(g.breaks,1);assert.ok(g.defeated&&!g.over)
   assert.equal(g.bomb(),false)
   assert.ok(g.outro.lights.length>0)
   assert.equal(g.bullets.n,0)
   const attacks=g.trace.total
   assert.ok(g.outro.end-at>=4.5&&g.outro.end-at<5)
   g.advance(g.outro.end-.1);g.complete()
   assert.ok(!g.won)
   g.advance(g.outro.end);g.complete()
   assert.ok(g.won&&g.over)
   assert.equal(g.trace.total,attacks)
   assert.equal(g.shots.n,0)
 }
})
test('first pass ending with HP neither kills the boss nor clears the field',()=>{
 const g=new SyncBattle('boss',finaleStart,{training:true,power:20})
 g.advance(endAt);g.complete()
 assert.ok(g.boss.hp>0&&!g.over&&!g.won)
 g.advance(endAt+.2)
 assert.equal(g.reprises,1);assert.ok(g.bullets.n)
})
test('survival is opt-in and completes without damaging the final bar',()=>{
 const g=new SyncBattle('boss',189,{survival:true})
 g.hero.fire=()=>{}
 for(let i=g.time;i<g.song.duration*60;i+=6)
   g.advance(Math.min(g.song.duration,(i+6)/60),choose(g))
 g.complete()
 assert.ok(g.won&&g.boss.hp===g.boss.max);assert.equal(g.reprises,0)
})
test('onset priority reserves drops, silence and visual-only markers',()=>{
 for(const [id,chart] of Object.entries(charts)){
   const hits=chart.filter(e=>['primary','secondary'].includes(e.role))
   for(const e of hits){
     assert.ok(!['bpm','hat'].includes(e.layer))
     const final=id==='boss'&&e.at>=finaleStart
     const rests=final?arrangement.rests.map(pair=>pair.map(atSource)):score[id].rests
     assert.ok(!rests.some(([a,b])=>e.at>=a&&e.at<b),String(e.at))
   }
   for(const t of score[id].drops)
     assert.ok(hits.some(e=>e.role==='primary'&&e.at===t))
   const primary=hits.filter(e=>e.role==='primary'&&e.at<182)
   for(let i=1;i<primary.length;i++)assert.ok(primary[i].at-primary[i-1].at>=balance.minPrimaryGap)
 }
})
test('layer isolation and default beats are non-damaging, optional grid test fires',()=>{
 for(const layer of ['kick','snare','sub','melody','hat','bpm','base','all']){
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
   else if(layer==='all')assert.deepEqual(events,new Set(['kick','sub','snare','melody','riff']))
   else assert.deepEqual([...events],[layer==='bpm'?'strong':layer==='base'?'riff':layer])
 }
})
test('trace samples real dispatch time and a rolling second, not ideal chart time',()=>{
 const g=new SyncBattle('boss',24,{layer:'kick'})
 g.advance(24.57)
 const e=g.trace.attack
 assert.equal(e.scheduled,24.495);assert.equal(e.actual,24.57)
 assert.equal(e.n,63);assert.equal(g.trace.rate,63);assert.equal(g.trace.peak,63)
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
 assert.ok(g.trace.peak>450&&g.trace.peak<700)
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
test('stage snapshots the full run, locks combat, and hands off once through the hook',async()=>{
 const {leaveArrival}=await import('./arrival.js')
 let release
 const g=new SyncBattle('stage',59.75,{life:4,uses:3,power:205,hooks:{beforeBoss:(run,next)=>{release=next}}})
 g.score=2020;g.kills=23;g.graze=61;g.chargeDamage=7
 g.advance(59.9,{right:true,shift:true})
 assert.ok(g.bomb());g.advance(g.song.duration,{right:true,shift:true})
 g.fire({x:50,y:160},1,2,2)
 const {x,y}=g.player
 g.complete()
 assert.equal(g.effects.ultimate,null);assert.ok(g.arrival.lights.length)
 assert.equal(g.bullets.n,0);assert.equal(g.enemies.length,0)
 assert.equal(g.bomb(),false);g.hit()
 assert.equal(g.life,4);assert.equal(g.bombs,2)
 let boss,count=0
 const next=carry=>{boss=new SyncBattle('boss',0,{carry});count++}
 leaveArrival(g,next);leaveArrival(g,next)
 assert.equal(count,0);release();g.arrival.resume()
 leaveArrival(g,next)
 assert.equal(count,1)
 for(const key of ['life','bombs','power','chargeDamage','score','graze','kills','level'])
   assert.equal(boss[key],g[key],key)
 assert.equal(boss.player.x,x);assert.equal(boss.player.y,y)
 assert.equal(boss.effects.ultimate,null)
 assert.equal(boss.boss.r,38)
 assert.equal(boss.trace.total,0)
 boss.advance(1.8)
 assert.equal(boss.trace.total,0)
 boss.advance(1.85)
 assert.equal(boss.trace.total,10)
})
test('X consumes once, blocks repeats, freezes without audio and expires cleanly',()=>{
 const g=new SyncBattle('boss'),u=g.hero.ultimate
 g.fire({x:280,y:250},1,2,1)
 assert.equal(g.bomb(),true);assert.equal(g.bullets.n,0)
 const cast=g.effects.ultimate
 assert.equal(g.bomb(),false);assert.equal(g.bombs,2)
 g.advance(.7)
 assert.equal(cast.age,42)
 assert.equal(cast.remaining,300)
 g.advance(.7)
 assert.equal(cast.remaining,300)
 g.advance(2.7)
 assert.equal(cast.remaining,180)
 assert.equal(g.bomb(),false)
 g.advance(5.7)
 assert.equal(g.effects.ultimate,null);assert.equal(cast.petals.n,0)
 assert.equal(g.hero.damage,1);assert.equal(g.hero.ultimate,u)
 assert.equal(g.bomb(),true)
 g.endUltimate();assert.equal(g.effects.ultimate,null)
})
test('interception turns real enemy bullets into tracking damage up to the limit',()=>{
 const g=new SyncBattle('boss'),u=g.hero.ultimate
 g.hero.fire=()=>{}
 g.bomb();g.advance(.8)
 const e=g.boss,before=e.hp
 for(let j=0;j<u.limit+2;j++)g.fire({x:280,y:608},1,0,0)
 g.advance(.82)
 assert.equal(g.effects.ultimate.absorbed,u.limit)
 assert.equal(g.effects.ultimate.petals.n,u.limit)
 assert.equal(g.bullets.n,2)
 g.advance(2)
 assert.equal(before-e.hp,u.limit*u.damage)
 assert.equal(g.effects.ultimate.petals.n,0)
 g.fire(g.player,1,0,0);g.advance(2.4)
 assert.equal(g.life,4)
 assert.ok(g.effects.ultimate)
})
test('death and victory remove active effects; depleted practice loadout cannot cast',()=>{
 const none=new SyncBattle('boss',0,{uses:0,life:3,power:315})
 assert.equal(none.bomb(),false);assert.equal(none.level,5)
 const g=new SyncBattle('boss',0,{life:1})
 g.bomb();g.advance(1)
 g.hit();g.advance(1.1)
 assert.equal(g.effects.ultimate,null);assert.ok(g.over&&!g.won)
 const end=new SyncBattle('boss',182.5)
 end.bomb();end.hurt(end.boss,10000)
 assert.equal(end.effects.ultimate,null)
 const fresh=new SyncBattle('boss',125)
 assert.equal(fresh.effects.ultimate,null);assert.equal(fresh.bombs,3)
})
test('six profiles share cue times and preserve the original pre-finale suite',()=>{
 const totals=[]
 for(const preset of ['original','tuned','standard','hard','encore','duet']){
   const g=new SyncBattle('boss',0,{preset,training:true})
   g.hero.fire=()=>{}
   const hits=g.chart.filter(e=>e.role==='primary')
   assert.deepEqual(hits,charts.boss.filter(e=>e.role==='primary'))
   let suite=0
   for(let i=1;i<=Math.floor(endAt*60);i++){
     const prev=g.trace.total
     g.advance(i/60)
     if(g.part===4)suite+=g.trace.total-prev
   }
   totals.push([g.trace.total,g.trace.peak,suite])
 }
 assert.deepEqual(totals.slice(0,4),[[2018,116,579],[2262,136,645],[2291,140,649],[2480,160,699]])
 assert.deepEqual(totals[4],[2545,147,753])
 assert.ok(totals[5][2]>totals[4][2]*3)
 for(let i=1;i<4;i++)for(let j=0;j<3;j++)assert.ok(totals[i][j]>totals[i-1][j])
 console.log('profiles [total,peak,suite]',totals)
})
test('one continuous run from the grove to the finale settles rewards once',()=>{
 const stage=new SyncBattle('stage')
 function play(g){
   for(let i=0;i<g.song.duration*60&&!g.over;i+=6)
     g.advance(Math.min(g.song.duration,(i+6)/60),choose(g))
   assert.ok(g.life>0)
 }
 play(stage)
 const points=stage.score
 stage.complete()
 assert.equal(stage.score,points)
 const boss=new SyncBattle('boss',0,{carry:stage.arrival.carry})
 assert.equal(boss.life,stage.life)
 assert.equal(boss.power,stage.power)
 play(boss)
 assert.ok(boss.defeated&&boss.outro)
 if(boss.audioAt<boss.outro.end){
   boss.complete()
   assert.ok(!boss.over)
   boss.advance(boss.outro.end)
 }
 const score=boss.score
 boss.complete();boss.complete()
 assert.ok(boss.won&&boss.defeated)
 assert.equal(boss.score,score+boss.life*2000+boss.bombs*500)
 console.log('continuous',{startPower:stage.power,life:boss.life,graze:boss.graze,breaks:boss.breaks,score:boss.score})
})
test('late rings pressure stationary lanes without making a no-X escape impossible',()=>{
 const contacts=[]
 for(const preset of ['original','tuned','standard','hard','encore','duet']){
   let sum=0
   for(const x of [180,230,280,330,380]){
     const g=new SyncBattle('boss',0,{preset,training:true})
     g.hero.fire=()=>{}
     g.player.x=x
     const hit=g.hit.bind(g)
     g.hit=()=>{sum++;hit()}
     g.advance(g.song.duration)
   }
   contacts.push(sum)
   const g=new SyncBattle('boss',0,{preset})
   for(let frame=0;frame<g.song.duration*60;frame+=6)
     g.advance(Math.min(g.song.duration,(frame+6)/60),choose(g))
   assert.ok(g.life>0&&g.defeated)
 }
 console.log('stationary hits across five positions',contacts)
 assert.ok(contacts[1]>contacts[0])
})
test('finale attack pressure increases across the three acts; gates always lead their rows',()=>{
 const g=new SyncBattle('boss',finaleStart-.1,{training:true})
 g.hero.fire=()=>{}
 const counts=[0,0,0],peak=[0,0,0]
 for(let i=Math.floor(g.clock*60)+1;i<endAt*60;i++){
   const before=g.trace.total
   g.advance(i/60)
   if(g.act<0)continue
   counts[g.act]+=g.trace.total-before
   peak[g.act]=Math.max(peak[g.act],g.bullets.n)
 }
 assert.ok(counts[0]<counts[1]&&counts[1]<counts[2]/2)
 for(const row of g.chart.filter(e=>e.type==='cascade')){
   const warn=g.chart.find(e=>e.type==='lane'&&e.i===Math.floor(row.i/16))
   assert.ok(warn&&row.at-warn.at>=.63)
 }
 console.log('first pass by act',{counts,peak})
})
test('effective finale time rewards leveled fire and timed petal counters',()=>{
 function time(power,x){
   const g=new SyncBattle('boss',finaleStart,{power})
   const xs=[7,14,23]
   let keys={}
   for(let tick=0;tick<60*80&&!g.over&&!g.defeated;tick++){
     if(tick%6===0)keys=choose(g)
     if(x&&tick===xs[0]*60){xs.shift();assert.ok(g.bomb())}
     g.advance(finaleStart+(tick+1)/60,keys)
   }
   assert.ok(g.defeated&&g.life>0)
   return +(g.outro.at-finaleStart).toFixed(3)
 }
 const low=time(20,false),mid=time(180,false),max=time(315,false),skill=time(315,true)
 console.log('finale seconds',{low,mid,max,skill})
 assert.ok(low>mid&&mid>max&&max>skill)
 assert.ok(mid<=45&&max>=30&&skill>22.74)
})
test('in-memory arrangement leaves MP3 samples untouched and accepts separate assets',()=>{
 const rate=1000
 const ctx={createBuffer(ch,n,sr){
   const channels=Array.from({length:ch},()=>new Float32Array(n))
   return {numberOfChannels:ch,length:n,sampleRate:sr,getChannelData:i=>channels[i]}
 }}
 const buf=(n,v)=>{
   const b=ctx.createBuffer(1,n*rate,rate)
   b.getChannelData(0).fill(v)
   return b
 }
 const first=buf(190,.25),phrase=buf(50,.5),tail=buf(5,.75)
 const plan={...arrangement,cuts:arrangement.cuts.map(t=>atSource(t)-finaleStart),tailAt:0}
 const {music,coda}=arrange(ctx,first,phrase,tail,plan)
 const data=music.getChannelData(0)
 assert.equal(data[182000],.25);assert.equal(data[182150],.5)
 assert.equal(data[data.length-1],data[loopAt*rate])
 assert.equal(coda.getChannelData(0)[0],.75)
 assert.ok(coda.getChannelData(0).at(-1)<.01)
 assert.ok(first.getChannelData(0).every(x=>x===.25))
 assert.throws(()=>arrange(ctx,first,buf(1,1),tail,plan))
})
test('sample loop, pause and coda resume share the audible clock and do not layer voices',()=>{
 const starts=[]
 const ctx={currentTime:0,state:'running',createGain:()=>({connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}}),
   createBufferSource:()=>({connect(){},stop(){},start(t,offset){starts.push(offset)},disconnect(){this.off=true}})}
 const clock=new Transport(ctx)
 clock.play({duration:endAt},endAt-.5,loopAt)
 ctx.currentTime=1.545
 assert.equal(clock.position,endAt+1)
 clock.pause();clock.resume()
 assert.ok(Math.abs(starts.at(-1)-localTime(endAt+1))<1e-6)
 clock.closePhrase({buffer:{duration:4.5},at:endAt+1.2})
 ctx.currentTime+=1.045
 const old=clock.tail
 clock.pause();ctx.currentTime+=2;clock.resume()
 assert.ok(old.off)
 assert.ok(Math.abs(starts.at(-1)-.8)<.0001)
 ctx.currentTime+=10
 assert.equal(clock.position,clock.end)
})

test('3.3E+2 keeps the full 2660 HP finale independent of short developer trials',()=>{
 const trial=new SyncBattle('boss',175.05,{shortFinale:true})
 assert.equal(trial.boss.max,260)
 trial.advance(finaleStart)
 assert.equal(trial.boss.max,380)
 const normal=new SyncBattle('boss',finaleStart)
 assert.equal(normal.difficulty,presets.duet)
 assert.equal(normal.chart,charts.boss)
 for(const preset of [undefined,...Object.keys(presets)]){
   const g=new SyncBattle('boss',finaleStart,{preset})
   assert.equal(g.boss.max,2660)
   g.hurt(g.boss,380)
   assert.equal(g.boss.hp,2280)
   assert.ok(!g.defeated&&!g.won)
 }
 assert.equal(trial.boss.max,380)
})
test('sprite reacts to audio cues and defeat without moving the hit circle',()=>{
 assert.equal(spriteSize,130)
 const g=new SyncBattle('boss',0)
 const idle=motion(g)
 g.advance(.55)
 assert.notEqual(motion(g).y,idle.y)
 g.advance(1.9)
 assert.ok(motion(g).strike>0)
 assert.deepEqual(motion(g),motion(new SyncBattle('boss',1.9)))
 g.advance(13.18)
 assert.ok(motion(g).bass>0)
 g.advance(24.55)
 const before={...g.boss},pose=motion(g)
 assert.ok(pose.kick>0&&pose.drop>0)
 assert.equal(g.boss.r,38)
 assert.deepEqual(g.boss,before)
 g.advance(24.55)
 assert.deepEqual(motion(g),pose)
 g.hurt(g.boss,9999)
 g.advance(24.62)
 assert.ok(motion(g).hit>0)
 g.advance(25)
 assert.equal(motion(g).hit,0)
 const end=new SyncBattle('boss',finaleStart)
 end.hurt(end.boss,2660)
 end.advance(finaleStart+.2)
 const fade=motion(end)
 assert.ok(fade.alpha>0&&fade.alpha<1)
 for(const key of ['strike','kick','bass','drop','hit'])assert.equal(fade[key],0)
 end.advance(finaleStart+.6)
 assert.equal(motion(end).alpha,0)
})


test('resources and the HUD reward depend on actual breaks, not phase boundaries',()=>{
 for(const preset of Object.keys(presets)){
   const active=preset==='encore'||preset==='duet'
   const g=new SyncBattle('boss',0,{preset,training:true})
   const uses=active?3:4,step=active?3:2
   assert.equal(g.life,active?5:7)
   assert.equal(g.bombs,uses)
   g.hero.fire=()=>{}
   for(const i of [0,2,3,4,5,6]){
     g.advance(songs.boss.parts[i][0]+.1)
     g.hurt(g.boss,g.boss.max)
     g.hurt(g.boss,1)
     assert.equal(g.bombs,uses+Math.floor(g.breaks/step))
     assert.equal(g.earnedUltimate,g.breaks%step===0)
   }
   assert.equal(g.breaks,6)
 }
})
test('3.3E+1 preserves the entire 3.3E score and increases primary fire by about 15%',()=>{
 function measure(preset,broken){
   const g=new SyncBattle('boss',0,{preset,training:true})
   g.hero.fire=()=>{}
   let primary=0
   const dispatch=g.dispatch
   g.dispatch=e=>{
     const before=g.trace.total
     dispatch(e)
     if(broken&&e.type==='section'&&e.i<6)g.hurt(g.boss,g.boss.max)
     if(e.role==='primary')primary+=g.trace.total-before
   }
   if(broken)g.hurt(g.boss,g.boss.max)
   g.advance(broken?finaleStart-.02:endAt)
   return {primary,chart:g.chart}
 }
 const base=measure('tuned',false),plus=measure('encore',false)
 assert.deepEqual(plus.chart,base.chart)
 const ratio=plus.primary/base.primary
 assert.ok(ratio>1.14&&ratio<1.16)
 const oldBreak=measure('tuned',true),newBreak=measure('encore',true)
 assert.ok(newBreak.primary>oldBreak.primary)
 console.log('primary',base.primary,plus.primary,'broken (1–6)',oldBreak.primary,newBreak.primary)
})

test('duet keeps the old score, respects every rest and schedules only confirmed accents',()=>{
 const legacy=new SyncBattle('boss',0,{preset:'encore'}).chart
 const extra=new Set(['riff','wind','echo'])
 assert.deepEqual(charts.boss.filter(e=>!extra.has(e.type)),legacy)
 const marked=charts.boss.filter(e=>e.type==='wind'&&e.at<endAt-.54)
 assert.deepEqual(marked.map(e=>e.mark),accents)
 for(const {at,tier} of accents){
   assert.ok(legacy.some(e=>e.at===at&&['kick','sub'].includes(e.type)))
   const echo=charts.boss.find(e=>e.type==='echo'&&e.mark.at===at)
   assert.equal(!!echo,tier===2)
   if(echo)assert.ok(Math.abs(echo.at-at-.355)<1e-6)
 }
 const g=new SyncBattle('boss',0,{training:true})
 g.hero.fire=()=>{}
 const dispatch=g.dispatch
 let riffs=0
 g.dispatch=e=>{
   const prior=g.trace.total
   dispatch(e)
   if(g.trace.total===prior)return
   if(e.type==='riff')riffs++
   const rests=e.at<finaleStart?score.boss.rests:arrangement.rests.map(pair=>pair.map(atSource))
   assert.ok(!rests.some(([a,b])=>e.at>=a&&e.at<b),e.type+' at '+e.at)
   assert.ok(!g.rest)
 }
 g.advance(endAt+cycle+.4)
 assert.ok(riffs>650)
})
test('break holds new damage for 1.25 seconds, then answers in a lighter side duet',()=>{
 const full=new SyncBattle('boss',126.5,{training:true})
 const g=new SyncBattle('boss',126.5,{training:true})
 for(const b of [full,g])b.hero.fire=()=>{}
 g.hurt(g.boss,g.boss.hp)
 assert.ok(g.recovering)
 g.advance(127.74)
 assert.equal(g.trace.total,0)
 const events=new Set(),dispatch=g.dispatch
 g.dispatch=e=>{
   const prior=g.trace.total
   dispatch(e)
   if(g.trace.total>prior)events.add(e.type)
 }
 g.advance(142);full.advance(142)
 assert.ok(!g.recovering&&g.broken)
 assert.ok(g.trace.total>150&&g.trace.total<full.trace.total)
 assert.ok(events.has('riff')&&events.has('kick')&&!events.has('echo'))
 g.advance(175.08)
 assert.ok(!g.broken)
})
test('strong strokes use painted poses and voice cues once, with silent warm-up and no timer drift',()=>{
 const calls=[]
 const g=new SyncBattle('boss',181.95,{training:true,hooks:{voice:x=>calls.push(x)}})
 assert.equal(motion(g).pose,'solo')
 assert.equal(calls.length,0)
 g.advance(182.2);g.advance(182.2)
 assert.equal(motion(g).pose,'strike')
 assert.deepEqual(calls.map(x=>x.at),[182.15])
 assert.ok(motion(g).strike>0)
 g.advance(182.8)
 assert.equal(motion(g).pose,'solo')
 const pos={...g.boss}
 assert.deepEqual(motion(g),motion(new SyncBattle('boss',182.8)))
 assert.deepEqual(g.boss,pos)
 g.hurt(g.boss,9999)
 assert.equal(motion(g).pose,'bow')
 g.advance(186)
 assert.equal(calls.length,1)
})

test('duet preserves the first four heavy attacks and opens the reprise crossing',async()=>{
 const {audit}=await import('../tests/finale.js')
 const sample=audit([280,674])
 assert.deepEqual(sample.data.slice(0,4).map(v=>v.shots),[913,1074,1211,1170])
 for(const gate of sample.lanes.slice(4)){
   assert.equal(gate.blocked,0)
   assert.ok(gate.min>=45)
 }
 const g=new SyncBattle('boss',179,{training:true})
 g.hero.fire=()=>{}
 const dispatch=g.dispatch,marked=[]
 g.dispatch=e=>{
   const before=g.trace.total
   dispatch(e)
   if(e.type==='kick'&&[182.15,193.525,204.89,216.245].includes(e.at))
     marked.push(g.trace.total-before)
 }
 g.advance(endAt+cycle-.1)
 // Measured on 038402b. Boss position uses absolute seconds, so the crown
 // skips one more spoke at 227.605 than it does at 204.890.
 assert.deepEqual(marked,[98,96,146,166,145,166])
})

test('a delayed visual pilot can replay through the entire reprise with no guard',async()=>{
 const {run}=await import('../tests/finale.js')
 const sample=run([280,674],'B')
 assert.ok(sample.clear)
 assert.deepEqual(run(sample.pos,sample.mode,sample.codes),sample)
})

test('grove: every attack has one live musician, rests and raw Hats are silent',()=>{
 const g=new SyncBattle('stage',0,{training:true})
 g.hero.fire=()=>{}
 const hits=charts.stage.filter(e=>['primary','secondary'].includes(e.role))
 const bells=hits.filter(e=>e.type==='bell')
 assert.equal(bells.length,16)
 assert.ok(bells.every(b=>charts.stage.some(e=>e.type==='hat'&&e.at===b.at)))
 assert.equal(new Set(hits.map(e=>e.at)).size,hits.length)
 assert.equal(charts.stage.filter(e=>e.type==='entry').length,hits.length)
 const issue=g.dispatch,heard=[]
 g.dispatch=event=>{
   const before=g.trace.total
   const actor=event.seat&&g.enemies.find(e=>e.seat===event.seat)
   issue(event)
   if(g.trace.total===before)return
   assert.ok(actor&&actor.played&&!actor.dead&&actor.age>=50)
   assert.ok(Math.hypot(actor.x-event.seat.x,actor.y-event.seat.y)<1)
   assert.ok(!score.stage.rests.some(([a,b])=>event.at>=a&&event.at<b))
   if(event.type==='snare')assert.ok(Number.isFinite(actor.angle))
   if(event.type==='sub')assert.ok(actor.charging)
   heard.push(event)
 }
 for(let t=0;t<60;t+=.137)g.advance(t)
 g.advance(g.song.duration)
 assert.deepEqual(heard,hits)
 assert.equal(g.enemies.length,0)
 assert.equal(g.trace.total,397)
 assert.equal(g.part,4)
})

test('grove: killing a musician cancels its attack, seek restores the same unbroken orchestra',()=>{
 const g=new SyncBattle('stage')
 g.advance(1)
 assert.equal(g.enemies[0].seat.instrument,'flute')
 g.hurt(g.enemies[0],g.enemies[0].hp)
 g.advance(1.5)
 assert.equal(g.trace.total,0)
 assert.equal(g.kills,1)
 // Compare two warm-ups. A training collision ends the incoming loop for that
 // frame, while a seek suppresses all collisions during reconstruction.
 const full=new SyncBattle('stage')
 full.warming=true
 const actors=game=>game.enemies.map(e=>[e.seat.instrument,e.x,e.y,e.played,e.charging])
 const field=game=>game.bullets.items.slice(0,game.bullets.n).map(b=>[b.x,b.y,b.c]).sort()
 for(const at of [8.61,23.65,32,40.6,52.46,58.9]){
   full.advance(at)
   const seek=new SyncBattle('stage',at)
   assert.deepEqual(actors(seek),actors(full))
   assert.deepEqual(field(seek),field(full))
 }
})

test('grove: central delayed route is replayable without X, damage or an early end',async()=>{
 const {keys,observe,steer}=await import('../tests/finale.js')
 function run(replay){
   const g=new SyncBattle('stage'),queue=[],codes=[]
   for(let i=0;i<600;i++){
     queue.push(observe(g,queue.at(-1)))
     const code=replay?replay[i]:queue.length>2?steer(g,queue.shift(),null):[0,0,1]
     codes.push(code)
     g.advance((i+1)/10,keys(code))
     assert.equal(g.life,5)
     assert.ok(!g.player.inv&&!g.training&&!g.guarded)
   }
   g.advance(g.song.duration)
   g.complete()
   const {power,bombs,life}=g.arrival.carry
   assert.equal(bombs,3)
   assert.equal(life,5)
   assert.equal(g.level,2)
   assert.equal(g.trace.total,397)
   return {codes,power,score:g.score}
 }
 const actual=run()
 assert.deepEqual(run(actual.codes),actual)
})

test('grove art: swapping one sheet selects independent native cells without changing the score',async()=>{
 const {loadSheets,drawSheet}=await import('./instrument-art.js')
 const before=JSON.stringify(charts.stage)
 const create=()=>({naturalHeight:200,naturalWidth:800,async decode(){}})
 const art=await loadSheets({drum:'test-only',flute:null},create)
 assert.deepEqual(Object.keys(art),['drum'])
 const cells=[]
 const ctx={drawImage(im,...args){
   assert.equal(im.src,'test-only')
   cells.push(args.shift())
   assert.deepEqual(args,[0,200,200,-50,-50,100,100])
 }}
 for(const t of [-.6,-.25,0,.19,.5])drawSheet(ctx,art.drum,t,t>=0,0)
 drawSheet(ctx,{...art.drum,frames:5},0,true,2)
 drawSheet(ctx,{...art.drum,frames:1},0,true,2)
 assert.deepEqual(cells,[0,200,400,600,0,800,0])
 assert.equal(JSON.stringify(charts.stage),before)
})

test('道中有效傷害只發實物，未拾取不成長，滿級拾取換分且保留場上道具',()=>{
 for(const power of [19,314,315]){
   const g=new SyncBattle('stage',0,{power})
   const e={kind:1,hp:25,x:150,y:200,spark:1}
   g.hurt(e,23)
   assert.equal(g.items.n,0)
   g.hurt(e,200)
   assert.equal(g.harvest.dropped,1)
   assert.equal(g.items.n,1)
   assert.equal(g.chargeDamage,1)
   assert.equal(g.power,power)
   const score=g.score
   g.items.add(450,260,0,0,1)
   Object.assign(g.items.items[0],{x:g.player.x,y:g.player.y})
   g.advance(.02)
   assert.equal(g.items.n,1)
   assert.equal(g.harvest.picked,1)
   assert.equal(g.power,Math.min(315,power+1))
   assert.equal(g.score-score,power===315?200:0)
   assert.equal(g.level,power===19?2:5)
 }
})
test('霧散清場後只回收既有道具，無新增攻擊、接觸傷害或消散獎勵',()=>{
 const g=new SyncBattle('stage',56.5,{power:85})
 g.player.inv=0
 g.items.add(40,50,0,0,1)
 const before=[g.kills,g.score,g.life,g.trace.total]
 assert.ok(g.bullets.n&&g.enemies.length)
 g.advance(56.53)
 assert.ok(g.mist.actors.length&&g.mist.lights.length)
 assert.equal(g.enemies.length+g.bullets.n,0)
 g.advance(g.song.duration)
 assert.equal(g.power,86)
 assert.equal(g.items.n+g.shots.n+g.bullets.n,0)
 assert.deepEqual([g.kills,g.score,g.life,g.trace.total],before)
 g.complete()
 assert.equal(g.arrival.carry.power,86)
})
