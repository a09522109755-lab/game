// Prices are indexed by the level before purchase. Effects use the original hero.
export const upgrades=[
 {id:'lives',name:'生命強化',prices:[150,350,700],effect:(h,n)=>h.lives+n+' 命',apply:(h,n)=>h.lives+=n},
 {id:'bombs',name:'靈力擴充',prices:[200,500],effect:(h,n)=>h.bombs+n+' 次',apply:(h,n)=>h.bombs+=n},
 {id:'guard',name:'靈魂庇護',prices:[100,250,500],effect:(h,n)=>((h.hitInvincibility+12*n)/60).toFixed(1)+' 秒',apply:(h,n)=>h.hitInvincibility+=12*n},
 {id:'magnet',name:'靈力感應',prices:[80,150,250,400,600],effect:(_,n)=>100+10*n+'%',apply:(h,n)=>h.magnet*=1+n/10}
]
export function rank(item,value){
 return Number.isSafeInteger(value)?Math.min(item.prices.length,Math.max(0,value)):0
}
export const growthRules=Object.fromEntries(upgrades.map(item=>[
 item.id,(hero,n)=>item.apply(hero,rank(item,n))
]))

export const bounty={normal:3,music:5,charge:8,elite:15}
export function reward(e){
 if(e.kind===2)return 0
 if(e.role==='oni')return bounty.elite
 if(e.rusher)return bounty.charge
 return e.seat?bounty.music:bounty.normal
}

// Only the campaign grants bamboo coins. A given cue can pay once across
// attempts at this checkpoint, even if the player died during the Boss.
export function purse(claimed=new Set()){
 return {claimed,pending:new Set(),coins:0}
}
export function credit(g,e){
 if(g.training||g.warming||g.startedAt||g.survival||g.over||e.dead||e.kind===2)return
 if(g.track){
   if(!g.campaign||!e.seat)return
   const id=e.seat.strike
   if(g.purse.pending.has(id)||g.purse.claimed.has(id))return
   g.purse.pending.add(id)
 }
 g.purse.coins+=reward(e)
}
