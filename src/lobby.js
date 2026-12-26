import {upgrades} from './progression.js'
import {save,purchase,write} from './save.js'
import {selectedHero,selectCharacter,roster} from './character.js'
import {sfx} from './audio.js'

const paths={
 lives:'M16 27S3 19 3 11a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-13 16-13 16Z M7 15h6l2-5 3 10 2-5h5',
 bombs:'M16 2 27 16 16 30 5 16Z M16 8 21 16 16 24 11 16Z M2 16h5m18 0h5',
 guard:'M16 3Q10 7 5 7v8q0 9 11 14 11-5 11-14V7Q22 7 16 3Z M16 9v13m-6-6h12 M12 12l8 8m0-8-8 8',
 magnet:'M5 13a12 12 0 0 1 22 0M5 19a12 12 0 0 0 22 0 M2 9l3 4 4-3m21 13-3-4-4 3 M16 10l4 6-4 6-4-6Z'
}
const icon=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'
const coin='<i class="coin" aria-hidden="true"></i>'
const el=id=>document.getElementById(id)
export function lobby({series,options,select,dialog,home,start,help,settings}){
 const hero=selectedHero(save)
 function pick(){
   const heroes=roster.filter(h=>save.unlockedCharacters.includes(h.id))
   dialog('select','PLAYER SELECT','選擇角色','<p>選定出陣角色後返回大廳，永久強化由全角色共用。</p>',
     [...heroes.map(h=>[h.name,()=>{
       selectCharacter(save,h.id)
       el('notice').hidden=write()
       home()
     }]),['返回大廳',home]])
 }
 function upgrade(item,i){
   const n=save.skills[item.id],price=item.prices[n]
   const result=purchase(item.id)
   if(result==='ok')sfx('upgrade')
   const message={
     ok:item.name+'　升至 Lv. '+(n+1)+'　・　'+item.effect(hero,n+1)+(n+1===item.prices.length?'　已滿級':''),
     poor:'金幣不足　・　尚差 '+(price-save.coins)+' 枚',
     max:item.name+' 已達最高等級',
     storage:'未能儲存，已取消購買'
   }
   paint()
   select(i+2)
   const info=el('feedback')
   info.textContent=message[result]
   info.dataset.result=result
 }
 function row(item){
   const n=save.skills[item.id],max=item.prices.length
   const next=n===max?'':' <em>→</em> '+item.effect(hero,n+1)
   const price=n===max?'滿級':coin+item.prices[n]
   const marks=item.prices.map((_,j)=>'<i class="'+(j<n?'lit':'')+'"></i>').join('')
   return '<b class="sigil">'+icon(item.id)+'</b><span class="ability">'+item.name+
     '<small>'+item.effect(hero,n)+next+'</small></span><span class="rank">Lv. '+n+' / '+max+
     '<small>'+marks+'</small></span><span class="cost">'+price+'</span>'
 }
 function paint(){
   el('wallet').innerHTML=coin+'<span>持有金幣</span><b>'+save.coins.toLocaleString('en-US')+'</b>'
   options('home',[
     [series?'兩關連戰':'開始遊戲',start],
     ['<small>出陣角色</small>'+hero.name+'　›',pick],
     ...upgrades.map((item,i)=>[row(item),()=>upgrade(item,i)]),
     ['操作說明',help],['遊戲設定',settings]
   ])
   const buttons=el('home').children
   buttons[0].className='depart active'
   buttons[1].className='heroPick'
   upgrades.forEach((item,i)=>{
     const button=buttons[i+2],n=save.skills[item.id]
     button.className='abilityRow'
     button.dataset.skill=item.id
     button.dataset.state=n===item.prices.length?'max':save.coins>=item.prices[n]?'ready':'locked'
   })
   buttons[6].className='subnav help'
   buttons[7].className='subnav settings'
 }
 paint()
 el('feedback').textContent='擊破小怪獲得金幣　・　選擇一項強化購買'
 el('feedback').dataset.result=''
}
