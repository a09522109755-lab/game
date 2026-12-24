// Art-only registry. Import a transparent PNG/WebP here, then replace one
// null with the imported URL. No sheet is approved yet. See docs/ensemble/ART.md.
export const sheets={flute:null,drum:null,lute:null,bells:null}

export async function loadSheets(sources=sheets,create=()=>new Image()){
 const atlas={}
 await Promise.all(Object.entries(sources).map(async ([id,url])=>{
   if(!url)return
   try{
     const image=create()
     image.src=url
     await image.decode()
     const size=image.naturalHeight,frames=image.naturalWidth/size
     if(![1,4,5].includes(frames))throw new Error('需要 1、4 或 5 格橫排方形圖')
     atlas[id]={image,size,frames}
   }catch(error){
     console.warn('道中素材載入失敗，沿用暫定圖',id,error.message)
   }
 }))
 return atlas
}

// One square image, or rest / preparation / contact / recovery / optional hit.
// All cells share the collision centre, independent of export resolution.
export function drawSheet(c,sheet,t,played,flash){
 const {image,size,frames}=sheet
 const index=frames===1?0:frames===5&&flash?4:
   t<0?(t>=-.52?1:0):!played?0:t<.12?2:t<.38?3:0
 c.drawImage(image,index*size,0,size,size,-50,-50,100,100)
}
