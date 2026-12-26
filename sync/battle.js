import {credit} from '../src/progression.js'
import {moveInstrument} from './instruments.js'
import {bearing} from './gates.js'
import {Battle,distance} from '../src/battle.js'
import {Trace} from './trace.js'
import {syncMio} from './ultimate.js'
import {beginArrival} from './arrival.js'
import {balance as cfg,relay,profile,practiceLimits} from './difficulty.js'
import {songs,eventsFor,Cursor,section,finaleStart} from './timeline.js'
import {cadence,arrangement,loopAt,cycle} from './finale-score.js'
import {position,cue} from './patterns.js'
const scene={
 id:'sync',bossAt:Infinity,wave(){},
 move(g,e){
   e.age++
   if(e.kind===2)Object.assign(e,position(g.clock))
   else moveInstrument(g,e)
 }
}
export class SyncBattle extends Battle{
 constructor(track,seconds=0,{offset=0,training=false,survival=false,layer='all',power=cfg.startPower,
   preset,shortFinale=false,life,uses,carry,hero=syncMio,hooks={},event=()=>{}}={}){
   super(event,scene,carry?.hero??hero,{hooks})
   this.shortFinale=shortFinale
   this.difficulty=profile(preset)
   this.chart=eventsFor(track,this.difficulty)
   this.campaign=!!carry?.campaign
   if(carry?.purse)this.purse=carry.purse
   if(track==='stage')this.harvest={dropped:0,picked:0,value:relay.overflowScore,bonus:0}
   this.track=track;this.song=songs[track]
   this.training=training;this.offset=offset
   const {resources}=this.difficulty
   const startingUses=this.hero.ultimate===syncMio.ultimate?resources.bombs:this.hero.ultimate.uses
   this.life=carry?.life??Math.max(1,Math.min(practiceLimits.lives,Math.floor(life??resources.lives)))
   this.bombs=carry?.bombs??Math.max(0,Math.min(practiceLimits.uses,Math.floor(uses??startingUses)))
   this.survival=survival;this.layer=layer;this.trace=new Trace()
   this.act=-1;this.laneAt=-50;this.outro=null;this.startedAt=seconds
   this.epoch=0;this.reprises=0;this.defeated=false;this.rest=false
   this.power=Math.min(this.hero.maximum,Math.max(0,Math.floor(carry?.power??power)));this.chargeDamage=carry?.chargeDamage??0
   this.level=this.hero.thresholds.filter(n=>n<=this.power).length
   this.part=-1;this.breaks=0;this.broken=false;this.charge=this.aimAt=-50
   this.pluck=this.snap=this.bass=this.dropAt=this.lastKick=this.lastGlint=this.lastStrong=this.warn=this.breakAt=-50
   this.windAt=this.accentAt=-50
   this.tick=-1;this.bar=-1;this.barAt=this.beatAt=-50
   this.dispatch=e=>{
     const count=this.trace.total
     cue(this,e)
     if(!this.warming&&(this.layer==='all'||e.layer==='all'||e.layer===this.layer))
       this.trace.record(this.epoch?{...e,at:e.at+this.epoch}:e,this.audioAt,this.trace.total-count)
   }
   // Rebuild the recent pattern without awarding HP damage, score or items.
   this.time=Math.max(0,Math.floor((seconds+offset-12)*60))
   if(track==='boss')this.enemies.push({kind:2,r:38,x:280,y:140,age:130,flash:0})
   this.cursor=new Cursor(this.chart,this.clock)
   this.warming=true
   this.enter(section(this.song,this.clock))
   if(this.part===6)this.act=this.chart.findLast(e=>e.type==='act'&&e.at<=this.clock)?.i??0
   this.advance(seconds,{})
   this.warming=false
   this.trace.peak=this.bullets.n
   this.player.inv=seconds>0?cfg.seekProtection:0
   this.player.cd=0;this.shots.n=0;this.sparks.n=0
   this.score=carry?.score??0;this.graze=carry?.graze??0;this.kills=carry?.kills??0
   if(carry){
     Object.assign(this.player,carry.player)
     this.options=carry.options.map(o=>({...o}))
     this.player.inv=60
   }
 }
 get recovering(){
   return this.broken&&this.clock-this.breakAt<(this.difficulty.accompaniment?.breath??0)
 }
 get earnedUltimate(){return this.breaks>0&&this.breaks%this.difficulty.resources.breakEvery===0}
 get clock(){return this.time/60}
 get boss(){return this.track==='boss'?this.enemies[0]:null}
 enter(i){
   if(i===this.part)return
   this.part=i
   if(!this.boss)return
   this.broken=false
   this.boss.hp=this.boss.max=i===6&&this.shortFinale?practiceLimits.shortHP:this.song.parts[i][2]
   if(!this.warming)this.event('change')
 }
 advance(seconds,input={}){
   // Only the decoded audio position can advance combat; display rate is irrelevant.
   this.audioAt=seconds
   const target=Math.floor((seconds+this.offset)*60+1e-6)
   while(this.time<target&&!this.over){
     this.trace.begin(this.time)
     if(this.defeated){
       this.outro.elapsed=Math.max(0,seconds-this.outro.at)
       this.time=target
       break
     }
     const next=(this.time+1)/60
     this.cursor.drain(next-this.epoch,this.dispatch)
     if(this.boss&&!this.survival&&next>=this.song.duration+this.epoch){
       this.epoch=++this.reprises*cycle
       this.cursor=new Cursor(this.chart,loopAt)
       this.cursor.drain(next-this.epoch,this.dispatch)
     }
     if(!this.warming)this.trace.peak=Math.max(this.trace.peak,this.bullets.n)
     if(this.warming){
       this.player.inv=90
       this.player.cd=2
     }
     // Let the last volley leave naturally. Continue moving and collecting.
     if(this.mist)this.player.cd=2
     super.step(input)
     if(this.defeated)this.shots.n=this.sparks.n=0
     if(!this.life){this.over=true;this.won=false;this.endUltimate()}
   }
 }
 // A kill schedules a real musical release. No further cue can deal damage.
 release(){
   this.defeated=true;this.resolving=true;this.endUltimate()
   this.player.inv=2
   const at=this.audioAt,tail=cadence(at)
   const lights=this.bullets.items.slice(0,this.bullets.n).map(({x,y,c})=>({x,y,c}))
   this.outro={at,tail,end:tail+arrangement.tailLength,elapsed:0,lights}
   this.bullets.n=this.sparks.n=0
 }
 complete(){
   if(this.over)return
   if(this.boss&&this.outro){
     if(this.audioAt<this.outro.end-.0001)return
   }else if((this.boss&&!this.survival)||this.audioAt<this.song.duration-.002)return
   this.over=this.won=true
   this.endUltimate()
   if(this.track==='stage'){beginArrival(this);return}
   this.score+=this.life*2000+this.bombs*500
   this.shots.n=this.bullets.n=0
 }
 gain(n,bonus=0){
   if(this.power>=this.hero.maximum)return
   this.chargeDamage+=n
   const earned=Math.floor(this.chargeDamage/cfg.damagePerPower)
   this.chargeDamage%=cfg.damagePerPower
   this.power=Math.min(this.hero.maximum,this.power+earned+bonus)
   while(this.power>=this.hero.thresholds[this.level]){
     this.level++;this.upgrade=84;this.event('upgrade')
   }
 }
 hurt(e,n,source){
   if(source==='petal'&&this.part===6&&this.boss)n=cfg.finalePetal
   if(!this.life||this.warming||e.dead||this.over||this.defeated)return
   if(e.kind===2&&!this.broken)this.gain(Math.min(e.hp,n))
   if(e.kind!==2){
     // The original damage budget mints physical tokens, never instant Power.
     this.chargeDamage+=Math.min(e.hp,n)
     const value=Math.floor(this.chargeDamage/cfg.damagePerPower)
     if(value){
       this.chargeDamage%=cfg.damagePerPower
       this.items.add(Math.max(16,Math.min(544,e.x)),Math.max(54,e.y),0,-1.6,value)
       this.harvest.dropped+=value
     }
     e.hp-=n;e.flash=3;this.score+=n*10
     if(e.hp<=0){
       credit(this,e)
       e.dead=true;this.score+=600;this.kills++;this.burst(e,e.spark,20);this.event('pop')
     }
     return
   }
   if(this.broken){this.score+=n*2;return}
   e.hp=Math.max(0,e.hp-n);e.flash=2;this.score+=n*10
   if(!e.hp){
     this.broken=true;this.breaks++;this.breakAt=this.clock
     this.score+=cfg.breakScore;this.burst(e,1,32);this.event('upgrade')
     this.gain(0,cfg.breakPower)
     this.restored=this.campaign&&this.earnedUltimate&&this.life<relay.restoreBelow
     if(this.restored)this.life++
     if(this.earnedUltimate)this.bombs++
     if(this.part===6)this.release()
   }
 }
 endUltimate(){
   const cast=this.effects.ultimate
   if(cast)this.hero.ultimate.end?.(this,cast)
   this.effects.ultimate=null
 }
 get guarded(){
   return this.effects.ultimate&&this.hero.ultimate.guard?.(this.effects.ultimate)
 }
 activate(slot){return !this.defeated&&super.activate(slot)}
 hit(){
   if(this.defeated||this.over||this.guarded)return
   if(this.training){this.player.inv=35;return}
   super.hit()
 }
 fire(source,angle,speed,color,curve=0,turn=0,reverse=0){
   const pool=this.bullets
   if(pool.n===pool.items.length)return
   // Leave aimed fans, delayed turns, bass and the gold rows on their cues.
   if(this.reprises&&this.act===2&&!turn&&color!==1&&color!==5)
     angle=bearing(this,source,angle,speed,curve,reverse)
   this.emit(source,angle,speed,color,turn)
   const b=pool.items[pool.n-1]
   if(!this.warming)this.trace.shot()
   b.turnAt=color===8?68:0
   b.radius=color===5?(this.boss?this.difficulty.subRadius:cfg.sub.radius):color===4||color>=6?3:4
   b.curve=curve;b.reverse=reverse
 }
 incoming(){
   const p=this.player,pool=this.bullets
   for(let i=pool.n-1;i>=0;i--){
     const b=pool.items[i]
     b.age++
     let da=b.age<122?(b.reverse&&b.age>65?b.reverse:b.curve):0
     if(b.turnAt&&b.age===b.turnAt)da+=b.turn
     if(da){
       const c=Math.cos(da),s=Math.sin(da),x=b.vx,y=b.vy
       b.vx=c*x-s*y;b.vy=s*x+c*y
     }
     if(b.turnAt&&b.age>b.turnAt&&b.age<b.turnAt+20){b.vx*=1.029;b.vy*=1.029}
     const d=distance(b.x-p.x+p.dx,b.y-p.y+p.dy,b.vx-p.dx,b.vy-p.dy)
     b.x+=b.vx;b.y+=b.vy
     if(b.x<-32||b.x>592||b.y<-32||b.y>832||b.age>=465){pool.drop(i);continue}
     if(p.inv||this.guarded||b.age<=cfg.harmlessFrames)continue
     if(d<=(b.radius+this.hero.radius)**2){this.hit();return}
     if(!b.grazed&&d<(this.hero.graze+b.radius-4)**2){
       b.grazed=true;this.graze++;this.score+=this.hero.grazePoints
       this.ring=12;this.burst(p,2,4);this.event('graze')
     }
   }
 }
}
