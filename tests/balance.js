import {Battle} from '../src/battle.js'
import {choose} from './route.js'
import {bossAt,waves} from '../src/shrine.js'
export function seeded(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
export function route(g,mode){
 if(g.time>=bossAt)return choose(g)
 const sweep=mode==='sweep'
 return choose(g,mode==='focus'||sweep&&Math.abs(Math.cos(g.time*.011))<.5,sweep?280+135*Math.sin(g.time*.011):280)
}
export function play(seed,mode,limit=12000){
 const levels=[],phases=[],hits=[]
 let peak=0,k,entry
 const g=new Battle(id=>{
   if(id==='upgrade')levels.push(g.time)
   if(id==='boss'||id==='change')phases.push(g.time)
   if(id==='boss')entry=g.power
   if(id==='hit')hits.push(g.time)
 },undefined,undefined,{random:seeded(seed)})
 for(let i=0;i<limit&&!g.over;i++){
   if(i%6===0)k=route(g,mode)
   g.step(k)
   peak=Math.max(g.bullets.n,peak)
 }
 return {levels,phases,entry,hits,peak,g}
}
if(typeof process!=="undefined"&&process.argv[1]?.endsWith('/balance.js')){
 console.log('Enemies',waves.reduce((n,w)=>n+w[2],0),'boss',bossAt/60)
 let count=Number(process.argv[2]||20)
 for(let mode of ['focus','wide','sweep']){
   let results=Array.from({length:count},(_,i)=>play(i+1,mode))
   const median=ns=>ns.sort((a,b)=>a-b)[Math.floor(ns.length/2)]
   const num=f=>results.filter(f).length
   console.log(mode,'entry',median(results.map(r=>r.entry||0)),'clears',num(r=>r.g.won),'no hit',num(r=>r.g.life===5),'peak',Math.max(...results.map(r=>r.peak)))
   for(let i=0;i<4;i++){
     const a=results.map(r=>r.levels[i]).filter(Boolean)
     console.log('lv'+(i+2),a.length,'median s',a.length?(median(a)/60).toFixed(1):'—','before boss',num(r=>r.levels[i]<bossAt))
   }
 }
}
