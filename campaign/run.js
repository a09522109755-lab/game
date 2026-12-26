import {purse} from '../src/progression.js'
import {SyncBattle} from '../sync/battle.js'
import {relay} from '../sync/difficulty.js'
import {syncMio} from '../sync/ultimate.js'
import {prepareHero} from '../src/character.js'
import {save,write,settle} from '../src/save.js'

// Entries are immutable. Forget the ledger with the checkpoint on a new run.
const claims=new WeakMap()
export function checkpoint(g){
 if(!g.over||!g.won||g.life<1||g.stage.id!=='shrine')throw Error('神社尚未通關')
 const {power,life,bombs,score,graze,kills,coins}=g
 return Object.freeze({id:g.hero.id,power,life,bombs,score,graze,kills,coins})
}
export function clearShrine(g){
 const entry=checkpoint(g)
 save.unlocked=Math.max(2,save.unlocked)
 return {entry,saved:settle(g)}
}
export function provisions({life,bombs}){
 return {life:Math.max(relay.life,life),bombs:Math.max(relay.bombs,bombs)}
}
export function enterGrove(entry,options={}){
 if(entry.id!==syncMio.id)throw Error('找不到竹林的角色技能')
 const hero=prepareHero(syncMio,save.skills)
 const {power,life,bombs,score,graze}=entry
 if(power<0||power>hero.maximum||life<1||bombs<0)throw Error('關卡資源超出角色範圍')
 // Cross-stage start uses a fresh spawn, not the within-stage Boss carry
 // (which grants arrival protection and restores position and options).
 const g=new SyncBattle('stage',0,{event:options.event,offset:options.offset,hero,power})
 if(!claims.has(entry))claims.set(entry,new Set())
 g.purse=purse(claims.get(entry))
 Object.assign(g,provisions(entry),{score,graze,campaign:true})
 return g
}
export function finishCampaign(g){
 if(!g.campaign||g.purse.paid||!g.over||g.arrival||g.paid||g.training||g.survival||g.startedAt||
    g.won&&(!g.defeated||!g.outro))return
 g.paid=g.purse.paid=true
 for(const id of g.purse.pending)g.purse.claimed.add(id)
 save.coins+=g.coins
 save.campaignBest=Math.max(save.campaignBest||0,g.score)
 if(g.won)save.campaignClears=(save.campaignClears||0)+1
 return write()
}
