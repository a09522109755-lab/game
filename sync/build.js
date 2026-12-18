import {build} from 'esbuild'
import fs from 'node:fs'
const bundle=await build({entryPoints:['sync/main.js'],bundle:true,minify:true,write:false,
 loader:{'.mp3':'dataurl','.webp':'dataurl','.png':'dataurl'}})
const read=path=>fs.readFileSync(path,'utf8')
const data=(mime,path)=>'data:'+mime+';base64,'+fs.readFileSync(path).toString('base64')
const css=read('sync/style.css').replace('INK',data('font/woff','assets/ink.woff'))
 .replaceAll('ART)',data('image/webp','sync/bamboo.webp')+')')
const html=read('sync/index.html').replace('/*STYLE*/',()=>css)
 .replace('/*GAME*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/sync.html',html+'<!--'+read('assets/OFL.txt')+read('assets/Phaser-LICENSE.md')+'-->')
