const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const out=path.join(root,'hosting-public');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const catalog={window:{}};
require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'src/music/playlist.js'),'utf8'),catalog);
const music=new Set(catalog.window.ManoleteMusic.tracks.filter(t=>t.enabled!==false && t.src).map(t=>t.src));
if(music.size!==2)throw Error('El banner debe incluir exactamente dos MP3');
for(const src of music)if(!fs.existsSync(path.join(root,src)))throw Error('Falta '+src);
function include(source){
 const rel=path.relative(root,source).split(path.sep).join('/');
 if(/\.mp3$/i.test(rel))return music.has(rel);
 if((rel.startsWith('img/hero_section/') || rel==='img/album/manolete-20-anos.png') && rel.endsWith('.png') &&
    fs.existsSync(source.slice(0,-4)+'.webp')) return false;
 return true;
}
for(const name of ['index.html','src','img','assets']){
 fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true,filter:include});
}
console.log('Hosting preparado en hosting-public/');
