import {grantCharacters,selectedHero,roster} from './character.js'
import {upgrades,rank} from './progression.js'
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
 // Keep legacy fields for compatibility. Only the four listed rules are active.
 for(const item of upgrades)profile.skills[item.id]=rank(item,profile.skills[item.id])
 if(!Number.isSafeInteger(profile.coins)||profile.coins<0)profile.coins=0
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
export function purchase(id){
 const item=upgrades.find(u=>u.id===id)
 if(!item)return 'unknown'
 const level=rank(item,save.skills[id])
 const price=item.prices[level]
 if(price===undefined)return 'max'
 if(save.coins<price)return 'poor'
 save.coins-=price
 save.skills[id]=level+1
 if(write())return 'ok'
 save.skills[id]=level
 save.coins+=price
 return 'storage'
}
export function settle(g,characters=roster){
 if(!g.over||g.paid||g.track||g.training||g.stage.id!=='shrine')return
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
