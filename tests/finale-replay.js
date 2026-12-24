// Build an offline viewer, never imported by the game. Pre-recorded keys drive
// the real simulation and the real renderer; seeking replays from the start.
import fs from 'node:fs'
import {build} from 'esbuild'
const dir=process.argv[2]??'test-results/fair/current'
const read=name=>JSON.parse(fs.readFileSync(dir+'/'+name+'.json'))
const runs=read('routes').filter(v=>v.clear).map(({pos,mode})=>{
 const {codes,track}=read(mode+pos.join('-'))
 return {pos,mode,codes,length:track.length,path:track.map(([x,y])=>[x,y])}
}).sort((a,b)=>b.mode.localeCompare(a.mode))
if(fs.existsSync(dir+'/victory.json'))runs.unshift(read('victory'))
if(!runs.length)throw Error('No verified routes')
const js=await build({stdin:{contents:`
import {SyncBattle} from './sync/battle.js'
import {draw,ready} from './sync/view.js'
const $=s=>document.querySelector(s)
const field=$('#field').getContext('2d'),map=$('#map').getContext('2d')
const runs=JSON.parse($('#data').textContent)
const select=$('select'),seek=$('#seek'),toggle=$('#play')
let game,run,playing=false,frame=0,last=0,elapsed=0
const time=f=>(179+f/60).toFixed(3)
for(const item of runs)select.add(new Option(item.mode+'　'+item.pos.join('，'),select.length))
function pause(){
 playing=false;toggle.textContent='播放'
}
function reset(){
 game=new SyncBattle('boss',179)
 Object.assign(game.player,{x:run.pos[0],y:run.pos[1],inv:0})
 frame=0
}
function show(to){
 if(to<frame)reset()
 while(frame<to){
   const [x,y,s]=run.codes[Math.floor(frame/6)]
   game.advance(179+(frame+1)/60,{right:x>0,left:x<0,up:y<0,down:y>0,shift:!!s})
   const [px,py]=run.path[frame++]
   if(game.life!==5||game.bombs!==3||Math.abs(game.player.x-px)>.001||Math.abs(game.player.y-py)>.001){
     pause();$('#status').textContent='重播不一致，已停止';throw Error('Divergence '+frame)
   }
 }
 seek.value=frame
 draw(field,game)
 const [x,y,s]=run.codes[Math.floor(Math.max(0,frame-1)/6)]
 $('#clock').textContent=time(frame)+' s'
 $('#status').textContent='生命 '+game.life+'　X 剩餘 '+game.bombs+'　敵彈 '+game.bullets.n+'　'+(game.defeated?'擊破':(s?'低速 ':'高速 ')+['←','','→'][x+1]+['↑','','↓'][y+1]+(!x&&!y?'停留':''))
 map.clearRect(0,0,560,320)
 for(const [from,to,color,line] of [[0,run.length,'#546276',1],[Math.max(0,frame-120),frame,'#6af3d3',3]]){
   map.beginPath()
   for(let i=from;i<to;i++){
     const [x,y]=run.path[i];map.lineTo(x,y-480)
   }
   map.lineWidth=line;map.strokeStyle=color;map.stroke()
 }
 map.fillStyle='#ffd999';map.beginPath();map.arc(game.player.x,game.player.y-480,6,0,Math.PI*2);map.fill()
 if(frame===run.length)pause()
}
function tick(now){
 if(!playing)return
 elapsed+=Math.min(.15,(now-last)/1000)*60*Number($('#speed').value)
 last=now
 const steps=Math.floor(elapsed);elapsed-=steps
 if(steps)show(Math.min(frame+steps,run.length))
 if(playing)requestAnimationFrame(tick)
}
function go(t){
 pause();show(Math.min(run.length,Math.round((t-179)*60)))
}
function change(){
 run=runs[+select.value];seek.max=run.length
 reset();go(204.89)
}
ready.then(()=>{
 change()
 select.onchange=change
 toggle.onclick=()=>{
   if(playing)return pause()
   if(frame===run.length)go(179)
   playing=true;last=performance.now();elapsed=0;toggle.textContent='暫停';requestAnimationFrame(tick)
 }
 seek.oninput=()=>{pause();show(+seek.value)}
 for(const link of document.querySelectorAll('[data-time]'))link.onclick=()=>go(+link.dataset.time)
 $('#end').onclick=()=>{pause();show(run.length)}
})
`,resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.png':'dataurl','.webp':'dataurl'}})
const buttons=[179,182.15,193.525,204.89,209.35,214.95,216.245,220.7,227.605,237.9]
fs.writeFileSync(dir+'/replay.html',`<!doctype html><html lang="zh-Hant"><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>月影千花　終式走位重播</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#fff1dc;background:#070d16;font:16px/1.6 system-ui}
main{display:grid;grid-template-columns:minmax(0,560px) minmax(325px,410px);margin:auto;max-width:970px}
aside{padding:18px;background:linear-gradient(#1b2434,#090e18)}canvas{width:100%;display:block}#map{background:#070e18;border:1px solid #415363}
button,select{font:inherit;color:inherit;background:#26364a;border:1px solid #637185;padding:4px 9px;margin:3px;cursor:pointer}
button:hover,button:focus,#play{background:#8c324a}input{width:100%;accent-color:#74edd4}small{color:#afd1d3}
h1{font:26px serif;letter-spacing:.1em}#clock{font:22px monospace;color:#ffd999}
@media(max-width:740px){main{display:block}#field{max-height:65vh;object-fit:contain}}
</style><main><canvas id=field width=560 height=800></canvas><aside>
<small>迷霧竹林　／　測試工具　·　無聲</small><h1>終式走位重播</h1>
<select aria-label="起點與策略"></select><br><small>A　彈道預測　／　B　延遲 200 ms 觀察</small>
<p id=clock>載入中</p><div id=status></div><input type=range min=0 step=1 id=seek aria-label="戰鬥時間">
<button id=play>播放</button><select id=speed aria-label="速度"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select><button id=end>末幀</button>
<p>${buttons.map(t=>'<button data-time="'+t+'">'+t+'</button>').join('')}</p>
<canvas id=map width=560 height=320></canvas><small>下方戰場　灰線為全程路線，青線為過去兩秒，金點為當前位置。時間為含循環的累計秒數。</small>
</aside></main><script id=data type=application/json>${JSON.stringify(runs)}</script><script>${js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script></html>`)
