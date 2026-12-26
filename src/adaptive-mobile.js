window.ManoleteLayout = (() => {
  const media=matchMedia('(max-width: 1023px)');
  const isMobile=()=>media.matches;
  let view='grid', maxPrice=0, subcategory='Todos';

  try { const saved=localStorage.getItem('manolete-view'); if(['grid','list','compact'].includes(saved)) view=saved; } catch {}
  function filter(list) {
    if(!isMobile()) return list;
    return list.filter(item=>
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
    const toggle=$('toggle-tools');
    if(toggle) toggle.textContent=maxPrice || subcategory!=='Todos' ? 'Filtros activos' : 'Filtros';
  }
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
    const shortcuts=document.createElement('div');
    shortcuts.className='category-shortcuts';
    shortcuts.innerHTML='<button data-group="7">Adicionales ›</button><button data-group="0">Ver toda la carta ›</button>';
    grid.after(shortcuts);
    const head=document.createElement('div');
    head.className='category-head';
    head.innerHTML='<button id="back-categories">‹ Categorías</button><button id="toggle-tools" aria-expanded="false" aria-controls="catalog-tools">Filtros</button><h3 tabindex="-1"></h3>';
    $('menu-search').before(head);
    tools.id='catalog-tools';
    const toggle=$('toggle-tools');
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
    const search=$('menu-search');
    const placeholder=search.placeholder;
    function display(id,scroll=true){
      const detail=Number.isInteger(id) && id>=0 && id<cats.length;
      menu.classList.toggle('browsing',detail);
      toggle.setAttribute('aria-expanded','false');
      maxPrice=0;
      subcategory=$('mobile-subcategory').value='Todos';
      $('mobile-price').value='0';
      query=search.value='';
      search.placeholder=detail && id ? 'Buscar en '+cats[id].toLowerCase() : placeholder;
      head.querySelector('h3').textContent=detail ? (id ? cats[id] : 'Toda la carta') : '';
      show(detail ? id : 0);
      if(scroll){
        (detail ? head.querySelector('h3') : menu.querySelector('h2')).focus({preventScroll:true});
        menu.scrollIntoView({behavior:'instant',block:'start'});
      }
    }
    function route(){
      const match=/^#carta-(\d+)$/.exec(location.hash);
      if(match) display(Number(match[1]));
      else if(location.hash==='#menu' || !location.hash) display(null,location.hash==='#menu');
    }
    menu.querySelector('h2').tabIndex=-1;
    menu.addEventListener('click',e=>{
      const target=e.target.closest('[data-group]');
      if(!target)return;
      history.pushState(null,'','#carta-'+target.dataset.group);
      display(Number(target.dataset.group));
    });
    function back(){
      history.replaceState(null,'',location.pathname+'#menu');
      display(null);
    }
    $('back-categories').onclick=back;
    document.querySelectorAll('header a[href="#menu"],.hero a[href="#menu"]').forEach(link=>{
      link.addEventListener('click',e=>{
        if(link.hash==='#menu' && isMobile() && menu.classList.contains('browsing')){e.preventDefault();back();}
      });
    });
    window.addEventListener('hashchange',()=>{if(isMobile())route();});
    const links=document.querySelectorAll('header nav a');
    function markSection(){
      let active=links[0];
      for(const link of links)if(document.querySelector(link.hash).getBoundingClientRect().top<=120)active=link;
      if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=links[links.length-1];
      links.forEach(link=>link.toggleAttribute('data-current',link===active));
    }
    window.addEventListener('scroll',markSection,{passive:true});
    markSection();
    const bar=document.createElement('button');bar.type='button';bar.id='mobile-cart-bar';bar.className='mobile-cart-bar';bar.hidden=true;
    bar.onclick=()=>bag();document.body.append(bar);
    tools.addEventListener('click',e=>{
      const b=e.target.closest('[data-view-mode]');if(!b)return;
      view=b.dataset.viewMode;try{localStorage.setItem('manolete-view',view)}catch{} apply();
    });
    $('mobile-price').onchange=e=>{maxPrice=Number(e.target.value);show();};
    $('share-category').onclick=()=>shareLink({categoria:category});
    $('mobile-subcategory').onchange=e=>{subcategory=e.target.value;show();};
    $('cards').addEventListener('click',e=>{
      const b=e.target.closest('[data-add]');if(!b)return;
      const id=Number(b.dataset.add),item=items[id];
      if(item.opts){pick(id);return;}
      cart.push({id,opt:0,q:1,n:''});update();
      b.textContent='✓';setTimeout(()=>{if(b.isConnected)b.textContent='+'},900);
    });
    const params=new URLSearchParams(location.search);
    const c=Number(params.get('categoria')),p=Number(params.get('producto'));
    const linked=params.has('categoria') && Number.isInteger(c) && c>=0 && c<cats.length;
    if(isMobile()){
      if(params.has('producto') && items[p]) display(cats.indexOf(items[p].cat));
      else if(linked)display(c);
      else route();
    }else if(linked)show(c);
    if(params.has('producto') && items[p])pick(p);
    apply();
    media.addEventListener('change',()=>{
      if(isMobile() && location.hash.startsWith('#carta-'))route();
      else display(null,false);
    });
  }
  async function shareLink(values) {
    const url=new URL(location.href);url.hash='menu';url.search='';
    Object.entries(values).forEach(([k,v])=>url.searchParams.set(k,v));
    try {
      if(navigator.share) await navigator.share({title:'Carta Manolete',url:url.href});
      else await navigator.clipboard.writeText(url.href);
    } catch { window.prompt('Copia el enlace',url.href); }
  }
  function syncCount(){
    const count=cart.reduce((a,x)=>a+x.q,0),bar=$('mobile-cart-bar');

    if(bar){bar.hidden=!count;bar.innerHTML='<span>'+count+(count===1?' producto · ':' productos · ')+cash(total())+'</span><strong>Revisar pedido</strong>';}
  }
  document.addEventListener('DOMContentLoaded',init);
  return {isMobile,filter,card,apply,syncCount,shareLink};
})();
