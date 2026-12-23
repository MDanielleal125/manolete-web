(() => {
  const colors=['#ffdd83','#ffecbb','#d73535','#54a378'];
  function layer(parent,name,tag='div'){
    const el=document.createElement(tag);
    el.className='season-'+name;
    el.setAttribute('aria-hidden','true');
    parent.append(el);
    return el;
  }
  class ChristmasEffects {
    constructor(manager){
      this.m=manager;
      this.o=manager.theme;
      this.on=name=>manager.enabled(name);
      this.hero=document.querySelector('.slider-visuals');
      this.visible=true;
      this.compact=matchMedia('(max-width: 760px)');
      this.low=(navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=2 || navigator.connection?.saveData;
      this.bursts=[];
      this.flakes=[];
      this.elapsed=0;
      this.frame=t=>this.draw(t);
    }
    get factor(){ return (this.low ? .48 : 1)*(this.compact.matches ? .47 : 1); }
    start(){
      const {on,hero,m,o}=this;
      const root=document.documentElement;
      root.style.setProperty('--light-time',Math.max(1,o.lightSeconds)+'s');
      root.classList.toggle('season-holly',on('holly'));
      root.classList.toggle('season-transitions',on('transitions'));
      if(on('garland')||on('lights')){
        const trim=layer(document.querySelector('header'),'trim');
        if(on('garland')){
          const canvas=document.createElement('canvas');
          window.paintPine(canvas,false);
          trim.style.backgroundImage='url('+canvas.toDataURL()+')';
        }
        if(on('lights')) for(let i=0;i<28;i++){
          const bulb=layer(trim,'bulb','i');
          bulb.style.setProperty('--drop',[0,3,5,7,5,3][i%6]+'px');
          bulb.style.animationDelay=-(i%7)*o.lightSeconds/7+'s';
        }
      }
      if(on('ornaments')) layer(hero,'ornaments');
      if(on('sparkles')) layer(document.querySelector('.hero-content .cta'),'glints','span');
      if(on('tree')){
        const tree=layer(hero,'tree');
        const phone=matchMedia('(max-width: 620px)');
        const place=()=> (phone.matches?document.querySelector('.album-intro picture'):hero).append(tree);
        phone.addEventListener('change',place);
        place();
        window.paintPine(layer(tree,'branches','canvas'),true);
        if(on('lights')) for(let i=0;i<19;i++){
          const lamp=layer(tree,'lamp','i');
          const y=23+i*3.35;
          lamp.style.top=y+'%';
          lamp.style.left=(50+Math.sin(i*1.36)*y*.41)+'%';
          lamp.style.animationDelay=-(i%6)*o.lightSeconds/6+'s';
        }
      }
      if(on('sleigh')){
        const sleigh=layer(hero,'sleigh');
        sleigh.style.animationDuration=Math.max(24,o.sleighSeconds)+'s';
      }
      if(on('snow')||on('fireworks')){
        this.canvas=layer(hero,'snow','canvas');
        this.ctx=this.canvas.getContext('2d');
        this.resize();
        new ResizeObserver(()=>this.resize()).observe(hero);
      }
      if(on('countdown')) this.clock=layer(hero,'clock','time');
      this.calendar();
      if(this.clock || on('fireworks')) setInterval(()=>{
        if(document.hidden)return;
        const before=this.finale;
        this.calendar();
        if(before!==this.finale)this.sync();
      },30000);
      if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
        this.visible=entry.isIntersecting;
        hero.classList.toggle('fx-out',!this.visible);
        this.sync();
      }).observe(hero);
      window.addEventListener('season:motion',()=>{this.calendar();this.sync();});
      if(on('cart')){
        const count=document.getElementById('count');
        let value=Number(count.textContent);
        let ready=false;
        document.addEventListener('DOMContentLoaded',()=>{
          value=Number(count.textContent);
          ready=true;
        },{once:true});
        new MutationObserver(()=>{
          const next=Number(count.textContent);
          if(ready && next>value && !document.querySelector('#checkout-root')) this.celebrate(false);
          value=next;
        }).observe(count,{childList:true});
      }
      if(on('confetti')){
        const seen=new Set();
        window.addEventListener('manolete:order-confirmed',({detail})=>{
          if(detail?.status!=='confirmed'||!detail.orderId||seen.has(detail.orderId)) return;
          seen.add(detail.orderId);
          this.celebrate(true);
        });
      }
      this.sync();
    }
    calendar(now=new Date()){
      const {day,year}=this.m.date(now);
      this.finale=this.on('fireworks') && (day==='12-31'||day==='01-01');
      if(!this.clock) return;
      const christmas=day>='12-01'&&day<'12-25';
      const newYear=day>='12-26';
      this.clock.hidden=!(christmas||newYear);
      if(this.clock.hidden) return;
      const target=christmas?year+'-12-25':(year+1)+'-01-01';
      this.clock.dateTime=target+'T00:00:00-05:00';
      const left=Math.ceil((Date.parse(this.clock.dateTime)-now)/60000);
      const days=Math.floor(left/1440);
      this.clock.textContent=(christmas?'Navidad':'Año Nuevo')+'  ·  '+(days?days+' d ':'')+Math.floor(left/60)%24+' h '+left%60+' min';
    }
    resize(){
      const {canvas,ctx}=this;
      if(!ctx) return;
      this.w=this.hero.clientWidth;this.h=this.hero.clientHeight;
      const scale=Math.min(devicePixelRatio,this.low?1:1.5);
      canvas.width=this.w*scale;canvas.height=this.h*scale;
      ctx.scale(scale,scale);
      const n=this.on('snow')?Math.round(Math.min(150,this.o.snowIntensity)*this.factor):0;
      this.flakes=Array.from({length:n},()=>({
        x:Math.random()*this.w,y:Math.random()*this.h,z:.24+Math.random()*.76,phase:Math.random()*6.28
      }));
    }
    sync(){
      cancelAnimationFrame(this.raf);
      this.last=0;
      if(this.m.moving && !document.hidden && this.visible && this.ctx && (this.flakes.length||this.finale))
        this.raf=requestAnimationFrame(this.frame);
      else this.ctx?.clearRect(0,0,this.w,this.h);
    }
    draw(time){
      this.raf=requestAnimationFrame(this.frame);
      if(this.last && time-this.last<(this.low?48:31))return;
      const dt=this.last?Math.min(.09,(time-this.last)/1000):0;
      this.last=time;this.elapsed+=dt;
      const {ctx:c,w,h}=this;
      c.clearRect(0,0,w,h);
      c.fillStyle='#fff9e5';
      for(const f of this.flakes){
        f.y+=dt*(11+f.z*32);
        if(f.y>h+3){f.y=-3;f.x=Math.random()*w;}
        c.globalAlpha=.16+f.z*.58;
        c.beginPath();c.arc(f.x+Math.sin(this.elapsed*.71+f.phase)*15,f.y,.38+f.z*f.z*1.65,0,Math.PI*2);c.fill();
      }
      if(!this.finale)return;
      if(this.elapsed>(this.nextBurst||2)){
        this.nextBurst=this.elapsed+7+Math.random()*6;
        const x=w*(.45+Math.random()*.36), y=h*(.21+Math.random()*.2);
        const count=Math.min(80,this.o.particles*2)*this.factor;
        this.bursts=Array.from({length:Math.ceil(count)},(_,i)=>({x,y,a:i*6.283/count,r:35+Math.random()*62,life:1}));
      }
      for(const b of this.bursts){
        b.life=Math.max(0,b.life-dt*.75);
        const u=1-b.life,d=b.r*(1-b.life*b.life);
        c.globalAlpha=b.life;c.fillStyle='#ffd378';
        c.fillRect(b.x+d*Math.cos(b.a),b.y+d*Math.sin(b.a)+u*u*29,2,2);
      }
      if(!this.bursts[0]?.life)this.bursts=[];
    }
    celebrate(confirmed){
      if(!this.m.moving||document.hidden)return;
      const parent=document.querySelector('dialog[open]')||document.body;
      parent.querySelector('.season-burst')?.remove();
      const burst=layer(parent,'burst');
      if(!confirmed && parent===document.body) burst.classList.add('quick-add-burst');
      const n=Math.max(1,Math.round(Math.min(80,this.o.particles)*(confirmed?1.8:1)*this.factor));
      for(let i=0;i<n;i++){
        const bit=layer(burst,'bit','i');
        bit.style.background=colors[i%4];
        const x=Math.random();
        bit.style.left=confirmed?x*100+'%':'50%';
        bit.style.setProperty('--dx',((x-.5)*(confirmed?100:260))+'px');
        bit.style.setProperty('--dy',confirmed?'90vh':(35+Math.random()*70)+'px');
        bit.style.animationDuration=confirmed?1.6+Math.random()*.6+'s':.55+Math.random()*.42+'s';
      }
      setTimeout(()=>burst.remove(),confirmed?2300:1050);
    }
  }
  window.ChristmasEffects=ChristmasEffects;
})();
