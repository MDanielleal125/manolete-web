import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {makeOrder,validateOrder,message,whatsapp,seal,unseal,randomSecret,handoffUrl,parseHandoff,putDraft,getDraft,databaseEndpoint,TTL_MS} from '../src/checkout/core.mjs';
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('src/menu-data.js','utf8'),ctx);
const catalog=ctx.window.ManoleteMenu;
const lines=[{id:0,opt:0,q:2,n:'Sin cebolla · ¡sin salsa!'}];
const details={nombre:'José & Ana',tipo:'Domicilio',dir:'Calle 12 # 3-45',barrio:'La Candelaria',pago:'Nequi',obs:'Tocar timbre'};
const order=()=>makeOrder(lines,details,catalog);
test('subtotal del catálogo y enlaces con caracteres especiales',()=>{
  const o=order();assert.equal(o.subtotal,catalog[0].price*2);
  const url=new URL(whatsapp('573164669253',message(o,catalog)));
  assert.equal(url.hostname,'wa.me');assert.match(url.searchParams.get('text'),/José & Ana/);
  assert.match(url.searchParams.get('text'),/Domicilio: costo pendiente/);
  assert.throws(()=>whatsapp('bad','x'));
});
test('validación de cantidades, variantes y datos de domicilio',()=>{
  assert.throws(()=>makeOrder([{id:0,opt:0,q:21}],details,catalog));
  assert.throws(()=>makeOrder([{id:0,opt:99,q:1}],details,catalog));
  assert.throws(()=>makeOrder(lines,{...details,barrio:''},catalog));
  const o=order();o.subtotal=1;assert.equal(validateOrder(o,catalog).subtotal,catalog[0].price*2);
});
test('actualizar cantidades y pedidos extensos',()=>{
  const o=makeOrder([{...lines[0],q:3}],details,catalog);
  assert.equal(o.subtotal,catalog[0].price*3);
  assert.equal(makeOrder(Array.from({length:50},()=>lines[0]),details,catalog).lines.length,50);
  assert.throws(()=>makeOrder(Array.from({length:51},()=>lines[0]),details,catalog));
});
test('cifrado, token y recuperación exclusiva',async()=>{
  const o=order(),d=await seal(o,catalog);
  assert.equal(d.token.length,43);assert.notEqual(d.token,randomSecret());
  assert.ok(!JSON.stringify(d.record).includes('José'));
  const url=handoffUrl('https://example.com/?x=1',d.token,d.key);
  assert.equal(new URL(url).search,'');assert.deepEqual(parseHandoff(new URL(url).hash),{token:d.token,key:d.key});
  assert.equal((await unseal(d.record,d.token,d.key,catalog)).id,o.id);
  await assert.rejects(unseal(d.record,d.token,randomSecret(),catalog));
  await assert.rejects(unseal(d.record,randomSecret(),d.key,catalog));
  await assert.rejects(unseal({...d.record,lines:[{id:0,opt:0,q:1}]},d.token,d.key,catalog));
});
test('reintentos idempotentes y expiración',async()=>{
  const d=await seal(order(),catalog);let stored;
  const fetcher=async(_url,opts={})=>{
    if(opts.method==='PUT'){
      if(stored)return {ok:false};stored={...d.record,createdAt:Date.now()};return {ok:true};
    }
    return {ok:true,json:async()=>stored};
  };
  const base='https://demo-default-rtdb.firebaseio.com';
  await putDraft(base,d,fetcher);await putDraft(base,d,fetcher);
  assert.equal((await getDraft(base,d.token,d.key,catalog,fetcher)).id,(await unseal(d.record,d.token,d.key,catalog)).id);
  stored.createdAt=Date.now()-TTL_MS-1;
  await assert.rejects(getDraft(base,d.token,d.key,catalog,fetcher),/expiró/);
  assert.throws(()=>databaseEndpoint('https://evil.example',d.token));
});

test('formato de WhatsApp y ubicación validada en el borrador',async()=>{
  const point={lat:6.982123,lng:-73.047678};
  const o=makeOrder(lines,{...details,point},catalog);
  const text=message(o,catalog);
  assert.match(text,/🧾 \*PEDIDO MAN-/);
  assert.match(text,/\*2 × Gaucha\*/);
  assert.match(text,/\*SUBTOTAL: \$64.000 COP\*/);
  const {record,token,key}=await seal(o,catalog);
  assert.deepEqual((await unseal(record,token,key,catalog)).details.point,point);
  assert.throws(()=>makeOrder(lines,{...details,point:{...point,lat:91}},catalog));
  assert.equal(makeOrder(lines,{...details,point,tipo:'Recoger en el local'},catalog).details.point,undefined);
});

test('ubicación y tamaños de gaseosa',async()=>{
  const point={lat:6.98,lng:-73.04};
  const soda=(opt,flavor)=>makeOrder([{id:42,opt,q:1,flavor}],{...details,point},catalog);
  assert.throws(()=>soda(1,'Piña'));
  const o=soda(0,'Piña');
  assert.equal(o.subtotal,9000);
  const {record,token,key}=await seal(o,catalog);
  const text=message(await unseal(record,token,key,catalog),catalog);
  assert.ok(text.includes('Piña')&&text.includes('6.980000%2C-73.040000'));
});
