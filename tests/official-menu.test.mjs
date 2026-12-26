import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {makeOrder,message,variants} from '../src/checkout/core.mjs';
const window={};
runInNewContext(readFileSync('src/menu-data.js','utf8'),{window});
const catalog=window.ManoleteMenu;
test('carta oficial: precios, variantes, imágenes y productos retirados',()=>{
  const expected=['32','28','29','30','34','27','30','22/20','26/24','31/29','21/19','26/24','31/29','26/24','24/22','33','38','45','48','24/17','27/20','23','31','33','33','38','35','60','80','110','26','24/24',null,'8','3','3','8','4','5','5','12/18',Array(10).fill('10').join('/'),'9/11','4.5','5/5/6','4.5','4.5','4.5','4.5','10','10','10','10','34','29','31','31','10'];
  assert.equal(catalog.length,expected.length);
  catalog.forEach((item,i)=>{
    assert.equal(item.id,i);
    if(expected[i]===null)return assert.equal(item.available,false);
    assert.notEqual(item.available,false);
    const prices=variants(item).map(o=>o[1]);
    assert.equal(prices.map(n=>n/1000).join('/'),expected[i],item.name);
    assert.equal(item.price,Math.min(...prices));
    assert.ok(existsSync(item.img)&&existsSync(item.img.replace('menu/','menu/thumbs/')),item.img);
  });
});
test('pedido con productos nuevos y opciones para WhatsApp',()=>{
  const order=makeOrder([[53,0],[55,0],[41,4],[44,2],[31,1]].map(([id,opt])=>({id,opt,q:1})),{nombre:'Prueba',tipo:'Recoger en el local',pago:'Nequi'},catalog);
  assert.equal(order.subtotal,105000);
  const text=message(order,catalog);
  for(const name of ['La Crush','Tacolete de res','Frutos rojos','Club Colombia','Miel mostaza'])assert.ok(text.includes(name));
});