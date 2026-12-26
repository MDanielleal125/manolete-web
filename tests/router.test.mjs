import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRouter} from '../src/visit/router.js';

function network(lines,drive,turns=[]){
  const ids=new Map(),joins=[];
  const roads=lines.map((points,i)=>{
    points.forEach(([x,y],j)=>{
      const key=x+','+y;
      if(!ids.has(key))ids.set(key,ids.size+1);
      joins.push(i,j,ids.get(key));
    });
    return [0,i,...points.flat()];
  });
  return makeRouter({roads,names:roads.map((_,i)=>'Vía '+i),joins,turns,drive});
}
const a=[0,0],b=[100,0],c=[100,100],d=[0,100];
test('un tramo de un solo sentido obliga a regresar por las otras tres calles',()=>{
  const route=network([[a,b],[b,c],[c,d],[d,a]],[1,1,1,1]);
  assert.equal(route([20,0],[70,0]).metres,50);
  assert.equal(route([70,0],[20,0]).metres,350);
  assert.equal(route([20,0],[70,0]).metres,50);
  assert.equal(route(a,a).metres,0);
});
test('un solo sentido inverso, un acceso privado y un punto sin cobertura',()=>{
  const route=network([[a,b],[b,c],[c,d]],[-1,0,2]);
  assert.equal(route(b,a).metres,100);
  assert.equal(route(a,b),null);
  assert.equal(route(b,c),null);
  assert.equal(network([[a,b],[b,c]],[2,0])(b,c),null);
  assert.equal(route([2000,2000],a),null);
});
test('cruzarse en el plano sin nodo común no crea un giro',()=>{
  assert.equal(network([[a,c],[b,d]],[2,2])(a,b),null);
});
test('un giro prohibido por nodo impide el atajo',()=>{
  const lines=[[a,b],[b,c],[b,[200,0],[200,100],c]];
  assert.equal(network(lines,[1,1,1])(a,c).metres,200);
  assert.equal(network(lines,[1,1,1],[[0,2,1,false]])(a,c).metres,400);
});
test('restricción por vía intermedia depende del sentido de llegada',()=>{
  const route=network([[a,b],[b,c],[c,d]],[1,1,1],[[0,1,2,true]]);
  assert.equal(route(a,d),null);
  assert.equal(route(b,d).metres,200);
});
test('Piedecuesta: ruta hasta la puerta, sentidos y barrios',()=>{
  const data=JSON.parse(readFileSync(new URL('../src/visit/piedecuesta.json',import.meta.url)));
  const route=makeRouter(data);
  assert.equal(data.turns.length,5);
  const start=[-103,-154];
  assert.deepEqual(route(start).streets,['Calle 15','Carrera 7','Diagonal 14']);
  assert.equal(Math.round(route(start).metres),398);
  assert.equal(Math.round(route(a,start).metres),453);
  for(const name of ['Hoyo Grande','Parque Principal de Piedecuesta']){
    const [,x,y]=data.places.find(place=>place[0]===name);
    assert.ok(route([x,y]).metres>Math.hypot(x,y));
  }
});
