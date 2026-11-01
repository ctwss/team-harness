const MAX_IMAGES=50
const MAX_BYTES=100*1024*1024

/** Archive only retained original images. Duplicate names remain distinct and paths stay flat. */
export async function canvasImageArchive(files:readonly File[],signal?:AbortSignal):Promise<Blob>{
 if(files.length<2||files.length>MAX_IMAGES||files.some(file=>!file.type.startsWith('image/'))||files.reduce((sum,file)=>sum+file.size,0)>MAX_BYTES)throw new Error('Invalid image selection')
 const {BlobReader,BlobWriter,ZipWriter}=await import('@zip.js/zip.js/index-native.js')
 const writer=new ZipWriter(new BlobWriter('application/zip'),{useWebWorkers:false,level:0}),names=new Set<string>()
 try{
  for(const file of files){
   const clean=file.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,240),original=!clean||clean==='.'||clean==='..'?'image':clean,dot=original.lastIndexOf('.'),base=dot>0?original.slice(0,dot):original,extension=dot>0?original.slice(dot):''
   let name=original,index=2
   while(names.has(name.toLowerCase()))name=base+' ('+(index++)+')'+extension
   names.add(name.toLowerCase());await writer.add(name,new BlobReader(file),{signal})
  }
  return await writer.close()
 }catch(error){await writer.close().catch(()=>{});throw error}
}
