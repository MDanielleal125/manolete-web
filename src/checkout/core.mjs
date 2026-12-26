export const TTL_MS = 15 * 60 * 1000;
export const MAX_LINES = 50;
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const variants = item => item.opts || [['Única', item.price]];
export function extraLabel(extra,catalog){
  const item=catalog[extra.id];
  return extra.q+' × '+item.name+(item.opts?' ('+variants(item)[extra.opt][0]+')':'');
}
function normalizeExtras(extras,item,catalog){
  if(extras===undefined)return [];
  const seen=new Set();
  if(!Array.isArray(extras)||extras.length>MAX_LINES||['Adicionales','Bebidas'].includes(item.cat))
    throw Error('Complementos no válidos.');
  return extras.map(({id,opt,q})=>{
    const product=catalog[id], key=id+'-'+opt;
    if(!Number.isInteger(id)||product?.cat!=='Adicionales'||product.available===false||product.id!==id||
       !Number.isInteger(opt)||!variants(product)[opt]||!Number.isInteger(q)||q<1||q>20||seen.has(key))
      throw Error('Revisa los complementos del pedido.');
    seen.add(key);
    return {id,opt,q};
  });
}
export function normalizeLines(lines, catalog) {
  if (!Array.isArray(lines) || !lines.length || lines.length > MAX_LINES) throw Error('El pedido debe tener entre 1 y 50 líneas.');
  return lines.map(line => {
    const {id, opt, q} = line;
    const item = catalog[id];
    if (!Number.isInteger(id) || !item || item.available === false || item.id !== id || !Number.isInteger(opt) || !variants(item)[opt] ||
        !Number.isInteger(q) || q < 1 || q > 20 || (line.n && String(line.n).length > 400)) throw Error('Hay un producto o cantidad inválidos.');
    if(item.flavors&&!item.flavors[opt]?.includes(line.flavor))throw Error('Elige un sabor disponible para esta presentación.');
    const extras=normalizeExtras(line.extras,item,catalog);
    return {id, opt, q, n:clean(line.n,400),...(item.flavors?{flavor:line.flavor}:{}),...(extras.length?{extras}:{})};
  });
}
export function makeOrder(lines, details, catalog, id = crypto.randomUUID(), date = new Date().toISOString()) {
  lines = normalizeLines(lines,catalog);
  const nombre = clean(details.nombre,80), tipo = details.tipo, pago = details.pago;
  const dir = tipo === 'Domicilio' ? clean(details.dir,160) : '';
  const barrio = tipo === 'Domicilio' ? clean(details.barrio,100) : '';
  if (!nombre || !['Recoger en el local','Domicilio'].includes(tipo) || !['Efectivo','Nequi'].includes(pago) ||
      (tipo === 'Domicilio' && (!dir || !barrio))) throw Error('Completa los datos de entrega y pago.');
  let point;
  if(tipo==='Domicilio'&&details.point){
    mapsUrl(details.point);
    point={lat:details.point.lat,lng:details.point.lng};
  }
  const subtotal = lines.reduce((sum,l)=>{
    const extraCost=(l.extras||[]).reduce((a,e)=>a+variants(catalog[e.id])[e.opt][1]*e.q,0);
    return sum+(variants(catalog[l.id])[l.opt][1]+extraCost)*l.q;
  },0);
  return {version:1,id,date,lines,subtotal,details:{nombre,tipo,pago,dir,barrio,obs:clean(details.obs,400),...(point?{point}:{})}};
}
export function validateOrder(order,catalog) {
  if (!order || order.version !== 1 || !/^[0-9a-f-]{36}$/i.test(order.id) || !Number.isFinite(Date.parse(order.date))) throw Error('Pedido inválido.');
  return makeOrder(order.lines,order.details,catalog,order.id,order.date);
}
export function reference(id) {
  const hex=id.replaceAll('-','').slice(0,12).toUpperCase();
  return 'MAN-'+hex.slice(0,4)+'-'+hex.slice(4,8)+'-'+hex.slice(8,12);
}
export const cop = n => '$' + n.toLocaleString('es-CO');
export function mapsUrl(point) {
  if (!point || !Number.isFinite(point.lat) || Math.abs(point.lat)>90 ||
      !Number.isFinite(point.lng) || Math.abs(point.lng)>180) throw Error('Revisa el punto de entrega.');
  return 'https://www.google.com/maps/search/?api=1&query='+point.lat.toFixed(6)+'%2C'+point.lng.toFixed(6);
}
export function message(order,catalog) {
  const o=validateOrder(order,catalog),d=o.details,delivery=d.tipo==='Domicilio';
  const lines=o.lines.map(l=>{
    const item=catalog[l.id],variant=variants(item)[l.opt][0];
    const name=(item.cat==='Adicionales'?'Adicional: ':'')+item.name;
    return [
      '*'+l.q+' × '+name+(variant!=='Única'?' ('+variant+')':'')+(l.flavor?' · '+l.flavor:'')+'*',
      ...(l.n?['  · '+l.n]:[]),
      ...(l.extras?.length?['  + Complementos por unidad: '+l.extras.map(e=>extraLabel(e,catalog)).join(', ')]:[])
    ].join('\n');
  });
  return [
    '¡Hola, Manolete! Quisiera hacer este pedido.',
    '🧾 *PEDIDO '+reference(o.id)+'*',
    new Date(o.date).toLocaleString('es-CO',{timeZone:'America/Bogota'}),
    '',
    '*Cliente:* '+d.nombre,
    '*Entrega:* '+d.tipo,
    ...(delivery?['*Dirección:* '+d.dir,'*Barrio:* '+d.barrio]:[]),
    ...(d.point?['📍 '+mapsUrl(d.point)]:[]),
    '*Pago:* '+d.pago,
    '',
    '🍔 *PRODUCTOS*',
    lines.join('\n\n'),
    ...(d.obs?['','*Observaciones:* '+d.obs]:[]),
    '',
    '━━━━━━━━━━━━━━',
    '*SUBTOTAL: '+cop(o.subtotal)+' COP*',
    '━━━━━━━━━━━━━━',
    ...(delivery?['Domicilio: costo pendiente de confirmación']:[]),
    '',
    delivery?'¿Me confirman disponibilidad, total y tiempo de entrega?':'¿Me confirman disponibilidad, total y hora de recogida?'
  ].join('\n');
}
export function whatsapp(phone, text) {
  if (!/^\d{8,15}$/.test(phone)) throw Error('Número de WhatsApp inválido.');
  return 'https://wa.me/'+phone+'?text='+encodeURIComponent(text);
}
export function b64(bytes) {
  let s=''; for (const b of bytes) s+=String.fromCharCode(b);
  return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function unb64(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw Error('Token inválido.');
  return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
}
export const randomSecret = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export function handoffUrl(page, token, key) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) || !/^[A-Za-z0-9_-]{43}$/.test(key)) throw Error('Token inválido.');
  const url=new URL(page); url.search=''; url.hash='pedido='+token+'.'+key; return url.href;
}
export function parseHandoff(hash) {
  const m=/^#pedido=([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/.exec(hash);
  if (!m) throw Error('Enlace de pedido inválido.');
  return {token:m[1],key:m[2]};
}
async function importKey(key) {
  const bytes=unb64(key); if(bytes.length!==32) throw Error('Clave inválida.');
  return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
}
export async function seal(order,catalog,token=randomSecret(),key=randomSecret()) {
  const o=validateOrder(order,catalog), iv=crypto.getRandomValues(new Uint8Array(12));
  const aad=new TextEncoder().encode(token);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await importKey(key),new TextEncoder().encode(JSON.stringify(o)));
  return {token,key,record:{version:1,createdAt:{'.sv':'timestamp'},lines:o.lines.map(({id,opt,q})=>({id,opt,q})),iv:b64(iv),ciphertext:b64(new Uint8Array(encrypted))}};
}
export async function unseal(record,token,key,catalog) {
  try {
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(record.iv),additionalData:new TextEncoder().encode(token)},await importKey(key),unb64(record.ciphertext));
    const order=validateOrder(JSON.parse(new TextDecoder().decode(bytes)),catalog);
    if(JSON.stringify(order.lines.map(({id,opt,q})=>({id,opt,q})))!==JSON.stringify(record.lines)) throw Error();
    return order;
  } catch { throw Error('No se pudo verificar el pedido recuperado.'); }
}
export function databaseEndpoint(base,token) {
  const url=new URL(base);
  const local=['localhost','127.0.0.1'].includes(url.hostname);
  const namespace=local ? url.searchParams.get('ns') : null;
  if ((!local && (url.protocol!=='https:' || !/(^|\.)firebaseio\.com$|(^|\.)firebasedatabase\.app$/.test(url.hostname))) ||
      (local && url.protocol!=='http:') || url.pathname!=='/' || url.username || url.password ||
      (url.search && (!local || !/^demo-[a-z0-9-]+$/.test(namespace||'') || [...url.searchParams.keys()].some(k=>k!=='ns'))) ||
      url.hash || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw Error('Firebase no está configurado correctamente.');
  return url.origin+'/drafts/'+token+'.json'+(namespace?'?ns='+encodeURIComponent(namespace):'');
}
export async function putDraft(base,draft,fetcher=fetch) {
  const url=databaseEndpoint(base,draft.token);
  // La regla de escritura permite únicamente crear; no requiere leer un token inexistente.
  const response=await fetcher(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft.record)});
  if(response.ok) return;
  // Una respuesta perdida puede dejar el borrador creado. Solo se acepta el mismo cifrado.
  const check=await fetcher(url);
  if(check.ok) {
    const r=await check.json();
    if(r && r.ciphertext===draft.record.ciphertext && r.iv===draft.record.iv) return;
  }
  throw Error('No se pudo guardar el borrador en Firebase.');
}
export async function getDraft(base,token,key,catalog,fetcher=fetch) {
  const response=await fetcher(databaseEndpoint(base,token),{cache:'no-store'});
  if(!response.ok) throw Error('El enlace expiró o no está disponible.');
  const record=await response.json();
  if(!record || !Number.isFinite(record.createdAt) || Date.now()>=record.createdAt+TTL_MS) throw Error('El enlace expiró o no está disponible.');
  return unseal(record,token,key,catalog);
}
