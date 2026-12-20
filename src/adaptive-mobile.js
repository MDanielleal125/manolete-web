window.ManoleteLayout = (() => {
  const media=matchMedia('(max-width: 1023px)');
  const isMobile=()=>media.matches;
  let view='grid', featured=false, maxPrice=0, subcategory='Todos';
  const positions=new Map();
  try { const saved=localStorage.getItem('manolete-view'); if(['grid','list','compact'].includes(saved)) view=saved; } catch {}
  function filter(list) {
    if(!isMobile()) return list;
    return list.filter(item=>
      (!featured || [0,8,9,10,15,20,22].includes(item.id)) &&
      (!maxPrice || item.price<=maxPrice) &&
      (subcategory==='Todos' || (subcategory==='Picadas' ? /picada/i.test(item.name) : !/picada/i.test(item.name)))
    );
  }
  function card(item) {
    return '<article class="mobile-product"><button type="button" class="product" data-pick="'+item.id+'">'+photo(item)+
      '<h3>'+esc(item.name)+'</h3><p>'+esc(item.desc)+'</p><div class="row">'+(item.opts?'Desde ':'')+cash(item.price)+'</div></button>'+
      '<button type="button" class="mobile-add" data-add="'+item.id+'" aria-label="Agregar '+esc(item.name)+'">+</button></article>';
  }
  function apply() {
    syncCount();
    $('cards').dataset.view=isMobile()?view:'grid';
    document.querySelectorAll('[data-view-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.viewMode===view)));
    const sub=$('mobile-subcategory');
    if(sub) sub.hidden=category!==5;
    if(sub && category!==5) {subcategory='Todos';sub.value='Todos';}
    if($('mobile-feature-label')) $('mobile-feature-label').hidden=!featured;
    document.querySelectorAll('.mobile-nav [data-nav]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.nav===(featured?'featured':'menu'))));
  }
  function categoryChanged() {featured=false;subcategory='Todos';maxPrice=0;if($('mobile-price'))$('mobile-price').value='0';if($('mobile-subcategory'))$('mobile-subcategory').value='Todos';}
  function init() {
    const menu=$('menu');
    const tools=document.createElement('div');tools.className='mobile-tools';
    tools.innerHTML='<button data-view-mode="grid">Cuadrícula</button><button data-view-mode="list">Lista</button><button data-view-mode="compact">Compacto</button>'+
      '<select id="mobile-price" aria-label="Filtrar por precio"><option value="0">Todos los precios</option><option value="20000">Hasta $20.000</option><option value="30000">Hasta $30.000</option></select>'+
      '<select id="mobile-subcategory" aria-label="Subcategoría" hidden><option>Todos</option><option>Picadas</option><option>Carnes</option></select><button type="button" id="share-category">Compartir categoría</button>';
    $('tabs').before(tools);
    const grid=document.createElement('div');
    grid.className='category-gallery';
    const groups=[
      [1,0,'Carne artesanal y combinaciones de la casa'],
      [3,15,'Papas locas, salchipapas y choripapas'],
      [2,10,'Del clásico al choriperro'],
      [4,21,'Maíz desgranado personal o especial'],
      [5,27,'Cortes y picadas para compartir'],
      [6,49,'Sodas, jugos y gaseosas']
    ];
    grid.innerHTML=groups.map(([id,cover,desc])=>
      '<button type="button" data-group="'+id+'">'+photo(items[cover])+
      '<strong>'+esc(cats[id])+'</strong><small>'+desc+'</small><span>Explorar ›</span></button>'
    ).join('');
    menu.querySelector('h2').after(grid);
    grid.onclick=e=>{
      const target=e.target.closest('[data-group]');
      if(!target)return;
      categoryChanged();
      query=$('menu-search').value='';
      show(Number(target.dataset.group));
      $('tabs').querySelector('.on').scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
      $('menu-search').scrollIntoView({block:'start',behavior:'instant'});
    };
    const links=document.querySelectorAll('header nav a');
    function markSection(){
      let active=links[0];
      for(const link of links)if(document.querySelector(link.hash).getBoundingClientRect().top<=120)active=link;
      if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=links[links.length-1];
      links.forEach(link=>link.toggleAttribute('data-current',link===active));
    }
    window.addEventListener('scroll',markSection,{passive:true});
    markSection();
    const feature=document.createElement('p');feature.id='mobile-feature-label';feature.className='mobile-featured';feature.hidden=true;feature.textContent='Productos destacados';
    $('cards').before(feature);
    const nav=document.createElement('nav');nav.className='mobile-nav';nav.setAttribute('aria-label','Navegación móvil');
    nav.innerHTML='<a href="#inicio" data-nav="home"><span>⌂</span>Inicio</a><a href="#menu" data-nav="menu"><span>☰</span>Menú</a><button data-nav="featured"><span>★</span>Destacados</button><button data-nav="order"><span>▣</span>Pedido <b id="mobile-count"></b></button>';
    tools.append(nav);
    const bar=document.createElement('button');bar.type='button';bar.id='mobile-cart-bar';bar.className='mobile-cart-bar';bar.hidden=true;
    bar.onclick=()=>bag();document.body.append(bar);
    const more=document.createElement('nav');more.className='mobile-more';more.setAttribute('aria-label','Más de Manolete');
    more.innerHTML='<a href="#album">Álbum musical</a><a href="#visita">Ubicación y visita</a>'; 
    document.querySelector('footer').append(more);
    tools.addEventListener('click',e=>{
      const b=e.target.closest('[data-view-mode]');if(!b)return;
      view=b.dataset.viewMode;try{localStorage.setItem('manolete-view',view)}catch{} apply();
    });
    $('mobile-price').onchange=e=>{maxPrice=Number(e.target.value);show();};
    $('share-category').onclick=()=>shareLink({categoria:category});
    $('mobile-subcategory').onchange=e=>{subcategory=e.target.value;show();};
    nav.addEventListener('click',e=>{
      const b=e.target.closest('[data-nav]');if(!b)return;
      if(b.dataset.nav==='order'){bag();return;}
      if(b.dataset.nav==='featured'){categoryChanged();featured=true;query='';$('menu-search').value='';show(0);menu.scrollIntoView();}
      if(b.dataset.nav==='menu'){categoryChanged();show(category);}
    });
    $('cards').addEventListener('click',e=>{
      const b=e.target.closest('[data-add]');if(!b)return;
      const id=Number(b.dataset.add),item=items[id];
      if(item.opts){pick(id);return;}
      cart.push({id,opt:0,q:1,n:''});update();
      b.textContent='✓';setTimeout(()=>{if(b.isConnected)b.textContent='+'},900);
    });
    const params=new URLSearchParams(location.search);
    const c=Number(params.get('categoria')),p=Number(params.get('producto'));
    if(params.has('categoria') && c>=0 && c<cats.length)show(c);
    if(params.has('producto') && items[p])pick(p);
    apply();
    media.addEventListener('change',()=>{show(category);apply();});
  }
  async function shareLink(values) {
    const url=new URL(location.href);url.hash='menu';url.search='';
    Object.entries(values).forEach(([k,v])=>url.searchParams.set(k,v));
    try {
      if(navigator.share) await navigator.share({title:'Carta Manolete',url:url.href});
      else await navigator.clipboard.writeText(url.href);
    } catch { window.prompt('Copia el enlace',url.href); }
  }
  function onCategory(index) {
    if(!isMobile()) return;
    positions.set(category,window.scrollY);
    categoryChanged();
    requestAnimationFrame(()=>window.scrollTo({top:positions.get(index) ?? Math.max(0,$('menu-search').getBoundingClientRect().top+scrollY-106),behavior:'instant'}));
  }
  function syncCount(){
    const count=cart.reduce((a,x)=>a+x.q,0),el=$('mobile-count'),bar=$('mobile-cart-bar');
    if(el)el.textContent=count||'';
    if(bar){bar.hidden=!count;bar.innerHTML='<span>'+count+' productos · '+cash(total())+'</span><strong>Revisar pedido</strong>';}
  }
  document.addEventListener('DOMContentLoaded',init);
  return {isMobile,filter,card,apply,categoryChanged,init,syncCount,onCategory,shareLink};
})();
