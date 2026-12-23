// Ramas estáticas dibujadas una vez. Las luces se animan aparte.
(() => {
  function paint(canvas, tree) {
    const w=tree?152:420, h=tree?205:32;
    canvas.width=w*2; canvas.height=h*2;
    const c=canvas.getContext('2d');
    if(!c) return;
    c.scale(2,2);
    let seed=227;
    const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
    function line(x,y,u,v,color,width){
      c.beginPath(); c.strokeStyle=color; c.lineWidth=width;
      c.moveTo(x,y); c.lineTo(u,v); c.stroke();
    }
    function pine(x,y,angle,len){
      const u=Math.cos(angle),v=Math.sin(angle);
      line(x,y,x+len*u,y+len*v,'#122e22',2);
      for(let i=0;i<len*2.6;i++){
        const a=rnd()*len, b=angle+(i%2?1:-1)*(.18+rnd()*.8);
        const l=(4+rnd()*10)*(1-.55*a/len);
        const X=x+u*a,Y=y+v*a;
        line(X,Y,X+l*Math.cos(b),Y+l*Math.sin(b),
          ['#09271e','#154432','#1f5338','#396644','#0a3427','#65825a'][Math.floor(rnd()*6)],.5+rnd()*.65);
      }
    }
    function orb(x,y,r,red){
      const fill=c.createRadialGradient(x-r*.35,y-r*.5,0,x,y,r);
      [red?'#ffe8c5':'#ffffdf',red?'#d52d29':'#efbf52',red?'#670917':'#94611e'].forEach((s,i)=>fill.addColorStop(i===1 ? .32 : i/2,s));
      c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    if(!tree){
      for(let x=-48;x<w+36;x+=3){
        const y=6+Math.sin(x*Math.PI/70)*3;
        pine(x,y,(x%2?0:Math.PI)+(rnd()-.5)*.68,18+rnd()*23);
      }
      for(let x=35;x<w;x+=70){
        orb(x,9,4.5,true);orb(x+6,12,3.5,true);orb(x-5,13,3,false);
      }
      return;
    }
    line(76,27,76,186,'#6b4028',6);
    for(let y=149;y>=22;y-=3){
      for(const side of [-1,1]){
        const length=(y*.45+2)*(.78+rnd()*.28);
        for(let j=0;j<4;j++) pine(76,y,Math.PI*(side<0?1:0)+side*(.2+rnd()*.36),length);
      }
    }
    for(let i=0;i<37;i++){
      const y=43+rnd()*122;
      orb(76+(rnd()-.5)*y*.69,y,1.6+rnd()*2.4,i%3);
    }
    for(const [x,y,w,h,fill] of [[23,177,33,22,'#95182a'],[94,165,27,34,'#b72629'],[75,179,31,22,'#b88a3f']]){
      c.fillStyle=fill;c.fillRect(x,y,w,h);c.fillStyle='#ffdc86';
      c.fillRect(x+w*.45,y,3,h);c.fillRect(x-1,y,w+2,3);
      for(const d of [-1,1]){
        c.beginPath();c.ellipse(x+w/2+5*d,y-3,6,2.3,d*-.5,0,Math.PI*2);
        c.lineWidth=1.6;c.strokeStyle='#ffdb8d';c.stroke();
      }
    }
  }
  window.paintPine=paint;
})();
