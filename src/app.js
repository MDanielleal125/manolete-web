window.ManoleteImageWidths = {"1-1.webp": 414, "1-2.webp": 414, "1-3.webp": 414, "1-4.webp": 414, "1-5.webp": 414, "1-6.webp": 414, "1-7.webp": 414, "1-8.webp": 414, "1-9.webp": 414, "2-1.webp": 414, "2-2.webp": 414, "2-3.webp": 414, "2-4.webp": 414, "2-5.webp": 414, "2-6.webp": 414, "2-7.webp": 414, "2-8.webp": 414, "2-9.webp": 414, "3-1.webp": 414, "3-2.webp": 414, "3-3.webp": 414, "3-4.webp": 414, "3-5.webp": 414, "3-6.webp": 414, "3-7.webp": 414, "3-8.webp": 414, "3-9.webp": 414, "4-1.webp": 417, "4-2.webp": 417, "4-3.webp": 417, "4-4.webp": 417, "4-5.webp": 417, "4-6.webp": 417, "5-1.webp": 414, "5-2.webp": 414, "5-3.webp": 414, "5-4.webp": 414, "5-5.webp": 414, "5-6.webp": 414, "5-7.webp": 414, "5-8.webp": 414, "5-9.webp": 414, "6-1.webp": 414, "6-2.webp": 414, "6-3.webp": 414, "7-1.webp": 417, "7-2.webp": 416, "7-3.webp": 417, "7-4.webp": 417, "7-5.webp": 416, "7-6.webp": 417, "7-7.webp": 417, "7-8.webp": 416};
const $ = id => document.getElementById(id);
const cash = n => '$' + n.toLocaleString('es-CO');
const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const items = window.ManoleteMenu;
const cats = ['Todo','Hamburguesas','Perros','Papas','Desgranados','Carnes y picadas','Bebidas','Adicionales'];
const dialog = $('d');
const storageKey = 'manolete-carta-v2';
let cart = [], category = window.ManoleteLayout?.isMobile() ? 1 : 0, query = '', form = {};
function validExtras(line){
  if(line.extras===undefined)return true;
  return !['Adicionales','Bebidas'].includes(items[line.id].cat)&&Array.isArray(line.extras)&&
    line.extras.every(e=>items[e.id]?.cat==='Adicionales'&&items[e.id].available!==false&&
      Number.isInteger(e.opt)&&options(items[e.id])[e.opt]&&Number.isInteger(e.q)&&e.q>0&&e.q<=20&&!e.extras);
}
try { cart = (JSON.parse(localStorage.getItem(storageKey)) || []).filter(x => items[x.id] && items[x.id].available!==false && Number.isInteger(x.q) && x.q > 0 && options(items[x.id])[x.opt] && validExtras(x)); } catch {}
function options(item) { return item.opts || [['Única',item.price]]; }
function price(x) { return options(items[x.id])[x.opt][1]+(x.extras||[]).reduce((sum,e)=>sum+price(e)*e.q,0); }
function total() { return cart.reduce((sum,x) => sum + price(x)*x.q,0); }
function update() {
  window.ManoleteLayout?.syncCount();
  $('count').textContent = cart.reduce((sum,x) => sum+x.q,0);
  try { localStorage.setItem(storageKey,JSON.stringify(cart)); } catch {}
}
// Las huellas de contenido se generan al preparar Hosting.
window.mediaURL = path => window.mediaVersions?.[path] ? path+'?v='+window.mediaVersions[path] : path;
if ('serviceWorker' in navigator && window.mediaVersions) {
  navigator.serviceWorker.register('/sw.js').catch(()=>{}); // Conserva el respaldo de la caché HTTP.
}
function photo(item) {
  const thumb=item.img.startsWith('img/menu/') ? item.img.replace('img/menu/','img/menu/thumbs/') : '';
  const responsive=thumb ? ' srcset="'+esc(mediaURL(thumb))+' 320w, '+esc(mediaURL(item.img))+' '+(window.ManoleteImageWidths[item.img.split('/').pop()]||416)+'w" sizes="(max-width: 600px) 46vw, (max-width: 1023px) 46vw, 33vw"' : '';
  const avif=item.img.replace(/\.webp$/,'.avif');
  const source=thumb && window.mediaVersions?.[avif]
    ? '<source type="image/avif" media="(min-width: 700px), (min-resolution: 2dppx)" srcset="'+esc(mediaURL(avif))+'">' : '';
  return '<div class="menu-photo"><picture>'+source+'<img src="'+esc(mediaURL(item.img))+'"'+responsive+' alt="Imagen ilustrativa de '+esc(item.name)+'" loading="lazy" decoding="async"></picture></div>';
}
function show(k=category) {
  category=k;
  $('tabs').innerHTML=cats.map((n,i)=>'<button type="button" data-cat="'+i+'" class="'+(i===k?'on':'')+'" aria-pressed="'+(i===k)+'">'+esc(n)+'</button>').join('');
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  let found=items.filter(item=>item.available!==false && (!k || item.cat===cats[k]) && norm(item.name+' '+(item.flavors?.flat().join(' ')||'')+' '+item.desc+' '+(item.opts||[]).map(o=>o[0]).join(' ')).includes(norm(query)));
  found=window.ManoleteLayout?.filter(found) || found;
  window.ManoleteLayout?.apply();
  $('menu-count').textContent=found.length+' productos';
  $('cards').innerHTML=found.map(item=>window.ManoleteLayout?.isMobile() ? window.ManoleteLayout.card(item) : '<button type="button" class="product" data-pick="'+item.id+'">'+photo(item)+'<h3>'+esc(item.name)+'</h3><p>'+esc(item.desc)+'</p><div class="row">'+(item.opts?'Desde ':'')+cash(item.price)+'<span class="plus">+</span></div></button>').join('') || '<p>No encontramos productos. Prueba otra búsqueda.</p>';
}
function pop(title,body,context) {
  if(window.ManoleteCheckout) window.ManoleteCheckout.unmount();
  dialog.innerHTML='<div class="row"><h3>'+esc(title)+'</h3><button aria-label="Cerrar" class="close" type="button" onclick="document.getElementById(\'d\').close()">×</button></div>'+body;
  if (context) window.ManoleteSeason?.message(dialog,context);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function extraName(x) {
  const item=items[x.id];
  return item.name+(item.opts?' · '+options(item)[x.opt][0]:'');
}
function lineExtras(x){
  if(!x.extras?.length)return '';
  return '<div class="cart-extras">'+x.extras.map(e=>'<div>+ '+e.q*x.q+' × '+esc(extraName(e))+' <b>'+cash(price(e)*e.q*x.q)+'</b></div>').join('')+'</div>';
}
function pick(id,editIndex=-1) {
  const item=items[id], old=cart[editIndex];
  if(!item || item.available===false)return;
  const custom=window.ManoleteCustomizations;
  const canAdd=!['Bebidas','Adicionales'].includes(item.cat);
  const costs=options(item);
  let quantity=old?.q||1;
  const choices=canAdd?items.filter(p=>p.cat==='Adicionales'&&p.available!==false).flatMap(p=>options(p).map((_,opt)=>({
    id:p.id,opt,q:old?.extras?.find(e=>e.id===p.id&&e.opt===opt)?.q||0
  }))):[];
  const chosen=()=>choices.filter(e=>e.q);
  pop(item.name,`
    <form id="pick-form">
      <div class="pick-main">
        <div class="pick-cover">${photo(item)}<b id="base-cost"></b></div>
        <p class="pick-desc">${esc(item.desc)}</p>
        <label ${item.opts?'':'hidden'}>Presentación<select id="variant">${costs.map(([n,p],i)=>'<option value="'+i+'">'+esc(n)+' · '+cash(p)+'</option>').join('')}</select></label>
        ${item.flavors?'<label>Sabor<select id="soda-flavor" required></select></label>':''}
        ${choices.length?`<button id="open-extras" type="button" aria-controls="extras-view" aria-expanded="false">
          <span class="pick-plus">+</span><span><strong>Agregar complementos</strong><small>Carne, queso, papas y más</small></span><span class="pick-chevron">›</span>
        </button><div id="chosen-extras"></div>`:''}
        ${custom.render(item,esc)}
        <label class="pick-notes">Otras indicaciones<textarea id="note" rows="2" maxlength="240" placeholder="Ej. Salsas aparte"></textarea></label>
      </div>
      <div id="extras-view" hidden></div>
      <div class="pick-bar">
        <div class="qty"><button type="button" id="minus" aria-label="Restar producto">−</button><b id="qty-val"></b><button type="button" id="more" aria-label="Sumar producto">+</button></div>
        <button class="cta" type="submit"><span>${old?'Guardar cambios':'Agregar al pedido'}</span><b id="pick-total" aria-live="polite"></b></button>
      </div>
    </form>`);
  const f=$('pick-form'),main=f.querySelector('.pick-main'),bar=f.querySelector('.pick-bar');
  const pane=$('extras-view'),open=$('open-extras'),title=dialog.querySelector('h3');
  $('variant').value=old?.opt??0;
  if(old){
    let note=old.n||'';
    for(const input of f.querySelectorAll('.custom-choice')){
      if(note===input.value||note.startsWith(input.value+', ')){
        input.checked=true;note=note.slice(input.value.length+2);
      }
    }
    $('note').value=note;
  }
  if(window.ManoleteLayout?.isMobile()){
    const share=document.createElement('button');share.type='button';share.className='share-dish';share.textContent='Compartir producto';
    share.onclick=()=>window.ManoleteLayout.shareLink({producto:id});main.append(share);
  }
  custom.bind(f);
  function refresh(){
    const base=costs[+$('variant').value][1],extras=chosen();
    const extraCost=extras.reduce((sum,e)=>sum+price(e)*e.q,0);
    $('base-cost').textContent=cash(base);
    $('qty-val').textContent=quantity;
    $('minus').disabled=quantity===1;$('more').disabled=quantity===20;
    $('pick-total').textContent=cash((base+extraCost)*quantity);
    if(!open)return;
    open.querySelector('strong').textContent=extras.length?'Editar complementos':'Agregar complementos';
    open.querySelector('small').textContent=extras.length?'+'+cash(extraCost)+' por unidad':'Carne, queso, papas y más';
    $('chosen-extras').innerHTML=extras.map(e=>'<span>'+e.q+' × '+esc(extraName(e))+'</span>').join('');
    if(!pane.hidden){
      $('extra-total').textContent='+'+cash(extraCost)+' por unidad';
      pane.querySelectorAll('.extra-line').forEach((row,i)=>{
        const q=choices[i].q;
        row.classList.toggle('picked',!!q);
        row.querySelector('output').textContent=q;
        row.querySelector('[data-delta="-1"]').disabled=!q;
        row.querySelector('[data-delta="1"]').disabled=q===20;
      });
    }
  }
  let draft,scroll;
  function finish(accept){
    if(!accept)choices.forEach((e,i)=>e.q=draft[i]);
    pane.hidden=true;main.hidden=bar.hidden=false;
    title.textContent=item.name;open.setAttribute('aria-expanded','false');
    refresh();dialog.scrollTop=scroll;open.focus({preventScroll:true});
  }
  if(open)open.onclick=()=>{
    draft=choices.map(e=>e.q);scroll=dialog.scrollTop;
    title.textContent='Complementos';open.setAttribute('aria-expanded','true');
    main.hidden=bar.hidden=true;pane.hidden=false;
    if(!pane.childElementCount){
      pane.innerHTML=`<button type="button" id="extra-back">‹ Volver sin cambios</button>
        <p>Elige los adicionales para cada unidad de <b>${esc(item.name)}</b>.</p>
        ${choices.map((e,i)=>{
          const name=esc(extraName(e)),src=items[e.id].img.replace('img/menu/','img/menu/thumbs/');
          return `<div class="extra-line" data-index="${i}">
            <img src="${esc(mediaURL(src))}" alt="" width="52" height="52" loading="lazy">
            <span>${name}<b>+${cash(price(e))}</b></span>
            <div><button type="button" data-delta="-1" aria-label="Restar ${name}">−</button><output>0</output><button type="button" data-delta="1" aria-label="Sumar ${name}">+</button></div></div>`;
        }).join('')}
        <div class="pick-bar"><button type="button" id="extra-done">Listo <b id="extra-total" aria-live="polite"></b></button></div>`;
      $('extra-back').onclick=()=>finish(false);
      $('extra-done').onclick=()=>finish(true);
      pane.onclick=event=>{
        const btn=event.target.closest('[data-delta]');if(!btn)return;
        const e=choices[btn.closest('.extra-line').dataset.index];
        e.q=Math.max(0,Math.min(20,e.q+Number(btn.dataset.delta)));refresh();
      };
    }
    refresh();dialog.scrollTop=0;$('extra-back').focus({preventScroll:true});
  };
  f.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pane.hidden){e.preventDefault();finish(false)}});
  $('minus').onclick=()=>{quantity=Math.max(1,quantity-1);refresh()};
  $('more').onclick=()=>{quantity=Math.min(20,quantity+1);refresh()};
  function refreshFlavor(previous){
    if(!item.flavors)return;
    const available=item.flavors[+$('variant').value];
    const field=$('soda-flavor');
    field.replaceChildren(new Option('Elige un sabor',''),...available.map(name=>new Option(name,name)));
    field.value=available.includes(previous)?previous:'';
  }
  refreshFlavor(old?.flavor);
  $('variant').onchange=()=>{refreshFlavor($('soda-flavor')?.value);refresh()};
  f.onsubmit=e=>{
    e.preventDefault();if(!pane.hidden)return;
    const line={id,opt:+$('variant').value,q:quantity,n:[...custom.read(f),$('note').value.trim()].filter(Boolean).join(', ')};
    if(item.flavors)line.flavor=$('soda-flavor').value;
    if(chosen().length)line.extras=chosen();
    if(old)cart[editIndex]=line;else cart.push(line);
    update();bag();
  };
  refresh();
}
function change(i,v) {
  cart[i].q=Math.min(20,cart[i].q+v);
  if(cart[i].q<1) cart.splice(i,1);
  update();bag();
}
function bag() {
  pop('Mi pedido',!cart.length?'<p class="sub">Tu pedido está vacío.</p><a href="#menu" class="cta wide" onclick="document.getElementById(\'d\').close()">Explorar menú</a>':cart.map((x,i)=>'<div class="entry"><div class="row"><b>'+esc(items[x.id].name)+'</b>'+cash(price(x)*x.q)+'</div><p>'+esc(options(items[x.id])[x.opt][0])+(items[x.id].flavors?' · '+esc(x.flavor||'Elige un sabor en Editar'):'')+' '+esc(x.n)+'</p>'+lineExtras(x)+'<div class="row"><div class="qty"><button onclick="change('+i+',-1)">−</button><b>'+x.q+'</b><button onclick="change('+i+',1)">+</button></div><button class="edit-line" onclick="pick('+x.id+','+i+')">Editar</button><button class="remove" onclick="change('+i+',-99)">Quitar</button></div></div>').join('')+'<div class="row entry"><b>Subtotal</b><b>'+cash(total())+'</b></div><p class="mini">Domicilio y disponibilidad por confirmar con el local.</p><button class="cta wide" onclick="checkout()">Continuar</button><button class="wide" onclick="document.getElementById(\'d\').close()">Seguir eligiendo</button>','bag');
}

let snapshot=null, snapshotKey='';
let checkoutLoad;
function loadCheckout() {
  if (!checkoutLoad) checkoutLoad=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='src/checkout/checkout.bundle.js';
    script.onload=()=>window.ManoleteCheckout ? resolve() : script.onerror();
    script.onerror=()=>{
      script.remove();
      checkoutLoad=null;
      reject(new Error('No pudimos cargar el pedido. Revisa la conexión e inténtalo de nuevo.'));
    };
    document.head.append(script);
  });
  return checkoutLoad;
}
function checkout() {
  const missing=cart.findIndex(x=>items[x.id].flavors&&!items[x.id].flavors[x.opt].includes(x.flavor));
  if(missing>=0)return pick(cart[missing].id,missing);
  loadCheckout().catch(()=>{});
  if (!cart.length) return bag();
  pop('Entrega y pago','<form id="details"><label>Tu nombre<input required name="nombre" maxlength="80"></label><label>¿Cómo lo recibes?<select name="tipo"><option>Recoger en el local</option><option>Domicilio</option></select></label><div id="place"><label>Dirección<input maxlength="160" name="dir"></label><label>Barrio<input maxlength="100" name="barrio"></label><div id="delivery-point"></div></div><label>Forma de pago<select name="pago"><option>Efectivo</option><option>Nequi</option></select></label><label>Observaciones generales<textarea name="obs" maxlength="400"></textarea></label><p class="mini">Para Nequi, espera la confirmación del restaurante antes de pagar y comparte el comprobante en el chat.</p><button class="cta wide">Revisar pedido</button><button type="button" class="wide" onclick="bag()">Volver al pedido</button></form>');
  const f=$('details');
  for(const k in form) if(f.elements[k]) f.elements[k].value=form[k];
  const pin=deliveryPoint($('delivery-point'),form.point);
  for(const field of [f.elements.dir,f.elements.barrio]){
    field.addEventListener('input',()=>{if(field.value.trim()&&pin.value())$('pin-notice').textContent='Comprueba que el punto guardado coincida con la dirección.';});
  }
  function address(){const delivery=f.elements.tipo.value==='Domicilio';$('place').hidden=!delivery;f.elements.dir.required=delivery;f.elements.barrio.required=delivery;if(!delivery)pin.clear();}
  f.elements.tipo.onchange=address;address();
  f.onsubmit=e=>{e.preventDefault();form=Object.fromEntries(new FormData(f));if(form.tipo==="Domicilio"&&pin.value())form.point=pin.value();preview()};
}
async function preview() {
  const current=dialog.firstElementChild;
  try {
    await loadCheckout();
    if(!dialog.open || current!==dialog.firstElementChild) return;
    const key=JSON.stringify([cart,form]);
    if (!snapshot || snapshotKey!==key) {
      snapshot=window.ManoleteCheckout.makeOrder(cart,form,items);
      snapshotKey=key;
    }
    pop('Finalizar pedido','<div id="checkout-root"></div>','review');
    window.ManoleteCheckout.mount($('checkout-root'),{order:snapshot,catalog:items,onEdit:checkout});
  } catch(e) {if(!dialog.open || current!==dialog.firstElementChild) return; pop('Revisa el pedido','<p role="alert">'+esc(e.message)+'</p><button class="cta wide" onclick="checkout()">Volver</button>');}
}
async function recoverHandoff() {
  if (!location.hash.startsWith('#pedido=')) return;
  const hash=location.hash;
  pop('Recuperar pedido','<p role="status">Recuperando pedido temporal…</p>');
  try {
    await loadCheckout();
    if (!dialog.open || location.hash!==hash) return;
    const order=await window.ManoleteCheckout.recover(hash,items);
    if (!dialog.open || location.hash!==hash) return;
    pop('Pedido recuperado','<p>Revisa el pedido antes de abrir WhatsApp.</p><button id="accept-recovery" class="cta wide">Usar este pedido</button><button id="cancel-recovery" class="wide">Conservar mi carrito</button>');
    const clearHash=()=>history.replaceState(null,'',location.pathname+location.search);
    $('cancel-recovery').onclick=()=>{clearHash();dialog.close();};
    $('accept-recovery').onclick=()=>{
      cart=order.lines.map(l=>({...l}));form={...order.details};snapshot=order;
      snapshotKey=JSON.stringify([cart,form]);update();clearHash();preview();
    };
  } catch(e) {
    if (!dialog.open) return;
    pop('No se pudo recuperar el pedido','<p role="alert">'+esc(e.message)+'</p><button class="cta wide" id="clear-handoff">Cerrar</button>');
    $('clear-handoff').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);dialog.close();};
  }
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){show(Number(b.dataset.cat))}});
$('cards').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)pick(Number(b.dataset.pick))});
$('menu-search').addEventListener('input',e=>{query=e.target.value.trim();show()});
window.addEventListener('hashchange',recoverHandoff);
show();update();recoverHandoff();

dialog.addEventListener('close',()=>{window.ManoleteCheckout?.unmount();if(location.hash.startsWith('#pedido=')) history.replaceState(null,'',location.pathname+location.search);});

function deliveryPoint(host,initial){
  host.innerHTML=`<button type="button" class="pin-toggle" aria-expanded="false" aria-controls="pin-picker">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
    <span>Agregar ubicación <small>Opcional</small></span><b>+</b></button>
    <div id="pin-picker" hidden>
      <p>Toca el mapa o usa el GPS. El punto se guarda al instante y va en el mismo mensaje del pedido.</p>
      <button type="button" id="pin-gps">Usar mi ubicación actual</button>
      <div class="pin-map" hidden>
        <canvas tabindex="0" aria-label="Punto de entrega en Piedecuesta. Toca el mapa o usa las flechas para ajustar la ubicación."></canvas>
        <i aria-hidden="true"></i>
        <div><button type="button" aria-label="Acercar ubicación">+</button><button type="button" aria-label="Alejar ubicación">−</button></div>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </div>
      <p role="status" id="pin-status"></p>
      <div id="pin-selected" hidden>
        <a id="pin-preview" target="_blank" rel="noreferrer">Comprobar en Google Maps ↗</a>
        <button type="button" id="pin-confirm">Listo</button>
      </div>
      <button type="button" id="pin-cancel">Continuar sin ubicación</button>
    </div>
    <div id="pin-saved" hidden>
      <div id="pin-mini" class="pin-map has-point" hidden><canvas aria-label="Punto de entrega guardado"></canvas><i aria-hidden="true"></i><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
      <a id="pin-saved-url" target="_blank" rel="noreferrer"></a>
      <small id="pin-help">Para mover el punto, pulsa Editar.</small>
      <button type="button" id="pin-remove">Quitar ubicación</button>
    </div><small id="pin-notice" role="status"></small>`;
  const toggle=host.querySelector('.pin-toggle'),pane=$('pin-picker'),gps=$('pin-gps');
  const map=pane.querySelector('.pin-map'),canvas=map.querySelector('canvas'),status=$('pin-status');
  const [lat,lng]=$('visit-form').elements.destination.value.split(',').map(Number);
  const view={center:[0,0],scale:.32};
  let saved=initial,draft,data,drag,serial=0;
  const mini=$('pin-mini'),savedURL=$('pin-saved-url');
  async function showSaved(point){
    mini.hidden=true;
    if(!point)return;
    savedURL.textContent='Ver punto en Google Maps ↗';
    try{
      await loadCheckout();
      if(!host.isConnected||saved!==point)return;
      savedURL.href=window.ManoleteCheckout.mapsUrl(point);
      data=await window.loadStreetMap();
      if(!host.isConnected||saved!==point||!pane.hidden)return;
      mini.hidden=false;
      window.paintDeliveryMap(mini.querySelector('canvas'),data,{center:centerOn(point),scale:1.1});
    }catch{mini.hidden=true}
  }
  const centerOn=p=>[(p.lng-lng)*110500,(p.lat-lat)*111200];
  function draw(){
    if(data&&!pane.hidden)window.paintDeliveryMap(canvas,data,view);
  }
  function close(){
    serial++;pane.hidden=true;drag=null;gps.disabled=false;
    toggle.setAttribute('aria-expanded','false');
    toggle.querySelector('span').innerHTML=saved?'Punto de entrega guardado':'Agregar ubicación <small>Opcional</small>';
    toggle.querySelector('b').textContent=saved?'Editar':'+';
    $('pin-saved').hidden=!saved;

    showSaved(saved);
  }
  function clear(changed=false){
    $('pin-notice').textContent=changed&&saved?'Cambiaste la dirección. Vuelve a elegir el punto si deseas compartirlo.':'';
    saved=null;delete form.point;savedURL.removeAttribute('href');savedURL.textContent='';close();
  }
  function previewPoint(text){
    $('pin-selected').hidden=!draft;
    map.classList.toggle('has-point',!!draft);
    if(draft)$('pin-preview').href=window.ManoleteCheckout.mapsUrl(draft);
    status.textContent=text;
    draw();
  }
  function mark(){
    serial++;gps.disabled=false;
    const [x,y]=view.center;
    draft={lat:+(lat+y/111200).toFixed(6),lng:+(lng+x/110500).toFixed(6)};
    savePoint('Punto guardado. Arrastra el mapa para ajustar la entrada.');
  }
  toggle.onclick=async()=>{
    if(!pane.hidden){close();return}
    const token=++serial;
    toggle.setAttribute('aria-expanded','true');toggle.querySelector('b').textContent='−';
    pane.hidden=false;map.hidden=true;$('pin-selected').hidden=true;$('pin-notice').textContent='';
    $('pin-saved').hidden=true;
    draft=saved;view.center=draft?centerOn(draft):[-220,350];view.scale=draft?1.25:.16;
    status.textContent='Cargando mapa…';
    try{
      await loadCheckout();
      if(!host.isConnected||pane.hidden)return;
      gps.disabled=false;
      data=await window.loadStreetMap();
      if(!host.isConnected||pane.hidden)return;
      map.hidden=false;
      previewPoint(token===serial?(draft?'Punto guardado. Puedes ajustarlo.':'Acerca el mapa y toca el lugar de entrega.'):status.textContent);
    }catch{
      if(host.isConnected&&!pane.hidden)status.textContent='Mapa no disponible. Puedes continuar con la dirección escrita.';
    }
  };
  gps.onclick=async()=>{
    const token=++serial;
    if(!navigator.geolocation){status.textContent='GPS no disponible. Señala el punto en el mapa.';return}
    gps.disabled=true;status.textContent='Buscando tu ubicación…';
    const current=()=>token===serial&&host.isConnected&&!pane.hidden;
    const fail=()=>{if(current()){gps.disabled=false;status.textContent='No pudimos usar el GPS. Toca el mapa o continúa sin ubicación.'}};
    try{
      await loadCheckout();if(!current())return;
      navigator.geolocation.getCurrentPosition(({coords})=>{
        if(!current())return;
        gps.disabled=false;
        draft={lat:+coords.latitude.toFixed(6),lng:+coords.longitude.toFixed(6)};
        view.center=centerOn(draft);view.scale=1.2;
        savePoint('Punto guardado. Precisión aproximada de '+Math.round(coords.accuracy)+' m. Revisa la entrada.');
      },fail,{timeout:10000,enableHighAccuracy:true,maximumAge:30000});
    }catch{fail()}
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,base:view.center};
  };
  function move(e){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    view.center=[drag.base[0]-dx/view.scale,drag.base[1]+dy/view.scale];
    draw();
  }
  canvas.onpointermove=e=>{if(drag&&e.isPrimary)move(e)};
  canvas.onpointercancel=()=>{if(drag)view.center=drag.base;drag=null;draw()};
  canvas.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
      const r=canvas.getBoundingClientRect();
      view.center=[drag.base[0]+(e.clientX-r.left-r.width/2)/view.scale,drag.base[1]-(e.clientY-r.top-r.height/2)/view.scale];
      view.scale=Math.min(2,view.scale*1.75);
    }else move(e);
    drag=null;mark();
  };
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(!delta)return;
    e.preventDefault();view.center=view.center.map((n,i)=>n+delta[i]*12/view.scale);mark();
  };
  map.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
    view.scale=Math.min(4,Math.max(.07,view.scale*(i ? .6 : 1.7)));draw();
  });
  function savePoint(text){
    saved=draft;
    form.point=saved;
    previewPoint(text);
  }
  $('pin-confirm').onclick=()=>{close();toggle.focus()};
  $('pin-cancel').onclick=$('pin-remove').onclick=()=>{clear();toggle.focus()};
  close();
  return {clear,value:()=>saved};
}
