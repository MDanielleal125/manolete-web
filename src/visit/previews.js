(()=>{
  let request;
  window.loadStreetMap=()=>request??=fetch(window.mediaURL('src/visit/piedecuesta.json'))
    .then(r=>{if(!r.ok)throw Error();return r.json()})
    .catch(e=>{request=null;throw e});
  const section=document.querySelector('#sedes');
  const revealJunior=()=>{
    if(location.hash==='#junior')section.querySelector('[data-filter="all"]').click();
  };
  window.addEventListener('hashchange',revealJunior);
  const filters=section.querySelectorAll('[data-filter]');
  const cards=section.querySelectorAll('.sede-card');
  for(const button of filters)button.onclick=()=>{
    filters.forEach(n=>n.setAttribute('aria-pressed',String(n===button)));
    const id=button.dataset.filter;
    cards.forEach((card,i)=>card.hidden=id!=='all'&&+id!==i);
  };
  cards.forEach(card=>{
    const button=card.querySelector('button'),detail=card.querySelector('.branch-info');
    button.onclick=()=>{
      detail.hidden=!detail.hidden;
      button.setAttribute('aria-expanded',String(!detail.hidden));
      button.textContent=detail.hidden?'Ver sede':'Ocultar detalles';
      if(!detail.hidden)detail.scrollIntoView({block:'nearest'});
    };
  });
  function paint(canvas,data,index,view){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const d=Math.min(devicePixelRatio,2);
    canvas.width=w*d;canvas.height=h*d;
    const c=canvas.getContext('2d');c.scale(d,d);
    const banner=index===0;
    const [x,y]=view?.center??(banner?[-385,550]:window.manoleteBranches[index-1].xy);
    const s=view?.scale??(banner?w/2600:Math.max(w/820,h/410));
    const X=u=>w/2+(u-x)*s,Y=v=>h/2+(y-v)*s;
    c.fillStyle='#e9edea';c.fillRect(0,0,w,h);
    c.lineJoin=c.lineCap='round';
    const paths=[new Path2D(),new Path2D()],labels=[];
    for(const [major,id,...p] of data.roads){
      const path=paths[major];
      path.moveTo(X(p[0]),Y(p[1]));
      for(let j=2;j<p.length;j+=2){
        const a=X(p[j]),b=Y(p[j+1]);path.lineTo(a,b);
        const dx=a-X(p[j-2]),dy=b-Y(p[j-1]);
        if(!banner&&a>0&&a<w&&b>0&&b<h&&data.names[id])
          labels.push([Math.hypot(dx,dy),data.names[id],a-dx/2,b-dy/2,Math.atan2(dy,dx)]);
      }
    }
    for(const [kind,width,color] of [[0,8,'#dce1e2'],[0,5,'#fff'],[1,13,'#e4d5b2'],[1,10,'#ffebae']]){
      c.lineWidth=width*(banner ? .75 : 1);c.strokeStyle=color;c.stroke(paths[kind]);
    }
    const used=[],names=new Set();
    c.textAlign='center';c.font='bold 11px Arial';c.lineWidth=3;c.strokeStyle='#fff';c.fillStyle='#59646a';
    for(const [len,name,a,b,r] of labels.sort((a,b)=>b[0]-a[0])){
      if(len<30||a<36||a>w-36||b<22||b>h-16||names.has(name)||Math.hypot(a-w/2,b-h/2)<58||used.some(([u,v])=>Math.abs(a-u)<92&&Math.abs(b-v)<44))continue;
      used.push([a,b]);names.add(name);c.save();c.translate(a,b);c.rotate(Math.abs(r)>Math.PI/2?r+Math.PI:r);
      c.strokeText(name,0,0);c.fillText(name,0,0);c.restore();
    }
  }
  window.paintDeliveryMap=(canvas,data,view)=>paint(canvas,data,1,view);
  async function start(){
    try{
      const data=await window.loadStreetMap();
      section.querySelectorAll('canvas').forEach((canvas,i)=>{
        const draw=()=>paint(canvas,data,i);
        draw();if(window.ResizeObserver)new ResizeObserver(draw).observe(canvas);
      });
    }catch{section.classList.add('maps-offline')}
  }
  if(!window.IntersectionObserver)start();
  else{
    const observer=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){observer.disconnect();start()}
    },{rootMargin:'50px'});
    document.addEventListener('DOMContentLoaded',()=>observer.observe(section),{once:true});
  }
})();