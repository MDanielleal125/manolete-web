// Solo para un administrador autorizado. Ejecutar primero sin --apply.
const {TTL_MS}=require('../src/checkout/core.mjs');
async function main(){
  const base=process.env.DATABASE_URL, token=process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
  if(!base || !token) throw Error('Define DATABASE_URL y GOOGLE_OAUTH_ACCESS_TOKEN en el entorno.');
  const url=new URL(base);
  if(url.protocol!=='https:' || !/(^|\.)firebaseio\.com$|(^|\.)firebasedatabase\.app$/.test(url.hostname)) throw Error('URL inválida.');
  const headers={Authorization:'Bearer '+token};
  const res=await fetch(url.origin+'/drafts.json',{headers});
  if(!res.ok) throw Error('Acceso administrativo denegado.');
  const data=await res.json()||{};
  const expired=Object.entries(data).filter(([key,v])=>/^[A-Za-z0-9_-]{43}$/.test(key)&&Number.isFinite(v.createdAt)&&v.createdAt+TTL_MS<Date.now());
  console.log('Borradores expirados:',expired.length);
  if(!process.argv.includes('--apply')){console.log('Simulación. Usa --apply para eliminarlos.');return;}
  for(const [key] of expired){
    const r=await fetch(url.origin+'/drafts/'+key+'.json',{method:'DELETE',headers});
    if(!r.ok) throw Error('No se pudo completar la limpieza.');
  }
  console.log('Borradores eliminados:',expired.length);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
