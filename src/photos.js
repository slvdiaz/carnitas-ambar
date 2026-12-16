// Local preview and resize. Only the re-encoded JPEG is sent to Storage.
export async function preparePhoto(file){
 if(file.size>30*1024*1024)throw Error('La foto supera 30 MB. Elige una más pequeña.')
 if(!file.size||file.type==='image/svg+xml')throw Error('Elige una fotografía válida.')
 const src=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=src
  await img.decode()
  const ratio=Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
  canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fffaf1'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.86))
  if(!jpeg||jpeg.size>3145728)throw Error()
  return jpeg
 }catch{throw Error('El teléfono no pudo leer esa foto. Intenta con un archivo JPG, PNG o WebP.')}
 finally{URL.revokeObjectURL(src)}
}
