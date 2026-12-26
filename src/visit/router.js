// A* sobre el grafo dirigido de Piedecuesta. Coordenadas planas en metros.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

class Queue {
  items=[];
  push(state){
    let i=this.items.push(state)-1;
    while(i){
      const parent=(i-1)>>1;
      if(this.items[parent].score<=state.score)break;
      this.items[i]=this.items[parent];i=parent;
    }
    this.items[i]=state;
  }
  pop(){
    const q=this.items, first=q[0], last=q.pop();
    if(q.length){
      let i=0;
      while(2*i+1<q.length){
        let j=2*i+1;
        if(j+1<q.length && q[j+1].score<q[j].score)j++;
        if(q[j].score>=last.score)break;
        q[i]=q[j];i=j;
      }
      q[i]=last;
    }
    return first;
  }
}

export function makeRouter({roads,drive,joins,turns,names}){
  const points=new Map(),edges=new Map(),segments=[],refs=[];
  for(let i=0;i<joins.length;i+=3){
    (refs[joins[i]]??=[])[joins[i+1]]=joins[i+2];
  }
  let serial=0;
  roads.forEach((road,way)=>{
    const dir=drive[way];
    if(!dir)return;
    let a;
    for(let i=2;i<road.length;i+=2){
      const b=refs[way]?.[i/2-1]?? --serial;
      points.set(b,[road[i],road[i+1]]);
      if(a && b && a!==b){
        const segment={a,b,way,dir};
        segments.push(segment);
        connect(edges,segment,a,b);
      }
      a=b;
    }
  });
  function connect(graph,seg,a,b){
    const metres=distance(points.get(a),points.get(b));
    function add(from,to){
      if(!graph.has(from))graph.set(from,[]);
      graph.get(from).push({to,seg,metres});
    }
    if(seg.dir!==-1)add(a,b);
    if(seg.dir!==1)add(b,a);
  }
  // Proyectar sobre el tramo, incluso si el local está a mitad de cuadra.
  function snap([x,y]){
    let best;
    for(const seg of segments){
      const [u,v]=points.get(seg.a),[p,q]=points.get(seg.b);
      const dx=p-u,dy=q-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)));
      const xy=[u+t*dx,v+t*dy],gap=Math.hypot(x-xy[0],y-xy[1]);
      if(!best||gap<best.gap)best={seg,t,xy,gap};
    }
    return best;
  }
  const viaWays=new Set(turns.filter(t=>t[3]).map(t=>t[1]));
  return function route(from,to=[0,0]){
    const start=snap(from),goal=snap(to);
    if(!start||!goal||start.gap>100||goal.gap>100)return null;
    // Dos referencias lejanas pueden proyectarse sobre el mismo extremo sin acceso real.
    if(distance(start.xy,goal.xy)<1 && distance(from,to)>10)return null;
    // Dividir exclusivamente los tramos elegidos. Conservar las direcciones al
    // insertar ambos extremos en la misma vía y no alterar el grafo compartido.
    const extra=new Map(),split=new Set([start.seg,goal.seg]);
    let virtual=serial;
    for(const seg of split){
      let last=seg.a;
      for(const stop of [start,goal].filter(p=>p.seg===seg).sort((a,b)=>a.t-b.t)){
        if(distance(stop.xy,points.get(last))<.01)stop.id=last;
        else if(distance(stop.xy,points.get(seg.b))<.01)stop.id=seg.b;
        else {
          stop.id=--virtual;
          points.set(stop.id,stop.xy);
          connect(extra,seg,last,stop.id);
          last=stop.id;
        }
      }
      if(last!==seg.b)connect(extra,seg,last,seg.b);
    }
    const open=new Queue(),best=new Map();
    function offer(id,way,via,g,parent){
      const key=id+':'+way+':'+via+':'+(parent?.id??'');
      if((best.get(key)??Infinity)<=g)return;
      best.set(key,g);
      open.push({id,way,via,g,parent,key,score:g+distance(points.get(id),points.get(goal.id))});
    }
    offer(start.id,-1,-1,0,null);
    while(open.items.length){
      const cur=open.pop();
      if(cur.g>best.get(cur.key))continue;
      if(cur.id===goal.id){
        const path=[],streets=[];
        for(let node=cur;node;node=node.parent){
          path.push(points.get(node.id));
          const name=names[roads[node.way]?.[1]];
          if(name && streets.at(-1)!==name)streets.push(name);
        }
        return {path:path.reverse(),streets:streets.reverse(),metres:cur.g,gap:start.gap,endGap:goal.gap};
      }
      function relax({to,seg,metres}){
        if(to===cur.parent?.id)return;
        const way=seg.way;
        if(turns.some(([a,b,c,via])=>way===c && (via ?
          cur.via===a && cur.way===b : cur.way===a && cur.id===b)))return;
        const via=viaWays.has(way)?(cur.way===way?cur.via:cur.way):-1;
        offer(to,way,via,cur.g+metres,cur);
      }
      for(const edge of edges.get(cur.id)||[])if(!split.has(edge.seg))relax(edge);
      for(const edge of extra.get(cur.id)||[])relax(edge);
    }
    return null;
  };
}
