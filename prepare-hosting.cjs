const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const out=path.join(root,'hosting-public');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','src','img','assets']){
  fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
}
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log('Hosting preparado en hosting-public/');
