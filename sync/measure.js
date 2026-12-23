// Reproduce the release tables with ordinary 60 Hz simulation. No game hooks
// are installed in the distribution. Run from the project root.
import fs from 'node:fs'
import {Battle} from '../src/battle.js'
import {bossAt,intro} from '../src/shrine.js'
import {seeded,route} from '../tests/balance.js'
import {choose} from '../tests/route.js'
import {SyncBattle} from './battle.js'
import {endAt,finaleStart} from './finale-score.js'
import {accentAt,shapeNames} from './accents.js'

// Keep historical release tables intact unless explicitly regenerating them.
const dir=process.argv[2]??'test-results/measure'
fs.mkdirSync(dir,{recursive:true})
const csv=(name,rows)=>fs.writeFileSync(dir+'/'+name+'.csv','\ufeff'+rows.map(row=>row.join(',')).join('\n')+'\n')
const r=x=>Number(x.toFixed(3))
const header=['版本','階段','起始秒','取樣秒數','新增彈','每秒新增','每秒發射幀','平均場上','峰值場上','平均下方區域']
const phases=[header],seconds=[header],marks=[['戰鬥秒','原曲秒','聲部','層級','構成','瞬發','再爆秒','再爆發數']]
function bucket(label,phase,start){
 let count=0,max=0,sum=0,shots=0,volleys=0,low=0
 return {
   sample(g,n){
     count++;sum+=g.bullets.n;max=Math.max(max,g.bullets.n)
     shots+=n;if(n)volleys++
     for(let i=0;i<g.bullets.n;i++){
       const {x,y}=g.bullets.items[i]
       if(x>=0&&x<560&&y>=550&&y<800)low++
     }
   },
   save(out){
     out.push([label,phase,r(start),r(count/60),shots,r(shots*60/count),r(volleys*60/count),r(sum/count),max,r(low/count)])
   }
 }
}
function observe(label){
 let part,second,previous
 return (g,id,n,t)=>{
   if(!g){part.save(phases);second.save(seconds);return}
   if(id!==previous){
     if(part)part.save(phases)
     part=bucket(label,id,t/60);previous=id
   }
   if(t%60===0){
     if(second)second.save(seconds)
     second=bucket(label,id,t/60)
   }
   part.sample(g,n);second.sample(g,n)
 }
}
// Four complete cycles of each independently held spell. Keep the score's
// original movement and projectile lifetime, suppress player damage and shots.
for(let phase=0;phase<4;phase++){
 const g=new Battle(),log=observe('第一關')
 g.time=bossAt;g.hero.fire=()=>{};g.player.inv=10000;g.step()
 const e=g.enemies[0]
 e.phase=phase;e.age=intro
 const emit=g.emit.bind(g)
 let n=0
 g.emit=(...args)=>{n++;emit(...args)}
 for(let i=0;i<4*[252,124,288,480][phase];i++){
   n=0;g.step();log(g,phase+1,n,i)
 }
 log()
}
for(const [preset,label] of [['encore','3.3E+1'],['duet','3.3E+2']]){
 const g=new SyncBattle('boss',0,{training:true,preset}),log=observe(label)
 g.hero.fire=()=>{}
 const dispatch=g.dispatch
 g.dispatch=e=>{
   const before=g.trace.total
   dispatch(e)
   if(preset!=='duet')return
   const n=g.trace.total-before
   if(e.type==='echo'){marks.at(-1).splice(6,2,e.at,n);return}
   const mark=accentAt.get(e.at)
   if(mark&&['kick','sub'].includes(e.type))
     marks.push([e.at,e.at>=finaleStart?r(e.at-finaleStart+126.75):e.at,e.type,
       mark.tier===2?'極':'強',shapeNames[mark.shape],n,'',0])
 }
 for(let i=0;i<Math.floor(endAt*60);i++){
   const before=g.trace.total
   g.advance((i+1)/60)
   log(g,g.part+1,g.trace.total-before,i)
 }
 log()
}
csv('density',phases);csv('per-second',seconds);csv('accents',marks)

// Each strategy dispatches ordinary keys, no training flag. A sweep never
// reads the bullets. The predictor has a distinct decision every six frames.
const results=[['路線','起點秒','起始生命','起始必殺','擊破1','擊破2','擊破3','擊破4','擊破5','擊破6','擊破7','受擊秒','施放秒','結束生命','結束必殺','結束秒','終式耗時']]
function run(label,g,mode='predict',casts=[]){
 const start=g.startedAt??0,row=[label,start,g.life,g.bombs,...Array(7).fill('')]
 const hits=[],used=[],hit=g.hit.bind(g)
 g.hit=()=>{const hp=g.life;hit();if(g.life<hp)hits.push(r(g.time/60))}
 let keys
 for(let f=0;f<60*300&&!g.over&&!g.won&&!g.defeated;f++){
   if(f%6===0){
     const left=(f+60)%240<120
     keys=mode==='predict'?(g.track?choose(g):route(g,'focus')):
       {shift:true,left:mode==='sweep'&&left,right:mode==='sweep'&&!left}
   }
   if(casts.includes(f/60)&&g.bomb())used.push(r(g.time/60))
   if(g.track){
     const before=g.breaks
     g.advance(start+(f+1)/60,keys)
     if(g.breaks>before)row[4+g.part]=r(g.clock)
     if(g.track==='stage'&&g.clock>=60){g.advance(g.song.duration);g.complete();break}
   }else{
     const phase=g.enemies.find(e=>e.kind===2)?.phase
     g.step(keys)
     if(phase!==undefined&&(g.won||g.enemies[0]?.phase>phase))row[4+phase]=r(g.time/60)
   }
 }
 results.push([...row,hits.join(' / '),used.join(' / '),g.life,g.bombs,r(g.time/60),
   g.outro?r(g.outro.at-finaleStart):!g.track&&g.won?r(row[7]-row[6]-6.5):''])
}
run('第一關預測',new Battle(()=>{},undefined,undefined,{random:seeded(1)}))
const stage=new SyncBattle('stage')
run('竹林預測',stage)
run('連戰接入',new SyncBattle('boss',0,{carry:stage.arrival.carry}))
run('獨立 Lv.2',new SyncBattle('boss'))
run('獨立 Lv.5',new SyncBattle('boss',0,{power:315}))
for(const mode of ['hold','sweep']){
 run(mode,new SyncBattle('boss'),mode)
 run(mode+' + X',new SyncBattle('boss',175.05,{power:315}),mode,[11,19,28])
}
run('Lv.5 + X',new SyncBattle('boss',finaleStart,{power:315}),'predict',[7,14,23])
csv('routes',results)
