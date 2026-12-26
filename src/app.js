window.ManoleteImageWidths = {"1-1.webp": 414, "1-2.webp": 414, "1-3.webp": 414, "1-4.webp": 414, "1-5.webp": 414, "1-6.webp": 414, "1-7.webp": 414, "1-8.webp": 414, "1-9.webp": 414, "2-1.webp": 414, "2-2.webp": 414, "2-3.webp": 414, "2-4.webp": 414, "2-5.webp": 414, "2-6.webp": 414, "2-7.webp": 414, "2-8.webp": 414, "2-9.webp": 414, "3-1.webp": 414, "3-2.webp": 414, "3-3.webp": 414, "3-4.webp": 414, "3-5.webp": 414, "3-6.webp": 414, "3-7.webp": 414, "3-8.webp": 414, "3-9.webp": 414, "4-1.webp": 417, "4-2.webp": 417, "4-3.webp": 417, "4-4.webp": 417, "4-5.webp": 417, "4-6.webp": 417, "5-1.webp": 414, "5-2.webp": 414, "5-3.webp": 414, "5-4.webp": 414, "5-5.webp": 414, "5-6.webp": 414, "5-7.webp": 414, "5-8.webp": 414, "5-9.webp": 414, "6-1.webp": 414, "6-2.webp": 414, "6-3.webp": 414, "7-1.webp": 417, "7-2.webp": 416, "7-3.webp": 417, "7-4.webp": 417, "7-5.webp": 416, "7-6.webp": 417, "7-7.webp": 417, "7-8.webp": 416};
const $ = id => document.getElementById(id);
const cash = n => '$' + n.toLocaleString('es-CO');
const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const items = window.ManoleteMenu;
const cats = ['Todo','Hamburguesas','Perros','Papas','Desgranados','Carnes y picadas','Bebidas','Adicionales'];
const dialog = $('d');
const storageKey = 'manolete-carta-v2';
let cart = [], category = window.ManoleteLayout?.isMobile() ? 1 : 0, query = '', form = {};
try { cart = (JSON.parse(localStorage.getItem(storageKey)) || []).filter(x => items[x.id] && items[x.id].available!==false && Number.isInteger(x.q) && x.q > 0 && options(items[x.id])[x.opt]); } catch {}
function options(item) { return item.opts || [['Única',item.price]]; }
function price(x) { return options(items[x.id])[x.opt][1]; }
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
  let found=items.filter(item=>item.available!==false && (!k || item.cat===cats[k]) && norm(item.name+' '+item.desc+' '+(item.opts||[]).map(o=>o[0]).join(' ')).includes(norm(query)));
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
let selected=0, quantity=1;
function pick(id) {
  if(!items[id] || items[id].available===false)return;
  selected=id; quantity=1;
  const item=items[id];
  pop(item.name,photo(item)+'<p>'+esc(item.desc)+'</p><form id="pick-form"><label>Presentación<select id="variant">'+options(item).map(([n,p],i)=>'<option value="'+i+'">'+esc(n)+' · '+cash(p)+'</option>').join('')+'</select></label>'+window.ManoleteCustomizations.render(item,esc)+'<label>Otras indicaciones<textarea id="note" maxlength="240" placeholder="Escribe aquí cualquier otra indicación"></textarea></label><div class="row"><div class="qty"><button type="button" id="minus">−</button><b id="qty-val">1</b><button type="button" id="more">+</button></div><b id="pick-total"></b></div><button class="cta wide">Agregar al pedido</button></form>');
  if(window.ManoleteLayout?.isMobile()) {
    const share=document.createElement('button');share.type='button';share.className='wide';share.textContent='Compartir producto';
    share.onclick=()=>window.ManoleteLayout.shareLink({producto:id});$('pick-form').append(share);
  }
  window.ManoleteCustomizations.bind($('pick-form'));
  function refresh() { $('qty-val').textContent=quantity; $('pick-total').textContent=cash(options(item)[Number($('variant').value)][1]*quantity); }
  $('minus').onclick=()=>{quantity=Math.max(1,quantity-1);refresh()};
  $('more').onclick=()=>{quantity=Math.min(20,quantity+1);refresh()};
  $('variant').onchange=refresh;
  $('pick-form').onsubmit=e=>{e.preventDefault();cart.push({id, opt:Number($('variant').value),q:quantity,n:[...window.ManoleteCustomizations.read($('pick-form')),$('note').value.trim()].filter(Boolean).join(', ')});update();bag()};
  refresh();
}
function change(i,v) {
  cart[i].q=Math.min(20,cart[i].q+v);
  if(cart[i].q<1) cart.splice(i,1);
  update();bag();
}
function bag() {
  pop('Mi pedido',!cart.length?'<p class="sub">Tu pedido está vacío.</p><a href="#menu" class="cta wide" onclick="document.getElementById(\'d\').close()">Explorar menú</a>':cart.map((x,i)=>'<div class="entry"><div class="row"><b>'+esc(items[x.id].name)+'</b>'+cash(price(x)*x.q)+'</div><p>'+esc(options(items[x.id])[x.opt][0])+' '+esc(x.n)+'</p><div class="row"><div class="qty"><button onclick="change('+i+',-1)">−</button><b>'+x.q+'</b><button onclick="change('+i+',1)">+</button></div><button class="remove" onclick="change('+i+',-99)">Quitar</button></div></div>').join('')+'<div class="row entry"><b>Subtotal</b><b>'+cash(total())+'</b></div><p class="mini">Domicilio y disponibilidad por confirmar con el local.</p><button class="cta wide" onclick="checkout()">Continuar</button><button class="wide" onclick="document.getElementById(\'d\').close()">Seguir eligiendo</button>','bag');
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
  loadCheckout().catch(()=>{});
  if (!cart.length) return bag();
  pop('Entrega y pago','<form id="details"><label>Tu nombre<input required name="nombre" maxlength="80"></label><label>¿Cómo lo recibes?<select name="tipo"><option>Recoger en el local</option><option>Domicilio</option></select></label><div id="place"><label>Dirección<input maxlength="160" name="dir"></label><label>Barrio<input maxlength="100" name="barrio"></label></div><label>Forma de pago<select name="pago"><option>Efectivo</option><option>Nequi</option></select></label><label>Observaciones generales<textarea name="obs" maxlength="400"></textarea></label><p class="mini">Para Nequi, espera la confirmación del restaurante antes de pagar y comparte el comprobante en el chat.</p><button class="cta wide">Revisar pedido</button><button type="button" class="wide" onclick="bag()">Volver al pedido</button></form>');
  const f=$('details');
  for(const k in form) if(f.elements[k]) f.elements[k].value=form[k];
  function address(){const delivery=f.elements.tipo.value==='Domicilio';$('place').hidden=!delivery;f.elements.dir.required=delivery;f.elements.barrio.required=delivery;}
  f.elements.tipo.onchange=address;address();
  f.onsubmit=e=>{e.preventDefault();form=Object.fromEntries(new FormData(f));preview()};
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
