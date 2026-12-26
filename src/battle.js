import {credit,purse} from './progression.js'
import {drop,moveItems} from './power.js'
import {defaultHero,prepareHero} from './character.js'
import {shrine,intro} from './shrine.js'
export const W=560,H=800
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export class Pool{
 constructor(n){this.items=Array.from({length:n},()=>({}));this.n=0}
 add(x,y,vx,vy,c,turn=0,delay=0){
   if(this.n===this.items.length)return
   let b=this.items[this.n++]
   b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.c=c;b.turn=turn;b.delay=delay;b.age=0;b.grazed=false;b.tracking=false
 }
 drop(i){
   let tmp=this.items[i]
   this.items[i]=this.items[--this.n];this.items[this.n]=tmp
 }
}
// Squared closest distance along a relative displacement over one simulation tick.
export function distance(x,y,dx,dy){
 const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1)
 return (x+t*dx)**2+(y+t*dy)**2
}
export class Battle{
 constructor(event=()=>{},stage=shrine,hero=defaultHero,{random=Math.random,hooks={},skills={},growth}={}){
   this.random=random;this.hooks=hooks;this.pending=null;this.visited=new Set()
   this.purse=purse()
   this.stage=stage;this.hero=prepareHero(hero,skills,growth);this.event=event
   this.player={x:280,y:674,focus:false,inv:0,cd:0,dx:0,dy:0}
   this.bullets=new Pool(2048);this.shots=new Pool(this.hero.shotCapacity);this.sparks=new Pool(480)
   this.enemies=[];this.reveal=null
   this.items=new Pool(40);this.options=[]
   this.power=this.upgrade=0;this.level=1
   this.time=this.score=this.graze=this.kills=this.ring=this.finish=0
   this.life=this.hero.lives;this.bombs=this.hero.bombs
   this.effects={skill:null,ultimate:null}
 }
 // Each story cue can hold simulation until its one-shot continuation runs.
 cue(name){
   if(!this.visited.has(name)){
     this.visited.add(name)
     const handler=this.hooks[name]
     if(handler){
       this.pending=name
       const entry=this.hero.story?.[this.stage.id]?.[name]
       const scene=name==='stageEnd'&&typeof entry==='object'?
         entry?.[this.won?'win':'loss']:entry
       handler(this,()=>{if(this.pending===name)this.pending=null},scene)
     }
   }
   return !this.pending
 }
 get coins(){return this.purse.coins}
 emit(e,a,speed,color,turn=0,delay=0){
   this.bullets.add(e.x,e.y,Math.cos(a)*speed,Math.sin(a)*speed,color,turn,delay)
 }
 burst(e,c,n){
   for(let i=0;i<n;i++){
     let a=i*2.4,v=1+i%7
     this.sparks.add(e.x,e.y,v*Math.sin(a),v*Math.cos(a),c)
   }
 }
 clear(){
   let b=this.bullets
   for(let i=0;i<b.n;i+=3)this.burst(b.items[i],2,1)
   b.n=0
 }
 activate(slot){
   const ability=this.hero[slot]
   if(!ability||this.reveal||this.pending||this.finish||this.over||this.effects[slot])return false
   if(slot==='ultimate'&&!this.bombs)return false
   const cast=ability.activate(this)
   if(!cast)return false
   this.effects[slot]=cast
   if(slot==='ultimate')this.bombs--
   this.event(slot==='ultimate'?'bomb':'skill')
   return true
 }
 bomb(){return this.activate('ultimate')}
 skill(){return this.activate('skill')}
 tickEffect(slot){
   const cast=this.effects[slot]
   if(cast&&!this.hero[slot].tick?.(this,cast))this.effects[slot]=null
 }
 hurt(e,n){
   if(this.reveal||e.dead||e.kind===2&&e.age<intro)return
   e.hp-=n;e.flash=3;this.score+=10*n
   if(e.hp>0)return
   this.burst(e,1,e.kind===2?80:18)
   if(this.stage.next(this,e))return
   credit(this,e)
   this.kills++;this.score+=e.kind===2?50000:1000;e.dead=true;this.event('pop')
   if(e.kind===2){this.clear();this.won=true;this.finish=155;this.event("victory")}
   else drop(this,e)
 }
 updateShots(){
   const pool=this.shots
   for(let i=pool.n-1;i>=0;i--){
     let b=pool.items[i],hit=false
     for(let e of this.enemies){
       if(!e.dead&&distance(b.x-e.x,b.y-e.y,b.vx,b.vy)<(e.r+this.hero.shotRadius)**2){
         this.hurt(e,this.hero.damage);this.burst(b,2,2);hit=true;break
       }
     }
     b.x+=b.vx;b.y+=b.vy
     if(hit||b.y<0||b.x<0||b.x>W)pool.drop(i)
   }
 }
 incoming(){
   let p=this.player,pool=this.bullets
   for(let i=pool.n-1;i>=0;i--){
     let b=pool.items[i]
     if(++b.age===65&&b.turn){
       const a=Math.atan2(b.vy,b.vx)+b.turn
       const speed=Math.hypot(b.vx,b.vy)
       b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed
     }
     if(b.delay&&b.age>=b.delay&&b.age<b.delay+32){
       b.vx*=1.024;b.vy*=1.024
     }
     b.x+=b.vx;b.y+=b.vy
     if(b.x<-20||b.x>W+20||b.y<-30||b.y>H+20){pool.drop(i);continue}
     if(p.inv)continue
     const d=distance(b.x-p.x,b.y-p.y,p.dx-b.vx,p.dy-b.vy)
     if(d<=(this.hero.radius+4)**2){this.hit();return}
     if(!b.grazed&&d<=this.hero.graze**2){
       b.grazed=true;this.score+=this.hero.grazePoints;this.graze++;this.ring=12
       this.burst(p,2,5);this.event('graze')
     }
   }
 }
 hit(){
   this.clear();this.burst(this.player,0,45);this.event('hit')
   this.player.inv=this.hero.hitInvincibility
   if(--this.life===0)this.finish=50
 }
 step(k={}){
   if(this.over||this.pending)return
   if(this.reveal){
     this.stage.advanceRelease(this)
     this.time++
     return
   }
   if(!this.cue('beforeStage'))return
   if(!this.finish&&this.time===this.stage.bossAt&&!this.visited.has('beforeBoss')){
     this.clear();this.enemies.length=0
     if(!this.cue('beforeBoss'))return
   }
   if(this.won&&!this.cue('afterBoss'))return
   let fx=this.sparks
   for(let i=fx.n-1;i>=0;i--){
     let b=fx.items[i];b.x+=b.vx;b.y+=b.vy;b.vx*=.93;b.vy*=.93
     if(++b.age>24)fx.drop(i)
   }
   if(this.finish){
     if(this.won&&this.finish>52&&this.finish%15===0){
       this.burst({x:280+Math.sin(this.finish)*178,y:160+this.finish%51*6},this.finish%4,36)
     }
     if(this.finish>1)this.finish--
     else if(this.cue('stageEnd')){this.over=true;this.finish=0}
     return
   }
   let p=this.player
   p.focus=!!k.shift
   let x=(+!!k.right)-(+!!k.left),y=(+!!k.down)-(+!!k.up)
   let v=(p.focus?this.hero.slow:this.hero.fast)/(Math.hypot(x,y)||1)
   p.dx=clamp(p.x+x*v,12,W-12)-p.x;p.dy=clamp(p.y+y*v,16,H-16)-p.y
   p.x+=p.dx;p.y+=p.dy
   if(p.inv)p.inv--
   if(this.ring)this.ring--
   if(p.cd)p.cd--
   moveItems(this)
   this.hero.prepare?.(this)
   if(k.skill)this.skill()
   if(!p.cd){this.hero.fire(this);p.cd=this.hero.shotInterval;this.event('shot')}
   this.stage.wave(this)
   for(let e of this.enemies){
     if(e.flash)e.flash--
     this.stage.move(this,e)
     if(this.effects.skill)this.hero.skill.affect?.(this,e,this.effects.skill)
     if(this.effects.ultimate)this.hero.ultimate.affect?.(this,e,this.effects.ultimate)
     if(!p.inv&&!e.dead&&(e.kind!==2||e.age>=intro)&&Math.hypot(e.x-p.x,e.y-p.y)<e.r*.74+this.hero.radius){
       if(e.dash)e.dead=true
       this.hit()
     }
   }
   this.tickEffect('skill')
   this.tickEffect('ultimate')
   if(!this.finish)this.updateShots()
   for(let i=this.enemies.length-1;i>=0;i--)if(this.enemies[i].dead)this.enemies.splice(i,1)
   if(this.reveal){
     this.shots.n=0
     this.sparks.n=0
   }else if(!this.finish)this.incoming()
   this.time++
 }
}
