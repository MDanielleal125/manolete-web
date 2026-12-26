(() => {
  const el=id=>document.getElementById('visit-'+id);
  const form=el('form'), field=el('origin'), route=el('route'), result=el('result'), options=el('options');
  const gps=el('gps'), map=el('map'), canvas=map.querySelector('canvas');
  const caption=document.querySelector('.visit-caption');
  const dest=form.elements.destination.value;
  const [lat,lon]=dest.split(',').map(Number);
  const startURL=route.href;
  field.disabled=false;
  form.querySelector('button[type=submit]').disabled=false;
  const point=(x,y)=>[lat+y/111200,lon+x/110500];
  let data, pending, origin, zoom=1, view, generation=0;
  const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\b(barrio|colombia|santander|piedecuesta)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
  const pretty=n=>n<1000?Math.round(n)+' m':(n/1000).toLocaleString('es-CO',{maximumFractionDigits:2})+' km';
  let router, trip, reverse=false;
  function directions(from){
    const url=new URL(startURL);
    url.searchParams.set('travelmode','driving');
    if(from){
      url.searchParams.set('origin',reverse?dest:from);
      url.searchParams.set('destination',reverse?from:dest);
    }
    route.href=url.href;
    route.firstChild.textContent=from?'Ver ruta y tiempo en Google Maps ':'Cómo llegar en Google Maps ';
  }
  function reset(){
    generation++;
    origin=null;trip=null;reverse=false;zoom=1;
    options.replaceChildren();result.replaceChildren();
    directions();draw();
  }
  async function show(a,b,description,from){
    const token=++generation;
    options.replaceChildren();
    origin=[(b-lon)*110500,(a-lat)*111200];
    zoom=1;reverse=false;trip=null;
    const address=from||a.toFixed(6)+','+b.toFixed(6);
    directions(address);
    result.textContent='Calculando el recorrido por las calles…';
    const ok=await load();
    if(token!==generation)return;
    if(!ok){
      result.textContent='No se pudo cargar la red vial. Consulta la ruta en Google Maps.';
      return;
    }
    function calculate(){
      zoom=1;
      trip=reverse?router([0,0],origin):router(origin);
      directions(address);
      const title=document.createElement('strong');
      title.textContent=trip ? '≈ '+pretty(trip.metres)+' en carro' : 'Sin ruta local disponible';
      const toggle=document.createElement('button');
      toggle.type='button';
      toggle.textContent=reverse?'Ver ida':'Ver regreso';
      toggle.onclick=()=>{ reverse=!reverse;calculate();result.querySelector('button')?.focus({preventScroll:true}); };
      const header=document.createElement('div');
      header.className='visit-summary';
      header.append(title);
      if((trip&&trip.metres>0)||reverse)header.append(toggle);
      result.replaceChildren(header);
      if(trip?.streets.length){
        const list=document.createElement('div');
        list.className='visit-streets';
        list.textContent=trip.streets.join(' → ');
        result.append(list);
      }
      const gap=trip && (reverse?trip.endGap:trip.gap);
      result.append(description+(gap>=10?' El punto de acceso está a unos '+pretty(gap)+' de la referencia.':''));
      if(!trip)result.append(' Consulta Google Maps para este punto.');
      draw();
    }
    calculate();
  }
  function lookup(text){
    const query=normal(text);
    const street=query.replace(/\b(calle|cll?|clle|carrera|cra|kr[a]?|cr|k|diagonal|dg|transversal|tv)\s*(?=\d)/g,
      (_,type)=>({calle:'calle ',cl:'calle ',cll:'calle ',clle:'calle ',diagonal:'diagonal ',dg:'diagonal ',transversal:'transversal ',tv:'transversal '}[type]||'carrera '));
    const match=street.match(/^(calle|carrera|diagonal|transversal) (\d+[a-z]?(?: norte| sur| este| oeste)?) (?:(?:numero|no|n|con) )?(?:(calle|carrera|diagonal|transversal) )?(\d+[a-z]?(?: norte| sur| este| oeste)?)(?: \d+[a-z]?)?$/);
    const found=[];
    if(match){
      const [,type,n,cross,m]=match;
      const first=type+' '+n,second=(cross||(['calle','diagonal'].includes(type)?'carrera':'calle'))+' '+m;
      for(const [x,y,...ids] of data.crossings){
        const names=ids.map(i=>normal(data.names[i]));
        if(names.includes(first)&&names.includes(second)){
          const label=data.names[ids[names.indexOf(first)]]+' con '+data.names[ids[names.indexOf(second)]];
          if(!found.some(p=>Math.hypot(x-p.x,y-p.y)<35))found.push({x,y,label,street:true});
        }
      }
    }else if(query.length>=3){
      for(const [label,x,y] of data.places)if(normal(label).includes(query)) found.push({label,x,y});
      const exact=found.filter(p=>normal(p.label)===query);
      if(exact.length)return exact;
    }
    return found;
  }
  function search(text){
    const address=text+(/piedecuesta|bucaramanga|floridablanca|gir[oó]n/i.test(text)?'':', Piedecuesta, Santander, Colombia');
    directions(address);
    if(/^(calle|cl|cll) ?14 6 ?a 0?6$/.test(normal(text))){
      show(lat,lon,'Esta es la dirección de Manolete.',address);
      return;
    }
    const found=lookup(text);
    const choose=item=>show(...point(item.x,item.y),item.street?
      'Referencia en '+item.label+'. No se ubica la puerta exacta.':
      'Referencia del sector o lugar '+item.label+'.',address);
    if(found.length===1)return choose(found[0]);
    if(!found.length){
      result.textContent='No encontré esa dirección en el mapa local. Prueba con el barrio, marca el punto en el mapa o consulta la ruta en Google Maps.';
      return;
    }
    result.textContent='Elige un punto de partida o escribe una referencia más precisa.';
    for(const item of found.slice(0,6)){
      const button=document.createElement('button');
      const path=router([item.x,item.y]);
      button.type='button';button.textContent=item.label+(path?' · '+pretty(path.metres)+' en carro':' · Sin ruta local');
      button.onclick=()=>choose(item);
      options.append(button);
    }
  }
  function draw(){
    if(!data)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,c=canvas.getContext('2d');
    if(!c||!w||!h)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=w*dpr;canvas.height=h*dpr;c.scale(dpr,dpr);
    const [ox,oy]=trip?(reverse?trip.path.at(-1):trip.path[0]):(origin||[0,0]);
    const local=Math.hypot(ox,oy)<4200;
    let left=0,right=0,top=0,bottom=0;
    for(const [x,y] of trip?.path||(local?[[ox,oy]]:[])){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.max(top,y);bottom=Math.min(bottom,y);
    }
    const scale=trip ? Math.min(2.2,(w-120)/Math.max(1,right-left),(h-109)/Math.max(1,top-bottom)):
      Math.min(w/780,h/650,(w-140)/Math.max(1,right-left),(h-125)/Math.max(1,top-bottom));
    const s=scale*zoom;
    const cx=(w-24)/2-(left+right)*s/2,cy=(h+39)/2+(bottom+top)*s/2;
    view={cx,cy,s};
    const X=x=>cx+x*s,Y=y=>cy-y*s;
    const labels=[];
    for(const major of [0,1]){
      c.beginPath();
      for(const [kind,id,...r] of data.roads){
        if(kind!==major)continue;
        c.moveTo(X(r[0]),Y(r[1]));
        let best=0,label;
        for(let i=2;i<r.length;i+=2){
          const x=X(r[i]),y=Y(r[i+1]);c.lineTo(x,y);
          if(x<20||x>w-20||y<15||y>h-15)continue;
          const dx=x-X(r[i-2]),dy=y-Y(r[i-1]),len=Math.hypot(dx,dy);
          if(len>best && len>24 && data.names[id]){
            best=len;label=[data.names[id],x-dx/2,y-dy/2,Math.atan2(dy,dx)];
          }
        }
        if(label)labels.push(label);
      }
      c.lineWidth=major?5:2.3;c.strokeStyle=major?'#54705e':'#345049';c.stroke();
    }
    const occupied=[[cx,cy-24],[w-30,65]];
    if(origin)occupied.push([X(ox),Y(oy)-15]);
    const named=new Set();
    c.textAlign='center';c.textBaseline='middle';
    function label(text,x,y,angle=0,area=false){
      if(x<44||x>w-44||y<20||y>h-27||named.has(text)||occupied.some(([u,v])=>Math.abs(u-x)<97&&Math.abs(v-y)<54))return;
      occupied.push([x,y]);named.add(text);
      c.save();c.translate(x,y);c.rotate(Math.abs(angle)>Math.PI/2?angle+Math.PI:angle);
      c.font=area?'bold 11px Arial':'11px Arial';c.strokeStyle='#102521';c.lineWidth=4;
      c.strokeText(text,0,0);c.fillStyle=area?'#f6dda1':'#bccdc0';c.fillText(text,0,0);c.restore();
    }
    for(const [name,x,y] of data.places)if(name.length<=24)label(name,X(x),Y(y),0,true);
    for(const args of labels)label(...args);
    if(trip && trip.path.length>1){
      c.save();
      c.lineCap='round';c.lineJoin='round';c.beginPath();
      for(const [x,y] of trip.path)c.lineTo(X(x),Y(y));
      c.lineWidth=10;c.strokeStyle='#11201e';c.stroke();
      c.lineWidth=6;c.strokeStyle='#ffcd51';c.stroke();
      // Flechas a intervalos visuales uniformes aunque cambie el zoom.
      let next=32;
      for(let i=1;i<trip.path.length;i++){
        const [x,y]=trip.path[i-1], [u,v]=trip.path[i];
        const dx=(u-x)*s,dy=(y-v)*s,len=Math.hypot(dx,dy);
        while(next<len){
          c.save();c.translate(X(x)+dx*next/len,Y(y)+dy*next/len);
          c.rotate(Math.atan2(dy,dx));c.beginPath();
          c.moveTo(-4,-4);c.lineTo(1,0);c.lineTo(-4,4);
          c.strokeStyle='#192e23';c.lineWidth=2;c.stroke();c.restore();
          next+=55;
        }
        next-=len;
      }
      c.restore();
    }
    function disc(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    }
    disc(cx,cy,32,'#ffbf2422');disc(cx,cy,17,'#ffbf2438');
    c.fillStyle='#d31e31';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx-13,cy-15);c.lineTo(cx+13,cy-15);c.fill();
    disc(cx,cy-24,17,'#d31e31');c.fillStyle='white';c.font='900 19px Arial';c.fillText('M',cx,cy-23);
    c.fillStyle='#ffcf54';c.beginPath();
    if(c.roundRect)c.roundRect(cx-47,cy-67,94,24,9);else c.rect(cx-47,cy-67,94,24);
    c.fill();
    c.fillStyle='#211704';c.font='900 12px Arial';c.fillText('MANOLETE',cx,cy-54);
    if(origin&&local&&(!trip||trip.metres>0)){disc(X(ox),Y(oy),10,'#fff');disc(X(ox),Y(oy),7,'#38a6f0')}
    const metres=[10,20,50,100,200,500,1000,2000].filter(v=>v*s<=85).pop()||10;
    c.fillStyle='white';c.fillRect(14,h-14,metres*s,2);c.font='11px Arial';c.textAlign='left';c.fillText(pretty(metres),14,h-25);
    caption.textContent=trip?
      (reverse?'Desde Manolete':'Hacia Manolete')+' · Ruta estimada según el mapa local, sin tráfico en vivo.':
      origin?'Ruta fuera de cobertura o sin conexión vial.':'Toca el mapa para marcar tu punto de partida.';
  }
  function load(){
    if(!pending)pending=Promise.all([
      import('./router.js'),
      fetch(window.mediaURL('src/visit/piedecuesta.json')).then(response=>{
        if(!response.ok)throw Error();
        return response.json();
      })
    ]).then(([module,value])=>{
      router=module.makeRouter(value);
      data=value;
      const places=el('places');
      for(const name of [...new Set(data.places.map(place=>place[0]))].sort()){
        places.append(new Option(name,name));
      }
      map.querySelector('.visit-zoom').hidden=false;draw();return true;
    }).catch(()=>{
      pending=null;caption.textContent='Mapa local no disponible. Puedes consultar Google Maps o usar tu ubicación.';return false;
    });
    return pending;
  }
  field.addEventListener('input',reset);
  form.onsubmit=async event=>{
    event.preventDefault();reset();
    const text=field.value.trim(), token=generation;
    if(!text){field.focus();return;}
    result.textContent='Buscando en Piedecuesta…';
    const ok=await load();if(token!==generation)return;
    if(ok)search(text);
    else{directions(text+', Piedecuesta, Santander');result.textContent='No se pudo cargar el mapa. Intenta de nuevo o abre la ruta en Google Maps.';}
  };
  gps.hidden=false;
  gps.onclick=()=>{
    reset();const token=generation;
    if(!navigator.geolocation){result.textContent='Tu navegador no ofrece ubicación. Escribe tu dirección.';return;}
    result.textContent='Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(token!==generation)return;
      field.value='';
      show(coords.latitude,coords.longitude,'Tu ubicación tiene una precisión aproximada de '+pretty(coords.accuracy)+'.');
    },err=>{
      if(token===generation)result.textContent=err.code===1?'Permiso de ubicación denegado. Escribe tu dirección o toca el mapa.':'No pudimos obtener tu ubicación. Escribe tu dirección o toca el mapa.';
    },{timeout:10000,maximumAge:60000,enableHighAccuracy:true});
  };
  canvas.onclick=e=>{
    if(!view)return;
    const {cx,cy,s}=view;
    field.value='';
    show(...point((e.offsetX-cx)/s,(cy-e.offsetY)/s),'Punto seleccionado en el mapa.');
  };
  map.querySelectorAll('[data-scale]').forEach(btn=>btn.onclick=()=>{
    const factor=Number(btn.dataset.scale);
    zoom=factor?Math.max(.13,Math.min(4,zoom*factor)):1;
    draw();
  });
  if('ResizeObserver' in window)new ResizeObserver(draw).observe(map);
  else window.addEventListener('resize',draw);
  load();
})();
