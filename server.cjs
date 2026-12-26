const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.TEST_HOSTING === '1' ? path.join(__dirname,'hosting-public') : __dirname;
const types = {'.json':'application/json','.avif':'image/avif','.woff2':'font/woff2','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
 let url;
 try {url=decodeURIComponent(new URL(req.url,'http://localhost').pathname)} catch {res.writeHead(400).end();return}
 const file=path.resolve(root,'.'+(url==='/'?'/index.html':url));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 if(path.extname(file)==='.mp3'){
   fs.stat(file,(err,stat)=>{
     if(err || !stat.isFile())return res.writeHead(404).end();
     const size=stat.size;
     const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
     const start=!range?0:range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
     const end=range && range[1] && range[2]?Math.min(size-1,Number(range[2])):size-1;
     if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
     const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':end-start+1};
     if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
     res.writeHead(range?206:200,headers);
     if(req.method==='HEAD')return res.end();
     const stream=fs.createReadStream(file,{start,end});
     res.on('close',()=>stream.destroy());
     stream.on('error',()=>res.destroy()).pipe(res);
   });
   return;
 }
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end('No encontrado');return}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data)});
}).listen(process.env.PORT||3000,'127.0.0.1',()=>console.log('Manolete: http://localhost:'+(process.env.PORT||3000)));
