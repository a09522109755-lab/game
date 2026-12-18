import {Battle,distance} from '../src/battle.js'
import {Trace} from './trace.js'
import {balance as cfg} from './difficulty.js'
import {songs,charts,Cursor,section,finaleStart} from './timeline.js'
import {position,cue} from './patterns.js'
const scene={
 id:'sync',bossAt:Infinity,wave(){},
 move(g,e){
   e.age++
   if(e.kind===2)Object.assign(e,position(g.clock))
   else{
     const t=g.clock-e.at
     e.x=280+e.side*(154-162*Math.sin(t*1.65+e.index*.36))
     e.y=-30+Math.min(t,1)*191+Math.max(0,t-1.52)*395
     if(e.y>850)e.dead=true
   }
 }
}
export class SyncBattle extends Battle{
 constructor(track,seconds=0,{offset=0,training=false,survival=false,layer='all',power=cfg.startPower,event=()=>{}}={}){
   super(event,scene)
   this.track=track;this.song=songs[track]
   this.training=training;this.offset=offset
   this.life=cfg.lives;this.bombs=cfg.bombs
   this.survival=survival;this.layer=layer;this.trace=new Trace()
   this.epoch=0;this.reprises=0;this.defeated=false;this.rest=false
   this.power=power;this.chargeDamage=0
   this.level=this.hero.thresholds.filter(n=>n<=power).length
   this.part=-1;this.breaks=0;this.broken=false;this.charge=this.aimAt=-50
   this.pluck=this.snap=this.bass=this.dropAt=this.lastKick=this.lastGlint=this.lastStrong=this.warn=this.breakAt=-50
   this.tick=-1;this.bar=-1;this.barAt=this.beatAt=-50
   this.dispatch=e=>{
     const count=this.trace.total
     cue(this,e)
     if(!this.warming&&(this.layer==='all'||e.layer==='all'||e.layer===this.layer))
       this.trace.record(e,this.audioAt,this.trace.total-count)
   }
   // Rebuild the recent pattern without awarding HP damage, score or items.
   this.time=Math.max(0,Math.floor((seconds+offset-12)*60))
   if(track==='boss')this.enemies.push({kind:2,r:38,x:280,y:140,age:130,flash:0})
   this.cursor=new Cursor(charts[track],this.clock)
   this.warming=true
   this.enter(section(this.song,this.clock))
   this.advance(seconds,{})
   this.warming=false
   this.trace.peak=this.bullets.n
   this.player.inv=seconds>0?cfg.seekProtection:0
   this.player.cd=0;this.shots.n=0;this.sparks.n=0
   this.score=this.graze=this.kills=0
 }
 get clock(){return this.time/60}
 get boss(){return this.track==='boss'?this.enemies[0]:null}
 enter(i){
   if(i===this.part)return
   this.part=i
   if(!this.boss)return
   this.broken=false
   this.boss.hp=this.boss.max=this.song.parts[i][2]
   if(!this.warming)this.event('change')
 }
 advance(seconds,input={}){
   // Only the decoded audio position can advance combat; display rate is irrelevant.
   this.audioAt=seconds
   const target=Math.floor((seconds+this.offset+this.epoch)*60+1e-6)
   while(this.time<target&&!this.over){
     this.trace.begin(this.time)
     this.cursor.drain((this.time+1)/60-this.epoch,this.dispatch)
     if(!this.warming)this.trace.peak=Math.max(this.trace.peak,this.bullets.n)
     if(this.defeated){this.player.inv=2;this.player.cd=2}
     if(this.warming){
       this.player.inv=90
       this.player.cd=2
     }
     super.step(input)
     if(this.defeated)this.shots.n=0
     if(!this.life){this.over=true;this.won=false}
   }
 }
 // Only called at the actual end of a decoded source. Finish the original
 // coda even after a quick kill. Unfinished fights replay the unedited tail.
 complete(){
   if(this.over||this.audioAt<this.song.duration-.002)return
   if(this.boss&&!this.survival&&!this.defeated){
     this.reprises++
     this.epoch+=this.song.duration-finaleStart
     this.cursor=new Cursor(charts.boss,finaleStart)
     this.resolving=false;this.rest=false;this.warn=-50
     return finaleStart
   }
   this.over=this.won=true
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
 hurt(e,n){
   if(this.warming||e.dead||this.over||this.defeated)return
   if(!this.broken)this.gain(Math.min(e.hp,n))
   if(e.kind!==2){
     e.hp-=n;e.flash=3;this.score+=n*10
     if(e.hp<=0){
       e.dead=true;this.score+=600;this.kills++;this.burst(e,1,20);this.event('pop')
     }
     return
   }
   if(this.broken){this.score+=n*2;return}
   e.hp=Math.max(0,e.hp-n);e.flash=2;this.score+=n*10
   if(!e.hp){
     this.broken=true;this.breaks++;this.breakAt=this.clock
     this.score+=cfg.breakScore;this.burst(e,1,32);this.event('upgrade')
     this.gain(0,cfg.breakPower)
     if(this.breaks%cfg.breakEvery===0)this.bombs++
     if(this.part===6){
       this.defeated=true;this.clear()
       this.player.inv=2
     }
   }
 }
 activate(slot){return !this.defeated&&super.activate(slot)}
 hit(){
   if(this.defeated)return
   if(this.training){this.player.inv=35;return}
   super.hit()
 }
 fire(source,angle,speed,color,curve=0,turn=0){
   const pool=this.bullets
   if(pool.n===pool.items.length)return
   this.emit(source,angle,speed,color,turn)
   const b=pool.items[pool.n-1]
   if(!this.warming)this.trace.shot()
   b.turnAt=0
   b.radius=color===5?cfg.sub.radius:color===4?3:4
   b.curve=curve
 }
 incoming(){
   const p=this.player,pool=this.bullets
   for(let i=pool.n-1;i>=0;i--){
     const b=pool.items[i]
     b.age++
     let da=b.age<122?b.curve:0
     if(b.turnAt&&b.age===b.turnAt)da+=b.turn
     if(da){
       const c=Math.cos(da),s=Math.sin(da),x=b.vx,y=b.vy
       b.vx=c*x-s*y;b.vy=s*x+c*y
     }
     if(b.turnAt&&b.age>b.turnAt&&b.age<b.turnAt+20){b.vx*=1.029;b.vy*=1.029}
     const d=distance(b.x-p.x+p.dx,b.y-p.y+p.dy,b.vx-p.dx,b.vy-p.dy)
     b.x+=b.vx;b.y+=b.vy
     if(b.x<-32||b.x>592||b.y<-32||b.y>832||b.age>=465){pool.drop(i);continue}
     if(p.inv||b.age<=cfg.harmlessFrames)continue
     if(d<=(b.radius+this.hero.radius)**2){this.hit();return}
     if(!b.grazed&&d<(this.hero.graze+b.radius-4)**2){
       b.grazed=true;this.graze++;this.score+=this.hero.grazePoints
       this.ring=12;this.burst(p,2,4);this.event('graze')
     }
   }
 }
}
