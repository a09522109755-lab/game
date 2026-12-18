import {grantCharacters,selectedHero,roster} from './character.js'
export const key='tsukikage.v1'
const empty=()=>({version:1,coins:0,best:0,unlocked:1,skills:{attack:0,speed:0,lives:0,bombs:0,coins:0,graze:0,magnet:0},music:45,sfx:52,muted:false,clears:0})
function ids(values){
 return Array.isArray(values)?[...new Set(values.filter(id=>typeof id==='string'))]:[]
}
export function load(characters=roster){
 let data
 try{data=JSON.parse(localStorage.getItem(key))}catch{}
 const d=data?.version===1?data:{}
 const profile={...empty(),...d,skills:{...empty().skills,...d.skills}}
 profile.unlockedCharacters=ids(d.unlockedCharacters)
 profile.defeatedBosses=ids(d.defeatedBosses)
 // All v1 clears recorded before boss tracking were earned at the shrine.
 if(!('defeatedBosses' in d)&&profile.clears>0)profile.defeatedBosses.push('yugiri')
 grantCharacters(profile,null,characters)
 profile.selectedCharacter=selectedHero(profile,characters).id
 return profile
}
export const save=load()
export function write(){
 try{localStorage.setItem(key,JSON.stringify(save));return true}catch{return false}
}
export function settle(g,characters=roster){
 if(!g.over||g.paid)return
 g.paid=true
 save.coins+=g.coins
 if(g.won){
   save.clears++
   const id=g.stage.bossId
   if(id&&!save.defeatedBosses.includes(id))save.defeatedBosses.push(id)
 }
 save.best=Math.max(save.best,g.score)
 grantCharacters(save,g,characters)
 return write()
}
