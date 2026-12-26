(() => {
  const el=id=>document.getElementById('visit-'+id);
  const form=el('form'), field=el('origin'), route=el('route'), result=el('result'), options=el('options');
  const gps=el('gps'), map=el('map'), canvas=map.querySelector('canvas');
  const caption=document.querySelector('.visit-caption');
  let dest=form.elements.destination.value;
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
  const branches=window.manoleteBranches,card=el('card'),coverage=el('coverage'),nearest=el('nearest');
  let selected=0,focus=false,last,animate=false;
  const pins=branches.map((b,i)=>{
    const pin=document.createElement('button');
    pin.type='button';pin.className='branch-pin';pin.hidden=true;
    pin.innerHTML='<img src="img/brand_mark/Logo_Manolete.png" alt=""><span></span>';
    pin.lastChild.textContent=b.name+(i?' *':'');
    pin.setAttribute('aria-label','Seleccionar '+b.name+(i?' (aproximada)':''));
    pin.onclick=()=>select(i);
    map.append(pin);return pin;
  });
  function renderBranch(){
    const b=branches[selected];
    dest=selected?point(...b.xy).join(','):form.elements.destination.value;
    document.querySelector('#visita .kicker').textContent=b.name+' · Piedecuesta';
    document.querySelector('.visit-location').textContent=b.address+', Piedecuesta';
    document.querySelectorAll('.branch-tabs button').forEach((n,i)=>n.setAttribute('aria-pressed',String(i===selected)));
    card.querySelector('strong').textContent=b.name;
    card.querySelector('span').textContent=b.address;
    const status=card.querySelector('.branch-status');
    status.dataset.hours=selected;status.textContent=b.label;
    el('waze').href='https://www.waze.com/ul?ll='+dest+'&navigate=yes';
    const ask='https://wa.me/573164669253?text=';
    const order=card.querySelector('a');
    order.href=selected?ask+encodeURIComponent('Hola, quisiera pedir en Campo Verde. ¿Me confirman la sede y la carta?'):'#menu';
    order.textContent=selected?'Consultar pedido':'Pedir';
    coverage.querySelector('p').textContent=b.zones.length?'Área dorada · cobertura de '+b.name+' sujeta a confirmación.':'Confirma con Manolete si hay entrega en tu barrio y cuánto cuesta.';
    coverage.querySelector('a').href=ask+encodeURIComponent('Hola, ¿me confirman la cobertura y el costo del domicilio desde '+b.name+' para mi barrio?');
  }
  function select(i){
    selected=i;focus=true;animate=true;card.hidden=false;
    renderBranch();
    if(last)show(...last);
    else{reset();directions();draw()}
  }
  document.querySelectorAll('[data-branch]').forEach(n=>n.onclick=()=>select(+n.dataset.branch));
  coverage.ontoggle=()=>{zoom=1;draw()};
  renderBranch();
  function directions(from){
    const url=new URL(startURL);
    url.searchParams.set('destination',dest);
    url.searchParams.set('travelmode','driving');
    if(from){
      url.searchParams.set('origin',reverse?dest:from);
      url.searchParams.set('destination',reverse?from:dest);
    }
    route.href=el("google").href=url.href;
    route.firstChild.textContent=from?'Ver ruta y tiempo en Google Maps ':'Cómo llegar en Google Maps ';
  }
  function reset(){
    generation++;last=null;nearest.textContent="";
    origin=null;trip=null;reverse=false;zoom=1;
    options.replaceChildren();result.replaceChildren();
    directions();draw();
  }
  async function show(a,b,description,from,gpsRequest=false){
    last=[a,b,description,from];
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
    const scores=branches.map((b,i)=>({i,m:router(origin,b.xy)?.metres})).filter(o=>o.m!=null).sort((a,b)=>a.m-b.m);
    if(gpsRequest&&scores.length===branches.length){
      selected=scores[0].i;focus=true;card.hidden=false;animate=true;renderBranch();
    }
    nearest.textContent=(scores.length===branches.length?'Más cercana por vía · ':'Ruta disponible · ')+scores.map(o=>branches[o.i].name+(o.i?'*':'')+' '+pretty(o.m)).join(' / ')+(scores.some(o=>o.i)?' · * Punto aproximado':'');
    if(!scores.length)nearest.textContent='';
    const target=branches[selected].xy;
    function calculate(){
      zoom=1;
      trip=reverse?router(target,origin):router(origin,target);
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
      const path=router([item.x,item.y],branches[selected].xy);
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
    const [tx,ty]=branches[selected].xy;
    let left=tx,right=tx,top=ty,bottom=ty;
    const overview=!focus&&!origin;
    const areas=coverage.open?branches[selected].zones.map(poly=>poly.map(([a,b])=>[(b-lon)*110500,(a-lat)*111200])):[];
    const bounds=overview?branches.map(b=>b.xy):trip?.path||(origin&&local?[[ox,oy]]:[]);
    for(const [x,y] of [...bounds,...areas.flat()]){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.max(top,y);bottom=Math.min(bottom,y);
    }
    const scale=trip ? Math.min(2.2,(w-120)/Math.max(1,right-left),(h-109)/Math.max(1,top-bottom)):
      Math.min(w/780,h/650,(w-140)/Math.max(1,right-left),(h-125)/Math.max(1,top-bottom));
    const s=scale*zoom;
    const cx=(w-12)/2-(left+right)*s/2,cy=(h+46)/2+(bottom+top)*s/2;
    if(animate&&view&&!document.documentElement.classList.contains('fx-still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const ratio=view.s/s;
      canvas.animate([{transform:'matrix('+[ratio,0,0,ratio,view.cx-cx*ratio,view.cy-cy*ratio]+')'},{transform:'none'}],{duration:620,easing:'cubic-bezier(.22,.72,.24,1)'});
    }
    animate=false;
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
    for(const poly of areas){
      c.beginPath();for(const [x,y] of poly)c.lineTo(X(x),Y(y));c.closePath();
      c.fillStyle='#ffbf2438';c.fill();c.strokeStyle='#ffbf24';c.lineWidth=2;c.stroke();
    }
    const occupied=[[X(tx),Y(ty)-24],[w-30,65]];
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
    pins.forEach((pin,i)=>{
      const [x,y]=branches[i].xy;
      pin.style.left=X(x)+'px';pin.style.top=Y(y)+'px';
      pin.hidden=X(x)<0||X(x)>w||Y(y)<0||Y(y)>h;
    });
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
      show(coords.latitude,coords.longitude,'Tu ubicación tiene una precisión aproximada de '+pretty(coords.accuracy)+'.',null,true);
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
    if(!factor){focus=false;field.value="";reset();card.hidden=true;return;}
    zoom=factor?Math.max(.13,Math.min(4,zoom*factor)):1;
    draw();
  });
  if('ResizeObserver' in window)new ResizeObserver(draw).observe(map);
  else window.addEventListener('resize',draw);
  const first=document.querySelector('[data-branch][data-requested]');
  if(first)select(+first.dataset.branch);
  load();
})();
