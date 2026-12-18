import {build} from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('dist',{recursive:true})
const js=(await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,loader:{'.ogg':'dataurl','.webp':'dataurl','.png':'dataurl'}})).outputFiles[0].text
const data=(type,value)=>'data:'+type+';base64,'+Buffer.from(value).toString('base64')
const file=name=>fs.readFileSync(name,'utf8')
let seed=42
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
let brush='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="100" viewBox="0 0 600 100">'
for(let i=0;i<180;i++){
 let y=5+rand()*90,x=rand()*85+Math.abs(y-50)*.85
 brush+='<path fill="'+(i%3?'#c12340':'#9d122e')+'" opacity="'+(.26+rand()*.48)+'" d="M'+x+' '+y+'L300 '+(y-4)+'L'+(600-rand()*107)+' '+(y-3)+'L300 '+(y+5)+'Z"/>'
}
let css=file('style.css').replace('INK',data('font/woff',fs.readFileSync('assets/ink.woff'))).replace('ART',data('image/webp',fs.readFileSync('assets/title.webp'))).replace('BRUSH',data('image/svg+xml',brush+'</svg>'))
fs.writeFileSync('dist/index.html',file('index.html').replace('/*STYLE*/',()=>css).replace('/*GAME*/',()=>js.replace(/<\/script/gi,'<\\/script')))
fs.appendFileSync('dist/index.html','<!--'+file('assets/OFL.txt')+file('assets/Phaser-LICENSE.md')+'-->')
