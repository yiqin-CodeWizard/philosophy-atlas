// Lossy WebP compression for bundling. Source artwork stays in art/.
const sharp=require('sharp'),fs=require('node:fs');
(async()=>{for(const art of fs.readdirSync('art').filter(n=>n.endsWith('.png'))){
  const dest='vendor/'+art.replace(/png$/,'webp');
  if(fs.existsSync(dest)&&fs.statSync(dest).mtime>fs.statSync('art/'+art).mtime)continue;
  const info=await sharp('art/'+art).webp({quality:92,alphaQuality:97,effort:5}).toFile(dest);
  console.log(dest,info.width,info.size);
}})();
