(()=>{
  // Horarios en minutos desde medianoche, domingo primero. Cierre >1440 si cruza de día.
  // Zonas: lista de polígonos, cada vértice [latitud,longitud].
  const anniversary=null; // MM-DD
  const branches=window.manoleteBranches=[
    {name:'La Candelaria',address:'Calle 14 #6A-06',xy:[0,0],hours:[1440,1440,1440,1440,1440,1440,1470],opens:1020,zones:[]},
    {name:'Manolete Junior · Campo Verde',address:'Cra. 4 con Calle 1A · referencia aproximada',xy:[-780,1128],hours:null,zones:[]}
  ];
  const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const pad=n=>String(n).padStart(2,'0');
  function update(){
    const t=Object.fromEntries(clock.formatToParts(new Date()).map(p=>[p.type,p.value]));
    const day=new Date(Date.UTC(+t.year,t.month-1,+t.day)).getUTCDay();
    const seconds=(+t.hour*60 + +t.minute)*60 + +t.second;
    const root=document.documentElement;
    root.dataset.sky=t.hour<6||t.hour>=19?'night':t.hour>=16?'sunset':'day';
    root.toggleAttribute('data-anniversary',anniversary===t.month+'-'+t.day);
    let ticking=false;
    branches.forEach((b,i)=>{
      let state='unknown',label='Horario por confirmar';
      if(b.hours){
        const left=b.opens*60-seconds;
        const late=seconds<(b.hours[(day+6)%7]-1440)*60;
        if(late||left<=0&&seconds<b.hours[day]*60){
          state='open';label='Abierto · hasta '+(late||b.hours[day]===1470?'12:30':'12:00')+' a. m.';
        }else if(left>0&&left<=1200){
          state='soon';label='Estamos calentando la plancha · Abrimos en 00:'+pad(Math.floor(left/60))+':'+pad(left%60);ticking=true;
        }else{state='closed';label='Cerrado · Abrimos a las 5:00 p. m.'}
      }
      b.label=label;
      document.querySelectorAll('[data-hours="'+i+'"]').forEach(n=>{
        if(n.textContent!==label)n.textContent=label;
        n.dataset.state=state;
      });
      if(!i)root.dataset.mainState=state;
    });
    clearTimeout(timer);
    if(!document.hidden)timer=setTimeout(update,(ticking?1000:(60-t.second)*1000)-new Date().getMilliseconds()+25);
  }
  let timer;
  document.addEventListener('visibilitychange',update);
  update();
})();