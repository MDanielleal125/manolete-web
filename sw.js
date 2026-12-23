// Solo guardamos respuestas completas ya solicitadas por el reproductor.
// No precargar canciones ni interceptar navegación, pedidos o Firebase Database.
const songs = new Set((/*songs*/[]).map(path=>new URL(path,self.location.origin).href));
const cacheName='manolete-audio-v1';
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const cache=await caches.open(cacheName);
  for(const request of await cache.keys()) if(!songs.has(request.url)) await cache.delete(request);
})()));

async function serve(request,event){
  const cache=await caches.open(cacheName).catch(()=>null);
  if(!cache) return fetch(request);
  const hit=await cache.match(request.url).catch(()=>null);
  if(hit && Date.now()-Number(hit.headers.get('x-saved'))<2592000000){
    const range=request.headers.get('range');
    if(!range) return hit;
    const match=/^bytes=(\d+)-(\d*)$/.exec(range);
    if(!match) return fetch(request);
    const blob=await hit.blob();
    const start=Number(match[1]);
    const end=match[2]?Math.min(Number(match[2]),blob.size-1):blob.size-1;
    if(start>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
    return new Response(blob.slice(start,end+1),{status:206,headers:{
      'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','x-saved':hit.headers.get('x-saved'),
      'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
    }});
  }
  const response=await fetch(request);
  const size=Number(response.headers.get('content-length'));
  const complete=response.status===200 || (response.status===206 &&
    response.headers.get('content-range')==='bytes 0-'+(size-1)+'/'+size);
  if(complete && size>0 && response.headers.get('content-type')?.startsWith('audio/')){
    const copy=response.clone();
    event.waitUntil(copy.blob().then(blob=>{
      if(blob.size===size) return cache.put(request.url,new Response(blob,{headers:{
        'Content-Type':'audio/mpeg','Content-Length':String(size),'Accept-Ranges':'bytes','x-saved':String(Date.now())
      }}));
    }).catch(()=>{}));
  }
  return response;
}
self.addEventListener('fetch',event=>{
  if(event.request.method==='GET' && songs.has(event.request.url)) event.respondWith(serve(event.request,event));
});

