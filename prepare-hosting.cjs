const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const out=path.join(root,'hosting-public');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const catalog={window:{}};
require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'src/seasons/season-config.js'),'utf8'),catalog);
require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'src/music/playlist.js'),'utf8'),catalog);
const music=new Set(catalog.window.ManoleteMusic.tracks.filter(t=>t.enabled!==false && t.src).map(t=>t.src));
if(music.size!==2)throw Error('El banner debe incluir exactamente dos MP3');
// En modo automático, las dos selecciones deben estar disponibles sin redesplegar.
if (catalog.window.ManoleteSeasons.mode==='auto'){
  const normal={window:{}};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'src/music/playlist.js'),'utf8'),normal);
  for(const t of normal.window.ManoleteMusic.tracks) if(t.enabled!==false && t.src) music.add(t.src);
}
for(const src of music)if(!fs.existsSync(path.join(root,src)))throw Error('Falta '+src);
function include(source){
 const rel=path.relative(root,source).split(path.sep).join('/');
 if(rel==='assets/carta.png' || (rel.startsWith('img/brand_mark/Manolete_') && rel.endsWith('Historias.png'))) return false;
 if(/\.mp3$/i.test(rel))return music.has(rel);
 if((rel.startsWith('img/hero_section/') || rel==='img/album/manolete-20-anos.png') && rel.endsWith('.png') &&
    fs.existsSync(source.slice(0,-4)+'.webp')) return false;
 return true;
}
for(const name of ['index.html','src','img','assets']){
 fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true,filter:include});
}
console.log('Hosting preparado en hosting-public/');

// Solo los recursos estáticos llevan caché prolongada. Los datos de pedidos quedan fuera.
const {createHash}=require('node:crypto');
const versions={};
function fingerprint(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const file=path.join(dir,entry.name);
   if(entry.isDirectory()) fingerprint(file);
   else if(entry.name==='piedecuesta.json'||/\.(webp|avif|woff2|mp3)$/.test(file)){
     versions[path.relative(out,file).split(path.sep).join('/')]=createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16);
   }
 }
}
fingerprint(out);
for(const file of ['index.html','src/styles.css','src/adaptive-mobile.css']){
 const target=path.join(out,file);
 const html=fs.readFileSync(target,'utf8').replace(/(?:img|assets)\/[\w./-]+\.(?:webp|avif|woff2)/g,key=>{
   if(!versions[key]) throw Error('Recurso ausente: '+key);
   return key+'?v='+versions[key];
 }).replace('<!-- media-versions -->','<script>window.mediaVersions='+JSON.stringify(versions).replace(/</g,'\\u003c')+'</script>');
 fs.writeFileSync(target,html);
}
const urls=[...music].map(key=>'/'+key+'?v='+versions[key]);
fs.writeFileSync(path.join(out,'sw.js'),fs.readFileSync('sw.js','utf8').replace('/*songs*/[]',JSON.stringify(urls)));

