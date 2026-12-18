import {mio} from './characters/mio.js'
export {mio}
export const roster=Object.freeze([mio])
export const defaultHero=roster.find(hero=>hero.starter)

// Ownership is permanent. Re-evaluate history when loading older saves, and
// pass a completed run only for conditions that depend on its actual result.
export function grantCharacters(profile,run,characters=roster){
 const owned=new Set(profile.unlockedCharacters)
 for(const hero of characters){
   if(owned.has(hero.id))continue
   const rule=hero.unlock
   if(hero.starter || (rule?.boss && profile.defeatedBosses.includes(rule.boss))
      || (run && rule?.when?.(profile,run)))owned.add(hero.id)
 }
 profile.unlockedCharacters=[...owned]
}
export function selectCharacter(profile,id,characters=roster){
 if(!profile.unlockedCharacters.includes(id)||!characters.some(h=>h.id===id))return false
 profile.selectedCharacter=id
 return true
}
export function selectedHero(profile,characters=roster){
 const hero=characters.find(h=>h.id===profile.selectedCharacter)
 if(hero && profile.unlockedCharacters.includes(hero.id))return hero
 return characters.find(h=>h.starter)
}

// Shared, per-skill rules will be populated when permanent upgrades ship.
// A rule receives a fresh stat snapshot and the account-wide skill level.
export const growthRules={}
export function prepareHero(definition,skills={},rules=growthRules){
 const hero={...definition,thresholds:[...definition.thresholds]}
 for(const [skill,apply] of Object.entries(rules)){
   const level=skills[skill]
   if(Number.isInteger(level)&&level>0)apply(hero,level)
 }
 const curve=hero.thresholds
 if(!hero.id||curve.length<2||curve[0]!==0||
    curve.some((n,i)=>!Number.isFinite(n)||(i>0&&n<=curve[i-1]))){
   throw new Error('角色 ID 或 Power 門檻設定錯誤')
 }
 hero.maximum=curve.at(-1)
 return hero
}
